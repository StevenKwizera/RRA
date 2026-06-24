import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { setOtpPending } from './OtpVerification';
import { passwordResetAPI } from '../services/api';
import { useLanguage } from '../context/LanguageContext';

const Login = () => {
  const { t } = useLanguage();
  const [credentials, setCredentials] = useState({ email: '', password: '' });
  const [errorCode, setErrorCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotPasswordEmail, setForgotPasswordEmail] = useState('');
  const [forgotPasswordMessageCode, setForgotPasswordMessageCode] = useState('');
  const [forgotPasswordLoading, setForgotPasswordLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorCode('');
    setLoading(true);

    try {
      const result = await login(credentials);
      if (result.success && result.otpRequired) {
        setOtpPending({
          email: credentials.email,
          otpSessionToken: result.otpSessionToken,
          user: result.user,
          emailDeliveryFailed: result.emailDeliveryFailed,
        });
        navigate('/verify-otp', { replace: true });
      } else if (result.success) {
        navigate('/dashboard', { replace: true });
      } else {
        setErrorCode('invalidCredentials');
      }
    } catch (err) {
      setErrorCode('loginFailed');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    if (!forgotPasswordEmail.trim()) {
      setForgotPasswordMessageCode('enterEmail');
      return;
    }

    setForgotPasswordMessageCode('');
    setForgotPasswordLoading(true);

    try {
      const data = await passwordResetAPI.requestReset(forgotPasswordEmail);

      if (data.success) {
        setForgotPasswordMessageCode('resetSent');
        setForgotPasswordEmail('');
      } else {
        setForgotPasswordMessageCode('resetFailed');
      }
    } catch (err) {
      const errorMessage = (err?.message || '').toLowerCase();
      if (errorMessage.includes('pending password reset request')) {
        setForgotPasswordMessageCode('pendingReset');
      } else if (
        errorMessage.includes('failed to fetch') ||
        errorMessage.includes('networkerror') ||
        errorMessage.includes('cannot connect')
      ) {
        setForgotPasswordMessageCode('cannotConnect');
      } else {
        setForgotPasswordMessageCode('resetFailed');
      }
    } finally {
      setForgotPasswordLoading(false);
    }
  };

  const closeForgotPasswordModal = () => {
    setShowForgotPassword(false);
    setForgotPasswordMessageCode('');
    setForgotPasswordEmail('');
  };

  return (
    <div style={{
      display: 'flex',
      minHeight: '100vh',
      width: '100%',
      position: 'relative',
      zIndex: 1
    }}>
      <div className="login-brand-section" style={{
        flex: '1',
        background: 'linear-gradient(135deg, #1e40af 0%, #1e3a8a 100%)',
        color: 'white',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '60px',
        position: 'relative',
        textAlign: 'center'
      }}>
        <div style={{ maxWidth: '520px', width: '100%' }}>
          <h1 style={{ fontSize: '3.5rem', fontWeight: '800', marginBottom: '20px', lineHeight: '1.1' }}>
            {t('login.brandTitle')}
          </h1>
          <p style={{ fontSize: '1.25rem', opacity: '0.9', marginBottom: '40px', lineHeight: '1.6', marginLeft: 'auto', marginRight: 'auto' }}>
            {t('login.brandSubtitle')}
          </p>

          <div style={{ display: 'flex', gap: '15px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <div style={{ background: 'rgba(255,255,255,0.1)', padding: '15px 25px', borderRadius: '12px', backdropFilter: 'blur(10px)' }}>
              <span style={{ display: 'block', fontSize: '24px', fontWeight: 'bold' }}>99.9%</span>
              <span style={{ fontSize: '14px', opacity: '0.8' }}>{t('login.uptimeLabel')}</span>
            </div>
            <div style={{ background: 'rgba(255,255,255,0.1)', padding: '15px 25px', borderRadius: '12px', backdropFilter: 'blur(10px)' }}>
              <span style={{ display: 'block', fontSize: '24px', fontWeight: 'bold' }}>Secure</span>
              <span style={{ fontSize: '14px', opacity: '0.8' }}>{t('login.encryptionLabel')}</span>
            </div>
          </div>
        </div>

        <div style={{ position: 'absolute', top: '-10%', right: '-10%', width: '400px', height: '400px', borderRadius: '50%', background: 'rgba(255,255,255,0.05)' }} />
        <div style={{ position: 'absolute', bottom: '-10%', left: '-10%', width: '300px', height: '300px', borderRadius: '50%', background: 'rgba(255,255,255,0.05)' }} />
      </div>

      <div className="login-form-section" style={{
        flex: '1',
        background: '#ffffff',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '40px'
      }}>
        <div style={{ width: '100%', maxWidth: '420px' }}>
          <div style={{ textAlign: 'center', marginBottom: '40px' }}>
            <img src="/rra-logo.jpg" alt="RRA Logo" style={{ height: '100px', marginBottom: '20px', objectFit: 'contain' }} />
            <h2 style={{ fontSize: '28px', color: '#1e3a8a', fontWeight: '700', marginBottom: '8px' }}>
              {t('login.welcomeBack')}
            </h2>
            <p style={{ color: '#64748b' }}>
              {t('login.signInPrompt')}
            </p>
          </div>

          <form onSubmit={handleSubmit} style={{ position: 'relative', zIndex: 2 }}>
            <div className="form-group">
              <label className="form-label-bold">{t('login.emailAddress')}</label>
              <input
                type="email"
                className="form-input"
                placeholder={t('login.emailPlaceholder')}
                value={credentials.email}
                onChange={(e) => setCredentials({ ...credentials, email: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label-bold">{t('login.password')}</label>
              <input
                type="password"
                className="form-input"
                placeholder="********"
                value={credentials.password}
                onChange={(e) => setCredentials({ ...credentials, password: e.target.value })}
                required
              />
            </div>

            {errorCode && (
              <div style={{
                padding: '12px',
                marginBottom: '20px',
                background: '#fee2e2',
                color: '#dc2626',
                borderRadius: '8px',
                fontSize: '14px',
                border: '1px solid #fecaca'
              }}>
                {t(`login.errors.${errorCode}`)}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', color: '#64748b', fontSize: '14px' }}>
                <input type="checkbox" style={{ accentColor: '#1e40af', width: '16px', height: '16px' }} />
                {t('login.rememberMe')}
              </label>
              <button
                type="button"
                onClick={() => setShowForgotPassword(true)}
                style={{
                  color: '#1e40af',
                  fontWeight: '600',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '14px',
                  textDecoration: 'underline',
                  padding: '0',
                  fontFamily: 'inherit'
                }}
                onMouseEnter={(e) => e.target.style.color = '#1e3a8a'}
                onMouseLeave={(e) => e.target.style.color = '#1e40af'}
              >
                {t('login.forgotPassword')}
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`login-button ${loading ? 'loading' : ''}`}
              style={{
                width: '100%',
                marginTop: '20px',
                pointerEvents: loading ? 'none' : 'auto'
              }}
            >
              {loading ? t('login.signingIn') : t('login.signIn')}
            </button>
          </form>
        </div>

        <div style={{ position: 'absolute', bottom: '20px', left: '0', right: '0', textAlign: 'center', fontSize: '12px', color: '#cbd5e1' }}>
          {t('login.footer')}
        </div>
      </div>

      {showForgotPassword && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000,
            pointerEvents: 'auto'
          }}
          onClick={closeForgotPasswordModal}
        >
          <div
            style={{
              background: 'white',
              padding: '30px',
              borderRadius: '12px',
              width: '90%',
              maxWidth: '400px',
              position: 'relative',
              pointerEvents: 'auto'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={closeForgotPasswordModal}
              style={{
                position: 'absolute',
                top: '15px',
                right: '15px',
                background: 'none',
                border: 'none',
                fontSize: '24px',
                cursor: 'pointer',
                color: '#6b7280',
                padding: '5px',
                borderRadius: '50%',
                width: '30px',
                height: '30px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 1
              }}
              aria-label={t('login.closeModal')}
            >
              x
            </button>

            <h2 style={{ marginBottom: '20px', color: '#1e40af', textAlign: 'center' }}>
              {t('login.resetPassword')}
            </h2>

            <p style={{ marginBottom: '20px', color: '#6b7280', fontSize: '14px', textAlign: 'center' }}>
              {t('login.resetDescription')}
            </p>

            <form onSubmit={handleForgotPassword}>
              <div style={{ marginBottom: '20px' }}>
                <label
                  style={{
                    display: 'block',
                    marginBottom: '8px',
                    fontWeight: '600',
                    color: '#374151',
                    fontSize: '14px'
                  }}
                >
                  {t('login.emailAddress')}
                </label>
                <input
                  type="email"
                  className="form-input"
                  value={forgotPasswordEmail}
                  onChange={(e) => setForgotPasswordEmail(e.target.value)}
                  placeholder={t('login.emailPlaceholder')}
                  required
                />
              </div>

              <div style={{
                marginBottom: '20px',
                padding: '12px',
                borderRadius: '8px',
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                color: '#475569',
                fontSize: '13px',
                lineHeight: '1.5'
              }}>
                {t('login.resetHint')}
              </div>

              {forgotPasswordMessageCode && (
                <div style={{
                  padding: '12px',
                  marginBottom: '20px',
                  borderRadius: '6px',
                  fontSize: '14px',
                  backgroundColor: forgotPasswordMessageCode === 'resetSent' ? '#d1fae5' : '#fee2e2',
                  color: forgotPasswordMessageCode === 'resetSent' ? '#065f46' : '#dc2626',
                  border: `1px solid ${forgotPasswordMessageCode === 'resetSent' ? '#a7f3d0' : '#fecaca'}`
                }}>
                  {t(`login.errors.${forgotPasswordMessageCode}`)}
                </div>
              )}

              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  type="button"
                  onClick={closeForgotPasswordModal}
                  className="login-button"
                  style={{
                    flex: 1,
                    background: '#f3f4f6',
                    color: '#374151',
                    border: '1px solid #d1d5db'
                  }}
                >
                  {t('login.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={forgotPasswordLoading}
                  className={`login-button ${forgotPasswordLoading ? 'loading' : ''}`}
                  style={{
                    flex: 1,
                    background: forgotPasswordLoading ? '#94a3b8' : '#1e40af'
                  }}
                >
                  {forgotPasswordLoading ? t('login.submitting') : t('login.submitRequest')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Login;
