import React, { createContext, useContext, useState, useEffect } from 'react';
import { authAPI } from '../services/api';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      authAPI.getCurrentUser()
        .then((response) => {
          if (response.success) {
            setIsAuthenticated(true);
            setUser(response.user);
          } else {
            localStorage.removeItem('token');
          }
        })
        .catch(() => {
          localStorage.removeItem('token');
        })
        .finally(() => {
          setLoading(false);
        });
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (credentials) => {
    const response = await authAPI.login(credentials.email, credentials.password);

    const needsOtp = response.otpRequired === true || Boolean(response.otpSessionToken);
    if (response.success && needsOtp && !response.token) {
      return {
        success: true,
        otpRequired: true,
        otpSessionToken: response.otpSessionToken,
        user: response.user,
        message: response.message,
        emailDeliveryFailed: response.emailDeliveryFailed === true,
      };
    }

    if (response.success && response.token && !needsOtp) {
      localStorage.setItem('token', response.token);
      setIsAuthenticated(true);
      setUser(response.user);
      return { success: true, otpRequired: false };
    }

    return { success: false, message: response.message || 'Login failed' };
  };

  const verifyOtp = async (email, otp, otpSessionToken) => {
    const response = await authAPI.verifyOtp(email, otp, otpSessionToken);

    if (response.success && response.token) {
      localStorage.setItem('token', response.token);
      setIsAuthenticated(true);
      setUser(response.user);
      return { success: true };
    }

    return { success: false, message: response.message || 'OTP verification failed' };
  };

  const resendOtp = async (email, otpSessionToken) => {
    const response = await authAPI.resendOtp(email, otpSessionToken);
    return {
      success: response.success,
      otpSessionToken: response.otpSessionToken,
      message: response.message,
      emailDeliveryFailed: response.emailDeliveryFailed === true,
    };
  };

  const logout = () => {
    localStorage.removeItem('token');
    setIsAuthenticated(false);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated, user, login, verifyOtp, resendOtp, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
