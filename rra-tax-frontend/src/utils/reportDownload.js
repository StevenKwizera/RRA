import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import * as XLSX from 'xlsx';

const sanitizeFilename = (value) => String(value || 'rra_report').replace(/[^a-z0-9_-]+/gi, '_').toLowerCase();

export const downloadReportExcel = (report) => {
  const columns = report?.columns || [];
  const rows = report?.rows || [];

  if (!columns.length) {
    throw new Error('Report has no columns to export');
  }

  const header = columns.map((col) => col.label);
  const data = rows.map((row) => columns.map((col) => row[col.key] ?? ''));
  const sheetData = [header, ...data];

  const worksheet = XLSX.utils.aoa_to_sheet(sheetData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Report');

  const metaRows = [
    ['Organization', report.organization || 'Rwanda Revenue Authority'],
    ['Reference', report.referenceNumber || ''],
    ['Document Date', report.documentDate || ''],
    ['Title', report.title || ''],
    ['Period', report.periodLabel || ''],
    ['Prepared By', report.preparedBy || ''],
    ['Generated At', report.generatedAtDisplay || report.generatedAt || ''],
    ['Record Count', report.recordCount ?? rows.length],
  ];
  const metaSheet = XLSX.utils.aoa_to_sheet(metaRows);
  XLSX.utils.book_append_sheet(workbook, metaSheet, 'Meta');

  const filename = `${sanitizeFilename(report.title)}_${report.startDate}_${report.endDate}.xlsx`;
  XLSX.writeFile(workbook, filename);
};

export const downloadReportPdf = async (element, report) => {
  if (!element) {
    throw new Error('Report preview is not ready');
  }

  const canvas = await html2canvas(element, {
    scale: 2,
    useCORS: true,
    backgroundColor: '#ffffff',
    logging: false,
  });

  const imgData = canvas.toDataURL('image/png');
  const pdf = new jsPDF('p', 'mm', 'a4');
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 10;
  const printableWidth = pageWidth - margin * 2;
  const imgHeight = (canvas.height * printableWidth) / canvas.width;

  let heightLeft = imgHeight;
  let position = margin;

  pdf.addImage(imgData, 'PNG', margin, position, printableWidth, imgHeight);
  heightLeft -= pageHeight - margin * 2;

  while (heightLeft > 0) {
    position = heightLeft - imgHeight + margin;
    pdf.addPage();
    pdf.addImage(imgData, 'PNG', margin, position, printableWidth, imgHeight);
    heightLeft -= pageHeight - margin * 2;
  }

  const filename = `${sanitizeFilename(report?.title)}_${report?.startDate}_${report?.endDate}.pdf`;
  pdf.save(filename);
};

export const downloadReportJson = (report) => {
  const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${sanitizeFilename(report.title)}_${report.startDate}_${report.endDate}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};
