import React from 'react';

const MainStats = ({ totals }) => {
  if (!totals) return <div>Loading statistics...</div>;

  const {
    collected,
    declarations,
    lateDeclarations,
    complianceRate
  } = totals;

  // Calculate percentage changes (mock for now, can be enhanced with historical data)
  const getChange = (value) => {
    // This is a placeholder - in real app, compare with previous period
    return value > 0 ? '+12.4%' : '-5.3%';
  };

  return (
    <div className="stats-grid">
      <div className="stat-card primary">
        <div className="stat-title">Total Collected</div>
        <div className="stat-value">{collected}</div>
        <div className="stat-change positive">+12.4%</div>
      </div>

      <div className="stat-card success">
        <div className="stat-title">Declarations</div>
        <div className="stat-value">{declarations}</div>
        <div className="stat-change positive">+8.2%</div>
      </div>

      <div className="stat-card danger">
        <div className="stat-title">Late Declarations</div>
        <div className="stat-value">{lateDeclarations}</div>
        <div className="stat-change negative">-5.3%</div>
      </div>

      <div className="stat-card warning">
        <div className="stat-title">Compliance Rate</div>
        <div className="stat-value">{complianceRate}</div>
        <div className="stat-change positive">+2.1%</div>
      </div>
    </div>
  );
};

export default MainStats;