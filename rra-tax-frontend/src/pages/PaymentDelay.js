import React from 'react';
import Sidebar from '../components/Layout/Sidebar';
import Header from '../components/Layout/Header';
import OperationalPageContent from '../components/Common/OperationalPageContent';
import { useLanguage } from '../context/LanguageContext';

const PaymentDelay = () => {
  const { t } = useLanguage();
  const paymentData = {
    totalOutstanding: '12,450',
    amountOutstanding: 'RWF 23.8B',
    individualDelays: '8,923',
    corporateDelays: '3,527',
    averageDelay: '32 days',
    recoveryRate: '67.3%'
  };

  const exportData = [
    { Category: 'Total Outstanding Payments', Count: '12,450' },
    { Category: 'Total Amount Outstanding', Amount: 'RWF 23.8B' },
    { Category: 'Individual Taxpayer Delays', Count: '8,923' },
    { Category: 'Corporate Taxpayer Delays', Count: '3,527' },
    { Category: 'Average Delay Period', Count: '32 days' },
    { Category: 'Current Recovery Rate', Rate: '67.3%' }
  ];

  return (
    <div className="dashboard-layout">
      <Sidebar />
      <div className="main-content">
        <Header />
        <div className="dashboard-content">
          <div className="page-header">
            <h1>{t('paymentDelay.title')}</h1>
            <p>{t('paymentDelay.subtitle')}</p>
          </div>

          <OperationalPageContent id="export-content">
              <div className="stats-grid">
                <div className="stat-card danger">
                  <h3>Outstanding Payments</h3>
                  <div className="stat-value">{paymentData.totalOutstanding}</div>
                  <div className="stat-change negative">+4.1% increase</div>
                </div>
                
                <div className="stat-card">
                  <h3>Amount Outstanding</h3>
                  <div className="stat-value">{paymentData.amountOutstanding}</div>
                </div>
                
                <div className="stat-card">
                  <h3>Recovery Rate</h3>
                  <div className="stat-value">{paymentData.recoveryRate}</div>
                </div>
              </div>

              <div className="delay-breakdown">
                <h3>Payment Delay Analysis</h3>
                <div className="breakdown-grid">
                  <div className="breakdown-item">
                    <span className="label">Individual Taxpayers</span>
                    <span className="value">{paymentData.individualDelays}</span>
                  </div>
                  <div className="breakdown-item">
                    <span className="label">Corporate Taxpayers</span>
                    <span className="value">{paymentData.corporateDelays}</span>
                  </div>
                  <div className="breakdown-item">
                    <span className="label">Average Delay Period</span>
                    <span className="value">{paymentData.averageDelay}</span>
                  </div>
                  <div className="breakdown-item">
                    <span className="label">Over 90 Days Delayed</span>
                    <span className="value">2,345</span>
                  </div>
                </div>
              </div>

              <div className="recovery-stats">
                <h3>Collection Performance</h3>
                <div className="metrics-grid">
                  <div className="metric-card success">
                    <h4>Collected This Month</h4>
                    <div className="metric-value">RWF 4.2B</div>
                  </div>
                  <div className="metric-card">
                    <h4>Payment Plans Active</h4>
                    <div className="metric-value">3,567</div>
                  </div>
                  <div className="metric-card warning">
                    <h4>Escalated Cases</h4>
                    <div className="metric-value">892</div>
                  </div>
                </div>
              </div>
          </OperationalPageContent>

        </div>
      </div>
    </div>
  );
};

export default PaymentDelay; // Make sure this line exists
