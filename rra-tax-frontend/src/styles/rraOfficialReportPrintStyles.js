/** Injected into print/PDF export windows (ExportButton) — keep in sync with index.css RRA report block */
export const RRA_OFFICIAL_REPORT_PRINT_CSS = `
.rra-official-report{background:#fff;color:#0f172a;padding:28px 40px 36px;border:1px solid #dbe4f0;max-width:1100px;margin:0 auto;font-family:Arial,"Segoe UI",Tahoma,sans-serif}
.rra-official-report__letterhead{margin-bottom:22px}
.rra-official-report__letterhead-main{display:flex;align-items:flex-start;gap:20px;padding-bottom:10px}
.rra-official-report__brand{display:flex;align-items:center;gap:14px;flex:1}
.rra-official-report__logo{width:88px;height:88px;object-fit:contain}
.rra-official-report__brand-divider{width:2px;align-self:stretch;min-height:72px;background:#cbd5e1}
.rra-official-report__org-title{font-size:22px;font-weight:800;color:#1565a8;text-transform:uppercase}
.rra-official-report__org-tagline{font-size:13px;font-weight:600;color:#0d9488;text-transform:uppercase}
.rra-official-report__letterhead-rule{height:3px;background:#1565a8;width:100%;margin:0 0 10px}
.rra-official-report__title-block{margin-bottom:18px;padding-bottom:14px;border-bottom:1px solid #e2e8f0}
.rra-official-report__title-row{display:grid;grid-template-columns:1fr auto 1fr;align-items:start;gap:16px;margin-bottom:12px}
.rra-official-report__title-main{grid-column:2;display:flex;flex-direction:column;align-items:center;text-align:center;gap:4px}
.rra-official-report__title-side{grid-column:3;justify-self:end;display:flex;flex-direction:column;align-items:flex-end;gap:6px}
.rra-official-report__reference{font-size:11px;font-weight:600;color:#3b82b8}
.rra-official-report__doc-date{font-size:13px;font-weight:600;color:#3b82b8}
.rra-official-report__title{text-align:center;font-size:22px;font-weight:800;margin:0;text-decoration:underline;text-transform:uppercase}
.rra-official-report__subtitle{text-align:center;color:#334155;font-size:15px;font-weight:700;margin:0 0 8px}
.rra-official-report__meta{text-align:center;color:#64748b;font-size:13px;margin:0}
.rra-official-report__title-side .rra-official-report__summary{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:6px}
.rra-official-report__summary-item{background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;padding:5px 10px;min-height:40px;width:100px;text-align:center}
.rra-official-report__summary-item span{font-size:8px;text-transform:uppercase;color:#64748b}
.rra-official-report__summary-item strong{font-size:11px;font-weight:700;color:#0f172a}
.rra-official-report__body{display:flex;flex-direction:column;gap:16px}
.rra-official-report__table{width:100%;border-collapse:collapse;font-size:13px}
.rra-official-report__table thead th{background:#1e3a8a;color:#fff;padding:12px 14px;border:1px solid #1e3a8a}
.rra-official-report__table tbody td{padding:10px 14px;border:1px solid #e2e8f0}
.rra-official-report__confidential{text-align:center;font-style:italic;color:#64748b;font-size:12px;margin:8px 0 28px}
.rra-official-report__signatures{display:flex;justify-content:space-between;align-items:flex-end;margin-top:12px}
.rra-official-report__sign-block{text-align:left;display:flex;flex-direction:column;align-items:flex-start}
.rra-official-report__sign-label{font-size:12px;font-weight:700;text-transform:uppercase;color:#475569}
.rra-official-report__sign-name{font-size:16px;font-weight:600}
.rra-official-report__sign-line{border-bottom:1px solid #334155;width:220px;height:32px;margin:4px 0 10px}
.rra-official-report__service-banner{margin-top:28px;border-top:3px solid #facc15;background:#0d9488;color:#fff;text-align:center;padding:10px 16px;font-size:13px;font-weight:800;letter-spacing:.12em;text-transform:uppercase}
.rra-official-report__footer{text-align:center;margin-top:12px;color:#94a3b8;font-size:11px}
`;
