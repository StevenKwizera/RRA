import React, { useState, useEffect } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { dashboardAPI } from '../../services/api';
import { formatRwf, formatRwfAxis, parseAmount } from '../../utils/chartDataHelpers';

const RevenueChart = ({ period = 'month', refreshKey = 0 }) => {
  const [chartData, setChartData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchRevenueChartData = async () => {
      try {
        setLoading(true);
        setError(null);

        const response = await dashboardAPI.getRevenueChart(12);
        if (response.success && Array.isArray(response.data)) {
          const transformedData = response.data.map((item) => ({
            month: item.month,
            revenue: parseAmount(item.revenue),
            target: parseAmount(item.target),
            previous: parseAmount(item.previous),
          }));
          setChartData(transformedData);
        } else {
          setChartData([]);
        }
      } catch (err) {
        console.error('Error fetching revenue chart data:', err);
        setError('Failed to load revenue chart data');
        setChartData([]);
      } finally {
        setLoading(false);
      }
    };

    fetchRevenueChartData();
  }, [period, refreshKey]);

  const tooltipFormatter = (value, name) => [formatRwf(value), name];

  return (
    <div className="dashboard-chart-card" style={{ minHeight: 400 }}>
      <h3>Revenue Trends (Current vs Target)</h3>
      <p className="dashboard-chart-card__subtitle">Monthly tax collections in Rwandan Francs (RWF)</p>
      {loading && <div className="dashboard-chart-card__empty">Loading revenue trends...</div>}
      {error && <div className="dashboard-chart-card__error">{error}</div>}
      {!loading && !error && chartData.length === 0 && (
        <div className="dashboard-chart-card__empty">No revenue data available from the database.</div>
      )}
      {!loading && !error && chartData.length > 0 && (
        <ResponsiveContainer width="100%" height={340}>
          <AreaChart
            data={chartData}
            margin={{ top: 10, right: 24, left: 8, bottom: 0 }}
          >
            <defs>
              <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#1e40af" stopOpacity={0.8} />
                <stop offset="95%" stopColor="#1e40af" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="colorTarget" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.8} />
                <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
            <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#64748b', fontSize: 11 }}
              tickFormatter={formatRwfAxis}
              width={72}
            />
            <Tooltip
              formatter={tooltipFormatter}
              labelStyle={{ color: '#1e40af', fontWeight: 600 }}
              contentStyle={{
                backgroundColor: '#fff',
                borderRadius: '8px',
                border: '1px solid #e2e8f0',
                boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
              }}
            />
            <Legend wrapperStyle={{ paddingTop: '12px' }} />
            <Area
              type="monotone"
              dataKey="revenue"
              stroke="#1e40af"
              fillOpacity={1}
              fill="url(#colorRevenue)"
              name="Actual collections"
              strokeWidth={2}
            />
            <Area
              type="monotone"
              dataKey="target"
              stroke="#10b981"
              fillOpacity={1}
              fill="url(#colorTarget)"
              name="Collection target"
              strokeWidth={2}
            />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </div>
  );
};

export default RevenueChart;
