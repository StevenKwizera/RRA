import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { messagesAPI } from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';

const Header = ({ onMenuClick }) => {
  const { user, loading: authLoading } = useAuth();
  const { language, locale, setLanguage, t, supportedLanguages } = useLanguage();
  const navigate = useNavigate();
  const [unreadCount, setUnreadCount] = useState(0);

  const getUserDisplayName = () => {
    if (user?.name) return user.name;
    if (user?.email) {
      const emailName = user.email.split('@')[0];
      return emailName
        .split('.')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
    }
    return t('header.user');
  };

  const getUserInitials = () => {
    const name = getUserDisplayName();
    return name
      .split(' ')
      .map(word => word.charAt(0).toUpperCase())
      .join('')
      .slice(0, 2);
  };

  useEffect(() => {
    let mounted = true;
    let intervalId = null;

    const loadUnreadCount = async () => {
      try {
        const response = await messagesAPI.getUnreadCount();
        if (mounted) {
          setUnreadCount(response?.data || 0);
        }
      } catch (error) {
        if (mounted) {
          setUnreadCount(0);
        }
      }
    };

    if (!authLoading && user) {
      loadUnreadCount();
      intervalId = window.setInterval(loadUnreadCount, 30000);
    } else if (!authLoading) {
      setUnreadCount(0);
    }

    return () => {
      mounted = false;
      if (intervalId) {
        window.clearInterval(intervalId);
      }
    };
  }, [authLoading, user?.id]);

  return (
    <header className="header">
      <div className="header-content">
        <div className="header-left">
          <button className="mobile-menu-btn" onClick={onMenuClick} type="button">
            ☰
          </button>

          <div className="header-title">
            <h2>{t('header.platformTitle')}</h2>
          </div>

          <div className="header-info">
            <div className="welcome-section">
              <div className="welcome-message">
                {t('header.welcomeBack')}, <span className="user-name">{getUserDisplayName()}</span>
              </div>
              <div className="date-display">
                {new Intl.DateTimeFormat(locale, {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                }).format(new Date())}
              </div>
            </div>
          </div>
        </div>

        <div className="header-right">
          <div className="header-actions">
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#475569' }}>
              <span>{t('header.languageLabel')}</span>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                style={{
                  padding: '8px 10px',
                  borderRadius: '10px',
                  border: '1px solid #cbd5e1',
                  background: 'white',
                  color: '#0f172a',
                  fontSize: '13px'
                }}
              >
                {supportedLanguages.map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>

            <button
              className="notification-btn"
              onClick={() => navigate('/messages')}
              type="button"
              title={t('header.openMessages')}
            >
              <span className="bell-icon">🔔</span>
              {unreadCount > 0 && <span className="notification-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>}
            </button>

            <div className="user-profile" onClick={() => window.location.href = '/profile'} style={{ cursor: 'pointer' }}>
              <div className="user-avatar">
                {getUserInitials()}
              </div>
              <div className="user-details">
                <div className="user-display-name">{getUserDisplayName()}</div>
                <div className="user-email">{user?.email}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
