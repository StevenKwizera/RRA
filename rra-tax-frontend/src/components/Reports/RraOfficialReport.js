import React from 'react';
import RraOfficialReportShell from './RraOfficialReportShell';

const formatCell = (value) => {
  if (value === null || value === undefined || value === '') return '-';
  return String(value);
};

const RraOfficialReport = ({ report, reportRef }) => {
  if (!report) return null;

  const columns = report.columns || [];
  const rows = report.rows || [];

  return (
    <RraOfficialReportShell report={report} reportRef={reportRef}>
      <div className="rra-official-report__table-wrap">
        <table className="rra-official-report__table">
          <thead>
            <tr>
              {columns.map((col) => (
                <th key={col.key}>{col.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length || 1} className="rra-official-report__empty">
                  No records found for the selected date range.
                </td>
              </tr>
            ) : (
              rows.map((row, index) => (
                <tr key={`row-${index}`}>
                  {columns.map((col) => (
                    <td key={`${index}-${col.key}`}>{formatCell(row[col.key])}</td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </RraOfficialReportShell>
  );
};

export default RraOfficialReport;
