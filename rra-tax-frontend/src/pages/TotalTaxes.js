import React, { useState, useEffect } from 'react';
import Sidebar from '../components/Layout/Sidebar';
import Header from '../components/Layout/Header';
import OperationalPageContent from '../components/Common/OperationalPageContent';
import { taxesAPI } from '../services/api';
import { useLanguage } from '../context/LanguageContext';

const TotalTaxes = () => {
  const { t } = useLanguage();
  const [taxData, setTaxData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('month');

  useEffect(() => {
    fetchTaxData();
  }, [period]);

  const fetchTaxData = async () => {
    try {
      setLoading(true);
      const response = await taxesAPI.getTotal(undefined, period);
      if (response.success && response.data) {
        setTaxData(response.data);
      }
    } catch (error) {
      console.error('Error fetching tax data:', error);
      setTaxData(null);
    } finally {
      setLoading(false);
    }
  };

  const exportData = [
    { Category: t('totalTaxes.period'), Value: taxData?.period || period },
    { Category: t('totalTaxes.startDate'), Value: taxData?.startDate || '-' },
    { Category: t('totalTaxes.endDate'), Value: taxData?.endDate || '-' },
    { Category: t('totalTaxes.totalCollected'), Amount: taxData?.totalCollected || 'RWF 0' },
    { Category: t('totalTaxes.vatCollection'), Amount: taxData?.vatCollection || 'RWF 0' },
    { Category: t('totalTaxes.incomeTax'), Amount: taxData?.incomeTax || 'RWF 0' },
    { Category: t('totalTaxes.corporateTax'), Amount: taxData?.corporateTax || 'RWF 0' },
    { Category: t('totalTaxes.customsDuty'), Amount: taxData?.customsDuty || 'RWF 0' },
    { Category: t('totalTaxes.otherTaxes'), Amount: taxData?.otherTaxes || 'RWF 0' }
  ];

  return (
    <div className="dashboard-layout">
      <Sidebar />
      <div className="main-content">
        <Header />
        <div className="dashboard-content">
          <div className="page-header">
            <h1>{t('totalTaxes.title')}</h1>
            <p>{t('totalTaxes.subtitle')}</p>
            <div style={{ marginTop: '12px', display: 'flex', gap: '10px', alignItems: 'center' }}>
              <label htmlFor="taxPeriod">{t('totalTaxes.period')}:</label>
              <select
                id="taxPeriod"
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                style={{ padding: '8px 10px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
              >
                <option value="today">{t('totalTaxes.today')}</option>
                <option value="week">{t('totalTaxes.week')}</option>
                <option value="month">{t('totalTaxes.month')}</option>
                <option value="quarter">{t('totalTaxes.quarter')}</option>
                <option value="year">{t('totalTaxes.year')}</option>
              </select>
              <span style={{ color: '#64748b', fontSize: '13px' }}>
                {taxData?.startDate && taxData?.endDate ? `${taxData.startDate} to ${taxData.endDate}` : ''}
              </span>
            </div>
          </div>

          <OperationalPageContent id="export-content">
              {loading ? (
                <div style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>{t('totalTaxes.loading')}</div>
              ) : (
                <>
                  <div className="stats-grid">
                    <div className="stat-card primary">
                      <h3>{t('totalTaxes.totalCollected')}</h3>
                      <div className="stat-value">{taxData?.totalCollected || 'RWF 0'}</div>
                      <div className="stat-change positive">{t('totalTaxes.vsLastPeriod')}</div>
                    </div>

                    <div className="stat-card">
                      <h3>{t('totalTaxes.vatCollection')}</h3>
                      <div className="stat-value">{taxData?.vatCollection || 'RWF 0'}</div>
                      <div className="stat-change positive">{t('totalTaxes.vatIncrease')}</div>
                    </div>

                    <div className="stat-card">
                      <h3>{t('totalTaxes.incomeTax')}</h3>
                      <div className="stat-value">{taxData?.incomeTax || 'RWF 0'}</div>
                      <div className="stat-change positive">{t('totalTaxes.incomeIncrease')}</div>
                    </div>
                  </div>

                  <div className="detailed-stats">
                    <h2>{t('totalTaxes.taxBreakdown')}</h2>
                    <div className="breakdown-grid">
                      <div className="breakdown-item">
                        <span className="label">{t('totalTaxes.corporateTax')}</span>
                        <span className="value">{taxData?.corporateTax || 'RWF 0'}</span>
                      </div>
                      <div className="breakdown-item">
                        <span className="label">{t('totalTaxes.customsDuty')}</span>
                        <span className="value">{taxData?.customsDuty || 'RWF 0'}</span>
                      </div>
                      <div className="breakdown-item">
                        <span className="label">{t('totalTaxes.otherTaxes')}</span>
                        <span className="value">{taxData?.otherTaxes || 'RWF 0'}</span>
                      </div>
                    </div>
                  </div>
                </>
              )}
          </OperationalPageContent>

          {/* Export Controls */}
        </div>
      </div>
    </div>
  );
};

export default TotalTaxes;
