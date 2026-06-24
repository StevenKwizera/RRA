import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { taxpayersAPI } from '../../services/api';

import { formatRwf } from '../../utils/currency';

const formatMoney = (value) => formatRwf(value, { maximumFractionDigits: 2 });

const TaxpayerLookupPanel = ({ role }) => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [taxpayers, setTaxpayers] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const hubPath = role === 'MANAGER' || role === 'ANALYST' ? '/tax-operations' : '/admin';

  useEffect(() => {
    const timer = setTimeout(async () => {
      try {
        setLoading(true);
        setError('');
        const response = await taxpayersAPI.getAll(query);
        setTaxpayers(response?.data || []);
      } catch (err) {
        setError(err.message || 'Failed to load taxpayers');
        setTaxpayers([]);
      } finally {
        setLoading(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const openProfile = async (taxpayerId) => {
    try {
      setError('');
      const response = await taxpayersAPI.getById(taxpayerId);
      setProfile(response?.data || null);
    } catch (err) {
      setError(err.message || 'Failed to load taxpayer profile');
      setProfile(null);
    }
  };

  return (
    <div className="taxpayer-lookup-panel">
      <div className="taxpayer-lookup-panel__header">
        <div>
          <h3>Taxpayer Information</h3>
          <p>Search taxpayers with tax payments, declarations, or audit activity.</p>
        </div>
        <button type="button" className="export-btn excel" onClick={() => navigate(hubPath)}>
          Open full registry
        </button>
      </div>

      <input
        className="form-input"
        type="search"
        placeholder="Search by taxpayer ID or name..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />

      {error && <div className="taxpayer-lookup-panel__error">{error}</div>}

      <div className="taxpayer-lookup-panel__body">
        <div className="taxpayer-lookup-panel__list">
          {loading && <div className="taxpayer-lookup-panel__empty">Searching...</div>}
          {!loading && taxpayers.length === 0 && (
            <div className="taxpayer-lookup-panel__empty">No taxpayers found.</div>
          )}
          {taxpayers.slice(0, 8).map((item) => (
            <button
              key={item.taxpayerId}
              type="button"
              className="taxpayer-lookup-panel__item"
              onClick={() => openProfile(item.taxpayerId)}
            >
              <div>
                <strong>{item.taxpayerName || item.taxpayerId}</strong>
                <div className="taxpayer-lookup-panel__meta">{item.taxpayerId}</div>
              </div>
              <div className="taxpayer-lookup-panel__stats">
                <span>{item.totalCollections || 0} collections</span>
                <span>{item.lateDeclarations || 0} late</span>
              </div>
            </button>
          ))}
        </div>

        <div className="taxpayer-lookup-panel__profile">
          {!profile ? (
            <div className="taxpayer-lookup-panel__empty">Select a taxpayer to view collections, declarations, and audits.</div>
          ) : (
            <>
              <h4>{profile.taxpayerName || profile.taxpayerId}</h4>
              <div className="taxpayer-lookup-panel__profile-grid">
                <div><span>Taxpayer ID</span><strong>{profile.taxpayerId}</strong></div>
                <div><span>Total Collected</span><strong>{formatMoney(profile.totalCollected)}</strong></div>
                <div><span>Total Declared</span><strong>{formatMoney(profile.totalDeclared)}</strong></div>
                <div><span>Audit Cases</span><strong>{profile.auditCases || 0}</strong></div>
                <div><span>Late Declarations</span><strong>{profile.lateDeclarations || 0}</strong></div>
                <div><span>Active Audits</span><strong>{profile.currentAuditCases || 0}</strong></div>
              </div>
              <div className="taxpayer-lookup-panel__sections">
                <div>
                  <h5>Recent Collections ({profile.collections?.length || 0})</h5>
                  {(profile.collections || []).slice(0, 3).map((c) => (
                    <div key={c.id} className="taxpayer-lookup-panel__row">
                      <span>{c.taxType?.replace(/_/g, ' ')}</span>
                      <span>{formatMoney(c.amount)}</span>
                    </div>
                  ))}
                </div>
                <div>
                  <h5>Recent Declarations ({profile.declarations?.length || 0})</h5>
                  {(profile.declarations || []).slice(0, 3).map((d) => (
                    <div key={d.id} className="taxpayer-lookup-panel__row">
                      <span>{d.declarationNumber}</span>
                      <span>{d.isLate ? 'Late' : d.status}</span>
                    </div>
                  ))}
                </div>
                <div>
                  <h5>Audit Cases ({profile.audits?.length || 0})</h5>
                  {(profile.audits || []).slice(0, 3).map((a) => (
                    <div key={a.id} className="taxpayer-lookup-panel__row">
                      <span>{a.caseId}</span>
                      <span>{a.status}</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default TaxpayerLookupPanel;
