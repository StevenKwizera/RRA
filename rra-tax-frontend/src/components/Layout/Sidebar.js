import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate, useLocation } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';

const Sidebar = ({ isOpen, closeSidebar }) => {
  const { logout, user } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getNavGroups = () => {
    const baseGroups = [
      {
        title: t('sidebar.overview'),
        items: [
          { id: 'overview', label: t('sidebar.dashboard'), icon: '📊', path: '/dashboard' },
          { id: 'messages', label: t('sidebar.teamCollaboration'), icon: '💬', path: '/messages' },
        ]
      }
    ];

    switch (user?.role) {
      case 'ADMINISTRATOR':
        return [
          ...baseGroups,
          {
            title: t('sidebar.systemAdministration'),
            items: [
              { id: 'users', label: t('sidebar.userManagement'), icon: '👥', path: '/user-management' },
              { id: 'profile', label: t('sidebar.profileSettings'), icon: '👤', path: '/profile' },
            ]
          },
          {
            title: t('sidebar.analyticsInsights'),
            items: [
              { id: 'reporting', label: t('sidebar.reportsCenter'), icon: '📋', path: '/reporting' },
            ]
          },
          {
            title: t('sidebar.dataOperations'),
            items: [
              { id: 'integration', label: t('sidebar.dataIntegration'), icon: '🔄', path: '/data-integration' },
              { id: 'governance', label: t('sidebar.dataGovernance'), icon: '🛡️', path: '/governance' },
            ]
          },
          {
            title: t('sidebar.taxOperations'),
            items: [
              { id: 'admin-workspace', label: t('sidebar.reviewTaxData'), icon: '👁️', path: '/admin' },
              { id: 'total-taxes', label: t('sidebar.revenueAnalytics'), icon: '💼', path: '/total-taxes' },
              { id: 'late-declaration', label: t('sidebar.lateDeclarations'), icon: '⏰', path: '/late-declaration' },
              { id: 'compliance', label: t('sidebar.complianceMonitoring'), icon: '✓', path: '/compliance-rate' },
            ]
          }
        ];

      case 'MANAGER':
        return [
          ...baseGroups,
          {
            title: t('sidebar.taxOperations'),
            items: [
              { id: 'tax-operations', label: t('sidebar.taxOperationsHub'), icon: '📝', path: '/tax-operations' },
              { id: 'total-taxes', label: t('sidebar.revenueOverview'), icon: '💼', path: '/total-taxes' },
              { id: 'late-declaration', label: t('sidebar.declarationMonitoring'), icon: '⏰', path: '/late-declaration' },
              { id: 'declarations', label: t('sidebar.declarationReview'), icon: '📄', path: '/declaration' },
              { id: 'compliance', label: t('sidebar.complianceStatus'), icon: '✓', path: '/compliance-rate' },
            ]
          },
          {
            title: t('sidebar.analyticsInsights'),
            items: [
              { id: 'kpi', label: t('sidebar.kpiManagement'), icon: '🎯', path: '/kpi-management' },
              { id: 'reporting', label: t('sidebar.reportsCenter'), icon: '📋', path: '/reporting' },
            ]
          },
          {
            title: t('sidebar.account'),
            items: [
              { id: 'profile', label: t('sidebar.myProfile'), icon: '👤', path: '/profile' },
            ]
          }
        ];

      case 'ANALYST':
        return [
          ...baseGroups,
          {
            title: t('sidebar.dataAnalytics'),
            items: [
              { id: 'analytics', label: t('sidebar.predictiveAnalytics'), icon: '📈', path: '/analytics' },
              { id: 'tax-operations', label: t('sidebar.publishTaxpayers'), icon: '📢', path: '/tax-operations' },
              { id: 'reporting', label: t('sidebar.reportsCenter'), icon: '📋', path: '/reporting' },
            ]
          },
          {
            title: t('sidebar.complianceMonitoring'),
            items: [
              { id: 'compliance', label: t('sidebar.complianceAnalysis'), icon: '✓', path: '/compliance-rate' },
              { id: 'late-declaration', label: t('sidebar.lateDeclarationAnalysis'), icon: '⏰', path: '/late-declaration' },
              { id: 'declarations', label: t('sidebar.declarationPatterns'), icon: '📄', path: '/declaration' },
            ]
          },
          {
            title: t('sidebar.dataOperations'),
            items: [
              { id: 'integration', label: t('sidebar.dataSources'), icon: '🔄', path: '/data-integration' },
              { id: 'governance', label: t('sidebar.dataQuality'), icon: '🛡️', path: '/governance' },
            ]
          },
          {
            title: t('sidebar.account'),
            items: [
              { id: 'profile', label: t('sidebar.myProfile'), icon: '👤', path: '/profile' },
            ]
          }
        ];

      case 'VIEWER':
      default:
        return [
          ...baseGroups,
          {
            title: t('sidebar.reportsMonitoring'),
            items: [
              { id: 'reporting', label: t('sidebar.viewReports'), icon: '📋', path: '/reporting' },
              { id: 'compliance', label: t('sidebar.complianceOverview'), icon: '✓', path: '/compliance-rate' },
            ]
          },
          {
            title: t('sidebar.revenueInsights'),
            items: [
              { id: 'total-taxes', label: t('sidebar.revenueSummary'), icon: '💼', path: '/total-taxes' },
            ]
          },
          {
            title: t('sidebar.account'),
            items: [
              { id: 'profile', label: t('sidebar.myProfile'), icon: '👤', path: '/profile' },
            ]
          }
        ];
    }
  };

  const navGroups = getNavGroups();

  const handleNavigation = (path) => {
    navigate(path);
    if (closeSidebar) closeSidebar();
  };

  const isActive = (path) => location.pathname === path;

  return (
    <div className={`sidebar ${isOpen ? 'open' : ''}`}>
      <div className="sidebar-main">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <img src="/rra-logo.jpg" alt="RRA Logo" className="sidebar-logo-img" style={{ height: '50px', objectFit: 'contain', borderRadius: '4px', background: 'white' }} />
            <span className="sidebar-title">{t('sidebar.appTitle')}</span>
          </div>
          <div style={{
            background: user?.role === 'ADMINISTRATOR' ? '#dc2626' :
                       user?.role === 'MANAGER' ? '#ea580c' :
                       user?.role === 'ANALYST' ? '#059669' : '#3b82f6',
            color: 'white',
            padding: '4px 12px',
            borderRadius: '20px',
            fontSize: '11px',
            fontWeight: '600',
            textTransform: 'uppercase',
            letterSpacing: '1px',
            marginTop: '12px',
            display: 'inline-block'
          }}>
            {t(`roles.${user?.role || 'VIEWER'}`)}
          </div>
        </div>

        <nav className="sidebar-nav">
          {navGroups.map((group, idx) => (
            <div key={idx} className="sidebar-section">
              <div className="sidebar-section-header">
                {group.title}
              </div>
              {group.items.map(item => (
                <button
                  key={item.id}
                  className={`sidebar-nav-item ${isActive(item.path) ? 'active' : ''}`}
                  onClick={() => handleNavigation(item.path)}
                >
                  <span className="nav-icon">{item.icon}</span>
                  <span className="nav-label">{item.label}</span>
                </button>
              ))}
            </div>
          ))}
        </nav>
      </div>

      <div className="sidebar-footer">
        <div className="sidebar-footer-content">
          <div className="user-info">
            <div className="user-avatar-small">
              {user?.email?.charAt(0).toUpperCase() || 'U'}
            </div>
            <div className="user-details-small">
              <div className="user-name">{user?.email || 'User'}</div>
              <div className="user-role">{t(`roles.${user?.role || 'VIEWER'}`)}</div>
            </div>
          </div>

          <button onClick={handleLogout} className="sidebar-logout-button">
            <span className="nav-icon">🚪</span>
            <span className="nav-label">{t('sidebar.logout')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
