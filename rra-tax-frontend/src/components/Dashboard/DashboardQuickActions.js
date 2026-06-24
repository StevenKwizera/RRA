import React from 'react';
import { useNavigate } from 'react-router-dom';

const ACTION_SETS = {
  ADMINISTRATOR: [
    { icon: '📝', label: 'Review Tax Records', path: '/admin' },
    { icon: '✓', label: 'Compliance', path: '/compliance-rate' },
    { icon: '🔍', label: 'Audit Cases', path: '/in-audit' },
    { icon: '📋', label: 'Reports Center', path: '/reporting' },
    { icon: '👥', label: 'User Management', path: '/user-management' },
  ],
  MANAGER: [
    { icon: '📝', label: 'Tax Operations', path: '/tax-operations' },
    { icon: '🎯', label: 'Tax KPIs', path: '/kpi-management' },
    { icon: '📄', label: 'Declarations', path: '/declaration' },
    { icon: '✓', label: 'Compliance', path: '/compliance-rate' },
    { icon: '💼', label: 'Revenue Overview', path: '/total-taxes' },
    { icon: '📋', label: 'Reports Center', path: '/reporting' },
    { icon: '💬', label: 'Messages', path: '/messages' },
  ],
  ANALYST: [
    { icon: '📈', label: 'Predictive Analytics', path: '/analytics' },
    { icon: '📢', label: 'Publish Taxpayers', path: '/tax-operations' },
    { icon: '✓', label: 'Compliance', path: '/compliance-rate' },
    { icon: '⏰', label: 'Late Filings', path: '/late-declaration' },
    { icon: '📋', label: 'Reports Center', path: '/reporting' },
    { icon: '🔄', label: 'Data Sources', path: '/data-integration' },
  ],
  VIEWER: [
    { icon: '💼', label: 'Revenue Summary', path: '/total-taxes' },
    { icon: '✓', label: 'Compliance', path: '/compliance-rate' },
    { icon: '📋', label: 'Reports', path: '/reporting' },
  ],
};

const DashboardQuickActions = ({ role }) => {
  const navigate = useNavigate();
  const actions = ACTION_SETS[role] || ACTION_SETS.VIEWER;

  return (
    <div className="dashboard-quick-actions">
      <h3>Quick Actions</h3>
      <div className="dashboard-quick-actions__grid">
        {actions.map((action) => (
          <button
            key={action.path}
            type="button"
            className="dashboard-quick-actions__card"
            onClick={() => navigate(action.path)}
          >
            <span className="dashboard-quick-actions__icon">{action.icon}</span>
            <span className="dashboard-quick-actions__label">{action.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

export default DashboardQuickActions;
