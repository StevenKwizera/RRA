import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

const OTP_PENDING_KEY = 'rra_otp_pending';

export const getOtpPending = () => {
  try {
    const raw = sessionStorage.getItem(OTP_PENDING_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const setOtpPending = (data) => {
  sessionStorage.setItem(OTP_PENDING_KEY, JSON.stringify(data));
};

export const clearOtpPending = () => {
  sessionStorage.removeItem(OTP_PENDING_KEY);
};

const OtpVerification = () => {
  const { t } = useLanguage();
  const { verifyOtp, resendOtp } = useAuth();
  const navigate = useNavigate();
  const [pending, setPending] = useState(() => getOtpPending());
  const [otp, setOtp] = useState('');
  const [errorCode, setErrorCode] = useState('');
  const [infoCode, setInfoCode] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (!pending?.email || !pending?.otpSessionToken) {
      navigate('/login', { replace: true });
    }
  }, [pending, navigate]);

  const handleVerify = async (e) => {
    e.preventDefault();
    setErrorCode('');
    setInfoCode('');

    const code = otp.replace(/\D/g, '');
    if (code.length !== 5) {
      setErrorCode('otpRequired');
      return;
    }

    setVerifying(true);
    try {
      const result = await verifyOtp(pending.email, code, pending.otpSessionToken);
      if (result.success) {
        clearOtpPending();
        navigate('/dashboard', { replace: true });
      } else {
        setErrorCode('otpInvalid');
      }
    } catch {
      setErrorCode('otpVerifyFailed');
    } finally {
      setVerifying(false);
    }
  };

  const handleResend = async () => {
    setErrorCode('');
    setInfoCode('');
    setResending(true);
    try {
      const result = await resendOtp(pending.email, pending.otpSessionToken);
      if (result.success) {
        if (result.otpSessionToken) {
          const updated = {
            ...pending,
            otpSessionToken: result.otpSessionToken,
            emailDeliveryFailed: result.emailDeliveryFailed,
          };
          setPending(updated);
          setOtpPending(updated);
        }
        setInfoCode(result.emailDeliveryFailed ? 'otpResentFailed' : 'otpResent');
        setOtp('');
      } else {
        setErrorCode('otpResendFailed');
      }
    } catch (err) {
      const msg = (err?.message || '').toLowerCase();
      if (msg.includes('wait') || msg.includes('cooldown')) {
        setErrorCode('otpResendCooldown');
      } else {
        setErrorCode('otpResendFailed');
      }
    } finally {
      setResending(false);
    }
  };

  const handleBack = () => {
    clearOtpPending();
    navigate('/login', { replace: true });
  };

  if (!pending?.email) {
    return null;
  }

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)',
      padding: '24px'
    }}>
      <div style={{
        width: '100%',
        maxWidth: '440px',
        background: 'white',
        borderRadius: '12px',
        padding: '36px',
        boxShadow: '0 10px 40px rgba(30, 64, 175, 0.12)',
        border: '1px solid #e2e8f0'
      }}>
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <img src="/rra-logo.jpg" alt="RRA Logo" style={{ height: '72px', objectFit: 'contain', marginBottom: '16px' }} />
          <h1 style={{ margin: '0 0 8px', fontSize: '24px', color: '#1e3a8a' }}>{t('otpVerification.title')}</h1>
          <p style={{ margin: 0, color: '#64748b', fontSize: '14px', lineHeight: 1.5 }}>
            {t('otpVerification.subtitle')}
          </p>
          <p style={{ margin: '12px 0 0', fontSize: '13px', color: '#1e40af', fontWeight: 600 }}>
            {pending.email}
          </p>
        </div>

        {pending.emailDeliveryFailed && (
          <div style={{
            padding: '12px',
            marginBottom: '16px',
            background: '#fff7ed',
            color: '#9a3412',
            borderRadius: '8px',
            fontSize: '13px',
            border: '1px solid #fed7aa',
            lineHeight: 1.5
          }}>
            {t('otpVerification.emailDeliveryWarning')}
          </div>
        )}

        <form onSubmit={handleVerify}>
          <label className="form-label-bold">{t('otpVerification.otpCode')}</label>
          <input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={5}
            className="form-input"
            placeholder={t('otpVerification.otpPlaceholder')}
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 5))}
            style={{
              letterSpacing: '8px',
              textAlign: 'center',
              fontSize: '22px',
              fontWeight: 700,
              marginTop: '8px',
              marginBottom: '12px'
            }}
          />
          <p style={{ fontSize: '13px', color: '#64748b', marginBottom: '20px' }}>
            {t('otpVerification.otpHint')}
          </p>

          {errorCode && (
            <div style={{
              padding: '12px',
              marginBottom: '16px',
              background: '#fee2e2',
              color: '#dc2626',
              borderRadius: '8px',
              fontSize: '14px',
              border: '1px solid #fecaca'
            }}>
              {t(`otpVerification.errors.${errorCode}`)}
            </div>
          )}

          {infoCode && (
            <div style={{
              padding: '12px',
              marginBottom: '16px',
              background: '#d1fae5',
              color: '#065f46',
              borderRadius: '8px',
              fontSize: '14px',
              border: '1px solid #a7f3d0'
            }}>
              {t(`otpVerification.errors.${infoCode}`)}
            </div>
          )}

          <button
            type="submit"
            disabled={verifying}
            className={`login-button ${verifying ? 'loading' : ''}`}
            style={{ width: '100%', marginBottom: '12px' }}
          >
            {verifying ? t('otpVerification.verifying') : t('otpVerification.verify')}
          </button>
        </form>

        <button
          type="button"
          onClick={handleResend}
          disabled={resending}
          style={{
            width: '100%',
            padding: '12px',
            marginBottom: '12px',
            border: '1px solid #1e40af',
            background: 'white',
            color: '#1e40af',
            borderRadius: '8px',
            fontWeight: 600,
            cursor: resending ? 'not-allowed' : 'pointer',
            opacity: resending ? 0.7 : 1
          }}
        >
          {resending ? t('otpVerification.resending') : t('otpVerification.resend')}
        </button>

        <button
          type="button"
          onClick={handleBack}
          style={{
            width: '100%',
            padding: '10px',
            background: 'none',
            border: 'none',
            color: '#64748b',
            cursor: 'pointer',
            fontSize: '14px',
            textDecoration: 'underline'
          }}
        >
          {t('otpVerification.backToSignIn')}
        </button>
      </div>
    </div>
  );
};

export default OtpVerification;
