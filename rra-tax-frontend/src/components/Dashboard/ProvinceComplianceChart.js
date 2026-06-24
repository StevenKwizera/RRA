import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { declarationsAPI } from '../../services/api';
import {
  complianceBarColor,
  normalizeProvinceBreakdown,
} from '../../utils/chartDataHelpers';

const ProvinceComplianceChart = ({
  fiscalYear = new Date().getFullYear(),
  provinceFilter = '',
  provinceBreakdown: externalBreakdown,
  refreshKey = 0,
  chartHeight = 360,
  title = 'Compliance Rate by Province',
  subtitle = 'Compare provincial timely filing performance (target: 85%)',
}) => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const chartData = useMemo(() => normalizeProvinceBreakdown(data), [data]);

  useEffect(() => {
    const load = async () => {
      try {
        setError(null);

        if (Array.isArray(externalBreakdown) && externalBreakdown.length > 0) {
          setData(externalBreakdown);
          setLoading(false);
          return;
        }

        setLoading(true);
        const summaryFilters = { fiscalYear };
        if (provinceFilter) summaryFilters.province = provinceFilter;
        const response = await declarationsAPI.getSummary(summaryFilters);
        let breakdown = response?.success && Array.isArray(response.data?.provinceBreakdown)
          ? response.data.provinceBreakdown
          : [];
        if (provinceFilter) {
          breakdown = breakdown.filter(
            (row) => String(row.province || '').toLowerCase() === provinceFilter.toLowerCase()
          );
        }
        setData(breakdown);
      } catch (err) {
        setError(err.message || 'Failed to load province compliance');
        setData([]);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [fiscalYear, provinceFilter, refreshKey, externalBreakdown?.length]);

  return (
    <div className="dashboard-chart-card">
      <h3>{title}</h3>
      <p className="dashboard-chart-card__subtitle">{subtitle}</p>
      {loading && <div className="dashboard-chart-card__empty">Loading province compliance...</div>}
      {error && <div className="dashboard-chart-card__error">{error}</div>}
      {!loading && !error && chartData.length === 0 && (
        <div className="dashboard-chart-card__empty">No provincial compliance data for this period.</div>
      )}
      {!loading && !error && chartData.length > 0 && (
        <ResponsiveContainer width="100%" height={chartHeight}>
          <BarChart data={chartData} layout="vertical" margin={{ top: 8, right: 28, left: 8, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e5e7eb" />
            <XAxis type="number" domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 12 }} unit="%" />
            <YAxis
              type="category"
              dataKey="province"
              width={100}
              tick={{ fill: '#334155', fontSize: 12 }}
            />
            <Tooltip
              formatter={(value, name) => {
                if (name === 'complianceRate') return [`${Number(value).toFixed(1)}%`, 'Compliance'];
                return [value, name];
              }}
              labelFormatter={(label, payload) => {
                const row = payload?.[0]?.payload;
                if (!row) return label;
                return `${label} — ${row.status} (Timely ${row.timelyDeclarations} / ${row.totalDeclarations})`;
              }}
            />
            <ReferenceLine x={85} stroke="#1e40af" strokeDasharray="4 4" label={{ value: '85% target', position: 'top', fill: '#1e40af', fontSize: 11 }} />
            <Bar dataKey="complianceRate" name="Compliance %" radius={[0, 6, 6, 0]}>
              {chartData.map((entry) => (
                <Cell key={entry.province} fill={complianceBarColor(entry.complianceRate)} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
};

export default ProvinceComplianceChart;
