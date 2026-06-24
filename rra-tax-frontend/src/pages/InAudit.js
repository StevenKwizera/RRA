import React, { useEffect, useState } from 'react';
import MainLayout from '../components/Layout/MainLayout';
import OperationalPageContent from '../components/Common/OperationalPageContent';
import { dashboardAPI } from '../services/api';
import { useLanguage } from '../context/LanguageContext';

const InAudit = () => {
  const { t } = useLanguage();
  const [period, setPeriod] = useState('month');
  const [loading, setLoading] = useState(true);
  const [auditData, setAuditData] = useState(null);

  useEffect(() => {
    fetchAuditSummary();
  }, [period]);

  const fetchAuditSummary = async () => {
    try {
      setLoading(true);
      const response = await dashboardAPI.getAuditSummary(period);
      if (response.success) {
        setAuditData(response.data);
      } else {
        setAuditData(null);
      }
    } catch (error) {
      console.error('Error fetching audit summary:', error);
      setAuditData(null);
    } finally {
      setLoading(false);
    }
  };

  const exportData = [
    { Metric: 'Period', Value: period },
    { Metric: 'Start Date', Value: auditData?.startDate || '-' },
    { Metric: 'End Date', Value: auditData?.endDate || '-' },
    { Metric: 'Total Cases', Value: auditData?.totalCases ?? 0 },
    { Metric: 'In Progress', Value: auditData?.inProgress ?? 0 },
    { Metric: 'Pending Info', Value: auditData?.pendingInfo ?? 0 },
    { Metric: 'Review', Value: auditData?.review ?? 0 },
    { Metric: 'Scheduled', Value: auditData?.scheduled ?? 0 },
    { Metric: 'Closed', Value: auditData?.closed ?? 0 },
    { Metric: 'Appeal', Value: auditData?.appeal ?? 0 },
    { Metric: 'Average Duration (days)', Value: auditData?.averageDurationDays ?? 0 }
  ];

  return (
    <MainLayout>
      <div className="page-header">
        <h1>{t('inAudit.title')}</h1>
        <p>{t('inAudit.subtitle')}</p>
        <div style={{ marginTop: '12px', display: 'flex', gap: '10px', alignItems: 'center' }}>
          <label htmlFor="auditPeriod">Period:</label>
          <select
            id="auditPeriod"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            style={{ padding: '8px 10px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
          >
            <option value="today">Today</option>
            <option value="week">This Week</option>
            <option value="month">This Month</option>
            <option value="quarter">This Quarter</option>
            <option value="year">Year to Date</option>
          </select>
          <span style={{ color: '#64748b', fontSize: '13px' }}>
            {auditData?.startDate && auditData?.endDate ? `${auditData.startDate} to ${auditData.endDate}` : ''}
          </span>
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>Loading audit totals...</div>
      ) : (
        <OperationalPageContent id="export-content">
            <div className="stats-grid">
              <div className="stat-card primary">
                <h3>Total Audit Cases</h3>
                <div className="stat-value">{auditData?.totalCases ?? 0}</div>
              </div>
              <div className="stat-card">
                <h3>In Progress</h3>
                <div className="stat-value">{auditData?.inProgress ?? 0}</div>
              </div>
              <div className="stat-card">
                <h3>Average Duration</h3>
                <div className="stat-value">{auditData?.averageDurationDays ?? 0} days</div>
              </div>
            </div>

            <div className="audit-breakdown">
              <h3>Audit Status Breakdown</h3>
              <div className="breakdown-list">
                <div className="breakdown-item">
                  <span className="label">Scheduled</span>
                  <span className="value">{auditData?.scheduled ?? 0}</span>
                </div>
                <div className="breakdown-item">
                  <span className="label">Pending Info</span>
                  <span className="value">{auditData?.pendingInfo ?? 0}</span>
                </div>
                <div className="breakdown-item">
                  <span className="label">Review</span>
                  <span className="value">{auditData?.review ?? 0}</span>
                </div>
                <div className="breakdown-item">
                  <span className="label">Closed</span>
                  <span className="value">{auditData?.closed ?? 0}</span>
                </div>
                <div className="breakdown-item">
                  <span className="label">Appeal</span>
                  <span className="value">{auditData?.appeal ?? 0}</span>
                </div>
              </div>
            </div>
        </OperationalPageContent>
      )}

    </MainLayout>
  );
};

export default InAudit;
