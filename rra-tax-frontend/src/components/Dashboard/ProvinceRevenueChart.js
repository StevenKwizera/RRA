import React, { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { dashboardAPI, declarationsAPI, taxesAPI } from '../../services/api';
import { buildProvinceCollectionsFromTaxData } from '../../utils/chartDataHelpers';

const fetchAllCollections = async () => {
  const pageSize = 500;
  let page = 0;
  let totalPages = 1;
  const all = [];

  while (page < totalPages) {
    const res = await taxesAPI.getAll({ page, size: pageSize });
    const collections = res?.data?.collections || res?.collections || [];
    all.push(...collections);
    totalPages = res?.data?.totalPages ?? res?.totalPages ?? 1;
    page += 1;
  }

  return all;
};

const loadProvinceCollections = async (period) => {
  try {
    const response = await declarationsAPI.getProvinceCollections(period);
    if (response?.success && Array.isArray(response.data) && response.data.length > 0) {
      return response.data.map((item) => ({
        province: item.province,
        amount: Number(item.amount || 0),
        amountDisplay: item.amountDisplay,
      }));
    }
  } catch (declarationsError) {
    console.warn('Declarations province collections failed, trying dashboard API', declarationsError);
  }

  try {
    const response = await dashboardAPI.getProvinceCollections(period);
    if (response?.success && Array.isArray(response.data) && response.data.length > 0) {
      return response.data.map((item) => ({
        province: item.province,
        amount: Number(item.amount || 0),
        amountDisplay: item.amountDisplay,
      }));
    }
  } catch (dashboardError) {
    console.warn('Dashboard province collections failed, using tax data fallback', dashboardError);
  }

  const collections = await fetchAllCollections();
  return buildProvinceCollectionsFromTaxData(collections, period);
};

const ProvinceRevenueChart = ({ period = 'month', refreshKey = 0 }) => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setError(null);
        const rows = await loadProvinceCollections(period);
        setData(rows);
      } catch (err) {
        setError(err.message || 'Failed to load province collections');
        setData([]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [period, refreshKey]);

  return (
    <div className="dashboard-chart-card">
      <h3>Tax Collections by Province</h3>
      <p className="dashboard-chart-card__subtitle">Highest to lowest payment totals for the selected period</p>
      {loading && <div className="dashboard-chart-card__empty">Loading province data...</div>}
      {error && <div className="dashboard-chart-card__error">{error}</div>}
      {!loading && !error && data.length === 0 && (
        <div className="dashboard-chart-card__empty">No collection data available for this period.</div>
      )}
      {!loading && !error && data.length > 0 && (
        <ResponsiveContainer width="100%" height={320}>
          <BarChart data={data} layout="vertical" margin={{ top: 8, right: 24, left: 8, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e5e7eb" />
            <XAxis type="number" tick={{ fill: '#64748b', fontSize: 12 }} />
            <YAxis type="category" dataKey="province" width={90} tick={{ fill: '#334155', fontSize: 12 }} />
            <Tooltip formatter={(value) => [`RWF ${Number(value).toLocaleString()}`, 'Collected']} />
            <Bar dataKey="amount" fill="#1e40af" radius={[0, 6, 6, 0]} />
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
};

export default ProvinceRevenueChart;
