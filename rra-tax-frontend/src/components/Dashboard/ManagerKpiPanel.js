import React, { useEffect, useState } from 'react';
import { kpisAPI } from '../../services/api';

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

const ManagerKpiPanel = ({ refreshKey = 0 }) => {
  const [kpis, setKpis] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingKpi, setEditingKpi] = useState(null);
  const [form, setForm] = useState(emptyKpi);

  const loadKpis = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await kpisAPI.getAll();
      const rows = Array.isArray(response?.data) ? response.data : [];
      setKpis(rows);
    } catch (err) {
      setError(err.message || 'Failed to load KPIs');
      setKpis([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadKpis();
  }, [refreshKey]);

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

  return (
    <div className="dashboard-chart-card manager-kpi-panel">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
        <div>
          <h3>KPI Management</h3>
          <p className="dashboard-chart-card__subtitle">Define targets, edit live KPIs, and track performance indicators.</p>
        </div>
        <button type="button" className="export-btn excel" onClick={openCreateModal}>
          Define New KPI
        </button>
      </div>

      {error && <div className="dashboard-chart-card__error" style={{ marginBottom: 12 }}>{error}</div>}
      {success && (
        <div style={{ marginBottom: 12, padding: '10px 12px', borderRadius: 8, background: '#ecfdf5', color: '#047857', border: '1px solid #bbf7d0', fontSize: 14 }}>
          {success}
        </div>
      )}

      <div className="users-table-container" style={{ marginTop: 0, boxShadow: 'none', border: '1px solid #e2e8f0' }}>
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
              <tr>
                <td colSpan="7" style={{ textAlign: 'center', padding: 20 }}>Loading KPIs...</td>
              </tr>
            ) : kpis.length === 0 ? (
              <tr>
                <td colSpan="7" style={{ textAlign: 'center', padding: 20, color: '#64748b' }}>
                  No KPIs found. Click &quot;Define New KPI&quot; to create one.
                </td>
              </tr>
            ) : (
              kpis.map((kpi) => {
                const color = kpi.active ? (trendColor[kpi.trend] || '#64748b') : '#94a3b8';
                const label = kpi.active ? trendLabel[kpi.trend] || 'Stable' : 'Inactive';
                return (
                  <tr key={kpi.id}>
                    <td style={{ fontWeight: 600, color: '#1e40af' }}>{kpi.name}</td>
                    <td>{kpi.category}</td>
                    <td>{kpi.targetValue}</td>
                    <td>{kpi.currentValue}</td>
                    <td>{kpi.thresholdValue}</td>
                    <td>
                      <span className="status-badge" style={{ background: `${color}15`, color }}>
                        {label}
                      </span>
                    </td>
                    <td>
                      <button type="button" className="action-btn edit" onClick={() => openEditModal(kpi)}>
                        Edit
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.5)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 16,
        }}>
          <div style={{
            background: 'white', borderRadius: 18, padding: 24, width: '100%', maxWidth: 680,
            maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 30px 80px rgba(0,0,0,0.25)',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20 }}>
              <div>
                <h3 style={{ margin: 0 }}>{editingKpi ? 'Edit KPI' : 'Define New KPI'}</h3>
                <p style={{ margin: '6px 0 0', color: '#64748b', fontSize: 14 }}>Create a KPI definition that the team can track.</p>
              </div>
              <button type="button" onClick={closeModal} style={{ background: 'none', border: 'none', fontSize: 22, cursor: 'pointer' }}>×</button>
            </div>

            <form onSubmit={handleSubmit}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="KPI Name" style={{ padding: 12, border: '1px solid #cbd5e1', borderRadius: 10 }} />
                <input required value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="Category" style={{ padding: 12, border: '1px solid #cbd5e1', borderRadius: 10 }} />
                <input required value={form.targetValue} onChange={(e) => setForm({ ...form, targetValue: e.target.value })} placeholder="Target Value" style={{ padding: 12, border: '1px solid #cbd5e1', borderRadius: 10 }} />
                <input required value={form.currentValue} onChange={(e) => setForm({ ...form, currentValue: e.target.value })} placeholder="Current Value" style={{ padding: 12, border: '1px solid #cbd5e1', borderRadius: 10 }} />
                <input required value={form.thresholdValue} onChange={(e) => setForm({ ...form, thresholdValue: e.target.value })} placeholder="Threshold Value" style={{ padding: 12, border: '1px solid #cbd5e1', borderRadius: 10 }} />
                <select value={form.trend} onChange={(e) => setForm({ ...form, trend: e.target.value })} style={{ padding: 12, border: '1px solid #cbd5e1', borderRadius: 10, background: 'white' }}>
                  <option value="UP">On Track</option>
                  <option value="DOWN">At Risk</option>
                  <option value="STABLE">Stable</option>
                </select>
              </div>
              <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Description" rows={4} style={{ width: '100%', padding: 12, border: '1px solid #cbd5e1', borderRadius: 10, marginTop: 12, resize: 'vertical' }} />
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 12, fontSize: 14 }}>
                <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />
                Active KPI
              </label>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
                <button type="button" onClick={closeModal} style={{ padding: '10px 16px', borderRadius: 10, border: '1px solid #cbd5e1', background: 'white' }}>Cancel</button>
                <button type="submit" disabled={saving} className="export-btn excel">{saving ? 'Saving...' : editingKpi ? 'Update KPI' : 'Create KPI'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManagerKpiPanel;
