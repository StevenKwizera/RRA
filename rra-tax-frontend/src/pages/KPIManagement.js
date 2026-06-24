import React, { useEffect, useMemo, useState } from 'react';
import MainLayout from '../components/Layout/MainLayout';
import { kpisAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

const emptyKpi = {
  name: '',
  category: 'Compliance',
  targetValue: '',
  currentValue: '',
  thresholdValue: '',
  trend: 'STABLE',
  description: '',
  active: true,
};

const trendLabel = {
  UP: 'On Track',
  DOWN: 'At Risk',
  STABLE: 'Stable',
};

const trendColor = {
  UP: '#16a34a',
  DOWN: '#dc2626',
  STABLE: '#64748b',
};

const KPIManagement = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [kpis, setKpis] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingKpi, setEditingKpi] = useState(null);
  const [selectedKpi, setSelectedKpi] = useState(null);
  const [form, setForm] = useState(emptyKpi);

  const isManager = user?.role === 'MANAGER';

  const stats = useMemo(() => {
    const active = kpis.filter((item) => item.active).length;
    const onTrack = kpis.filter((item) => item.status === 'On Track').length;
    const atRisk = kpis.filter((item) => item.status === 'At Risk').length;
    return { total: kpis.length, active, onTrack, atRisk };
  }, [kpis]);

  const loadKpis = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await kpisAPI.getAll();
      const rows = Array.isArray(response?.data) ? response.data : [];
      setKpis(rows);
      setSelectedKpi((current) => {
        if (!current) return rows[0] || null;
        return rows.find((item) => item.id === current.id) || rows[0] || null;
      });
    } catch (err) {
      setError(err.message || 'Failed to load KPIs');
      setKpis([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isManager) {
      setLoading(false);
      return;
    }
    loadKpis();
  }, [isManager]);

  const openCreateModal = () => {
    setEditingKpi(null);
    setForm(emptyKpi);
    setShowModal(true);
    setSuccess('');
    setError('');
  };

  const openEditModal = (kpi) => {
    setEditingKpi(kpi);
    setForm({
      name: kpi.name || '',
      category: kpi.category || 'Compliance',
      targetValue: kpi.targetValue || '',
      currentValue: kpi.currentValue || '',
      thresholdValue: kpi.thresholdValue || '',
      trend: kpi.trend || 'STABLE',
      description: kpi.description || '',
      active: kpi.active ?? true,
    });
    setShowModal(true);
    setSuccess('');
    setError('');
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingKpi(null);
    setForm(emptyKpi);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    try {
      setSaving(true);
      setError('');
      const response = editingKpi
        ? await kpisAPI.update(editingKpi.id, form)
        : await kpisAPI.create(form);

      if (!response?.success) {
        throw new Error(response?.message || 'Unable to save KPI');
      }

      setSuccess(response.message || (editingKpi ? 'KPI updated successfully' : 'KPI created successfully'));
      closeModal();
      await loadKpis();
    } catch (err) {
      setError(err.message || 'Unable to save KPI');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (kpi) => {
    if (!window.confirm(`Delete KPI "${kpi.name}"?`)) return;
    try {
      const response = await kpisAPI.delete(kpi.id);
      if (!response?.success) throw new Error(response?.message || 'Unable to delete KPI');
      setSuccess(response.message || 'KPI deleted successfully');
      await loadKpis();
    } catch (err) {
      setError(err.message || 'Unable to delete KPI');
    }
  };

  if (!isManager) {
    return (
      <MainLayout>
        <div className="page-header">
          <h1>{t('kpiManagement.title')}</h1>
          <p>{t('kpiManagement.managerOnly')}</p>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="page-header">
        <h1>{t('kpiManagement.title')}</h1>
        <p>Define targets, edit live KPIs, and track performance indicators.</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card primary">
          <h3>Total KPIs</h3>
          <div className="stat-value">{stats.total}</div>
        </div>
        <div className="stat-card success">
          <h3>Active KPIs</h3>
          <div className="stat-value">{stats.active}</div>
        </div>
        <div className="stat-card warning">
          <h3>On Track</h3>
          <div className="stat-value">{stats.onTrack}</div>
        </div>
        <div className="stat-card danger">
          <h3>At Risk</h3>
          <div className="stat-value">{stats.atRisk}</div>
        </div>
      </div>

      {error && <div style={{ marginBottom: 16, padding: 12, borderRadius: 10, background: '#fef2f2', color: '#b91c1c' }}>{error}</div>}
      {success && <div style={{ marginBottom: 16, padding: 12, borderRadius: 10, background: '#f0fdf4', color: '#166534' }}>{success}</div>}

      <div className="users-table-container">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
          <h3 style={{ margin: 0 }}>KPI Definitions</h3>
          <button className="export-btn excel" onClick={openCreateModal}>Define New KPI</button>
        </div>

        <table className="users-table">
          <thead>
            <tr>
              <th>KPI Name</th>
              <th>Category</th>
              <th>Target</th>
              <th>Current</th>
              <th>Threshold</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="7" style={{ textAlign: 'center', padding: 20 }}>Loading KPIs...</td></tr>
            ) : kpis.length === 0 ? (
              <tr><td colSpan="7" style={{ textAlign: 'center', padding: 20 }}>No KPIs found</td></tr>
            ) : (
              kpis.map((kpi) => (
                <tr key={kpi.id}>
                  <td style={{ fontWeight: 600, color: '#1e40af' }}>{kpi.name}</td>
                  <td>{kpi.category}</td>
                  <td>{kpi.targetValue}</td>
                  <td>{kpi.currentValue}</td>
                  <td>{kpi.thresholdValue}</td>
                  <td>
                    <span className="status-badge" style={{
                      background: `${(kpi.active ? trendColor[kpi.trend] : '#94a3b8') || '#64748b'}15`,
                      color: kpi.active ? trendColor[kpi.trend] || '#64748b' : '#94a3b8',
                    }}>
                      {kpi.active ? trendLabel[kpi.trend] || 'Stable' : 'Inactive'}
                    </span>
                  </td>
                  <td>
                    <div className="kpi-actions">
                      <button className="action-btn edit" onClick={() => openEditModal(kpi)}>Edit</button>
                      <button className="action-btn history" onClick={() => setSelectedKpi(kpi)}>View</button>
                      <button className="action-btn delete" onClick={() => handleDelete(kpi)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {selectedKpi && (
        <div className="breakdown-grid" style={{ marginTop: 24 }}>
          <h3>Selected KPI</h3>
          <p><strong>{selectedKpi.name}</strong> — {selectedKpi.description || 'No description'}</p>
          <p>Target: {selectedKpi.targetValue} | Current: {selectedKpi.currentValue} | Status: {selectedKpi.status}</p>
        </div>
      )}

      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 16 }}>
          <div style={{ background: 'white', borderRadius: 18, padding: 24, width: '100%', maxWidth: 680 }}>
            <h3 style={{ marginTop: 0 }}>{editingKpi ? 'Edit KPI' : 'Define New KPI'}</h3>
            <form onSubmit={handleSubmit}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="KPI Name" style={{ padding: 12, border: '1px solid #cbd5e1', borderRadius: 10 }} />
                <input required value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="Category" style={{ padding: 12, border: '1px solid #cbd5e1', borderRadius: 10 }} />
                <input required value={form.targetValue} onChange={(e) => setForm({ ...form, targetValue: e.target.value })} placeholder="Target Value" style={{ padding: 12, border: '1px solid #cbd5e1', borderRadius: 10 }} />
                <input required value={form.currentValue} onChange={(e) => setForm({ ...form, currentValue: e.target.value })} placeholder="Current Value" style={{ padding: 12, border: '1px solid #cbd5e1', borderRadius: 10 }} />
                <input required value={form.thresholdValue} onChange={(e) => setForm({ ...form, thresholdValue: e.target.value })} placeholder="Threshold Value" style={{ padding: 12, border: '1px solid #cbd5e1', borderRadius: 10 }} />
                <select value={form.trend} onChange={(e) => setForm({ ...form, trend: e.target.value })} style={{ padding: 12, border: '1px solid #cbd5e1', borderRadius: 10 }}>
                  <option value="UP">On Track</option>
                  <option value="DOWN">At Risk</option>
                  <option value="STABLE">Stable</option>
                </select>
              </div>
              <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Description" rows={4} style={{ width: '100%', marginTop: 12, padding: 12, border: '1px solid #cbd5e1', borderRadius: 10 }} />
              <label style={{ display: 'flex', gap: 8, marginTop: 12 }}><input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} /> Active KPI</label>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
                <button type="button" onClick={closeModal}>Cancel</button>
                <button type="submit" disabled={saving} className="export-btn excel">{saving ? 'Saving...' : editingKpi ? 'Update KPI' : 'Create KPI'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </MainLayout>
  );
};

export default KPIManagement;
