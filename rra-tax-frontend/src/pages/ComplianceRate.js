import React, { useState, useEffect } from 'react';
import MainLayout from '../components/Layout/MainLayout';
import OperationalPageContent from '../components/Common/OperationalPageContent';
import { declarationsAPI } from '../services/api';
import { useLanguage } from '../context/LanguageContext';

const ComplianceRate = () => {
  const { t } = useLanguage();
  const [complianceData, setComplianceData] = useState({
    overallRate: '0%',
    improvementTarget: '90%'
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({
    year: new Date().getFullYear(),
    province: ''
  });
  const [provinceBreakdown, setProvinceBreakdown] = useState([]);

  // Fetch compliance rate data
  const fetchComplianceData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [response, summaryResponse] = await Promise.all([
        declarationsAPI.getComplianceRate(filters.year, filters.province),
        declarationsAPI.getSummary({
          fiscalYear: filters.year,
          province: filters.province
        })
      ]);

      if (response.success) {
        const complianceRate = parseFloat(response.data.complianceRate) || 0;
        setComplianceData({
          overallRate: `${complianceRate.toFixed(1)}%`,
          improvementTarget: '90%'
        });
      } else {
        setError(t('complianceRate.failedFetch'));
      }

      const breakdown = summaryResponse?.success && Array.isArray(summaryResponse.data?.provinceBreakdown)
        ? summaryResponse.data.provinceBreakdown
        : [];
      setProvinceBreakdown(breakdown);

    } catch (err) {
      console.error('Error fetching compliance data:', err);
      setError(t('complianceRate.errorLoading'));
    } finally {
      setLoading(false);
    }
  };

  // Handle filter changes
  const handleFilterChange = (filterName, value) => {
    setFilters(prev => ({
      ...prev,
      [filterName]: value
    }));
  };

  // Calculate progress percentage for progress bar
  const getProgressPercentage = () => {
    const rate = parseFloat(complianceData.overallRate);
    return isNaN(rate) ? 0 : Math.min(rate, 100);
  };

  // Get compliance status color
  const getComplianceColor = (rate) => {
    if (rate >= 90) return 'success';
    if (rate >= 80) return 'warning';
    return 'danger';
  };

  // Prepare export data
  const prepareExportData = () => {
    const exportData = [
      { Category: 'Overall Compliance Rate', Rate: complianceData.overallRate },
      { Category: 'Improvement Target', Rate: complianceData.improvementTarget },
      { Category: 'Year', Value: filters.year },
      { Category: 'Province Filter', Value: filters.province || t('common.allProvinces') }
    ];

    // Add province breakdown
    provinceBreakdown.forEach(province => {
      exportData.push({
        Category: `${province.province} Province`,
        Rate: `${province.complianceRate}%`,
        'Total Declarations': province.totalDeclarations,
        'Timely Declarations': province.timelyDeclarations
      });
    });

    return exportData;
  };

  useEffect(() => {
    fetchComplianceData();
  }, [filters]);

  // Calculate target achievement
  const targetRate = parseFloat(complianceData.improvementTarget);
  const currentRate = parseFloat(complianceData.overallRate);
  const targetAchievement = currentRate >= targetRate ? 'Achieved' : 'Not Achieved';
  const targetGap = Math.abs(currentRate - targetRate).toFixed(1);

  return (
    <MainLayout>
      <div className="page-header">
        <h1>{t('complianceRate.title')}</h1>
        <p>{t('complianceRate.subtitle')}</p>
      </div>

      {/* Filter Controls */}
      <div className="filter-controls" style={{
        display: 'flex',
        gap: '16px',
        marginBottom: '24px',
        padding: '16px',
        background: 'white',
        borderRadius: '8px',
        border: '1px solid #e5e7eb',
        flexWrap: 'wrap'
      }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <label style={{ fontSize: '14px', fontWeight: '500', color: '#374151' }}>{t('complianceRate.fiscalYear')}</label>
          <input
            type="number"
            value={filters.year}
            onChange={(e) => handleFilterChange('year', parseInt(e.target.value))}
            style={{
              padding: '8px 12px',
              borderRadius: '6px',
              border: '1px solid #d1d5db',
              fontSize: '14px',
              minWidth: '120px'
            }}
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <label style={{ fontSize: '14px', fontWeight: '500', color: '#374151' }}>{t('complianceRate.province')}</label>
          <select
            value={filters.province}
            onChange={(e) => handleFilterChange('province', e.target.value)}
            style={{
              padding: '8px 12px',
              borderRadius: '6px',
              border: '1px solid #d1d5db',
              fontSize: '14px',
              minWidth: '140px'
            }}
          >
            <option value="">{t('complianceRate.allProvinces')}</option>
            <option value="Kigali">Kigali</option>
            <option value="Northern">Northern</option>
            <option value="Southern">Southern</option>
            <option value="Eastern">Eastern</option>
            <option value="Western">Western</option>
          </select>
        </div>

        <div style={{ display: 'flex', alignItems: 'end', gap: '8px' }}>
          <button
            onClick={fetchComplianceData}
            style={{
              padding: '8px 16px',
              background: '#1e40af',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              fontSize: '14px',
              cursor: 'pointer'
            }}
          >
            {t('complianceRate.refreshData')}
          </button>
        </div>
      </div>

      {/* Loading/Error States */}
      {loading && (
        <div style={{
          textAlign: 'center',
          padding: '40px',
          color: '#64748b'
        }}>
          {t('complianceRate.loading')}
        </div>
      )}

      {error && (
        <div style={{
          background: '#fef2f2',
          color: '#dc2626',
          padding: '16px',
          borderRadius: '8px',
          border: '1px solid #fecaca',
          marginBottom: '24px'
        }}>
          {error}
        </div>
      )}

      {!loading && !error && (
        <OperationalPageContent id="export-content">
          {/* Overall Compliance */}
          <div className="compliance-overview">
            <div className="compliance-main-card">
              <h3>{t('complianceRate.overallComplianceRate')}</h3>
              <div className="compliance-value" style={{
                fontSize: '48px',
                fontWeight: '700',
                color: getComplianceColor(parseFloat(complianceData.overallRate)) === 'success' ? '#059669' :
                       getComplianceColor(parseFloat(complianceData.overallRate)) === 'warning' ? '#d97706' : '#dc2626',
                marginBottom: '16px'
              }}>
                {complianceData.overallRate}
              </div>
              <div className="compliance-progress">
                <div className="progress-bar" style={{
                  width: '100%',
                  height: '12px',
                  backgroundColor: '#e5e7eb',
                  borderRadius: '6px',
                  overflow: 'hidden',
                  marginBottom: '8px'
                }}>
                  <div
                    className="progress-fill"
                    style={{
                      width: `${getProgressPercentage()}%`,
                      height: '100%',
                      backgroundColor: getComplianceColor(parseFloat(complianceData.overallRate)) === 'success' ? '#10b981' :
                                     getComplianceColor(parseFloat(complianceData.overallRate)) === 'warning' ? '#f59e0b' : '#ef4444',
                      transition: 'width 0.3s ease'
                    }}
                  ></div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', color: '#6b7280' }}>
                  <span>{t('complianceRate.target')}: {complianceData.improvementTarget}</span>
                  <span style={{
                    color: targetAchievement === 'Achieved' ? '#059669' : '#dc2626',
                    fontWeight: '500'
                  }}>
                    {targetAchievement} ({targetGap}% {currentRate >= targetRate ? 'above' : 'below'} target)
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Province-wise Compliance Breakdown */}
          <div className="compliance-breakdown" style={{ marginTop: '32px' }}>
            <h3>{t('complianceRate.complianceByProvince')}</h3>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: '16px',
              marginTop: '16px'
            }}>
              {provinceBreakdown.map((province, index) => (
                <div key={index} style={{
                  background: 'white',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  padding: '20px',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <h4 style={{ margin: 0, color: '#1f2937', fontSize: '18px' }}>{province.province} Province</h4>
                    <span style={{
                      padding: '4px 8px',
                      borderRadius: '4px',
                      fontSize: '12px',
                      fontWeight: '500',
                      backgroundColor: province.complianceRate >= 90 ? '#dcfce7' :
                                     province.complianceRate >= 80 ? '#fef3c7' : '#fee2e2',
                      color: province.complianceRate >= 90 ? '#166534' :
                            province.complianceRate >= 80 ? '#92400e' : '#dc2626'
                    }}>
                      {getComplianceColor(province.complianceRate) === 'success' ? 'Excellent' :
                       getComplianceColor(province.complianceRate) === 'warning' ? 'Good' : 'Needs Attention'}
                    </span>
                  </div>

                  <div style={{ fontSize: '32px', fontWeight: '700', color: '#1f2937', marginBottom: '8px' }}>
                    {Number(province.complianceRate || 0).toFixed(1)}%
                  </div>

                  <div style={{ width: '100%', height: '8px', backgroundColor: '#e5e7eb', borderRadius: '4px', overflow: 'hidden', marginBottom: '16px' }}>
                    <div style={{
                      width: `${Math.min(Number(province.complianceRate || 0), 100)}%`,
                      height: '100%',
                      backgroundColor: Number(province.complianceRate || 0) >= 90 ? '#10b981' :
                                     Number(province.complianceRate || 0) >= 80 ? '#f59e0b' : '#ef4444'
                    }}></div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', color: '#6b7280' }}>
                    <span>Total Declarations: {province.totalDeclarations.toLocaleString()}</span>
                    <span>Timely: {province.timelyDeclarations.toLocaleString()}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </OperationalPageContent>
      )}
    </MainLayout>
  );
};

export default ComplianceRate;
