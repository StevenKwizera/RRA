import React, { useEffect, useState } from 'react';
import { publicationsAPI } from '../../services/api';

const PublishedTaxpayers = ({ canPublish = true, title, subtitle }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busyKey, setBusyKey] = useState(null);

  const fetchOverview = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await publicationsAPI.getOverview(6);
      if (response.success) {
        setData(response.data);
      } else {
        setError(response.message || 'Failed to load publications');
      }
    } catch (err) {
      setError(err.message || 'Failed to load publications');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOverview();
  }, []);

  const handleToggle = async (type, id, published) => {
    const key = `${type}-${id}`;
    setBusyKey(key);
    try {
      if (type === 'paid') {
        await publicationsAPI.setPaidPublished(id, published);
      } else if (type === 'late') {
        await publicationsAPI.setLatePublished(id, published);
      } else if (type === 'audit') {
        await publicationsAPI.setAuditPublished(id, published);
      }
      await fetchOverview();
    } catch (err) {
      alert(err.message || 'Failed to update publication');
    } finally {
      setBusyKey(null);
    }
  };

  const renderList = (items, type, isPublished) => {
    if (!items || items.length === 0) {
      return <div style={{ color: '#94a3b8', fontSize: '13px' }}>No records</div>;
    }

    return items.map((item) => (
      <div key={item.id} style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '10px 12px',
        borderRadius: '8px',
        border: '1px solid #e2e8f0',
        background: isPublished ? '#f0fdf4' : 'white',
        marginBottom: '8px'
      }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
          <div style={{ fontWeight: '600', color: '#0f172a' }}>
            {item.taxpayerName || item.taxpayerId || item.caseId}
          </div>
          <div style={{ fontSize: '12px', color: '#64748b' }}>
            {type === 'paid' && `Paid: RWF ${item.amount?.toLocaleString?.() || item.amount || '0'}`}
            {type === 'late' && `Late Days: ${item.lateDays || 0}`}
            {type === 'audit' && `Audit Status: ${item.status || 'N/A'}`}
          </div>
        </div>
        {canPublish ? (
          <button
            className={`action-btn ${isPublished ? 'edit' : 'approve'}`}
            disabled={busyKey === `${type}-${item.id}`}
            onClick={() => handleToggle(type, item.id, !isPublished)}
            style={{ minWidth: '110px' }}
          >
            {busyKey === `${type}-${item.id}` ? 'Saving...' : isPublished ? 'Unpublish' : 'Publish'}
          </button>
        ) : (
          <span style={{ fontSize: 12, fontWeight: 600, color: isPublished ? '#059669' : '#64748b' }}>
            {isPublished ? 'Published' : 'Not published'}
          </span>
        )}
      </div>
    ));
  };

  return (
    <div className="breakdown-grid" style={{ marginTop: '20px' }}>
      <h3>{title || 'Published Taxpayer Names'}</h3>
      <p style={{ color: '#64748b', marginTop: '-6px', marginBottom: '16px' }}>
        {subtitle || (canPublish
          ? 'Publish or unpublish paid, late, and audit taxpayers for operational visibility.'
          : 'Review published taxpayer names. Publishing is handled by managers.')}
      </p>

      {loading && (
        <div style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>
          Loading publications...
        </div>
      )}

      {error && (
        <div style={{ background: '#fef2f2', color: '#dc2626', padding: '12px', borderRadius: '8px' }}>
          {error}
        </div>
      )}

      {!loading && !error && data && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '14px' }}>
            <h4 style={{ margin: '0 0 10px 0' }}>Paid Taxpayers</h4>
            <div style={{ marginBottom: '12px' }}>
              <div style={{ fontSize: '12px', fontWeight: '700', color: '#059669', textTransform: 'uppercase', marginBottom: '8px' }}>
                Published
              </div>
              {renderList(data.paidPublished, 'paid', true)}
            </div>
            <div>
              <div style={{ fontSize: '12px', fontWeight: '700', color: '#0f172a', textTransform: 'uppercase', marginBottom: '8px' }}>
                Candidates
              </div>
              {renderList(data.paidCandidates, 'paid', false)}
            </div>
          </div>

          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '14px' }}>
            <h4 style={{ margin: '0 0 10px 0' }}>Late Declarations</h4>
            <div style={{ marginBottom: '12px' }}>
              <div style={{ fontSize: '12px', fontWeight: '700', color: '#dc2626', textTransform: 'uppercase', marginBottom: '8px' }}>
                Published
              </div>
              {renderList(data.latePublished, 'late', true)}
            </div>
            <div>
              <div style={{ fontSize: '12px', fontWeight: '700', color: '#0f172a', textTransform: 'uppercase', marginBottom: '8px' }}>
                Candidates
              </div>
              {renderList(data.lateCandidates, 'late', false)}
            </div>
          </div>

          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '14px' }}>
            <h4 style={{ margin: '0 0 10px 0' }}>Audit Cases</h4>
            <div style={{ marginBottom: '12px' }}>
              <div style={{ fontSize: '12px', fontWeight: '700', color: '#7c3aed', textTransform: 'uppercase', marginBottom: '8px' }}>
                Published
              </div>
              {renderList(data.auditPublished, 'audit', true)}
            </div>
            <div>
              <div style={{ fontSize: '12px', fontWeight: '700', color: '#0f172a', textTransform: 'uppercase', marginBottom: '8px' }}>
                Candidates
              </div>
              {renderList(data.auditCandidates, 'audit', false)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PublishedTaxpayers;
