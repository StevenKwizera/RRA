import React from 'react';

const TaxBreakdown = () => {
  return (
    <div className="rest-contributions">
      <h3 className="contributions-title">REST Contributions</h3>
      <div className="contributions-list">
        <div className="contribution-item">Local Taxes</div>
        <div className="contribution-item">Withholding Tax</div>
        <div className="contribution-item">TPA Tax</div>
        <div className="contribution-item">Customs Duty</div>
        <div className="contribution-item">Registration</div>
        <div className="contribution-item">Taxpayers</div>
      </div>
    </div>
  );
};

export default TaxBreakdown;