import React, { useEffect, useRef, useState } from 'react';
import MainLayout from '../components/Layout/MainLayout';
import RraOfficialReport from '../components/Reports/RraOfficialReport';
import { reportsAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { downloadReportExcel, downloadReportPdf } from '../utils/reportDownload';

const toInputDate = (date) => date.toISOString().slice(0, 10);

const defaultRange = () => {
  const end = new Date();
  const start = new Date();
  start.setDate(1);
  return { startDate: toInputDate(start), endDate: toInputDate(end) };
};

const REPORT_ICONS = {
  TAXPAYER_LIST: '👥',
  DECLARATION_LIST: '📄',
  LATE_DECLARATION_LIST: '⏰',
  TAX_COLLECTION_LIST: '💰',
  COMPLIANCE_SUMMARY: '✓',
  TAX_SUMMARY: '📊',
  AUDIT_CASE_LIST: '🔍',
  PUBLISHED_TAXPAYERS: '📢',
  REVENUE_BY_TAX_TYPE: '📈',
  PAYMENT_STATUS: '💳',
};

const Reporting = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const reportRef = useRef(null);
  const range = defaultRange();

  const [catalog, setCatalog] = useState([]);
  const [selectedType, setSelectedType] = useState('');
  const [startDate, setStartDate] = useState(range.startDate);
  const [endDate, setEndDate] = useState(range.endDate);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [loadingReport, setLoadingReport] = useState(false);
  const [downloading, setDownloading] = useState('');
  const [error, setError] = useState('');
  const [report, setReport] = useState(null);

  useEffect(() => {
    const loadCatalog = async () => {
      try {
        setLoadingCatalog(true);
        const response = await reportsAPI.getCatalog();
        const items = response?.data || [];
        setCatalog(items);
        if (items.length > 0) {
          setSelectedType(items[0].id);
        }
      } catch (err) {
        setError(err.message || t('reporting.catalogFailed'));
      } finally {
        setLoadingCatalog(false);
      }
    };

    loadCatalog();
  }, [t]);

  const selectedMeta = catalog.find((item) => item.id === selectedType);

  const generateReport = async () => {
    if (!selectedType) {
      setError(t('reporting.selectReportType'));
      return;
    }
    if (!startDate || !endDate) {
      setError(t('reporting.selectDateRange'));
      return;
    }
    if (new Date(endDate) < new Date(startDate)) {
      setError(t('reporting.invalidDateRange'));
      return;
    }

    try {
      setLoadingReport(true);
      setError('');
      const response = await reportsAPI.generate(selectedType, startDate, endDate);
      if (!response?.success) {
        throw new Error(response?.message || t('reporting.generateFailed'));
      }
      setReport(response.data);
    } catch (err) {
      setError(err.message || t('reporting.generateFailed'));
    } finally {
      setLoadingReport(false);
    }
  };

  const handleDownload = async (format) => {
    if (!report) return;
    try {
      setDownloading(format);
      if (format === 'pdf') {
        await downloadReportPdf(reportRef.current, report);
      } else {
        downloadReportExcel(report);
      }
    } catch (err) {
      setError(err.message || t('reporting.downloadFailed'));
    } finally {
      setDownloading('');
    }
  };

  return (
    <MainLayout>
      <div className="page-header">
        <h1>{t('reporting.title')}</h1>
        <p>{t('reporting.subtitle')}</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card primary">
          <h3>{t('reporting.availableReports')}</h3>
          <div className="stat-value">{catalog.length}</div>
        </div>
        <div className="stat-card success">
          <h3>{t('reporting.selectedReport')}</h3>
          <div className="stat-value" style={{ fontSize: 18 }}>{selectedMeta?.title || '—'}</div>
        </div>
        <div className="stat-card warning">
          <h3>{t('reporting.reportWindow')}</h3>
          <div className="stat-value" style={{ fontSize: 16 }}>
            {startDate} → {endDate}
          </div>
        </div>
      </div>

      {error && (
        <div style={{ marginBottom: 16, padding: '12px 14px', borderRadius: 10, background: '#fef2f2', color: '#b91c1c', border: '1px solid #fecaca' }}>
          {error}
        </div>
      )}

      <div className="reporting-layout">
        <aside>
          <div className="breakdown-grid" style={{ marginTop: 0 }}>
            <h3 style={{ marginTop: 0 }}>{t('reporting.chooseReport')}</h3>
            <p style={{ color: '#64748b', fontSize: 13, marginTop: -4 }}>
              {t('reporting.signedInAs')} {user?.name || user?.email} ({t(`roles.${user?.role || 'VIEWER'}`)})
            </p>

            {loadingCatalog ? (
              <div style={{ color: '#64748b', padding: 16 }}>{t('common.loading')}</div>
            ) : (
              <div style={{ display: 'grid', gap: 10, maxHeight: 520, overflowY: 'auto', paddingRight: 4 }}>
                {catalog.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`report-catalog-card ${selectedType === item.id ? 'active' : ''}`}
                    onClick={() => setSelectedType(item.id)}
                    style={{ textAlign: 'left', width: '100%' }}
                  >
                    <div style={{ fontSize: 24, marginBottom: 6 }}>{REPORT_ICONS[item.id] || '📋'}</div>
                    <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: 4 }}>{item.title}</div>
                    <div style={{ fontSize: 12, color: '#64748b', lineHeight: 1.4 }}>{item.description}</div>
                  </button>
                ))}
              </div>
            )}

            <div style={{ marginTop: 20, paddingTop: 20, borderTop: '1px solid #e2e8f0' }}>
              <h4 style={{ margin: '0 0 12px' }}>{t('reporting.dateRange')}</h4>
              <label className="form-group" style={{ display: 'grid', gap: 6, marginBottom: 12 }}>
                <span className="form-label-bold">{t('reporting.fromDate')}</span>
                <input
                  className="form-input"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </label>
              <label className="form-group" style={{ display: 'grid', gap: 6, marginBottom: 16 }}>
                <span className="form-label-bold">{t('reporting.toDate')}</span>
                <input
                  className="form-input"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </label>
              <button
                className="login-button"
                type="button"
                onClick={generateReport}
                disabled={loadingReport || !selectedType}
                style={{ width: '100%' }}
              >
                {loadingReport ? t('reporting.generating') : t('reporting.generatePreview')}
              </button>
            </div>
          </div>
        </aside>

        <section>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
            <div>
              <h3 style={{ margin: 0 }}>{t('reporting.officialPreview')}</h3>
              <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748b' }}>{t('reporting.downloadsNote')}</p>
            </div>
            {report && (
              <div className="reporting-download-actions">
                <button className="export-btn pdf" onClick={() => handleDownload('pdf')} disabled={!!downloading}>
                  {downloading === 'pdf' ? t('reporting.generating') : t('reporting.downloadPdf')}
                </button>
                <button className="export-btn excel" onClick={() => handleDownload('excel')} disabled={!!downloading}>
                  {downloading === 'excel' ? t('reporting.generating') : t('reporting.downloadExcel')}
                </button>
              </div>
            )}
          </div>

          {!report ? (
            <div style={{ background: '#f8fafc', border: '1px dashed #cbd5e1', borderRadius: 14, padding: 40, textAlign: 'center', color: '#64748b' }}>
              {t('reporting.promptPreview')}
            </div>
          ) : (
            <RraOfficialReport report={report} reportRef={reportRef} />
          )}
        </section>
      </div>
    </MainLayout>
  );
};

export default Reporting;
