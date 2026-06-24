import React, { useCallback, useEffect, useMemo, useState } from 'react';
import MainLayout from '../components/Layout/MainLayout';
import AnalyticsCustomizePanel from '../components/Analytics/AnalyticsCustomizePanel';
import ComplianceTrendsChart from '../components/Dashboard/ComplianceTrendsChart';
import ProvinceComplianceChart from '../components/Dashboard/ProvinceComplianceChart';
import { analyticsAPI } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import {
  DEFAULT_ANALYTICS_PREFS,
  applyListLimit,
  loadAnalyticsPrefs,
  saveAnalyticsPrefs,
} from '../utils/analyticsPreferences';

const Analytics = () => {
  const { t } = useLanguage();
  const [prefs, setPrefs] = useState(loadAnalyticsPrefs);
  const [analyticsData, setAnalyticsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const [anomalies, setAnomalies] = useState([
    { id: 1, metric: 'VAT Collection', detected: '29 Oct, 10:00 AM', deviation: '-15%', status: 'Investigating', severity: 'Critical' },
    { id: 2, metric: 'Customs Declarations', detected: '28 Oct, 14:30 PM', deviation: '+25%', status: 'Resolved', severity: 'Medium' },
  ]);

  const [forecasts] = useState([
    { id: 1, model: 'Q4 Revenue Projection', algorithm: 'ARIMA', accuracy: '94%', confidence: 'High' },
    { id: 2, model: 'Compliance Risk Scoring', algorithm: 'Random Forest', accuracy: '89%', confidence: 'Medium' },
    { id: 3, model: 'Late Filing Forecast', algorithm: 'Prophet', accuracy: '87%', confidence: 'Medium' },
  ]);

  const fetchAnalyticsData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await analyticsAPI.getOverview();
      if (response.success) {
        setAnalyticsData(response.data);
      } else {
        setError(t('analytics.loadError'));
      }
    } catch (err) {
      console.error('Analytics: Error fetching analytics data:', err);
      setError(t('analytics.loadError'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    fetchAnalyticsData();
  }, [fetchAnalyticsData, refreshKey]);

  useEffect(() => {
    saveAnalyticsPrefs(prefs);
  }, [prefs]);

  const handlePrefsChange = (next) => {
    const chartDataKeys = ['fiscalYear', 'trendMonths', 'provinceFilter'];
    const needsChartRefresh = chartDataKeys.some((key) => next[key] !== prefs[key]);
    setPrefs(next);
    if (needsChartRefresh) {
      setRefreshKey((k) => k + 1);
    }
  };

  const handleResetPrefs = () => {
    setPrefs({ ...DEFAULT_ANALYTICS_PREFS });
    setRefreshKey((k) => k + 1);
  };

  const handleRefresh = () => {
    setRefreshKey((k) => k + 1);
    fetchAnalyticsData();
  };

  const formatCurrency = (amount) => {
    const value = Number(amount) || 0;
    if (value >= 1_000_000_000) return `RWF ${(value / 1_000_000_000).toFixed(1)}B`;
    if (value >= 1_000_000) return `RWF ${(value / 1_000_000).toFixed(1)}M`;
    if (value >= 1_000) return `RWF ${(value / 1_000).toFixed(1)}K`;
    return `RWF ${value.toLocaleString()}`;
  };

  const formatPercentage = (value) => `${value >= 0 ? '+' : ''}${Number(value || 0).toFixed(1)}%`;

  const handleTrainModel = () => {
    window.alert(t('analytics.trainModelMsg'));
  };

  const handleRetrain = (modelName) => {
    window.alert(t('analytics.retrainMsg', { model: modelName }));
  };

  const handleInvestigate = (id) => {
    setAnomalies((rows) => rows.map((a) => (a.id === id ? { ...a, status: 'In Progress' } : a)));
  };

  const listLimit = prefs.listDisplay;

  const revenueByTaxType = useMemo(
    () => applyListLimit(analyticsData?.revenueByTaxType, listLimit),
    [analyticsData, listLimit]
  );
  const revenueByProvince = useMemo(
    () => applyListLimit(analyticsData?.revenueByProvince, listLimit),
    [analyticsData, listLimit]
  );
  const topTaxpayers = useMemo(
    () => applyListLimit(analyticsData?.topRevenueTaxpayers, listLimit),
    [analyticsData, listLimit]
  );
  const monthlyTrend = useMemo(
    () => applyListLimit(analyticsData?.monthlyRevenueTrend, listLimit),
    [analyticsData, listLimit]
  );

  const chartsLayoutClass = prefs.chartLayout === 'sideBySide'
    ? 'analytics-charts analytics-charts--split'
    : 'analytics-charts analytics-charts--stacked';

  const visibleSectionCount = [
    prefs.showSummaryStats,
    prefs.showProvinceChart,
    prefs.showTrendsChart,
    prefs.showOverviewPanels,
    prefs.showForecasting,
    prefs.showAnomalies,
  ].filter(Boolean).length;

  return (
    <MainLayout>
      <div className="analytics-page">
        <div className="page-header">
          <h1>{t('analytics.title')}</h1>
          <p>{t('analytics.subtitle')}</p>
        </div>

        <AnalyticsCustomizePanel
          prefs={prefs}
          onChange={handlePrefsChange}
          onReset={handleResetPrefs}
          onRefresh={handleRefresh}
          refreshing={loading}
        />

        {loading && (
          <div className="analytics-page__status">{t('analytics.loading')}</div>
        )}

        {error && (
          <div className="analytics-page__error">{error}</div>
        )}

        {!loading && !error && !analyticsData && (
          <div className="analytics-page__status">{t('analytics.noData')}</div>
        )}

        {!loading && analyticsData && (
          <>
            {prefs.showSummaryStats && (
              <section className="analytics-section">
                <h2 className="analytics-section__title">{t('analytics.sections.summary')}</h2>
                <div className="stats-grid">
                  <div className="stat-card primary">
                    <h3>{t('analytics.cards.totalRevenue')}</h3>
                    <div className="stat-value">{formatCurrency(analyticsData.totalRevenueCurrentYear)}</div>
                    <div className={`stat-change ${analyticsData.revenueGrowthRate >= 0 ? 'positive' : 'negative'}`}>
                      {formatPercentage(analyticsData.revenueGrowthRate)} {t('analytics.vsLastYear')}
                    </div>
                  </div>
                  <div className="stat-card success">
                    <h3>{t('analytics.cards.declarations')}</h3>
                    <div className="stat-value">{analyticsData.totalDeclarationsCurrentYear?.toLocaleString()}</div>
                    <div className={`stat-change ${analyticsData.declarationGrowthRate >= 0 ? 'positive' : 'negative'}`}>
                      {formatPercentage(analyticsData.declarationGrowthRate)} {t('analytics.vsLastYear')}
                    </div>
                  </div>
                  <div className="stat-card warning">
                    <h3>{t('analytics.cards.compliance')}</h3>
                    <div className="stat-value">{analyticsData.complianceRateCurrentYear?.toFixed(1)}%</div>
                    <div className={`stat-change ${analyticsData.complianceChangeRate >= 0 ? 'positive' : 'negative'}`}>
                      {analyticsData.complianceChangeRate?.toFixed(1)}% {t('analytics.change')}
                    </div>
                  </div>
                  <div className="stat-card danger">
                    <h3>{t('analytics.cards.lateDeclarations')}</h3>
                    <div className="stat-value">{analyticsData.lateDeclarationsCurrentYear}</div>
                    <div className={`stat-change ${analyticsData.lateDeclarationChangeRate >= 0 ? 'negative' : 'positive'}`}>
                      {analyticsData.lateDeclarationChangeRate >= 0 ? t('analytics.increase') : t('analytics.decrease')}
                    </div>
                  </div>
                </div>
              </section>
            )}

            {(prefs.showProvinceChart || prefs.showTrendsChart) && (
              <section className="analytics-section">
                <h2 className="analytics-section__title">{t('analytics.predictiveChartsTitle')}</h2>
                <p className="analytics-section__subtitle">{t('analytics.predictiveChartsSubtitle')}</p>
                <div className={chartsLayoutClass}>
                  {prefs.showProvinceChart && (
                    <div className={prefs.chartLayout === 'sideBySide' ? 'grid-half' : 'grid-full'}>
                      <ProvinceComplianceChart
                        fiscalYear={prefs.fiscalYear}
                        provinceFilter={prefs.provinceFilter}
                        refreshKey={refreshKey}
                        chartHeight={400}
                      />
                    </div>
                  )}
                  {prefs.showTrendsChart && (
                    <div className={prefs.chartLayout === 'sideBySide' ? 'grid-half' : 'grid-full'}>
                      <ComplianceTrendsChart
                        months={prefs.trendMonths}
                        refreshKey={refreshKey}
                        chartHeight={400}
                      />
                    </div>
                  )}
                </div>
              </section>
            )}

            {prefs.showOverviewPanels && (
              <section className="analytics-section">
                <h2 className="analytics-section__title">{t('analytics.sections.breakdowns')}</h2>
                <p className="analytics-section__subtitle">
                  {listLimit === 'all' ? t('analytics.showingAll') : t('analytics.showingTop', { count: listLimit })}
                </p>
                <div className="analytics-breakdown-grid">
                  <div className="analytics-panel">
                    <h3>{t('analytics.panels.revenueByTaxType')}</h3>
                    <div className="analytics-panel__list">
                      {revenueByTaxType.length === 0 ? (
                        <p className="analytics-panel__empty">{t('analytics.noRows')}</p>
                      ) : (
                        revenueByTaxType.map((item, index) => (
                          <div key={`${item.taxType}-${index}`} className="analytics-panel__row">
                            <span>{item.taxType}</span>
                            <strong>{formatCurrency(item.amount)}</strong>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="analytics-panel">
                    <h3>{t('analytics.panels.revenueByProvince')}</h3>
                    <div className="analytics-panel__list">
                      {revenueByProvince.length === 0 ? (
                        <p className="analytics-panel__empty">{t('analytics.noRows')}</p>
                      ) : (
                        revenueByProvince.map((item, index) => (
                          <div key={`${item.province}-${index}`} className="analytics-panel__row">
                            <span>{item.province}</span>
                            <strong>{formatCurrency(item.amount)}</strong>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="analytics-panel">
                    <h3>{t('analytics.panels.topTaxpayers')}</h3>
                    <div className="analytics-panel__list">
                      {topTaxpayers.length === 0 ? (
                        <p className="analytics-panel__empty">{t('analytics.noRows')}</p>
                      ) : (
                        topTaxpayers.map((taxpayer, index) => (
                          <div key={`${taxpayer.taxpayerId}-${index}`} className="analytics-panel__row">
                            <span>#{index + 1} {taxpayer.taxpayerId}</span>
                            <strong>{formatCurrency(taxpayer.totalRevenue)}</strong>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="analytics-panel">
                    <h3>{t('analytics.panels.monthlyRevenue')}</h3>
                    <div className="analytics-panel__list analytics-panel__list--scroll">
                      {monthlyTrend.length === 0 ? (
                        <p className="analytics-panel__empty">{t('analytics.noRows')}</p>
                      ) : (
                        monthlyTrend.map((month, index) => (
                          <div key={`${month.monthName}-${index}`} className="analytics-panel__row">
                            <span>{month.monthName} {prefs.fiscalYear}</span>
                            <strong>{formatCurrency(month.revenue)}</strong>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </section>
            )}

            {prefs.showForecasting && (
              <section className="analytics-section">
                <h2 className="analytics-section__title">{t('analytics.sections.forecasting')}</h2>
                <div className="users-table-container analytics-table-wrap">
                  <div className="analytics-section__toolbar">
                    <p>{t('analytics.forecastingNote')}</p>
                    <button type="button" className="action-btn edit" onClick={handleTrainModel}>
                      {t('analytics.trainModel')}
                    </button>
                  </div>
                  <table className="users-table">
                    <thead>
                      <tr>
                        <th>{t('analytics.table.model')}</th>
                        <th>{t('analytics.table.algorithm')}</th>
                        <th>{t('analytics.table.accuracy')}</th>
                        <th>{t('analytics.table.confidence')}</th>
                        <th>{t('analytics.table.actions')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {forecasts.map((f) => (
                        <tr key={f.id}>
                          <td style={{ fontWeight: 600 }}>{f.model}</td>
                          <td>{f.algorithm}</td>
                          <td>{f.accuracy}</td>
                          <td>
                            <span className={`status-badge ${f.confidence === 'High' ? 'active' : 'warning'}`}>
                              {f.confidence}
                            </span>
                          </td>
                          <td>
                            <button type="button" className="action-btn edit" onClick={() => handleRetrain(f.model)}>
                              {t('analytics.retrain')}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {prefs.showAnomalies && (
              <section className="analytics-section">
                <h2 className="analytics-section__title">{t('analytics.sections.anomalies')}</h2>
                <div className="users-table-container analytics-table-wrap">
                  <p className="analytics-section__subtitle">{t('analytics.anomaliesNote')}</p>
                  <table className="users-table">
                    <thead>
                      <tr>
                        <th>{t('analytics.table.metric')}</th>
                        <th>{t('analytics.table.detected')}</th>
                        <th>{t('analytics.table.deviation')}</th>
                        <th>{t('analytics.table.severity')}</th>
                        <th>{t('analytics.table.status')}</th>
                        <th>{t('analytics.table.actions')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {anomalies.map((ano) => (
                        <tr key={ano.id}>
                          <td style={{ fontWeight: 600 }}>{ano.metric}</td>
                          <td>{ano.detected}</td>
                          <td style={{ color: '#dc2626', fontWeight: 700 }}>{ano.deviation}</td>
                          <td>
                            <span className={`status-badge ${ano.severity === 'Critical' ? 'inactive' : 'warning'}`}>
                              {ano.severity}
                            </span>
                          </td>
                          <td>{ano.status}</td>
                          <td>
                            <button type="button" className="action-btn edit" onClick={() => handleInvestigate(ano.id)}>
                              {t('analytics.investigate')}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
          </>
        )}

        {visibleSectionCount === 0 && !loading && (
          <div className="analytics-page__status">{t('analytics.allHidden')}</div>
        )}
      </div>
    </MainLayout>
  );
};

export default Analytics;
