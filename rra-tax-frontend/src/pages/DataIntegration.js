import React, { useState } from 'react';
import MainLayout from '../components/Layout/MainLayout';
import { useLanguage } from '../context/LanguageContext';

const DataIntegration = () => {
    const { t } = useLanguage();
    const [activeTab, setActiveTab] = useState('connections');

    const [sources] = useState([
        { id: 1, name: 'Tax Registry DB', type: 'PostgreSQL', status: 'Active', health: '100%', lastSync: '10 mins ago' },
        { id: 2, name: 'Customs API', type: 'REST', status: 'Active', health: '98%', lastSync: '1 min ago' },
        { id: 3, name: 'E-Payment Gateway', type: 'SOAP', status: 'Warning', health: '85%', lastSync: '2 hours ago' },
    ]);

    const [etlJobs] = useState([
        { id: 'JOB-1024', name: 'Daily Transaction Sync', status: 'Running', progress: '45%', startTime: '10:00 AM' },
        { id: 'JOB-1023', name: 'Master Data Refresh', status: 'Completed', progress: '100%', startTime: '02:00 AM' },
        { id: 'JOB-1022', name: 'Historical Archive', status: 'Failed', progress: '12%', startTime: 'Yesterday' },
    ]);

    return (
        <MainLayout>
            <div className="page-header">
                <h1>{t('dataIntegration.title')}</h1>
                <p>{t('dataIntegration.subtitle')}</p>
            </div>

            <div className="stats-grid">
                <div className="stat-card primary">
                    <h3>Data Sources</h3>
                    <div className="stat-value">{sources.length}</div>
                    <div className="stat-change positive">All Connected</div>
                </div>
                <div className="stat-card success">
                    <h3>Sync Success Rate</h3>
                    <div className="stat-value">98.5%</div>
                    <div className="stat-change positive">Last 24 Hours</div>
                </div>
                <div className="stat-card warning">
                    <h3>Active Transformations</h3>
                    <div className="stat-value">12</div>
                    <div className="stat-change neutral">Processing...</div>
                </div>
            </div>

            {/* Navigation Tabs */}
            <div style={{ display: 'flex', gap: '20px', marginBottom: '30px', borderBottom: '1px solid #e2e8f0' }}>
                <button onClick={() => setActiveTab('connections')} style={{ padding: '10px 20px', border: 'none', background: 'none', borderBottom: activeTab === 'connections' ? '2px solid #1e40af' : '2px solid transparent', color: activeTab === 'connections' ? '#1e40af' : '#64748b', fontWeight: activeTab === 'connections' ? '600' : '400', cursor: 'pointer', fontSize: '16px' }}>Connections</button>
                <button onClick={() => setActiveTab('etl')} style={{ padding: '10px 20px', border: 'none', background: 'none', borderBottom: activeTab === 'etl' ? '2px solid #1e40af' : '2px solid transparent', color: activeTab === 'etl' ? '#1e40af' : '#64748b', fontWeight: activeTab === 'etl' ? '600' : '400', cursor: 'pointer', fontSize: '16px' }}>ETL Status</button>
                <button onClick={() => setActiveTab('mapping')} style={{ padding: '10px 20px', border: 'none', background: 'none', borderBottom: activeTab === 'mapping' ? '2px solid #1e40af' : '2px solid transparent', color: activeTab === 'mapping' ? '#1e40af' : '#64748b', fontWeight: activeTab === 'mapping' ? '600' : '400', cursor: 'pointer', fontSize: '16px' }}>Data Mapping</button>
                <button onClick={() => setActiveTab('errors')} style={{ padding: '10px 20px', border: 'none', background: 'none', borderBottom: activeTab === 'errors' ? '2px solid #1e40af' : '2px solid transparent', color: activeTab === 'errors' ? '#1e40af' : '#64748b', fontWeight: activeTab === 'errors' ? '600' : '400', cursor: 'pointer', fontSize: '16px' }}>Error Logs</button>
            </div>

            {activeTab === 'connections' && (
                <div className="users-table-container">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                        <h3>🔗 Data Source Connections</h3>
                        <button className="export-btn excel">Add New Source</button>
                    </div>
                    <table className="users-table">
                        <thead>
                            <tr>
                                <th>Source Name</th>
                                <th>Type</th>
                                <th>Health Check</th>
                                <th>Status</th>
                                <th>Last Sync</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {sources.map(source => (
                                <tr key={source.id}>
                                    <td>{source.name}</td>
                                    <td><span style={{ background: '#f1f5f9', padding: '2px 6px', borderRadius: '4px', fontSize: '12px' }}>{source.type}</span></td>
                                    <td>
                                        <div style={{ width: '100px', height: '6px', background: '#e2e8f0', borderRadius: '3px', overflow: 'hidden' }}>
                                            <div style={{ width: source.health, height: '100%', background: source.health === '100%' ? '#10b981' : source.health > '80%' ? '#f59e0b' : '#ef4444' }}></div>
                                        </div>
                                    </td>
                                    <td><span className={`status-badge ${source.status === 'Active' ? 'active' : 'inactive'}`}>{source.status}</span></td>
                                    <td>{source.lastSync}</td>
                                    <td>
                                        <button className="action-btn edit">Config</button>
                                        <button className="action-btn delete">Test</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {activeTab === 'etl' && (
                <div className="dashboard-grid">
                    <div className="grid-full">
                        <div className="users-table-container margin-top-0">
                            <h3>⚙️ ETL Process Monitor</h3>
                            <table className="users-table">
                                <thead>
                                    <tr>
                                        <th>Job ID</th>
                                        <th>Job Name</th>
                                        <th>Start Time</th>
                                        <th>Progress</th>
                                        <th>Status</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {etlJobs.map(job => (
                                        <tr key={job.id}>
                                            <td style={{ fontFamily: 'monospace' }}>{job.id}</td>
                                            <td>{job.name}</td>
                                            <td>{job.startTime}</td>
                                            <td>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                    <div style={{ width: '100px', height: '6px', background: '#e2e8f0', borderRadius: '3px', overflow: 'hidden' }}>
                                                        <div style={{ width: job.progress, height: '100%', background: '#3b82f6' }}></div>
                                                    </div>
                                                    <span style={{ fontSize: '12px' }}>{job.progress}</span>
                                                </div>
                                            </td>
                                            <td><span className={`status-badge ${job.status === 'Running' ? 'active' : job.status === 'Completed' ? 'active' : 'inactive'}`} style={{ background: job.status === 'Running' ? '#dbeafe' : job.status === 'Completed' ? '#d1fae5' : '#fee2e2', color: job.status === 'Running' ? '#1e40af' : job.status === 'Completed' ? '#065f46' : '#991b1b' }}>{job.status}</span></td>
                                            <td><button className="action-btn edit">Logs</button></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            {activeTab === 'mapping' && (
                <div className="dashboard-grid">
                    <div className="grid-full">
                        <div className="breakdown-grid" style={{ marginTop: 0 }}>
                            <h3>🗺️ Data Mapping Interface</h3>
                            <div style={{ padding: '40px', textAlign: 'center', border: '2px dashed #cbd5e1', borderRadius: '12px', background: '#f8fafc' }}>
                                <div style={{ fontSize: '40px', marginBottom: '15px' }}>🔀</div>
                                <h4>Visual Mapper Loading...</h4>
                                <p style={{ color: '#64748b' }}>Drag and drop fields to map Source Columns to Destination Schema.</p>
                                <button className="export-btn print" style={{ margin: '20px auto' }}>Open Mapping Editor</button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {activeTab === 'errors' && (
                <div className="dashboard-grid">
                    <div className="grid-full">
                        <div className="users-table-container margin-top-0">
                            <h3>🚨 Error Log & Resolution Tracker</h3>
                            <table className="users-table">
                                <thead>
                                    <tr>
                                        <th>Error ID</th>
                                        <th>Pipeline</th>
                                        <th>Message</th>
                                        <th>Severity</th>
                                        <th>Resolution</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr>
                                        <td style={{ color: '#dc2626' }}>ERR-502</td>
                                        <td>Historical Archive</td>
                                        <td>Connection timeout to Legacy System</td>
                                        <td><span className="status-badge inactive">High</span></td>
                                        <td><button className="action-btn edit">Retry</button> <button className="action-btn delete">Skip</button></td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}
        </MainLayout>
    );
};

export default DataIntegration;
