import React, { useState } from 'react';
import Header from '../components/Layout/Header';
import Sidebar from '../components/Layout/Sidebar';
import { useLanguage } from '../context/LanguageContext';

const Governance = () => {
    const { t } = useLanguage();
    const [dataSources] = useState([
        { id: 1, name: 'Taxpayer Registry', status: 'Healthy', qualityScore: 98, lastUpdate: '10 mins ago', certification: 'Certified Gold' },
        { id: 2, name: 'Customs Declarations', status: 'Healthy', qualityScore: 95, lastUpdate: '25 mins ago', certification: 'Certified Silver' },
        { id: 3, name: 'E-Payment Gateway', status: 'Warning', qualityScore: 82, lastUpdate: '2 hours ago', certification: 'Under Review' },
        { id: 4, name: 'Local Govt Systems', status: 'Critical', qualityScore: 65, lastUpdate: '1 day ago', certification: 'Uncertified' },
    ]);

    const [policies] = useState([
        { id: 'POL-01', name: 'PII Protection Standard', status: 'Enforced', compliance: '100%' },
        { id: 'POL-02', name: 'Data Retention Policy', status: 'Enforced', compliance: '98%' },
        { id: 'POL-03', name: 'Cross-Border Transfer', status: 'Monitoring', compliance: '92%' },
    ]);

    const handleConfigurePolicies = () => {
        alert("Redirecting to Policy Configuration Wizard...");
    };

    return (
        <div className="dashboard-layout">
            <Sidebar />
            <div className="main-content">
                <Header />
                <div className="dashboard-content">
                    <div className="page-header">
                        <h1>{t('governance.title')}</h1>
                        <p>{t('governance.subtitle')}</p>
                    </div>

                    {/* Top Stats - Quality & Compliance */}
                    <div className="stats-grid">
                        <div className="stat-card success">
                            <h3>Overall Data Quality Score</h3>
                            <div className="stat-value">92/100</div>
                            <div className="stat-change positive">Excellent</div>
                        </div>
                        <div className="stat-card primary">
                            <h3>Policies Enforced</h3>
                            <div className="stat-value">14</div>
                            <div className="stat-change positive">All Active</div>
                        </div>
                        <div className="stat-card warning">
                            <h3>Data Anomalies (24h)</h3>
                            <div className="stat-value">3</div>
                            <div className="stat-change negative">Requires Review</div>
                        </div>
                        <div className="stat-card success">
                            <h3>System Health Index</h3>
                            <div className="stat-value">99.9%</div>
                            <div className="stat-change positive">Stable</div>
                        </div>
                    </div>

                    <div className="dashboard-grid" style={{ gridTemplateColumns: '2fr 1fr' }}>

                        {/* Left Column: Data Lineage & Sources */}
                        <div className="grid-full">
                            <div className="users-table-container" style={{ marginTop: 0 }}>
                                <h3>🔍 Data Source Health & Certification</h3>
                                <table className="users-table">
                                    <thead>
                                        <tr>
                                            <th>Source System</th>
                                            <th>Health Status</th>
                                            <th>Data Quality</th>
                                            <th>Certification</th>
                                            <th>Last Refresh</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {dataSources.map(source => (
                                            <tr key={source.id}>
                                                <td style={{ fontWeight: '600', color: '#1e40af' }}>{source.name}</td>
                                                <td>
                                                    <span className={`status-badge ${source.status === 'Healthy' ? 'active' : source.status === 'Warning' ? 'inactive' : 'inactive'}`}
                                                        style={{ backgroundColor: source.status === 'Critical' ? '#fee2e2' : '', color: source.status === 'Critical' ? '#991b1b' : '' }}>
                                                        {source.status}
                                                    </span>
                                                </td>
                                                <td>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                        <div style={{ flex: 1, backgroundColor: '#e2e8f0', height: '6px', borderRadius: '3px', width: '60px' }}>
                                                            <div style={{ width: `${source.qualityScore}%`, backgroundColor: source.qualityScore > 90 ? '#10b981' : source.qualityScore > 75 ? '#f59e0b' : '#ef4444', height: '100%', borderRadius: '3px' }}></div>
                                                        </div>
                                                        <span style={{ fontSize: '12px', fontWeight: 'bold' }}>{source.qualityScore}%</span>
                                                    </div>
                                                </td>
                                                <td>
                                                    <span style={{ fontSize: '12px', padding: '2px 8px', borderRadius: '4px', border: '1px solid #e5e7eb', background: '#f8fafc' }}>
                                                        {source.certification}
                                                    </span>
                                                </td>
                                                <td style={{ fontSize: '13px', color: '#64748b' }}>{source.lastUpdate}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            <div className="breakdown-grid">
                                <h3>🔗 Data Lineage Tracker</h3>
                                <div style={{ padding: '20px', background: '#f8fafc', borderRadius: '8px', border: '1px dashed #cbd5e1', textAlign: 'center', color: '#64748b' }}>
                                    {/* Placeholder for a visual graph */}
                                    <p style={{ fontWeight: '600', marginBottom: '10px' }}>Visual Lineage Map</p>
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '20px' }}>
                                        <div style={{ padding: '10px', border: '1px solid #cbd5e1', borderRadius: '6px', background: 'white' }}>Taxpayer DB</div>
                                        <span>➡️</span>
                                        <div style={{ padding: '10px', border: '1px solid #cbd5e1', borderRadius: '6px', background: 'white' }}>ETL Process</div>
                                        <span>➡️</span>
                                        <div style={{ padding: '10px', border: '1px solid #1e40af', borderRadius: '6px', background: '#eff6ff', color: '#1e40af', fontWeight: 'bold' }}>Data Warehouse</div>
                                        <span>➡️</span>
                                        <div style={{ padding: '10px', border: '1px solid #cbd5e1', borderRadius: '6px', background: 'white' }}>Analytics Dashboard</div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Right Column: Policies & History */}
                        <div className="grid-full">
                            <div className="breakdown-grid" style={{ marginTop: 0 }}>
                                <h3>📜 Governance Policies</h3>
                                {policies.map(policy => (
                                    <div key={policy.id} className="breakdown-item">
                                        <div>
                                            <div style={{ fontWeight: '600', color: '#334155' }}>{policy.name}</div>
                                            <small style={{ color: '#94a3b8' }}>ID: {policy.id}</small>
                                        </div>
                                        <div>
                                            <span className="status-badge active" style={{ marginRight: '10px' }}>{policy.status}</span>
                                            <span style={{ fontSize: '13px', fontWeight: 'bold', color: '#059669' }}>{policy.compliance}</span>
                                        </div>
                                    </div>
                                ))}
                                <button className="action-btn edit" style={{ width: '100%', marginTop: '15px' }} onClick={handleConfigurePolicies}>Configure Policies</button>
                            </div>

                            <div className="breakdown-grid">
                                <h3>History & Audit</h3>
                                <div className="breakdown-item">
                                    <div>
                                        <div style={{ fontSize: '14px', fontWeight: '500' }}>Schema Update applied</div>
                                        <small style={{ color: '#64748b' }}>Taxpayer Table • 2 hours ago</small>
                                    </div>
                                </div>
                                <div className="breakdown-item">
                                    <div>
                                        <div style={{ fontSize: '14px', fontWeight: '500' }}>Data Certification Renewal</div>
                                        <small style={{ color: '#64748b' }}>Customs DB • Yesterday</small>
                                    </div>
                                </div>
                                <div className="breakdown-item">
                                    <div>
                                        <div style={{ fontSize: '14px', fontWeight: '500' }}>PII Scan Completed</div>
                                        <small style={{ color: '#64748b' }}>No issues found • 2 days ago</small>
                                    </div>
                                </div>
                            </div>
                        </div>

                    </div>
                </div>
            </div>
        </div>
    );
};

export default Governance;
