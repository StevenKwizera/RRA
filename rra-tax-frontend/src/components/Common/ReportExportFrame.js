import React from 'react';
import RraOfficialReportShell, { buildDefaultReference } from '../Reports/RraOfficialReportShell';
import { useAuth } from '../../context/AuthContext';

const dateFormatter = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'long',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

/**
 * Official RRA letterhead wrapper — use only from Reports Center (RraOfficialReport).
 * Operational pages (Compliance, Late Declarations, etc.) use OperationalPageContent instead.
 */
const ReportExportFrame = ({
  title,
  subtitle,
  periodLabel,
  generatedAt = new Date(),
  summary = [],
  referenceNumber,
  preparedBy,
  preparedByRole,
  children,
}) => {
  const { user } = useAuth();
  const generatedAtDisplay = dateFormatter.format(generatedAt);

  return (
    <RraOfficialReportShell
      title={title}
      subtitle={subtitle}
      periodLabel={periodLabel}
      generatedAtDisplay={generatedAtDisplay}
      referenceNumber={referenceNumber || buildDefaultReference(1)}
      summary={summary}
      preparedBy={preparedBy || user?.name}
      preparedByRole={preparedByRole || user?.role}
    >
      {children}
    </RraOfficialReportShell>
  );
};

export default ReportExportFrame;
