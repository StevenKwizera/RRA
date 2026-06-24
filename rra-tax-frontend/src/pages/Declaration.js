import React, { useState, useEffect } from 'react';
import MainLayout from '../components/Layout/MainLayout';
import OperationalPageContent from '../components/Common/OperationalPageContent';
import AdminWorkspace from '../components/Admin/AdminWorkspace';
import { declarationsAPI } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';

const TAX_TYPE_LABELS = {
  VAT: 'VAT',
  INCOME_TAX: 'Income Tax',
  CORPORATE_TAX: 'Corporate Tax',
  CUSTOMS_DUTY: 'Customs Duty',
  EXCISE_DUTY: 'Excise Duty',
  PROPERTY_TAX: 'Property Tax',
  WITHHOLDING_TAX: 'Withholding Tax',
  OTHER: 'Other'
};

const Declaration = () => {
  const { t } = useLanguage();
  const { user } = useAuth();
  const [declarationData, setDeclarationData] = useState({
    totalDeclarations: '0',
    vatDeclarations: '0',
    incomeTaxDeclarations: '0',
    corporateTaxDeclarations: '0',
    customsDeclarations: '0',
    monthlyTarget: 'N/A',
    achievementRate: 'N/A',
    totalDeclaredAmount: 'RWF 0',
    averageDeclaredAmount: 'RWF 0',
    approvedCount: '0',
    underReviewCount: '0',
    pendingCount: '0',
    lateCount: '0'
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [declarations, setDeclarations] = useState([]);
  const [summary, setSummary] = useState({
    currentPage: 0,
    totalItems: 0,
    totalPages: 0,
    pageSize: 0
  });
  const [provinceBreakdown, setProvinceBreakdown] = useState([]);
  const [filters, setFilters] = useState({
    taxType: '',
    province: '',
    status: '',
    fiscalYear: new Date().getFullYear()
  });
  const isManager = user?.role === 'MANAGER';

  // Fetch declarations data
  const fetchDeclarations = async () => {
    try {
      setLoading(true);
      setError(null);

      // Build query parameters for filtering
      const params = {};
      if (filters.taxType) params.taxType = filters.taxType;
      if (filters.province) params.province = filters.province;
      if (filters.status) params.status = filters.status;
      if (filters.fiscalYear) params.fiscalYear = filters.fiscalYear;

      const [response, totalAmountResponse] = await Promise.all([
        declarationsAPI.getAll(params),
        declarationsAPI.getSummary(params)
      ]);

      if (response.success) {
        const declarationRows = response.data?.declarations || [];
        const totalItems = response.data?.totalItems || declarationRows.length;
        const summaryData = totalAmountResponse?.success ? (totalAmountResponse.data || {}) : {};

        setDeclarations(declarationRows);
        setSummary({
          currentPage: response.data?.currentPage || 0,
          totalItems,
          totalPages: response.data?.totalPages || 1,
          pageSize: response.data?.pageSize || declarationRows.length
        });
        setProvinceBreakdown(Array.isArray(summaryData.provinceBreakdown) ? summaryData.provinceBreakdown : []);

        // Calculate aggregated data
        const aggregatedData = calculateAggregatedData(summaryData);
        setDeclarationData(aggregatedData);
      } else {
        setError('Failed to fetch declarations data');
      }
    } catch (err) {
      console.error('Error fetching declarations:', err);
      setError('Error loading declarations data');
    } finally {
      setLoading(false);
    }
  };

  // Calculate aggregated statistics from declarations
  const calculateAggregatedData = (summaryData = {}) => {
    const total = Number(summaryData.totalDeclarations) || 0;
    const vatDeclarations = Number(summaryData.vatDeclarations) || 0;
    const incomeTaxDeclarations = Number(summaryData.incomeTaxDeclarations) || 0;
    const corporateTaxDeclarations = Number(summaryData.corporateTaxDeclarations) || 0;
    const customsDeclarations = Number(summaryData.customsDeclarations) || 0;
    const totalDeclaredAmount = Number(summaryData.totalDeclaredAmount) || 0;
    const averageDeclaredAmount = Number(summaryData.averageDeclaredAmount) || 0;
    const approvedCount = Number(summaryData.approvedCount) || 0;
    const underReviewCount = Number(summaryData.underReviewCount) || 0;
    const pendingCount = Number(summaryData.pendingCount) || 0;
    const lateCount = Number(summaryData.lateCount) || 0;

    return {
      totalDeclarations: formatNumber(total),
      vatDeclarations: formatNumber(vatDeclarations),
      incomeTaxDeclarations: formatNumber(incomeTaxDeclarations),
      corporateTaxDeclarations: formatNumber(corporateTaxDeclarations),
      customsDeclarations: formatNumber(customsDeclarations),
      monthlyTarget: 'N/A',
      achievementRate: 'N/A',
      totalDeclaredAmount: formatCurrency(totalDeclaredAmount),
      averageDeclaredAmount: formatCurrency(averageDeclaredAmount),
      approvedCount: formatNumber(approvedCount),
      underReviewCount: formatNumber(underReviewCount),
      pendingCount: formatNumber(pendingCount),
      lateCount: formatNumber(lateCount)
    };
  };

  // Format numbers with K/M suffixes
  const formatNumber = (num) => {
    if (num >= 1000000) {
      return `${(num / 1000000).toFixed(1)}M`;
    } else if (num >= 1000) {
      return `${(num / 1000).toFixed(1)}K`;
    }
    return num.toString();
  };

  const formatCurrency = (num) => {
    return `RWF ${Math.round(num).toLocaleString()}`;
  };

  const formatTaxType = (taxType) => {
    return TAX_TYPE_LABELS[taxType] || taxType || 'Unknown';
  };

  const topProvinceEntry = provinceBreakdown.length > 0 ? [provinceBreakdown[0].province, provinceBreakdown[0].totalDeclarations] : null;

  // Handle filter changes
  const handleFilterChange = (filterName, value) => {
    setFilters(prev => ({
      ...prev,
      [filterName]: value
    }));
  };

  // Export data preparation
  const prepareExportData = () => {
    return [
      { Category: 'Total Declarations', Count: declarationData.totalDeclarations },
      { Category: 'VAT Declarations', Count: declarationData.vatDeclarations },
      { Category: 'Income Tax Declarations', Count: declarationData.incomeTaxDeclarations },
      { Category: 'Corporate Tax Declarations', Count: declarationData.corporateTaxDeclarations },
      { Category: 'Customs Declarations', Count: declarationData.customsDeclarations },
      { Category: 'Monthly Target', Count: declarationData.monthlyTarget },
      { Category: 'Achievement Rate', Count: declarationData.achievementRate },
      { Category: 'Total Declared Amount', Count: declarationData.totalDeclaredAmount },
      { Category: 'Average Declared Amount', Count: declarationData.averageDeclaredAmount }
    ];
  };

  useEffect(() => {
    fetchDeclarations();
  }, [filters]);

  return (
    <MainLayout>
      <div className="page-header">
        <h1>{t('declaration.title')}</h1>
        <p>{t('declaration.subtitle')}</p>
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
          <label style={{ fontSize: '14px', fontWeight: '500', color: '#374151' }}>Tax Type</label>
          <select
            value={filters.taxType}
            onChange={(e) => handleFilterChange('taxType', e.target.value)}
            style={{
              padding: '8px 12px',
              borderRadius: '6px',
              border: '1px solid #d1d5db',
              fontSize: '14px',
              minWidth: '140px'
            }}
          >
            <option value="">All Types</option>
            <option value="VAT">VAT</option>
            <option value="INCOME_TAX">Income Tax</option>
            <option value="CORPORATE_TAX">Corporate Tax</option>
            <option value="CUSTOMS_DUTY">Customs Duty</option>
          </select>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <label style={{ fontSize: '14px', fontWeight: '500', color: '#374151' }}>Province</label>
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
            <option value="">All Provinces</option>
            <option value="Kigali">Kigali</option>
            <option value="Northern">Northern</option>
            <option value="Southern">Southern</option>
            <option value="Eastern">Eastern</option>
            <option value="Western">Western</option>
          </select>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <label style={{ fontSize: '14px', fontWeight: '500', color: '#374151' }}>Status</label>
          <select
            value={filters.status}
            onChange={(e) => handleFilterChange('status', e.target.value)}
            style={{
              padding: '8px 12px',
              borderRadius: '6px',
              border: '1px solid #d1d5db',
              fontSize: '14px',
              minWidth: '140px'
            }}
          >
            <option value="">All Status</option>
            <option value="PENDING">Pending</option>
            <option value="SUBMITTED">Submitted</option>
            <option value="UNDER_REVIEW">Under Review</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
            <option value="LATE">Late</option>
          </select>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <label style={{ fontSize: '14px', fontWeight: '500', color: '#374151' }}>Fiscal Year</label>
          <input
            type="number"
            value={filters.fiscalYear}
            onChange={(e) => handleFilterChange('fiscalYear', parseInt(e.target.value))}
            style={{
              padding: '8px 12px',
              borderRadius: '6px',
              border: '1px solid #d1d5db',
              fontSize: '14px',
              minWidth: '100px'
            }}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'end', gap: '8px' }}>
          <button
            onClick={fetchDeclarations}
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
            Apply Filters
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
          Loading declaration data...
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
          <div className="stats-grid">
            <div className="stat-card primary">
              <h3>Total Declarations</h3>
              <div className="stat-value">{declarationData.totalDeclarations}</div>
              <div className="stat-change positive">
                {summary.totalItems ? `${summary.totalItems.toLocaleString()} matched records` : `Achievement: ${declarationData.achievementRate}`}
              </div>
            </div>

            <div className="stat-card">
              <h3>VAT Declarations</h3>
              <div className="stat-value">{declarationData.vatDeclarations}</div>
            </div>

            <div className="stat-card">
              <h3>Income Tax Declarations</h3>
              <div className="stat-value">{declarationData.incomeTaxDeclarations}</div>
            </div>
          </div>

          <div className="stats-grid" style={{ marginTop: '24px' }}>
            <div className="stat-card">
              <h3>Total Declared Amount</h3>
              <div className="stat-value">{declarationData.totalDeclaredAmount}</div>
            </div>
            <div className="stat-card">
              <h3>Average Declaration</h3>
              <div className="stat-value">{declarationData.averageDeclaredAmount}</div>
            </div>
              <div className="stat-card">
                <h3>Top Province</h3>
                <div className="stat-value">{topProvinceEntry ? topProvinceEntry[0] : 'N/A'}</div>
                <div className="stat-change positive">
                  {topProvinceEntry ? `${topProvinceEntry[1]} declarations` : 'No declarations yet'}
              </div>
            </div>
          </div>

          <div className="declaration-breakdown">
            <h3>Declaration Types</h3>
            <div className="breakdown-grid">
              <div className="breakdown-item">
                <span className="label">Corporate Tax</span>
                <span className="value">{declarationData.corporateTaxDeclarations}</span>
              </div>
              <div className="breakdown-item">
                <span className="label">Customs Declarations</span>
                <span className="value">{declarationData.customsDeclarations}</span>
              </div>
              <div className="breakdown-item">
                <span className="label">Monthly Target</span>
                <span className="value">{declarationData.monthlyTarget}</span>
              </div>
              <div className="breakdown-item">
                <span className="label">Achievement Rate</span>
                <span className="value">{declarationData.achievementRate}</span>
              </div>
            </div>
          </div>

          <div className="processing-metrics">
            <h3>Processing Status</h3>
            <div className="metrics-grid">
              <div className="metric-card success">
                <h4>Approved</h4>
                <div className="metric-value">
                  {declarationData.approvedCount}
                </div>
              </div>
              <div className="metric-card warning">
                <h4>Under Review</h4>
                <div className="metric-value">
                  {declarationData.underReviewCount}
                </div>
              </div>
              <div className="metric-card">
                <h4>Pending</h4>
                <div className="metric-value">
                  {declarationData.pendingCount}
                </div>
              </div>
              <div className="metric-card danger">
                <h4>Late</h4>
                <div className="metric-value">
                  {declarationData.lateCount}
                </div>
              </div>
            </div>
          </div>

          {/* Recent Declarations Table */}
          <div className="data-table" style={{
            background: 'white',
            borderRadius: '8px',
            border: '1px solid #e5e7eb',
            overflow: 'hidden',
            marginTop: '24px'
          }}>
            <h3 style={{ padding: '16px 20px', margin: 0, borderBottom: '1px solid #e5e7eb' }}>
              Recent Declarations
            </h3>
            <div style={{ maxHeight: '400px', overflow: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead style={{ background: '#f9fafb', position: 'sticky', top: 0 }}>
                  <tr>
                    <th style={{ padding: '12px 16px', textAlign: 'left', borderBottom: '1px solid #e5e7eb', fontWeight: '600', color: '#374151' }}>Declaration #</th>
                    <th style={{ padding: '12px 16px', textAlign: 'left', borderBottom: '1px solid #e5e7eb', fontWeight: '600', color: '#374151' }}>Taxpayer</th>
                    <th style={{ padding: '12px 16px', textAlign: 'left', borderBottom: '1px solid #e5e7eb', fontWeight: '600', color: '#374151' }}>Type</th>
                    <th style={{ padding: '12px 16px', textAlign: 'left', borderBottom: '1px solid #e5e7eb', fontWeight: '600', color: '#374151' }}>Amount</th>
                    <th style={{ padding: '12px 16px', textAlign: 'left', borderBottom: '1px solid #e5e7eb', fontWeight: '600', color: '#374151' }}>Status</th>
                    <th style={{ padding: '12px 16px', textAlign: 'left', borderBottom: '1px solid #e5e7eb', fontWeight: '600', color: '#374151' }}>Due Date</th>
                  </tr>
                </thead>
                <tbody>
                  {declarations.length === 0 && (
                    <tr>
                      <td colSpan="6" style={{ padding: '24px 16px', textAlign: 'center', color: '#64748b' }}>
                        No declarations matched the current filters.
                      </td>
                    </tr>
                  )}
                  {declarations.slice(0, 10).map((declaration, index) => (
                    <tr key={declaration.id || index} style={{ borderBottom: '1px solid #f3f4f6' }}>
                      <td style={{ padding: '12px 16px', color: '#374151' }}>{declaration.declarationNumber}</td>
                      <td style={{ padding: '12px 16px', color: '#374151' }}>{declaration.taxpayerName}</td>
                      <td style={{ padding: '12px 16px', color: '#374151' }}>{formatTaxType(declaration.taxType)}</td>
                      <td style={{ padding: '12px 16px', color: '#374151' }}>{formatCurrency(Number(declaration.declaredAmount) || 0)}</td>
                      <td style={{ padding: '12px 16px' }}>
                        <span style={{
                          padding: '4px 8px',
                          borderRadius: '4px',
                          fontSize: '12px',
                          fontWeight: '500',
                          backgroundColor: declaration.status === 'APPROVED' ? '#dcfce7' :
                                         declaration.status === 'PENDING' ? '#fef3c7' :
                                         declaration.status === 'REJECTED' ? '#fee2e2' : '#f3f4f6',
                          color: declaration.status === 'APPROVED' ? '#166534' :
                                declaration.status === 'PENDING' ? '#92400e' :
                                declaration.status === 'REJECTED' ? '#dc2626' : '#374151'
                        }}>
                          {declaration.status}
                        </span>
                      </td>
                      <td style={{ padding: '12px 16px', color: '#374151' }}>
                        {declaration.dueDate ? new Date(declaration.dueDate).toLocaleDateString() : 'N/A'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

        </OperationalPageContent>
      )}

      {!loading && !error && (isManager || user?.role === 'ANALYST') && (
        <AdminWorkspace
          defaultTab={user?.role === 'ANALYST' ? 'publications' : 'declarations'}
          compact
          canManage={isManager}
          canPublish={isManager || user?.role === 'ANALYST'}
          workspaceTitle={t('taxOperations.declarationWorkspaceTitle')}
          workspaceSubtitle={t('taxOperations.declarationWorkspaceSubtitle')}
        />
      )}
    </MainLayout>
  );
};

export default Declaration;
