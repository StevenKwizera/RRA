import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import MainLayout from '../components/Layout/MainLayout';
import MainStats from '../components/Dashboard/MainStats';
import ComplianceMetrics from '../components/Dashboard/ComplianceMetrics';
import RevenueChart from '../components/Dashboard/RevenueChart';
import ManagerKpiPanel from '../components/Dashboard/ManagerKpiPanel';
import DashboardQuickActions from '../components/Dashboard/DashboardQuickActions';
import TaxpayerLookupPanel from '../components/Dashboard/TaxpayerLookupPanel';
import PublishedTaxpayers from '../components/Dashboard/PublishedTaxpayers';
import { dashboardAPI, messagesAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

const Dashboard = () => {
  const { user, loading: authLoading } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [dateRange, setDateRange] = useState('overall');
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [recalculating, setRecalculating] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [messageSummary, setMessageSummary] = useState({
    unreadCount: 0,
    latestMessage: null,
  });
  const [recentMessages, setRecentMessages] = useState([]);

  const handleInvestigateAlert = () => {
    navigate('/late-declaration');
  };

  const handleViewAllAlerts = () => {
    navigate('/late-declaration');
  };

  const loadMessageSummary = async () => {
    try {
      const inboxResponse = await messagesAPI.getInbox();
      const inbox = inboxResponse?.data || [];
      const unread = inbox.filter((message) => !message.isRead).length;
      setMessageSummary({
        unreadCount: unread,
        latestMessage: inbox[0] || null,
      });
      setRecentMessages(inbox.slice(0, 4));
    } catch (err) {
      setMessageSummary({ unreadCount: 0, latestMessage: null });
      setRecentMessages([]);
    }
  };

  const handleRecalculateTotals = async () => {
    try {
      setRecalculating(true);
      const response = await dashboardAPI.recalculateTotals();
      if (!response.success) {
        alert(response.message || t('common.generatedSuccessfully'));
        return;
      }
      await fetchDashboardStats();
      setRefreshKey((v) => v + 1);
      alert(t('common.generatedSuccessfully'));
    } catch (err) {
      alert(err.message || t('common.generatedSuccessfully'));
    } finally {
      setRecalculating(false);
    }
  };

  useEffect(() => {
    if (authLoading || !user) {
      return;
    }

    fetchDashboardStats();
    loadMessageSummary();
    const intervalId = window.setInterval(loadMessageSummary, 30000);
    return () => window.clearInterval(intervalId);
  }, [authLoading, user?.id, dateRange]);

  // Role-based dashboard configuration
  const getDashboardConfig = (userRole) => {
    const title = t(`dashboard.roleTitles.${userRole || 'VIEWER'}.title`);
    const subtitle = t(`dashboard.roleTitles.${userRole || 'VIEWER'}.subtitle`);

    switch (userRole) {
      case 'ADMINISTRATOR':
        return {
          title,
          subtitle,
          showAlerts: true,
          showCompliance: false,
          showRevenue: true,
          showTaxpayerLookup: true,
          allowedDateRanges: ['overall', 'today', 'thisweek', 'thismonth', 'thisquarter', 'yeartodate'],
        };

      case 'MANAGER':
        return {
          title,
          subtitle,
          showAlerts: true,
          showCompliance: false,
          showRevenue: true,
          showKpiPanel: true,
          showTaxpayerLookup: true,
          allowedDateRanges: ['overall', 'thisweek', 'thismonth', 'thisquarter'],
        };

      case 'ANALYST':
        return {
          title,
          subtitle,
          showAlerts: false,
          showCompliance: false,
          showRevenue: false,
          showTaxpayerLookup: false,
          allowedDateRanges: ['overall', 'today', 'thisweek', 'thismonth', 'thisquarter'],
        };

      case 'VIEWER':
      default:
        return {
          title,
          subtitle,
          showAlerts: false,
          showCompliance: true,
          showRevenue: true,
          showTaxpayerLookup: false,
          allowedDateRanges: ['overall', 'thismonth', 'thisquarter'],
        };
    }
  };

  const dashboardConfig = getDashboardConfig(user?.role);

  const fetchDashboardStats = async () => {
    try {
      setLoading(true);
      setError(null);
      const periodMap = {
        overall: 'overall',
        today: 'today',
        thisweek: 'week',
        thismonth: 'month',
        thisquarter: 'quarter',
        yeartodate: 'year'
      };
      const period = periodMap[dateRange] || 'month';
      const response = await dashboardAPI.getStats(period);
      if (response.success) {
        setStats(response.data);
      }
    } catch (err) {
      console.error('Error fetching dashboard stats:', err);
      setError('Failed to load dashboard data');
      setStats(null); // Clear stats on error
      // No fallback - we want to show error to user

    } finally {
      setLoading(false);
    }
  };

  const rangeLabelMap = {
    overall: t('dashboard.rangeLabels.overall'),
    today: t('dashboard.rangeLabels.today'),
    thisweek: t('dashboard.rangeLabels.thisweek'),
    thismonth: t('dashboard.rangeLabels.thismonth'),
    thisquarter: t('dashboard.rangeLabels.thisquarter'),
    yeartodate: t('dashboard.rangeLabels.yeartodate')
  };

  const selectedPeriod = {
    overall: 'overall',
    today: 'today',
    thisweek: 'week',
    thismonth: 'month',
    thisquarter: 'quarter',
    yeartodate: 'year'
  }[dateRange] || 'month';

  return (
    <MainLayout>
      {/* Role-based Welcome Message */}
      {user && (
        <div style={{
          background: user.role === 'ADMINISTRATOR' ? 'linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%)' :
                   user.role === 'MANAGER' ? 'linear-gradient(135deg, #fff7ed 0%, #fed7aa 100%)' :
                   user.role === 'ANALYST' ? 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)' :
                   'linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%)',
          border: `1px solid ${
            user.role === 'ADMINISTRATOR' ? '#dc2626' :
            user.role === 'MANAGER' ? '#ea580c' :
            user.role === 'ANALYST' ? '#059669' : '#0ea5e9'
          }`,
          borderRadius: '12px',
          padding: '16px 20px',
          marginBottom: '24px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          position: 'relative'
        }}>
          {/* Role badge */}
          <div style={{
            position: 'absolute',
            top: '-8px',
            right: '20px',
            background: user.role === 'ADMINISTRATOR' ? '#dc2626' :
                       user.role === 'MANAGER' ? '#ea580c' :
                       user.role === 'ANALYST' ? '#059669' : '#3b82f6',
            color: 'white',
            padding: '4px 12px',
            borderRadius: '12px',
            fontSize: '10px',
            fontWeight: '700',
            textTransform: 'uppercase',
            letterSpacing: '1px',
            boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
          }}>
            {user.role} Dashboard
          </div>

          <div style={{
            background: user.role === 'ADMINISTRATOR' ? '#dc2626' :
                       user.role === 'MANAGER' ? '#ea580c' :
                       user.role === 'ANALYST' ? '#059669' : '#0ea5e9',
            color: 'white',
            padding: '8px',
            borderRadius: '8px',
            fontSize: '18px'
          }}>
            {user.role === 'ADMINISTRATOR' ? '👑' :
             user.role === 'MANAGER' ? '👔' :
             user.role === 'ANALYST' ? '📊' : '👁️'}
          </div>
          <div>
            <h3 style={{ margin: '0 0 4px 0', color: '#0c4a6e' }}>
              {t('dashboard.welcomeBack')}, {user.name || user.email}!
            </h3>
            <p style={{ margin: 0, color: '#64748b', fontSize: '14px' }}>
              {user.role === 'ADMINISTRATOR' && 'You have full system access and management capabilities.'}
              {user.role === 'MANAGER' && 'Monitor team performance and operational metrics.'}
              {user.role === 'ANALYST' && 'Analyze data trends and generate comprehensive reports.'}
              {user.role === 'VIEWER' && 'View key metrics and access summary reports.'}
            </p>
          </div>
        </div>
      )}

      {user && <DashboardQuickActions role={user.role} />}

      {user && (
        <div style={{
          background: 'linear-gradient(135deg, #eff6ff 0%, #f8fafc 100%)',
          border: '1px solid #bfdbfe',
          borderRadius: '16px',
          padding: '18px 20px',
          marginBottom: '24px',
          boxShadow: '0 2px 10px rgba(59, 130, 246, 0.08)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '16px',
          flexWrap: 'wrap',
        }}>
          <div>
            <div style={{ fontSize: '14px', fontWeight: 700, color: '#1e3a8a' }}>Messages</div>
            <div style={{ fontSize: '13px', color: '#475569', marginTop: '4px' }}>
              {messageSummary.latestMessage
                ? `Latest from ${messageSummary.latestMessage.senderName}: ${messageSummary.latestMessage.subject}`
                : 'No messages yet.'}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span style={{
              padding: '8px 12px',
              borderRadius: '999px',
              background: '#dbeafe',
              color: '#1d4ed8',
              fontWeight: 700,
              fontSize: '13px',
            }}>
              {messageSummary.unreadCount} unread
            </span>
            <button
              type="button"
              className="export-btn excel"
              onClick={() => navigate('/messages')}
            >
              {t('sidebar.messages')}
            </button>
          </div>
        </div>
      )} 

      {user && (
        <div style={{
          background: 'white',
          border: '1px solid #e5e7eb',
          borderRadius: '16px',
          padding: '18px 20px',
          marginBottom: '24px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap', marginBottom: '16px' }}>
            <div>
              <div style={{ fontSize: '14px', fontWeight: 700, color: '#0f172a' }}>Recent Messages</div>
              <div style={{ fontSize: '13px', color: '#64748b', marginTop: '4px' }}>
                Incoming messages from other users appear here immediately.
              </div>
            </div>
            <button
              type="button"
              className="export-btn pdf"
              onClick={() => navigate('/messages')}
            >
              Open Inbox
            </button>
          </div>

          {recentMessages.length === 0 ? (
            <div style={{
              border: '1px dashed #cbd5e1',
              borderRadius: '14px',
              background: '#f8fafc',
              padding: '18px',
              color: '#64748b',
            }}>
              No messages yet. When someone sends you a message, it will show here and in the bell notification.
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '12px' }}>
              {recentMessages.map((message) => (
                <div
                  key={message.id}
                  style={{
                    border: `1px solid ${message.isRead ? '#e5e7eb' : '#93c5fd'}`,
                    background: message.isRead ? '#ffffff' : '#eff6ff',
                    borderRadius: '14px',
                    padding: '14px 16px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: '16px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ minWidth: '0', flex: '1 1 320px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px', flexWrap: 'wrap' }}>
                      <strong style={{ color: '#0f172a' }}>{message.subject}</strong>
                      <span style={{
                        padding: '4px 8px',
                        borderRadius: '999px',
                        fontSize: '11px',
                        fontWeight: 700,
                        background: message.isRead ? '#e2e8f0' : '#dbeafe',
                        color: message.isRead ? '#475569' : '#1d4ed8',
                      }}>
                        {message.isRead ? 'Read' : 'New'}
                      </span>
                    </div>
                    <div style={{ fontSize: '13px', color: '#475569', marginBottom: '6px' }}>
                      From {message.senderName} to you
                    </div>
                    <div style={{
                      fontSize: '13px',
                      color: '#334155',
                      lineHeight: 1.5,
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}>
                      {message.content}
                    </div>
                  </div>
                  <div style={{ minWidth: '140px', textAlign: 'right' }}>
                    <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '10px' }}>
                      {message.createdAt ? new Date(message.createdAt).toLocaleString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        hour: 'numeric',
                        minute: '2-digit',
                      }) : ''}
                    </div>
                    <button
                      type="button"
                      className="action-btn edit"
                      onClick={() => navigate('/messages')}
                    >
                      Reply
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Header Section */}
      <div className="dashboard-header">
        <div className="dashboard-title-section">
          <img src="/rra-logo.jpg" alt="RRA Logo" className="dashboard-logo" style={{ height: '60px', width: 'auto', objectFit: 'contain', background: 'white', padding: '2px', borderRadius: '8px', boxShadow: '0 2px 5px rgba(0,0,0,0.1)' }} />
          <div>
            <h1>{dashboardConfig.title}</h1>
            <p>{dashboardConfig.subtitle}</p>
          </div>
        </div>

        <div className="export-controls">
          {/* Data Slicer / Filter Controls */}
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            style={{ padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', marginRight: '10px', fontSize: '14px', background: 'white' }}
          >
            {dashboardConfig.allowedDateRanges.map(range => (
              <option key={range} value={range}>
                {rangeLabelMap[range] || range}
              </option>
            ))}
          </select>

          {user?.role === 'ADMINISTRATOR' && (
            <button
              className="export-btn excel"
              onClick={handleRecalculateTotals}
              disabled={recalculating}
            >
              <span>{recalculating ? 'Calculating...' : 'Recalculate Totals'}</span>
            </button>
          )}

          <button type="button" className="export-btn pdf" onClick={() => navigate('/reporting')}>
            Reports Center
          </button>
        </div>
      </div>

      {/* Main Statistics */}
      <div style={{ position: 'relative' }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>{t('dashboard.loading')}</div>
        ) : error ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#dc2626' }}>{error}</div>
        ) : (
          <MainStats totals={stats} />
        )}
      </div>

      {/* Charts & Metrics Grid */}
      <div className="dashboard-grid">
        {dashboardConfig.showRevenue && (
          <div className="grid-full">
            <RevenueChart period={selectedPeriod} refreshKey={refreshKey} />
          </div>
        )}

        {dashboardConfig.showKpiPanel && (
          <div className="grid-full">
            <ManagerKpiPanel refreshKey={refreshKey} />
          </div>
        )}

        {dashboardConfig.showCompliance && (
          <div className="grid-full">
            <ComplianceMetrics period={selectedPeriod} refreshKey={refreshKey} />
          </div>
        )}
      </div>

      {dashboardConfig.showTaxpayerLookup && user && (
        <div className="grid-full" style={{ marginTop: 24 }}>
          <TaxpayerLookupPanel role={user.role} />
        </div>
      )}

      {dashboardConfig.showAlerts && (
        <div className="breakdown-grid">
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <h3>{t('dashboard.operationalAlerts')}</h3>
            <button style={{ background: 'none', border: 'none', color: '#3b82f6', cursor: 'pointer', fontWeight: '600' }} onClick={handleViewAllAlerts}>{t('dashboard.viewAll')}</button>
          </div>
          <div className="breakdown-item warning">
            <span className="label">High volume of late declarations detected in Northern Province</span>
            <button className="action-btn edit" onClick={handleInvestigateAlert}>{t('dashboard.investigate')}</button>
          </div>
          <div className="breakdown-item success">
            <span className="label">E-Tax System operational status: 100% uptime</span>
            <span className="value">Stable</span>
          </div>
        </div>
      )}

      {user?.role === 'MANAGER' && (
        <div className="grid-full">
          <PublishedTaxpayers
            canPublish
            title="Publish Taxpayer Names"
            subtitle="Review records entered by administrators, then publish taxpayer names for team visibility."
          />
        </div>
      )}

      {/* Footer */}
      <div className="dashboard-footer" style={{ marginTop: '40px', textAlign: 'center', color: '#9ca3af', fontSize: '14px' }}>
        <p>© 2024 Rwanda Revenue Authority. All rights reserved.</p>
      </div>
    </MainLayout>
  );
};

export default Dashboard;
