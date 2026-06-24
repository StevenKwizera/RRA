import React, { useEffect, useMemo, useState } from 'react';
import { dashboardAPI, declarationsAPI, taxesAPI, taxpayersAPI } from '../../services/api';
import PublishedTaxpayers from '../Dashboard/PublishedTaxpayers';
import { formatRwf } from '../../utils/currency';

const TAX_TYPES = [
  ['VAT', 'VAT'],
  ['INCOME_TAX', 'Income Tax'],
  ['CORPORATE_TAX', 'Corporate Tax'],
  ['CUSTOMS_DUTY', 'Customs Duty'],
  ['EXCISE_DUTY', 'Excise Duty'],
  ['PROPERTY_TAX', 'Property Tax'],
  ['WITHHOLDING_TAX', 'Withholding Tax'],
  ['OTHER', 'Other'],
];

const COLLECTION_STATUSES = ['PENDING', 'COMPLETED', 'VERIFIED', 'DISPUTED'];
const DECLARATION_STATUSES = ['PENDING', 'SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'LATE'];
const PROVINCES = ['Kigali', 'Northern', 'Southern', 'Eastern', 'Western'];

const today = () => new Date().toISOString().slice(0, 10);

const clampDate = (value, minDate) => {
  if (!value || value < minDate) return minDate;
  return value;
};

const normalizeDeclarationDates = (form) => {
  const minToday = today();
  const declarationDate = clampDate(form.declarationDate, minToday);
  const submissionDate = clampDate(form.submissionDate, minToday);
  const dueMin = declarationDate >= minToday ? declarationDate : minToday;
  const dueDate = clampDate(form.dueDate, dueMin);
  return { ...form, declarationDate, submissionDate, dueDate };
};

const validateDeclarationDates = (form) => {
  const minToday = today();
  if (form.declarationDate < minToday) {
    return 'Declaration date cannot be in the past. Choose today or a future date.';
  }
  if (form.submissionDate < minToday) {
    return 'Submission date cannot be in the past. Choose today or a future date.';
  }
  const dueMin = form.declarationDate >= minToday ? form.declarationDate : minToday;
  if (form.dueDate < dueMin) {
    return 'Due date cannot be before the declaration date.';
  }
  return null;
};

const statusBadgeClass = (status) => {
  const map = {
    APPROVED: 'decl-badge decl-badge--success',
    SUBMITTED: 'decl-badge decl-badge--info',
    UNDER_REVIEW: 'decl-badge decl-badge--warning',
    PENDING: 'decl-badge decl-badge--neutral',
    REJECTED: 'decl-badge decl-badge--danger',
    LATE: 'decl-badge decl-badge--danger',
  };
  return map[status] || 'decl-badge decl-badge--neutral';
};

const emptyCollection = () => ({
  taxType: 'VAT',
  amount: '',
  collectionDate: today(),
  taxpayerId: '',
  taxpayerName: '',
  province: 'Kigali',
  status: 'COMPLETED',
});

const emptyDeclaration = () => ({
  declarationNumber: '',
  taxpayerId: '',
  taxpayerName: '',
  taxType: 'VAT',
  declaredAmount: '',
  declarationDate: today(),
  dueDate: today(),
  submissionDate: today(),
  status: 'SUBMITTED',
  province: 'Kigali',
  fiscalYear: new Date().getFullYear(),
});

const formatMoney = (value) => formatRwf(value, { maximumFractionDigits: 2 });
const formatDate = (value) => (value ? new Date(value).toLocaleDateString() : 'N/A');

const InputRow = ({ label, children }) => (
  <label className="form-group" style={{ display: 'grid', gap: '6px' }}>
    <span className="form-label-bold">{label}</span>
    {children}
  </label>
);

const AdminWorkspace = ({
  defaultTab = 'overview',
  compact = false,
  canManage = true,
  canPublish = false,
  workspaceTitle,
  workspaceSubtitle,
}) => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState(defaultTab);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [collections, setCollections] = useState([]);
  const [declarations, setDeclarations] = useState([]);
  const [auditSummary, setAuditSummary] = useState(null);
  const [stats, setStats] = useState(null);
  const [summary, setSummary] = useState(null);
  const [taxpayers, setTaxpayers] = useState([]);
  const [selectedTaxpayerId, setSelectedTaxpayerId] = useState('');
  const [taxpayerProfile, setTaxpayerProfile] = useState(null);
  const [taxpayerSearch, setTaxpayerSearch] = useState('');
  const [collectionId, setCollectionId] = useState(null);
  const [declarationId, setDeclarationId] = useState(null);
  const [collectionForm, setCollectionForm] = useState(emptyCollection());
  const [declarationForm, setDeclarationForm] = useState(emptyDeclaration());
  const [declarationSearch, setDeclarationSearch] = useState('');
  const [declarationStatusFilter, setDeclarationStatusFilter] = useState('');
  const [declarationLateFilter, setDeclarationLateFilter] = useState('all');
  const minSelectableDate = today();

  const loadData = async () => {
    try {
      setLoading(true);
      setError('');
      const [colRes, decRes, statsRes, auditRes, summaryRes, taxpayerRes] = await Promise.all([
        taxesAPI.getAll({ page: 0, size: 500 }),
        declarationsAPI.getAll({ page: 0, size: 500 }),
        dashboardAPI.getStats('month'),
        dashboardAPI.getAuditSummary('month'),
        declarationsAPI.getSummary({}),
        taxpayersAPI.getAll(taxpayerSearch),
      ]);
      setCollections(colRes?.data?.collections || []);
      setDeclarations(decRes?.data?.declarations || []);
      setStats(statsRes?.data || null);
      setAuditSummary(auditRes?.data || null);
      setSummary(summaryRes?.data || null);
      setTaxpayers(taxpayerRes?.data || []);
      if (!selectedTaxpayerId && taxpayerRes?.data?.length) {
        setSelectedTaxpayerId(taxpayerRes.data[0].taxpayerId);
      }
    } catch (err) {
      setError(err.message || 'Failed to load admin data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    const timer = setTimeout(async () => {
      try {
        const response = await taxpayersAPI.getAll(taxpayerSearch);
        setTaxpayers(response?.data || []);
        if (response?.data?.length && !selectedTaxpayerId) {
          setSelectedTaxpayerId(response.data[0].taxpayerId);
        }
      } catch (err) {
        setError(err.message || 'Failed to load taxpayer registry');
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [taxpayerSearch, selectedTaxpayerId]);

  useEffect(() => {
    if (taxpayers.length === 0) {
      setSelectedTaxpayerId('');
      setTaxpayerProfile(null);
      return;
    }

    const stillVisible = taxpayers.some((item) => item.taxpayerId === selectedTaxpayerId);
    if (!selectedTaxpayerId || !stillVisible) {
      setSelectedTaxpayerId(taxpayers[0].taxpayerId);
    }
  }, [taxpayers, selectedTaxpayerId]);

  useEffect(() => {
    if (!selectedTaxpayerId) {
      setTaxpayerProfile(null);
      return;
    }

    const loadProfile = async () => {
      try {
        const response = await taxpayersAPI.getById(selectedTaxpayerId);
        setTaxpayerProfile(response?.data || null);
      } catch (err) {
        setError(err.message || 'Failed to load taxpayer profile');
      }
    };

    loadProfile();
  }, [selectedTaxpayerId]);

  useEffect(() => {
    setTab(defaultTab);
  }, [defaultTab]);

  const refresh = async () => loadData();

  const lateDeclarations = declarations.filter((d) => Boolean(d.isLate));

  const patchDeclarationForm = (partial) => {
    setDeclarationForm((prev) => normalizeDeclarationDates({ ...prev, ...partial }));
  };

  const filteredDeclarations = useMemo(() => {
    const query = declarationSearch.trim().toLowerCase();
    return declarations
      .filter((item) => {
        if (declarationStatusFilter && item.status !== declarationStatusFilter) return false;
        if (declarationLateFilter === 'late' && !item.isLate) return false;
        if (declarationLateFilter === 'ontime' && item.isLate) return false;
        if (!query) return true;
        return (
          String(item.declarationNumber || '').toLowerCase().includes(query)
          || String(item.taxpayerName || '').toLowerCase().includes(query)
          || String(item.taxpayerId || '').toLowerCase().includes(query)
          || String(item.taxType || '').toLowerCase().includes(query)
        );
      })
      .sort((a, b) => new Date(b.declarationDate || 0) - new Date(a.declarationDate || 0));
  }, [declarations, declarationSearch, declarationStatusFilter, declarationLateFilter]);
  const collectionBreakdown = TAX_TYPES.map(([value, label]) => {
    const rows = collections.filter((item) => item.taxType === value);
    return { value, label, count: rows.length, total: rows.reduce((sum, item) => sum + Number(item.amount || 0), 0) };
  });
  const declarationBreakdown = TAX_TYPES.map(([value, label]) => ({
    value,
    label,
    count: declarations.filter((item) => item.taxType === value).length,
  }));

  const saveCollection = async (event) => {
    event.preventDefault();
    try {
      setSaving(true);
      setError('');
      setMessage('');
      const payload = { ...collectionForm, amount: Number(collectionForm.amount) };
      if (collectionId) {
        await taxesAPI.update(collectionId, payload);
        setMessage('Tax collection updated successfully.');
      } else {
        await taxesAPI.create(payload);
        setMessage('Tax collection recorded successfully.');
      }
      setCollectionId(null);
      setCollectionForm(emptyCollection());
      await refresh();
      setTab('overview');
    } catch (err) {
      setError(err.message || 'Failed to save tax collection');
    } finally {
      setSaving(false);
    }
  };

  const saveDeclaration = async (event) => {
    event.preventDefault();
    const dateError = validateDeclarationDates(declarationForm);
    if (dateError) {
      setError(dateError);
      return;
    }

    try {
      setSaving(true);
      setError('');
      setMessage('');
      const late = declarationForm.submissionDate && declarationForm.dueDate && new Date(declarationForm.submissionDate) > new Date(declarationForm.dueDate);
      const payload = {
        ...declarationForm,
        declaredAmount: Number(declarationForm.declaredAmount),
        fiscalYear: Number(declarationForm.fiscalYear) || new Date().getFullYear(),
        status: late ? 'LATE' : declarationForm.status,
      };
      if (declarationId) {
        await declarationsAPI.update(declarationId, payload);
        setMessage('Declaration updated successfully.');
      } else {
        await declarationsAPI.create(payload);
        setMessage('Declaration recorded successfully.');
      }
      setDeclarationId(null);
      setDeclarationForm(emptyDeclaration());
      await refresh();
      setTab('overview');
    } catch (err) {
      setError(err.message || 'Failed to save declaration');
    } finally {
      setSaving(false);
    }
  };

  const editCollection = (item) => {
    setTab('collections');
    setCollectionId(item.id);
    setCollectionForm({
      taxType: item.taxType || 'VAT',
      amount: item.amount ?? '',
      collectionDate: clampDate(item.collectionDate || today(), minSelectableDate),
      taxpayerId: item.taxpayerId || '',
      taxpayerName: item.taxpayerName || '',
      province: item.province || 'Kigali',
      status: item.status || 'COMPLETED',
    });
  };

  const editDeclaration = (item) => {
    setTab('declarations');
    setDeclarationId(item.id);
    setDeclarationForm(normalizeDeclarationDates({
      declarationNumber: item.declarationNumber || '',
      taxpayerId: item.taxpayerId || '',
      taxpayerName: item.taxpayerName || '',
      taxType: item.taxType || 'VAT',
      declaredAmount: item.declaredAmount ?? '',
      declarationDate: item.declarationDate || today(),
      dueDate: item.dueDate || today(),
      submissionDate: item.submissionDate || today(),
      status: item.status || 'SUBMITTED',
      province: item.province || 'Kigali',
      fiscalYear: item.fiscalYear || new Date().getFullYear(),
    }));
  };

  const removeCollection = async (id) => {
    if (!window.confirm('Delete this tax collection?')) return;
    try {
      setSaving(true);
      await taxesAPI.delete(id);
      setMessage('Tax collection deleted.');
      await refresh();
    } catch (err) {
      setError(err.message || 'Failed to delete tax collection');
    } finally {
      setSaving(false);
    }
  };

  const removeDeclaration = async (id) => {
    if (!window.confirm('Delete this declaration?')) return;
    try {
      setSaving(true);
      await declarationsAPI.delete(id);
      setMessage('Declaration deleted.');
      await refresh();
    } catch (err) {
      setError(err.message || 'Failed to delete declaration');
    } finally {
      setSaving(false);
    }
  };

  const overviewCards = [
    { title: 'Total Collected', value: stats?.collected || formatMoney(collections.reduce((sum, item) => sum + Number(item.amount || 0), 0)) },
    { title: 'Total Declarations', value: stats?.declarations || String(declarations.length) },
    { title: 'Late Declarations', value: stats?.lateDeclarations || String(lateDeclarations.length) },
    { title: 'In Audit', value: String(auditSummary?.totalCases || 0) },
  ];

  const panelStyle = compact
    ? { marginTop: 24, padding: 24, borderRadius: 20, background: '#f8fafc', border: '1px solid #dbe4f0' }
    : {};

  return (
    <div style={panelStyle}>
      {(compact || workspaceTitle) && (
        <div style={{ marginBottom: 20 }}>
          <h2 style={{ margin: 0, color: '#0f172a' }}>
            {workspaceTitle || (canPublish ? 'Tax Operations Workspace' : 'Integrated Admin Workspace')}
          </h2>
          <p style={{ margin: '8px 0 0', color: '#64748b' }}>
            {workspaceSubtitle || (canPublish
              ? 'Record tax, manage declarations, review taxpayers, and publish names for team visibility.'
              : 'Record tax collections and declarations, then review taxpayer activity.')}
          </p>
        </div>
      )}

      {message && <div style={{ marginBottom: 16, padding: 12, background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: 8 }}>{message}</div>}
      {error && <div style={{ marginBottom: 16, padding: 12, background: '#eff6ff', border: '1px solid #3b82f6', borderRadius: 8 }}>{error}</div>}

      <div style={{ display: 'flex', gap: 10, marginBottom: 20, flexWrap: 'wrap' }}>
        {[
          ['overview', 'Overview'],
          ['taxpayers', 'Taxpayers'],
          ['collections', 'Tax Collections'],
          ['declarations', 'Declarations'],
          ...(canPublish ? [['publications', 'Publish Taxpayers']] : []),
        ].map(([id, label]) => (
          <button key={id} className="action-btn edit" onClick={() => setTab(id)} style={{ background: tab === id ? '#1e40af' : 'white', color: tab === id ? 'white' : '#1e40af' }}>
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div style={{ padding: 40, textAlign: 'center', color: '#64748b' }}>Loading admin dashboard...</div>
      ) : (
        <>
          {tab === 'overview' && (
            <>
              <div className="stats-grid">
                {overviewCards.map((card) => (
                  <div key={card.title} className="stat-card primary">
                    <h3>{card.title}</h3>
                    <div className="stat-value">{card.value}</div>
                  </div>
                ))}
              </div>

              <div className="dashboard-grid" style={{ gridTemplateColumns: '1fr 1fr', marginTop: 24 }}>
                <div className="breakdown-grid">
                  <h3>Tax Type Coverage</h3>
                  <div style={{ display: 'grid', gap: 12, marginTop: 12 }}>
                    {collectionBreakdown.map((item) => (
                      <div key={item.value} className="breakdown-item">
                        <div>
                          <div className="label">{item.label}</div>
                          <small>{item.count} records</small>
                        </div>
                        <span className="value">{formatMoney(item.total)}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="breakdown-grid">
                  <h3>Audit Snapshot</h3>
                  <div style={{ display: 'grid', gap: 12, marginTop: 12 }}>
                    <div className="breakdown-item"><span className="label">Scheduled</span><span className="value">{auditSummary?.scheduled ?? 0}</span></div>
                    <div className="breakdown-item"><span className="label">In Progress</span><span className="value">{auditSummary?.inProgress ?? 0}</span></div>
                    <div className="breakdown-item"><span className="label">Pending Info</span><span className="value">{auditSummary?.pendingInfo ?? 0}</span></div>
                    <div className="breakdown-item"><span className="label">Review</span><span className="value">{auditSummary?.review ?? 0}</span></div>
                    <div className="breakdown-item"><span className="label">Closed</span><span className="value">{auditSummary?.closed ?? 0}</span></div>
                  </div>
                </div>
              </div>

              <div className="users-table-container" style={{ marginTop: 24 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <h3>Late Declarations</h3>
                  {canManage && (
                    <button className="action-btn edit" onClick={() => setTab('declarations')}>Open Declaration Manager</button>
                  )}
                </div>
                <table className="users-table">
                  <thead>
                    <tr>
                      <th>Declaration #</th>
                      <th>Tax Type</th>
                      <th>Amount</th>
                      <th>Late Days</th>
                      <th>Province</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lateDeclarations.slice(0, 8).map((item) => (
                      <tr key={item.id}>
                        <td>{item.declarationNumber}</td>
                        <td>{item.taxType?.replace('_', ' ')}</td>
                        <td>{formatMoney(item.declaredAmount)}</td>
                        <td>{item.lateDays || 0}</td>
                        <td>{item.province || 'N/A'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {tab === 'taxpayers' && (
            <div className="dashboard-grid" style={{ gridTemplateColumns: '0.9fr 1.1fr', gap: '20px' }}>
              <div className="breakdown-grid">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <h3>Taxpayer Registry</h3>
                  <span style={{ color: '#64748b', fontSize: 13 }}>{taxpayers.length} taxpayers</span>
                </div>

                <input
                  className="form-input"
                  placeholder="Search by taxpayer ID, name, tax type, or province"
                  value={taxpayerSearch}
                  onChange={(e) => setTaxpayerSearch(e.target.value)}
                  style={{ marginBottom: 12 }}
                />

                <div style={{ maxHeight: 680, overflow: 'auto', display: 'grid', gap: 10 }}>
                  {taxpayers.map((item) => (
                    <button
                      key={item.taxpayerId}
                      onClick={() => setSelectedTaxpayerId(item.taxpayerId)}
                      style={{
                        textAlign: 'left',
                        border: '1px solid #e2e8f0',
                        borderRadius: 12,
                        padding: 14,
                        background: selectedTaxpayerId === item.taxpayerId ? '#eff6ff' : 'white',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                        <div>
                          <div style={{ fontWeight: 700, color: '#0f172a' }}>{item.taxpayerName || item.taxpayerId}</div>
                          <div style={{ fontSize: 13, color: '#64748b' }}>{item.taxpayerId}</div>
                        </div>
                        <div style={{ fontSize: 12, fontWeight: 700, color: '#1e40af' }}>
                          {item.totalCollections || 0} collections
                        </div>
                      </div>
                      <div style={{ marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                        {(item.taxTypes || []).slice(0, 3).map((taxType) => (
                          <span key={taxType} style={{ fontSize: 12, padding: '4px 8px', borderRadius: 999, background: '#f8fafc', color: '#334155' }}>
                            {taxType.replace('_', ' ')}
                          </span>
                        ))}
                        <span style={{ fontSize: 12, padding: '4px 8px', borderRadius: 999, background: '#fef3c7', color: '#92400e' }}>
                          {item.lateDeclarations || 0} late
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="breakdown-grid">
                <h3>Taxpayer Profile</h3>
                {!taxpayerProfile ? (
                  <div style={{ padding: 24, color: '#64748b' }}>Select a taxpayer to view all details.</div>
                ) : (
                  <div style={{ display: 'grid', gap: 18 }}>
                    <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
                      <div className="stat-card primary">
                        <h3>Taxpayer ID</h3>
                        <div className="stat-value" style={{ fontSize: 18 }}>{taxpayerProfile.taxpayerId}</div>
                      </div>
                      <div className="stat-card">
                        <h3>Total Collected</h3>
                        <div className="stat-value" style={{ fontSize: 18 }}>{formatMoney(taxpayerProfile.totalCollected)}</div>
                      </div>
                      <div className="stat-card">
                        <h3>Total Declared</h3>
                        <div className="stat-value" style={{ fontSize: 18 }}>{formatMoney(taxpayerProfile.totalDeclared)}</div>
                      </div>
                      <div className="stat-card">
                        <h3>Audit Cases</h3>
                        <div className="stat-value" style={{ fontSize: 18 }}>{taxpayerProfile.auditCases || 0}</div>
                      </div>
                      <div className="stat-card">
                        <h3>Late Declarations</h3>
                        <div className="stat-value" style={{ fontSize: 18 }}>{taxpayerProfile.lateDeclarations || 0}</div>
                      </div>
                      <div className="stat-card">
                        <h3>Active Audits</h3>
                        <div className="stat-value" style={{ fontSize: 18 }}>{taxpayerProfile.currentAuditCases || 0}</div>
                      </div>
                    </div>

                    <div className="breakdown-item">
                      <div>
                        <div className="label">Taxpayer Name</div>
                        <small>{taxpayerProfile.taxpayerName || 'N/A'}</small>
                      </div>
                      <span className="value">{taxpayerProfile.lastActivity ? formatDate(taxpayerProfile.lastActivity) : 'N/A'}</span>
                    </div>

                    <div className="breakdown-item">
                      <div>
                        <div className="label">Tax Types</div>
                        <small>{(taxpayerProfile.taxTypes || []).join(', ') || 'N/A'}</small>
                      </div>
                    </div>

                    <div className="breakdown-item">
                      <div>
                        <div className="label">Provinces</div>
                        <small>{(taxpayerProfile.provinces || []).join(', ') || 'N/A'}</small>
                      </div>
                    </div>

                    <div className="dashboard-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
                      <div className="breakdown-grid">
                        <h3>Collections</h3>
                        <div style={{ maxHeight: 260, overflow: 'auto' }}>
                          {(taxpayerProfile.collections || []).map((item) => (
                            <div key={item.id} className="breakdown-item">
                              <div>
                                <div className="label">{item.taxType?.replace('_', ' ')}</div>
                                <small>{formatDate(item.collectionDate)} - {item.status || 'N/A'}</small>
                              </div>
                              <span className="value">{formatMoney(item.amount)}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="breakdown-grid">
                        <h3>Declarations</h3>
                        <div style={{ maxHeight: 260, overflow: 'auto' }}>
                          {(taxpayerProfile.declarations || []).map((item) => (
                            <div key={item.id} className="breakdown-item">
                              <div>
                                <div className="label">{item.declarationNumber}</div>
                                <small>{item.taxType?.replace('_', ' ')} - {item.status || 'N/A'}</small>
                              </div>
                              <span className="value">{item.isLate ? `${item.lateDays || 0} late` : 'On time'}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="breakdown-grid">
                      <h3>Audit Cases</h3>
                      <div style={{ maxHeight: 260, overflow: 'auto' }}>
                        {(taxpayerProfile.audits || []).map((item) => (
                          <div key={item.id} className="breakdown-item">
                            <div>
                              <div className="label">{item.caseId}</div>
                              <small>{item.auditType || 'N/A'} - {item.status || 'N/A'} - {item.riskLevel || 'N/A'}</small>
                            </div>
                            <span className="value">{formatDate(item.startDate)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'publications' && canPublish && (
            <PublishedTaxpayers
              canPublish
              title="Publish Taxpayer Names"
              subtitle="Managers publish paid, late, and audit taxpayers so the wider team can monitor them."
            />
          )}

          {tab === 'collections' && (
            <div className="dashboard-grid" style={{ gridTemplateColumns: canManage ? '1fr 1fr' : '1fr' }}>
              {canManage && (
              <div className="breakdown-grid">
                <h3>{collectionId ? 'Edit Tax Collection' : 'Record New Tax Collection'}</h3>
                <form onSubmit={saveCollection} style={{ display: 'grid', gap: 12, marginTop: 12 }}>
                  <InputRow label="Tax Type">
                    <select className="form-input" value={collectionForm.taxType} onChange={(e) => setCollectionForm({ ...collectionForm, taxType: e.target.value })} required>
                      {TAX_TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </select>
                  </InputRow>
                  <InputRow label="Amount"><input className="form-input" type="number" min="0" step="0.01" value={collectionForm.amount} onChange={(e) => setCollectionForm({ ...collectionForm, amount: e.target.value })} required /></InputRow>
                  <InputRow label="Collection Date">
                    <input
                      className="form-input"
                      type="date"
                      min={minSelectableDate}
                      value={collectionForm.collectionDate}
                      onChange={(e) => setCollectionForm({ ...collectionForm, collectionDate: clampDate(e.target.value, minSelectableDate) })}
                      required
                    />
                    <small className="form-hint">Today or a future date only</small>
                  </InputRow>
                  <InputRow label="Taxpayer ID"><input className="form-input" value={collectionForm.taxpayerId} onChange={(e) => setCollectionForm({ ...collectionForm, taxpayerId: e.target.value })} required /></InputRow>
                  <InputRow label="Taxpayer Name"><input className="form-input" value={collectionForm.taxpayerName} onChange={(e) => setCollectionForm({ ...collectionForm, taxpayerName: e.target.value })} required /></InputRow>
                  <InputRow label="Province">
                    <select className="form-input" value={collectionForm.province} onChange={(e) => setCollectionForm({ ...collectionForm, province: e.target.value })}>
                      {PROVINCES.map((province) => <option key={province} value={province}>{province}</option>)}
                    </select>
                  </InputRow>
                  <InputRow label="Status">
                    <select className="form-input" value={collectionForm.status} onChange={(e) => setCollectionForm({ ...collectionForm, status: e.target.value })}>
                      {COLLECTION_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
                    </select>
                  </InputRow>
                  <button className="login-button" type="submit" disabled={saving}>{saving ? 'Saving...' : collectionId ? 'Update Collection' : 'Record Collection'}</button>
                  {collectionId && <button type="button" className="action-btn delete" onClick={() => { setCollectionId(null); setCollectionForm(emptyCollection()); }}>Cancel Edit</button>}
                </form>
              </div>
              )}

              <div className="breakdown-grid">
                <h3>All Tax Collections</h3>
                <div style={{ maxHeight: 650, overflow: 'auto', marginTop: 12 }}>
                  <table className="users-table">
                    <thead>
                      <tr>
                        <th>Tax Type</th>
                        <th>Amount</th>
                        <th>Taxpayer</th>
                        <th>Date</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {collections.map((item) => (
                        <tr key={item.id}>
                          <td>{item.taxType?.replace('_', ' ')}</td>
                          <td>{formatMoney(item.amount)}</td>
                          <td>{item.taxpayerName || item.taxpayerId || 'N/A'}</td>
                          <td>{formatDate(item.collectionDate)}</td>
                          <td>{item.status || 'N/A'}</td>
                          <td>
                            {canManage ? (
                              <>
                                <button className="action-btn edit" onClick={() => editCollection(item)} style={{ marginRight: 8 }}>Edit</button>
                                <button className="action-btn delete" onClick={() => removeCollection(item.id)}>Delete</button>
                              </>
                            ) : (
                              <span style={{ color: '#64748b', fontSize: 12 }}>View only</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {tab === 'declarations' && (
            <>
              <div className="dashboard-grid" style={{ gridTemplateColumns: canManage ? '1fr 1fr' : '1fr' }}>
                {canManage && (
                <div className="breakdown-grid">
                  <h3>{declarationId ? 'Edit Declaration' : 'Record New Declaration'}</h3>
                  <form onSubmit={saveDeclaration} style={{ display: 'grid', gap: 12, marginTop: 12 }}>
                    <InputRow label="Declaration Number"><input className="form-input" value={declarationForm.declarationNumber} onChange={(e) => setDeclarationForm({ ...declarationForm, declarationNumber: e.target.value })} required /></InputRow>
                    <InputRow label="Tax Type">
                      <select className="form-input" value={declarationForm.taxType} onChange={(e) => setDeclarationForm({ ...declarationForm, taxType: e.target.value })} required>
                        {TAX_TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                      </select>
                    </InputRow>
                    <InputRow label="Taxpayer ID"><input className="form-input" value={declarationForm.taxpayerId} onChange={(e) => setDeclarationForm({ ...declarationForm, taxpayerId: e.target.value })} required /></InputRow>
                    <InputRow label="Taxpayer Name"><input className="form-input" value={declarationForm.taxpayerName} onChange={(e) => setDeclarationForm({ ...declarationForm, taxpayerName: e.target.value })} required /></InputRow>
                    <InputRow label="Declared Amount"><input className="form-input" type="number" min="0" step="0.01" value={declarationForm.declaredAmount} onChange={(e) => setDeclarationForm({ ...declarationForm, declaredAmount: e.target.value })} required /></InputRow>
                    <InputRow label="Declaration Date">
                      <input
                        className="form-input"
                        type="date"
                        min={minSelectableDate}
                        value={declarationForm.declarationDate}
                        onChange={(e) => patchDeclarationForm({ declarationDate: e.target.value })}
                        required
                      />
                      <small className="form-hint">Today or a future date only</small>
                    </InputRow>
                    <InputRow label="Due Date">
                      <input
                        className="form-input"
                        type="date"
                        min={declarationForm.declarationDate >= minSelectableDate ? declarationForm.declarationDate : minSelectableDate}
                        value={declarationForm.dueDate}
                        onChange={(e) => patchDeclarationForm({ dueDate: e.target.value })}
                        required
                      />
                      <small className="form-hint">Cannot be before declaration date</small>
                    </InputRow>
                    <InputRow label="Submission Date">
                      <input
                        className="form-input"
                        type="date"
                        min={minSelectableDate}
                        value={declarationForm.submissionDate}
                        onChange={(e) => patchDeclarationForm({ submissionDate: e.target.value })}
                        required
                      />
                      <small className="form-hint">Today or a future date only</small>
                    </InputRow>
                    <InputRow label="Status">
                      <select className="form-input" value={declarationForm.status} onChange={(e) => setDeclarationForm({ ...declarationForm, status: e.target.value })}>
                        {DECLARATION_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
                      </select>
                    </InputRow>
                    <InputRow label="Province">
                      <select className="form-input" value={declarationForm.province} onChange={(e) => setDeclarationForm({ ...declarationForm, province: e.target.value })}>
                        {PROVINCES.map((province) => <option key={province} value={province}>{province}</option>)}
                      </select>
                    </InputRow>
                    <InputRow label="Fiscal Year"><input className="form-input" type="number" value={declarationForm.fiscalYear} onChange={(e) => setDeclarationForm({ ...declarationForm, fiscalYear: e.target.value })} required /></InputRow>
                    <button className="login-button" type="submit" disabled={saving}>{saving ? 'Saving...' : declarationId ? 'Update Declaration' : 'Record Declaration'}</button>
                    {declarationId && <button type="button" className="action-btn delete" onClick={() => { setDeclarationId(null); setDeclarationForm(emptyDeclaration()); }}>Cancel Edit</button>}
                  </form>
                </div>
                )}

                <div className="declarations-registry">
                  <div className="declarations-registry__header">
                    <div>
                      <h3>All Declarations</h3>
                      <p className="declarations-registry__subtitle">
                        {filteredDeclarations.length} of {declarations.length} records
                      </p>
                    </div>
                  </div>

                  <div className="declarations-registry__filters">
                    <input
                      className="form-input"
                      type="search"
                      placeholder="Search number, taxpayer, or tax type..."
                      value={declarationSearch}
                      onChange={(e) => setDeclarationSearch(e.target.value)}
                    />
                    <select
                      className="form-input"
                      value={declarationStatusFilter}
                      onChange={(e) => setDeclarationStatusFilter(e.target.value)}
                    >
                      <option value="">All statuses</option>
                      {DECLARATION_STATUSES.map((status) => (
                        <option key={status} value={status}>{status.replace('_', ' ')}</option>
                      ))}
                    </select>
                    <select
                      className="form-input"
                      value={declarationLateFilter}
                      onChange={(e) => setDeclarationLateFilter(e.target.value)}
                    >
                      <option value="all">All filings</option>
                      <option value="ontime">On time only</option>
                      <option value="late">Late only</option>
                    </select>
                  </div>

                  <div className="declarations-registry__table-wrap">
                    <table className="declarations-registry__table">
                      <thead>
                        <tr>
                          <th>Declaration #</th>
                          <th>Taxpayer</th>
                          <th>Tax Type</th>
                          <th>Amount</th>
                          <th>Declared</th>
                          <th>Due</th>
                          <th>Status</th>
                          <th>Late</th>
                          {canManage && <th>Actions</th>}
                        </tr>
                      </thead>
                      <tbody>
                        {filteredDeclarations.length === 0 ? (
                          <tr>
                            <td colSpan={canManage ? 9 : 8} className="declarations-registry__empty">
                              No declarations match your filters.
                            </td>
                          </tr>
                        ) : (
                          filteredDeclarations.map((item) => (
                            <tr key={item.id}>
                              <td className="declarations-registry__number">{item.declarationNumber}</td>
                              <td>
                                <div className="declarations-registry__taxpayer">{item.taxpayerName || 'N/A'}</div>
                                <div className="declarations-registry__taxpayer-id">{item.taxpayerId}</div>
                              </td>
                              <td>{item.taxType?.replace(/_/g, ' ')}</td>
                              <td className="declarations-registry__amount">{formatMoney(item.declaredAmount)}</td>
                              <td>{formatDate(item.declarationDate)}</td>
                              <td>{formatDate(item.dueDate)}</td>
                              <td>
                                <span className={statusBadgeClass(item.status)}>{item.status || 'N/A'}</span>
                              </td>
                              <td>
                                <span className={item.isLate ? 'decl-badge decl-badge--danger' : 'decl-badge decl-badge--success'}>
                                  {item.isLate ? `${item.lateDays || 0} days` : 'On time'}
                                </span>
                              </td>
                              {canManage && (
                                <td className="declarations-registry__actions">
                                  <button type="button" className="action-btn edit" onClick={() => editDeclaration(item)}>Edit</button>
                                  <button type="button" className="action-btn delete" onClick={() => removeDeclaration(item.id)}>Delete</button>
                                </td>
                              )}
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              <div className="dashboard-grid" style={{ gridTemplateColumns: '1fr 1fr', marginTop: 24 }}>
                <div className="breakdown-grid">
                  <h3>Declaration Type Coverage</h3>
                  <div style={{ display: 'grid', gap: 12, marginTop: 12 }}>
                    {declarationBreakdown.map((item) => (
                      <div key={item.value} className="breakdown-item">
                        <div>
                          <div className="label">{item.label}</div>
                          <small>{item.count} records</small>
                        </div>
                        <span className="value">{item.count}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="breakdown-grid">
                  <h3>Current Summary</h3>
                  <div style={{ display: 'grid', gap: 12, marginTop: 12 }}>
                    <div className="breakdown-item"><span className="label">Approved</span><span className="value">{summary?.approvedCount ?? 0}</span></div>
                    <div className="breakdown-item"><span className="label">Under Review</span><span className="value">{summary?.underReviewCount ?? 0}</span></div>
                    <div className="breakdown-item"><span className="label">Pending</span><span className="value">{summary?.pendingCount ?? 0}</span></div>
                    <div className="breakdown-item"><span className="label">Late</span><span className="value">{summary?.lateCount ?? 0}</span></div>
                  </div>
                </div>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
};

export default AdminWorkspace;
