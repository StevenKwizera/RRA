import React from 'react';
import { RRA_OFFICIAL_REPORT_PRINT_CSS } from '../../styles/rraOfficialReportPrintStyles';

const ExportButton = ({ data, title, type = 'all' }) => {
  const fileDate = new Date().toISOString().split('T')[0];

  const normalizeFilename = (value) => String(value || 'report').replace(/[^a-z0-9_-]+/gi, '_');

  const escapeCsvValue = (value) => {
    if (value === null || value === undefined) return '""';
    return `"${String(value).replace(/"/g, '""')}"`;
  };

  const convertToCSV = (objArray) => {
    if (!objArray) return '';
    const array = typeof objArray !== 'object' ? JSON.parse(objArray) : objArray;
    const normalized = Array.isArray(array) ? array : [array];
    if (!normalized.length) return '';

    const headers = Object.keys(normalized[0] || {});
    if (!headers.length) return '';

    let str = `${headers.map(escapeCsvValue).join(',')}\r\n`;

    for (let i = 0; i < normalized.length; i += 1) {
      const line = headers.map((header) => escapeCsvValue(normalized[i]?.[header]));
      str += `${line.join(',')}\r\n`;
    }

    return str;
  };

  const exportToExcel = () => {
    const csvContent = convertToCSV(data);
    if (!csvContent) {
      alert('No data available to export.');
      return;
    }

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `${normalizeFilename(title)}_${fileDate}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const getPrintStyles = () => `
    <style>
      :root {
        color-scheme: light;
      }
      html, body {
        margin: 0;
        padding: 0;
        background: #ffffff;
        color: #0f172a;
        font-family: "Segoe UI", Tahoma, Geneva, Verdana, sans-serif;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
      body {
        padding: 16px;
      }
      @media print {
        body * {
          visibility: hidden;
        }
        #export-content, #export-content * {
          visibility: visible;
        }
        #export-content {
          position: absolute;
          left: 0;
          top: 0;
          width: 100%;
          max-width: 100%;
        }
        .export-controls, button, .action-btn {
          display: none !important;
        }
      }
      #export-content {
        max-width: 1120px;
        margin: 0 auto;
      }
      ${RRA_OFFICIAL_REPORT_PRINT_CSS}
      .report-export-shell {
        background: linear-gradient(180deg, #ffffff 0%, #f8fbff 100%);
        border: 1px solid #dbeafe;
        border-radius: 24px;
        padding: 28px;
        box-shadow: 0 20px 60px rgba(15, 23, 42, 0.08);
      }
      .report-export-header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 20px;
        padding-bottom: 18px;
        margin-bottom: 18px;
        border-bottom: 1px solid #dbeafe;
      }
      .report-export-brand {
        display: flex;
        align-items: center;
        gap: 16px;
      }
      .report-export-logo {
        width: 72px;
        height: 72px;
        object-fit: contain;
        border-radius: 18px;
        padding: 8px;
        background: #ffffff;
        box-shadow: 0 10px 25px rgba(30, 64, 175, 0.12);
        border: 1px solid #dbeafe;
      }
      .report-export-eyebrow {
        font-size: 12px;
        font-weight: 800;
        letter-spacing: 0.12em;
        text-transform: uppercase;
        color: #1d4ed8;
        margin-bottom: 6px;
      }
      .report-export-header h2 {
        margin: 0;
        font-size: 28px;
        line-height: 1.15;
        color: #0f172a;
      }
      .report-export-header p {
        margin: 8px 0 0;
        color: #475569;
        font-size: 14px;
        max-width: 56ch;
      }
      .report-export-stamp {
        text-align: right;
        min-width: 220px;
        padding: 14px 16px;
        border-radius: 18px;
        background: linear-gradient(135deg, #eff6ff 0%, #ffffff 100%);
        border: 1px solid #bfdbfe;
      }
      .report-export-pill {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 6px 10px;
        border-radius: 999px;
        background: #1d4ed8;
        color: #ffffff;
        font-size: 11px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.08em;
        margin-bottom: 10px;
      }
      .report-export-label {
        display: block;
        color: #64748b;
        font-size: 12px;
        text-transform: uppercase;
        letter-spacing: 0.08em;
        margin-bottom: 6px;
      }
      .report-export-stamp strong {
        display: block;
        color: #0f172a;
        font-size: 14px;
        line-height: 1.4;
      }
      .report-export-summary {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
        gap: 12px;
        margin-bottom: 18px;
      }
      .report-export-summary-card {
        padding: 14px 16px;
        border-radius: 16px;
        background: #ffffff;
        border: 1px solid #e2e8f0;
        box-shadow: 0 8px 22px rgba(15, 23, 42, 0.05);
      }
      .report-export-summary-label {
        display: block;
        color: #64748b;
        font-size: 12px;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        margin-bottom: 8px;
      }
      .report-export-summary-value {
        display: block;
        color: #0f172a;
        font-size: 16px;
        line-height: 1.3;
      }
      .report-export-summary-card.tone-primary {
        border-color: #bfdbfe;
        background: linear-gradient(135deg, #eff6ff 0%, #ffffff 100%);
      }
      .report-export-summary-card.tone-success {
        border-color: #bbf7d0;
        background: linear-gradient(135deg, #f0fdf4 0%, #ffffff 100%);
      }
      .report-export-summary-card.tone-warning {
        border-color: #fde68a;
        background: linear-gradient(135deg, #fffbeb 0%, #ffffff 100%);
      }
      .report-export-summary-card.tone-danger {
        border-color: #fecaca;
        background: linear-gradient(135deg, #fef2f2 0%, #ffffff 100%);
      }
      .report-export-body {
        display: grid;
        gap: 18px;
      }
      .report-export-body > * {
        break-inside: avoid;
        page-break-inside: avoid;
      }
      .report-export-footer {
        display: flex;
        justify-content: space-between;
        gap: 12px;
        margin-top: 20px;
        padding-top: 14px;
        border-top: 1px solid #dbeafe;
        color: #64748b;
        font-size: 12px;
        line-height: 1.4;
      }
      #export-content table {
        width: 100%;
        border-collapse: collapse;
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 16px;
        overflow: hidden;
      }
      #export-content thead th {
        background: #eff6ff;
        color: #1e3a8a;
        font-weight: 700;
      }
      #export-content th,
      #export-content td {
        padding: 12px 14px;
        border-bottom: 1px solid #e2e8f0;
        vertical-align: top;
      }
      #export-content tbody tr:last-child td {
        border-bottom: none;
      }
      #export-content .stat-card,
      #export-content .breakdown-grid,
      #export-content .metric-card,
      #export-content .compliance-main-card,
      #export-content .compliance-breakdown,
      #export-content .additional-metrics,
      #export-content .resolution-metrics,
      #export-content .audit-breakdown,
      #export-content .case-breakdown,
      #export-content .delay-breakdown,
      #export-content .recovery-stats {
        border-radius: 18px;
        box-shadow: 0 8px 22px rgba(15, 23, 42, 0.05);
      }
    </style>
  `;

  const exportToPDF = () => {
    const printContent = document.getElementById('export-content');
    if (!printContent) {
      alert('No content found to export. Please make sure the page has content marked for export.');
      return;
    }

    const originalContent = document.body.innerHTML;
    document.body.innerHTML = getPrintStyles() + printContent.outerHTML;
    window.print();
    document.body.innerHTML = originalContent;
    window.location.reload();
  };

  const printReport = () => {
    const printContent = document.getElementById('export-content');
    if (!printContent) {
      alert('No content found to print.');
      return;
    }

    const originalContent = document.body.innerHTML;
    document.body.innerHTML = getPrintStyles() + printContent.outerHTML;
    window.print();
    document.body.innerHTML = originalContent;
    window.location.reload();
  };

  return (
    <div className="export-controls">
      <button onClick={exportToExcel} className="export-btn excel" title="Export to Excel (CSV)">
        Export Excel
      </button>
      <button onClick={exportToPDF} className="export-btn pdf" title="Export to PDF">
        Export PDF
      </button>
      <button onClick={printReport} className="export-btn print" title="Print Report">
        Print
      </button>
    </div>
  );
};

export default ExportButton;
