import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { dashboardAPI } from '../../services/api';

const ComplianceMetrics = ({ period = 'month', refreshKey = 0 }) => {
  const navigate = useNavigate();
  const [metricsData, setMetricsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchComplianceMetrics();
  }, [period, refreshKey]);

  const fetchComplianceMetrics = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await dashboardAPI.getComplianceMetrics(period);
      if (response.success && response.data) {
        // Transform API data to component format
        const apiData = response.data;
        const transformedItems = [
          {
            title: 'In Audit',
            value: apiData.inAudit?.toLocaleString() || '0',
            description: 'Active audit cases',
            path: '/in-audit',
          },
          {
            title: 'In Immicable',
            value: apiData.inImmiscible?.toLocaleString() || '0',
            description: 'Under dispute resolution',
            path: '/in-immiscible',
          },
          {
            title: 'Payment Delay',
            value: apiData.paymentDelay?.toLocaleString() || '0',
            description: 'Outstanding payments',
            path: '/payment-delay',
          }
        ];
        setMetricsData(transformedItems);
      } else {
        setMetricsData([
          { title: 'In Audit', value: '0', description: 'Active audit cases' },
          { title: 'In Immicable', value: '0', description: 'Under dispute resolution' },
          { title: 'Payment Delay', value: '0', description: 'Outstanding payments' }
        ]);
      }
    } catch (err) {
      console.error('Error fetching compliance metrics:', err);
      setError('Failed to load metrics data');
      setMetricsData([
        { title: 'In Audit', value: '0', description: 'Active audit cases' },
        { title: 'In Immicable', value: '0', description: 'Under dispute resolution' },
        { title: 'Payment Delay', value: '0', description: 'Outstanding payments' }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const statusItems = metricsData || [
    { title: 'In Audit', value: '0', description: 'Active audit cases', path: '/in-audit' },
    { title: 'In Immicable', value: '0', description: 'Under dispute resolution', path: '/in-immiscible' },
    { title: 'Payment Delay', value: '0', description: 'Outstanding payments', path: '/payment-delay' }
  ];

  return (
    <div className="compliance-metrics">
      <h3>Compliance Status</h3>
      {loading && (
        <div style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>
          Loading compliance metrics...
        </div>
      )}
      {error && (
        <div style={{
          background: '#fef2f2',
          color: '#dc2626',
          padding: '12px',
          borderRadius: '6px',
          border: '1px solid #fecaca',
          marginBottom: '16px',
          fontSize: '14px'
        }}>
          {error}
        </div>
      )}
      {!loading && (
        <div className="status-cards">
          {statusItems.map((item, index) => (
            <button
              key={index}
              type="button"
              className="status-card status-card--clickable"
              onClick={() => item.path && navigate(item.path)}
            >
              <h4>{item.title}</h4>
              <div className="status-number">{item.value}</div>
              <div className="status-description">{item.description}</div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default ComplianceMetrics;
