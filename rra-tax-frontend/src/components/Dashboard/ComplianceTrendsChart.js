import React, { useEffect, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { dashboardAPI, declarationsAPI } from '../../services/api';
import { buildComplianceTrendsFromSummary } from '../../utils/chartDataHelpers';

const loadComplianceTrends = async (months) => {
  try {
    const response = await declarationsAPI.getComplianceTrends(months);
    if (response?.success && Array.isArray(response.data) && response.data.length > 0) {
      return response.data;
    }
  } catch (declarationsError) {
    console.warn('Declarations compliance trends failed, trying dashboard API', declarationsError);
  }

  try {
    const response = await dashboardAPI.getComplianceTrends(months);
    if (response?.success && Array.isArray(response.data) && response.data.length > 0) {
      return response.data;
    }
  } catch (dashboardError) {
    console.warn('Dashboard compliance trends failed, using summary fallback', dashboardError);
  }

  return buildComplianceTrendsFromSummary(months, async (filters) => {
    const response = await declarationsAPI.getSummary(filters);
    return response?.success ? response : { data: {} };
  });
};

const ComplianceTrendsChart = ({ months = 12, refreshKey = 0, chartHeight = 360 }) => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setError(null);
        const trends = await loadComplianceTrends(months);
        setData(trends || []);
      } catch (err) {
        setError(err.message || 'Failed to load compliance trends');
        setData([]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [months, refreshKey]);

  return (
    <div className="dashboard-chart-card">
      <h3>Compliance Trends</h3>
      <p className="dashboard-chart-card__subtitle">Historical timely vs late declarations and compliance rate</p>
      {loading && <div className="dashboard-chart-card__empty">Loading compliance trends...</div>}
      {error && <div className="dashboard-chart-card__error">{error}</div>}
      {!loading && !error && data.length === 0 && (
        <div className="dashboard-chart-card__empty">No declaration history available for this period.</div>
      )}
      {!loading && !error && data.length > 0 && (
        <ResponsiveContainer width="100%" height={chartHeight}>
          <LineChart data={data} margin={{ top: 8, right: 20, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
            <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 12 }} />
            <YAxis yAxisId="left" tick={{ fill: '#64748b', fontSize: 12 }} />
            <YAxis yAxisId="right" orientation="right" domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 12 }} />
            <Tooltip />
            <Legend />
            <Line yAxisId="left" type="monotone" dataKey="timelyDeclarations" name="Timely" stroke="#10b981" strokeWidth={2} dot={false} />
            <Line yAxisId="left" type="monotone" dataKey="lateDeclarations" name="Late" stroke="#ef4444" strokeWidth={2} dot={false} />
            <Line yAxisId="right" type="monotone" dataKey="complianceRate" name="Compliance %" stroke="#1e40af" strokeWidth={2} dot={{ r: 3 }} />
          </LineChart>
        </ResponsiveContainer>
      )}
    </div>
  );
};

export default ComplianceTrendsChart;
