import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { passwordResetAPI } from '../services/api';
import { useLanguage } from '../context/LanguageContext';

const ResetPassword = () => {
  const { t } = useLanguage();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setToken(searchParams.get('token') || '');
  }, [searchParams]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (!token) {
      setError(t('resetPassword.errors.missingToken'));
      return;
    }

    if (newPassword.length < 8) {
      setError(t('resetPassword.errors.weakPassword'));
      return;
    }

    if (newPassword !== confirmPassword) {
      setError(t('resetPassword.errors.mismatch'));
      return;
    }

    try {
      setLoading(true);
      const response = await passwordResetAPI.confirmReset(token, newPassword);
      if (response.success) {
        setMessage(t('resetPassword.success'));
        setNewPassword('');
        setConfirmPassword('');
        setTimeout(() => navigate('/login', { replace: true }), 2500);
      } else {
        setError(response.message || t('resetPassword.errors.failed'));
      }
    } catch (err) {
      setError(err.message || t('resetPassword.errors.failed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'grid',
      placeItems: 'center',
      padding: '24px',
      background: 'linear-gradient(135deg, #eff6ff 0%, #ffffff 45%, #dbeafe 100%)',
    }}>
      <div style={{
        width: '100%',
        maxWidth: 560,
        background: 'white',
        border: '1px solid #dbeafe',
        borderRadius: 24,
        boxShadow: '0 30px 80px rgba(15, 23, 42, 0.12)',
        overflow: 'hidden',
      }}>
        <div style={{
          padding: '28px 32px',
          background: 'linear-gradient(135deg, #1e40af 0%, #1e3a8a 100%)',
          color: 'white',
          display: 'flex',
          alignItems: 'center',
          gap: 16,
        }}>
          <img src="/rra-logo.jpg" alt="RRA Logo" style={{ width: 72, height: 72, objectFit: 'contain', background: 'white', borderRadius: 16, padding: 8 }} />
          <div>
            <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: '0.12em', textTransform: 'uppercase', opacity: 0.8 }}>Rwanda Revenue Authority</div>
            <h1 style={{ margin: '6px 0 0', fontSize: 28 }}>{t('resetPassword.title')}</h1>
          </div>
        </div>

        <div style={{ padding: '32px' }}>
          <p style={{ margin: '0 0 20px', color: '#475569', lineHeight: 1.6 }}>
            {t('resetPassword.instructions')}
          </p>

          {!token && (
            <div style={{
              marginBottom: 18,
              padding: 12,
              borderRadius: 10,
              background: '#fef2f2',
              color: '#b91c1c',
              border: '1px solid #fecaca',
            }}>
              {t('resetPassword.missingToken')}
            </div>
          )}

          {error && (
            <div style={{
              marginBottom: 18,
              padding: 12,
              borderRadius: 10,
              background: '#fef2f2',
              color: '#b91c1c',
              border: '1px solid #fecaca',
            }}>
              {error}
            </div>
          )}

          {message && (
            <div style={{
              marginBottom: 18,
              padding: 12,
              borderRadius: 10,
              background: '#ecfdf5',
              color: '#047857',
              border: '1px solid #a7f3d0',
            }}>
              {message}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 16 }}>
            <div className="form-group">
              <label className="form-label-bold">{t('resetPassword.newPassword')}</label>
              <input
                className="form-input"
                type={showPassword ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder={t('resetPassword.placeholders.newPassword')}
                autoComplete="new-password"
                minLength={8}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label-bold">{t('resetPassword.confirmPassword')}</label>
              <input
                className="form-input"
                type={showPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder={t('resetPassword.placeholders.confirmPassword')}
                autoComplete="new-password"
                minLength={8}
                required
              />
            </div>

            <label style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#475569', fontSize: 14 }}>
              <input type="checkbox" checked={showPassword} onChange={(e) => setShowPassword(e.target.checked)} />
              {t('resetPassword.showPassword')}
            </label>

            <button
              className="login-button"
              type="submit"
              disabled={loading || !token}
              style={{ opacity: loading || !token ? 0.7 : 1 }}
            >
              {loading ? t('resetPassword.updating') : t('resetPassword.update')}
            </button>

            <button
              type="button"
              className="action-btn edit"
              onClick={() => navigate('/login', { replace: true })}
            >
              {t('resetPassword.backToLogin')}
            </button>
          </form>

          <div style={{ marginTop: 18, padding: 14, background: '#f8fafc', borderRadius: 12, border: '1px solid #e2e8f0', color: '#475569', fontSize: 14, lineHeight: 1.6 }}>
            {t('resetPassword.helper')}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ResetPassword;
