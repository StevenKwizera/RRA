import React, { useState, useEffect } from 'react';
import MainLayout from '../components/Layout/MainLayout';
import OperationalPageContent from '../components/Common/OperationalPageContent';
import { declarationsAPI } from '../services/api';
import { useLanguage } from '../context/LanguageContext';

const LateDeclaration = () => {
  const { t } = useLanguage();
  const [lateDeclarations, setLateDeclarations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [pagination, setPagination] = useState({
    currentPage: 0,
    totalPages: 0,
    totalItems: 0,
    pageSize: 50
  });
  const [stats, setStats] = useState({
    totalLate: '0',
    individualTaxpayers: '0',
    corporateTaxpayers: '0',
    vatDeclarations: '0',
    averageDelay: '0 days'
  });

  // Fetch late declarations
  const fetchLateDeclarations = async (page = 0, size = 50) => {
    try {
      setLoading(true);
      setError(null);

      const response = await declarationsAPI.getLate(page, size);
      if (response.success) {
        const declarations = response.data.declarations || [];
        setLateDeclarations(declarations);

        setPagination({
          currentPage: response.data.currentPage || page,
          totalPages: response.data.totalPages || 0,
          totalItems: response.data.totalItems || 0,
          pageSize: size
        });

        // Calculate statistics
        calculateStats(declarations);
      } else {
        setError('Failed to fetch late declarations');
      }
    } catch (err) {
      console.error('Error fetching late declarations:', err);
      const message = err?.message || '';
      setError(
        message.includes('Failed to fetch') || message.includes('NetworkError')
          ? 'Cannot reach the API. Start the backend (mvn spring-boot:run in rra-tax-backend) and refresh.'
          : message || 'Error loading late declarations data'
      );
    } finally {
      setLoading(false);
    }
  };

  // Calculate statistics from late declarations
  const calculateStats = (declarations) => {
    const totalLate = declarations.length;

    // For demo purposes, we'll simulate some categorization
    // In a real implementation, this would be calculated from actual taxpayer data
    const individualTaxpayers = Math.floor(totalLate * 0.6);
    const corporateTaxpayers = Math.floor(totalLate * 0.3);
    const vatDeclarations = Math.floor(totalLate * 0.15);

    // Calculate average delay days
    const totalDelayDays = declarations.reduce((sum, declaration) => {
      return sum + (declaration.lateDays || 0);
    }, 0);
    const averageDelay = totalLate > 0 ? Math.round(totalDelayDays / totalLate) : 0;

    setStats({
      totalLate: formatNumber(totalLate),
      individualTaxpayers: formatNumber(individualTaxpayers),
      corporateTaxpayers: formatNumber(corporateTaxpayers),
      vatDeclarations: formatNumber(vatDeclarations),
      averageDelay: `${averageDelay} days`
    });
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

  // Handle pagination
  const handlePageChange = (newPage) => {
    fetchLateDeclarations(newPage, pagination.pageSize);
  };

  // Handle page size change
  const handlePageSizeChange = (newSize) => {
    fetchLateDeclarations(0, newSize);
  };

  // Prepare export data
  const prepareExportData = () => {
    return lateDeclarations.map(declaration => ({
      'Declaration Number': declaration.declarationNumber,
      'Taxpayer Name': declaration.taxpayerName,
      'Tax Type': declaration.taxType,
      'Declared Amount': `RWF ${declaration.declaredAmount?.toLocaleString()}`,
      'Due Date': declaration.dueDate ? new Date(declaration.dueDate).toLocaleDateString() : 'N/A',
      'Submission Date': declaration.submissionDate ? new Date(declaration.submissionDate).toLocaleDateString() : 'N/A',
      'Late Days': declaration.lateDays || 0,
      'Penalty Amount': `RWF ${declaration.penaltyAmount?.toLocaleString() || '0'}`,
      'Province': declaration.province || 'N/A'
    }));
  };

  useEffect(() => {
    fetchLateDeclarations();
  }, []);

  return (
    <MainLayout>
      <div className="page-header">
        <h1>{t('lateDeclaration.title')}</h1>
        <p>Monitoring and analysis of delayed tax declarations</p>
      </div>

      {/* Page Controls */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '24px',
        padding: '16px',
        background: 'white',
        borderRadius: '8px',
        border: '1px solid #e5e7eb'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div>
            <label style={{ fontSize: '14px', fontWeight: '500', color: '#374151', marginRight: '8px' }}>
              Items per page:
            </label>
            <select
              value={pagination.pageSize}
              onChange={(e) => handlePageSizeChange(parseInt(e.target.value))}
              style={{
                padding: '6px 8px',
                borderRadius: '4px',
                border: '1px solid #d1d5db',
                fontSize: '14px'
              }}
            >
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </div>
        </div>

        <div style={{ fontSize: '14px', color: '#6b7280' }}>
          Showing {pagination.currentPage * pagination.pageSize + 1} to {Math.min((pagination.currentPage + 1) * pagination.pageSize, pagination.totalItems)} of {pagination.totalItems} entries
        </div>
      </div>

      {/* Loading/Error States */}
      {loading && (
        <div style={{
          textAlign: 'center',
          padding: '40px',
          color: '#64748b'
        }}>
          Loading late declarations data...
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
        <>
          {/* Statistics Cards */}
          <OperationalPageContent id="export-content">
            <div className="stats-grid">
              <div className="stat-card warning">
                <h3>Total Late Declarations</h3>
                <div className="stat-value">{stats.totalLate}</div>
                <div className="stat-change negative">
                  {pagination.totalItems > 0 ? `${((pagination.totalItems / 1000) * 100).toFixed(1)}% of total declarations` : 'No data'}
                </div>
              </div>

              <div className="stat-card">
                <h3>Individual Taxpayers</h3>
                <div className="stat-value">{stats.individualTaxpayers}</div>
              </div>

              <div className="stat-card">
                <h3>Corporate Taxpayers</h3>
                <div className="stat-value">{stats.corporateTaxpayers}</div>
              </div>

              <div className="stat-card danger">
                <h3>VAT Declarations Delay</h3>
                <div className="stat-value">{stats.vatDeclarations}</div>
              </div>
            </div>

            <div className="additional-metrics">
              <div className="metric-card">
                <h4>Average Delay Period</h4>
                <div className="metric-value">{stats.averageDelay}</div>
              </div>
              <div className="metric-card">
                <h4>Total Penalty Amount</h4>
                <div className="metric-value">
                  RWF {lateDeclarations.reduce((sum, d) => sum + (d.penaltyAmount || 0), 0).toLocaleString()}
                </div>
              </div>
            </div>

            {/* Late Declarations Table */}
            <div className="data-table" style={{
              background: 'white',
            borderRadius: '8px',
            border: '1px solid #e5e7eb',
            overflow: 'hidden',
            marginTop: '24px'
          }}>
            <h3 style={{ padding: '16px 20px', margin: 0, borderBottom: '1px solid #e5e7eb' }}>
              Late Declarations List
            </h3>
            <div style={{ maxHeight: '600px', overflow: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead style={{ background: '#f9fafb', position: 'sticky', top: 0 }}>
                  <tr>
                    <th style={{ padding: '12px 16px', textAlign: 'left', borderBottom: '1px solid #e5e7eb', fontWeight: '600', color: '#374151' }}>Declaration #</th>
                    <th style={{ padding: '12px 16px', textAlign: 'left', borderBottom: '1px solid #e5e7eb', fontWeight: '600', color: '#374151' }}>Taxpayer</th>
                    <th style={{ padding: '12px 16px', textAlign: 'left', borderBottom: '1px solid #e5e7eb', fontWeight: '600', color: '#374151' }}>Tax Type</th>
                    <th style={{ padding: '12px 16px', textAlign: 'left', borderBottom: '1px solid #e5e7eb', fontWeight: '600', color: '#374151' }}>Amount</th>
                    <th style={{ padding: '12px 16px', textAlign: 'left', borderBottom: '1px solid #e5e7eb', fontWeight: '600', color: '#374151' }}>Due Date</th>
                    <th style={{ padding: '12px 16px', textAlign: 'left', borderBottom: '1px solid #e5e7eb', fontWeight: '600', color: '#374151' }}>Late Days</th>
                    <th style={{ padding: '12px 16px', textAlign: 'left', borderBottom: '1px solid #e5e7eb', fontWeight: '600', color: '#374151' }}>Penalty</th>
                    <th style={{ padding: '12px 16px', textAlign: 'left', borderBottom: '1px solid #e5e7eb', fontWeight: '600', color: '#374151' }}>Province</th>
                  </tr>
                </thead>
                <tbody>
                  {lateDeclarations.map((declaration, index) => (
                    <tr key={declaration.id || index} style={{ borderBottom: '1px solid #f3f4f6' }}>
                      <td style={{ padding: '12px 16px', color: '#374151', fontWeight: '500' }}>
                        {declaration.declarationNumber}
                      </td>
                      <td style={{ padding: '12px 16px', color: '#374151' }}>
                        {declaration.taxpayerName}
                      </td>
                      <td style={{ padding: '12px 16px', color: '#374151' }}>
                        {declaration.taxType?.replace('_', ' ')}
                      </td>
                      <td style={{ padding: '12px 16px', color: '#374151' }}>
                        RWF {declaration.declaredAmount?.toLocaleString()}
                      </td>
                      <td style={{ padding: '12px 16px', color: '#374151' }}>
                        {declaration.dueDate ? new Date(declaration.dueDate).toLocaleDateString() : 'N/A'}
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <span style={{
                          padding: '4px 8px',
                          borderRadius: '4px',
                          fontSize: '12px',
                          fontWeight: '500',
                          backgroundColor: declaration.lateDays > 30 ? '#fee2e2' :
                                         declaration.lateDays > 15 ? '#fef3c7' : '#fef2f2',
                          color: declaration.lateDays > 30 ? '#dc2626' :
                                declaration.lateDays > 15 ? '#d97706' : '#dc2626'
                        }}>
                          {declaration.lateDays || 0} days
                        </span>
                      </td>
                      <td style={{ padding: '12px 16px', color: '#dc2626', fontWeight: '500' }}>
                        RWF {declaration.penaltyAmount?.toLocaleString() || '0'}
                      </td>
                      <td style={{ padding: '12px 16px', color: '#374151' }}>
                        {declaration.province || 'N/A'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination Controls */}
          {pagination.totalPages > 1 && (
            <div style={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: '8px',
              marginTop: '24px',
              padding: '16px'
            }}>
              <button
                onClick={() => handlePageChange(pagination.currentPage - 1)}
                disabled={pagination.currentPage === 0}
                style={{
                  padding: '8px 12px',
                  border: '1px solid #d1d5db',
                  borderRadius: '4px',
                  background: pagination.currentPage === 0 ? '#f9fafb' : 'white',
                  color: pagination.currentPage === 0 ? '#9ca3af' : '#374151',
                  cursor: pagination.currentPage === 0 ? 'not-allowed' : 'pointer'
                }}
              >
                Previous
              </button>

              {Array.from({ length: Math.min(5, pagination.totalPages) }, (_, i) => {
                const pageNum = Math.max(0, Math.min(pagination.currentPage - 2, pagination.totalPages - 5)) + i;
                if (pageNum >= pagination.totalPages) return null;

                return (
                  <button
                    key={pageNum}
                    onClick={() => handlePageChange(pageNum)}
                    style={{
                      padding: '8px 12px',
                      border: '1px solid #d1d5db',
                      borderRadius: '4px',
                      background: pageNum === pagination.currentPage ? '#1e40af' : 'white',
                      color: pageNum === pagination.currentPage ? 'white' : '#374151',
                      cursor: 'pointer'
                    }}
                  >
                    {pageNum + 1}
                  </button>
                );
              })}

              <button
                onClick={() => handlePageChange(pagination.currentPage + 1)}
                disabled={pagination.currentPage >= pagination.totalPages - 1}
                style={{
                  padding: '8px 12px',
                  border: '1px solid #d1d5db',
                  borderRadius: '4px',
                  background: pagination.currentPage >= pagination.totalPages - 1 ? '#f9fafb' : 'white',
                  color: pagination.currentPage >= pagination.totalPages - 1 ? '#9ca3af' : '#374151',
                  cursor: pagination.currentPage >= pagination.totalPages - 1 ? 'not-allowed' : 'pointer'
                }}
              >
                Next
              </button>
            </div>
          )} 

          </OperationalPageContent>

        </>
      )}
    </MainLayout>
  );
};

export default LateDeclaration;
