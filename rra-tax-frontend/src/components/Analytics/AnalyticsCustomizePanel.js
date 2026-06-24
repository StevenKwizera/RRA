import React from 'react';
import { DEFAULT_ANALYTICS_PREFS } from '../../utils/analyticsPreferences';

const PROVINCES = ['', 'Kigali', 'Northern', 'Southern', 'Eastern', 'Western'];

const Toggle = ({ label, checked, onChange }) => (
  <label className="analytics-customize__toggle">
    <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    <span>{label}</span>
  </label>
);

const AnalyticsCustomizePanel = ({ prefs, onChange, onReset, onRefresh, refreshing }) => {
  const update = (key, value) => onChange({ ...prefs, [key]: value });

  return (
    <div className="analytics-customize">
      <div className="analytics-customize__header">
        <div>
          <h3>Customize this view</h3>
          <p>Choose what to show and how charts are laid out. Your choices are saved for next visit.</p>
        </div>
        <div className="analytics-customize__actions">
          <button type="button" className="action-btn edit" onClick={onRefresh} disabled={refreshing}>
            {refreshing ? 'Refreshing...' : 'Refresh data'}
          </button>
          <button type="button" className="action-btn history" onClick={onReset}>
            Reset defaults
          </button>
        </div>
      </div>

      <div className="analytics-customize__grid">
        <div className="analytics-customize__field">
          <label>Fiscal year</label>
          <input
            type="number"
            min="2020"
            max="2035"
            value={prefs.fiscalYear}
            onChange={(e) => update('fiscalYear', Number(e.target.value) || DEFAULT_ANALYTICS_PREFS.fiscalYear)}
          />
        </div>
        <div className="analytics-customize__field">
          <label>Trend period (months)</label>
          <select value={prefs.trendMonths} onChange={(e) => update('trendMonths', Number(e.target.value))}>
            <option value={6}>Last 6 months</option>
            <option value={12}>Last 12 months</option>
            <option value={18}>Last 18 months</option>
            <option value={24}>Last 24 months</option>
          </select>
        </div>
        <div className="analytics-customize__field">
          <label>Province filter</label>
          <select value={prefs.provinceFilter} onChange={(e) => update('provinceFilter', e.target.value)}>
            <option value="">All provinces</option>
            {PROVINCES.filter(Boolean).map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>
        <div className="analytics-customize__field">
          <label>Chart layout</label>
          <select value={prefs.chartLayout} onChange={(e) => update('chartLayout', e.target.value)}>
            <option value="stacked">Stacked (full width)</option>
            <option value="sideBySide">Side by side</option>
          </select>
        </div>
        <div className="analytics-customize__field">
          <label>List rows shown</label>
          <select value={prefs.listDisplay} onChange={(e) => update('listDisplay', e.target.value)}>
            <option value="all">Show all</option>
            <option value="5">Top 5</option>
            <option value="10">Top 10</option>
          </select>
        </div>
      </div>

      <div className="analytics-customize__toggles">
        <span className="analytics-customize__toggles-label">Visible sections</span>
        <Toggle label="Summary cards" checked={prefs.showSummaryStats} onChange={(v) => update('showSummaryStats', v)} />
        <Toggle label="Province compliance chart" checked={prefs.showProvinceChart} onChange={(v) => update('showProvinceChart', v)} />
        <Toggle label="Compliance trends chart" checked={prefs.showTrendsChart} onChange={(v) => update('showTrendsChart', v)} />
        <Toggle label="Revenue breakdowns" checked={prefs.showOverviewPanels} onChange={(v) => update('showOverviewPanels', v)} />
        <Toggle label="Forecasting models" checked={prefs.showForecasting} onChange={(v) => update('showForecasting', v)} />
        <Toggle label="Anomaly detection" checked={prefs.showAnomalies} onChange={(v) => update('showAnomalies', v)} />
      </div>
    </div>
  );
};

export default AnalyticsCustomizePanel;
