import React from 'react';
import Sidebar from '../components/Layout/Sidebar';
import Header from '../components/Layout/Header';
import OperationalPageContent from '../components/Common/OperationalPageContent';

const InImmiscible = () => {
  const immiscibleData = {
    totalCases: '1,028',
    taxDisputes: '567',
    classificationIssues: '289',
    valuationDisputes: '172',
    averageResolutionTime: '60 days',
    disputedAmount: 'RWF 8.7B'
  };

  const exportData = [
    { Category: 'Total Dispute Cases', Count: '1,028' },
    { Category: 'Tax Disputes', Count: '567' },
    { Category: 'Classification Issues', Count: '289' },
    { Category: 'Valuation Disputes', Count: '172' },
    { Category: 'Average Resolution Time', Count: '60 days' },
    { Category: 'Total Disputed Amount', Amount: 'RWF 8.7B' }
  ];

  return (
    <div className="dashboard-layout">
      <Sidebar />
      <div className="main-content">
        <Header />
        <div className="dashboard-content">
          <div className="page-header">
            <h1>In Immiscible</h1>
            <p>Dispute resolution and complex cases</p>
          </div>

          <OperationalPageContent id="export-content">
              <div className="stats-grid">
                <div className="stat-card warning">
                  <h3>Under Dispute Resolution</h3>
                  <div className="stat-value">{immiscibleData.totalCases}</div>
                  <div className="stat-change negative">+2.3% increase</div>
                </div>
                
                <div className="stat-card">
                  <h3>Tax Disputes</h3>
                  <div className="stat-value">{immiscibleData.taxDisputes}</div>
                </div>
                
                <div className="stat-card">
                  <h3>Disputed Amount</h3>
                  <div className="stat-value">{immiscibleData.disputedAmount}</div>
                </div>
              </div>

              <div className="case-breakdown">
                <h3>Case Type Distribution</h3>
                <div className="breakdown-grid">
                  <div className="breakdown-item">
                    <span className="label">Tax Calculation Disputes</span>
                    <span className="value">324</span>
                  </div>
                  <div className="breakdown-item">
                    <span className="label">Goods Classification</span>
                    <span className="value">289</span>
                  </div>
                  <div className="breakdown-item">
                    <span className="label">Valuation Disagreements</span>
                    <span className="value">172</span>
                  </div>
                  <div className="breakdown-item">
                    <span className="label">Legal Interpretation</span>
                    <span className="value">243</span>
                  </div>
                </div>
              </div>

              <div className="resolution-metrics">
                <div className="metrics-grid">
                  <div className="metric-card">
                    <h4>Average Resolution Time</h4>
                    <div className="metric-value">{immiscibleData.averageResolutionTime}</div>
                  </div>
                  <div className="metric-card">
                    <h4>Cases Resolved This Month</h4>
                    <div className="metric-value">187</div>
                  </div>
                  <div className="metric-card success">
                    <h4>Success Rate</h4>
                    <div className="metric-value">78.5%</div>
                  </div>
                </div>
              </div>
          </OperationalPageContent>

        </div>
      </div>
    </div>
  );
};

export default InImmiscible;
