import React, { useState } from 'react';
import Header from '../components/Layout/Header';
import Sidebar from '../components/Layout/Sidebar';
import { useAuth } from '../context/AuthContext';
import { authAPI } from '../services/api';
import { useLanguage } from '../context/LanguageContext';

const UserProfile = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [changingPassword, setChangingPassword] = useState(false);
  const [message, setMessage] = useState('');

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setMessage('');

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setMessage('New password and confirmation do not match.');
      return;
    }

    try {
      setChangingPassword(true);
      const response = await authAPI.changePassword(passwordForm.currentPassword, passwordForm.newPassword);
      if (response.success) {
        setMessage('Password changed successfully.');
        setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      } else {
        setMessage(response.message || 'Failed to change password.');
      }
    } catch (error) {
      setMessage(error.message || 'Failed to change password.');
    } finally {
      setChangingPassword(false);
    }
  };

  return (
    <div className="dashboard-layout">
      <Sidebar />
      <div className="main-content">
        <Header />
        <div className="dashboard-content">
          <div className="page-header">
            <h1>{t('userProfile.title')}</h1>
            <p>{t('userProfile.subtitle')}</p>
          </div>

          <div className="dashboard-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
            <div className="grid-full" style={{ background: 'white', padding: '24px', borderRadius: '12px', border: '1px solid #e5e7eb' }}>
              <h3 style={{ color: '#1e40af', marginBottom: '16px' }}>{t('userProfile.profileInfo')}</h3>
              <p><strong>Name:</strong> {user?.name || '-'}</p>
              <p><strong>Email:</strong> {user?.email || '-'}</p>
              <p><strong>Role:</strong> {user?.role || '-'}</p>
              <p><strong>Department:</strong> {user?.department || '-'}</p>
            </div>

            <div className="grid-full" style={{ background: 'white', padding: '24px', borderRadius: '12px', border: '1px solid #e5e7eb' }}>
              <h3 style={{ color: '#1e40af', marginBottom: '16px' }}>{t('userProfile.securitySettings')}</h3>
              <form onSubmit={handleChangePassword}>
                <input
                  type="password"
                  required
                  value={passwordForm.currentPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                  className="form-input"
                  placeholder="Current password"
                  style={{ marginBottom: '10px' }}
                />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={passwordForm.newPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                  className="form-input"
                  placeholder="New password"
                  style={{ marginBottom: '10px' }}
                />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={passwordForm.confirmPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                  className="form-input"
                  placeholder="Confirm new password"
                  style={{ marginBottom: '12px' }}
                />
                {message && (
                  <div style={{ marginBottom: '12px', color: message.toLowerCase().includes('success') ? '#166534' : '#b91c1c' }}>
                    {message}
                  </div>
                )}
                <button className="login-button" type="submit" disabled={changingPassword}>
                  {changingPassword ? 'Updating...' : 'Update Password'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserProfile;
