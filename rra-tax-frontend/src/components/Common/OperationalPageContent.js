import React from 'react';

/**
 * Standard dashboard-style content area for operational pages (not official reports).
 * Official RRA letterhead is reserved for Reports Center / PDF export there.
 */
const OperationalPageContent = ({ children, className = '', id, ...rest }) => (
  <div id={id} className={`operational-page-content ${className}`.trim()} {...rest}>
    {children}
  </div>
);

export default OperationalPageContent;
