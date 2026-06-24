import React from 'react';

export const formatDocumentDate = (value) => {
  if (value) return value;
  const d = new Date();
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const day = String(d.getDate()).padStart(2, '0');
  return `${day}-${months[d.getMonth()]}-${d.getFullYear()}`;
};

export const buildDefaultReference = (sequence = 1) => {
  const year = new Date().getFullYear();
  return `${String(sequence).padStart(3, '0')}/RRA/TIP/${year}`;
};

const normalizeSummary = (summary = []) =>
  summary.map((item) => ({
    label: item.label,
    value: item.value,
  }));

/**
 * Shared RRA official letterhead, title row, and footer for every report in the app.
 */
const RraOfficialReportShell = ({
  reportRef,
  id = 'rra-official-report-print',
  report,
  title: titleProp,
  subtitle: subtitleProp,
  periodLabel: periodLabelProp,
  generatedAtDisplay: generatedAtDisplayProp,
  referenceNumber: referenceNumberProp,
  documentDate: documentDateProp,
  summary: summaryProp,
  preparedBy: preparedByProp,
  preparedByRole: preparedByRoleProp,
  organization: organizationProp,
  organizationTagline: organizationTaglineProp,
  platform: platformProp,
  children,
}) => {
  const title = titleProp ?? report?.title ?? 'Report';
  const subtitle = subtitleProp ?? report?.subtitle ?? 'Official Rwanda Revenue Authority administrative report';
  const periodLabel = periodLabelProp ?? report?.periodLabel ?? '';
  const generatedAtDisplay = generatedAtDisplayProp ?? report?.generatedAtDisplay ?? '';
  const referenceNumber = referenceNumberProp ?? report?.referenceNumber ?? buildDefaultReference(1);
  const documentDate = formatDocumentDate(documentDateProp ?? report?.documentDate);
  const summary = normalizeSummary(summaryProp ?? report?.summary ?? []);
  const preparedBy = preparedByProp ?? report?.preparedBy ?? '—';
  const preparedByRole = preparedByRoleProp ?? report?.preparedByRole ?? '';
  const organization = organizationProp ?? report?.organization ?? 'RWANDA REVENUE AUTHORITY';
  const organizationTagline = organizationTaglineProp ?? report?.organizationTagline ?? 'TAXES FOR GROWTH AND DEVELOPMENT';
  const platform = platformProp ?? report?.platform ?? 'RRA Tax Intelligence Platform';

  return (
    <div className="rra-official-report" ref={reportRef} id={id}>
      <header className="rra-official-report__letterhead">
        <div className="rra-official-report__letterhead-main">
          <div className="rra-official-report__brand">
            <img src="/rra-logo.jpg" alt="RRA Logo" className="rra-official-report__logo" />
            <div className="rra-official-report__brand-divider" aria-hidden="true" />
            <div className="rra-official-report__brand-text">
              <div className="rra-official-report__org-title">{organization}</div>
              <div className="rra-official-report__org-tagline">{organizationTagline}</div>
            </div>
          </div>
        </div>
        <div className="rra-official-report__letterhead-rule" aria-hidden="true" />
      </header>

      <div className="rra-official-report__title-block">
        <div className="rra-official-report__title-row">
          <div className="rra-official-report__title-main">
            <span className="rra-official-report__reference">{referenceNumber}</span>
            <h1 className="rra-official-report__title">{title}</h1>
          </div>
          <div className="rra-official-report__title-side">
            <span className="rra-official-report__doc-date">{documentDate}</span>
            {summary.length > 0 && (
              <div className="rra-official-report__summary">
                {summary.map((item) => (
                  <div key={item.label} className="rra-official-report__summary-item">
                    <span>{item.label}</span>
                    <strong>{item.value}</strong>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        <p className="rra-official-report__subtitle">{subtitle}</p>
        {(periodLabel || generatedAtDisplay) && (
          <p className="rra-official-report__meta">
            {periodLabel}
            {periodLabel && generatedAtDisplay ? ' — ' : ''}
            {generatedAtDisplay ? `Generated: ${generatedAtDisplay}` : ''}
          </p>
        )}
      </div>

      <div className="rra-official-report__body">{children}</div>

      <p className="rra-official-report__confidential">
        This report is confidential and intended for administrative use only.
      </p>

      <div className="rra-official-report__signatures">
        <div className="rra-official-report__sign-block">
          <div className="rra-official-report__sign-label">Prepared by</div>
          <div className="rra-official-report__sign-name">{preparedBy}</div>
          {preparedByRole ? (
            <div className="rra-official-report__sign-role">{preparedByRole}</div>
          ) : null}
          <div className="rra-official-report__sign-caption">Signature</div>
          <div className="rra-official-report__sign-line" />
          <div className="rra-official-report__sign-date">Date: {documentDate}</div>
        </div>
      </div>

      <div className="rra-official-report__service-banner">
        <span>HERE FOR YOU TO SERVE</span>
      </div>

      <footer className="rra-official-report__footer">
        © {new Date().getFullYear()} Rwanda Revenue Authority — {platform}
      </footer>
    </div>
  );
};

export default RraOfficialReportShell;
