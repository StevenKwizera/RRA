const toISODate = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const monthLabel = (date) =>
  date.toLocaleString('en-US', { month: 'short', year: 'numeric' });

export const resolvePeriodDates = (period = 'month') => {
  const today = new Date();
  const end = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  let start = new Date(end);

  switch (period) {
    case 'today':
      break;
    case 'week':
    case 'thisweek':
      start.setDate(end.getDate() - 6);
      break;
    case 'quarter':
    case 'thisquarter': {
      const quarterStartMonth = Math.floor(end.getMonth() / 3) * 3;
      start = new Date(end.getFullYear(), quarterStartMonth, 1);
      break;
    }
    case 'year':
    case 'yeartodate':
      start = new Date(end.getFullYear(), 0, 1);
      break;
    case 'overall':
      start = new Date(2020, 0, 1);
      break;
    case 'month':
    case 'thismonth':
    default:
      start = new Date(end.getFullYear(), end.getMonth(), 1);
      break;
  }

  return { startDate: toISODate(start), endDate: toISODate(end) };
};

export const normalizeProvinceBreakdown = (rows = []) =>
  rows
    .map((row) => ({
      province: row.province || 'Unknown',
      complianceRate: Number(row.complianceRate || 0),
      totalDeclarations: Number(row.totalDeclarations || 0),
      timelyDeclarations: Number(row.timelyDeclarations || 0),
      lateDeclarations: Number(row.lateDeclarations || 0),
      status:
        Number(row.complianceRate || 0) >= 85
          ? 'Good'
          : Number(row.complianceRate || 0) >= 80
            ? 'Fair'
            : 'Needs Attention',
    }))
    .sort((a, b) => b.complianceRate - a.complianceRate);

export const buildComplianceTrendsFromSummary = async (months, getSummary) => {
  const window = Math.max(1, Math.min(months, 24));
  const end = new Date();
  const requests = [];

  for (let i = window - 1; i >= 0; i -= 1) {
    const monthStart = new Date(end.getFullYear(), end.getMonth() - i, 1);
    const monthEnd = new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 0);
    requests.push(
      getSummary({
        startDate: toISODate(monthStart),
        endDate: toISODate(monthEnd),
      }).then((response) => ({
        month: monthLabel(monthStart),
        timelyDeclarations: Number(response?.data?.timelyCount || 0),
        lateDeclarations: Number(response?.data?.lateCount || 0),
        totalDeclarations: Number(response?.data?.totalDeclarations || 0),
        complianceRate: Number(parseFloat(response?.data?.complianceRate || 0).toFixed(1)),
      }))
    );
  }

  return Promise.all(requests);
};

export const buildProvinceCollectionsFromTaxData = (collections = [], period = 'month') => {
  const { startDate, endDate } = resolvePeriodDates(period);
  const start = new Date(startDate);
  const end = new Date(endDate);

  const totals = collections.reduce((acc, item) => {
    const collectionDate = item.collectionDate ? new Date(item.collectionDate) : null;
    if (!collectionDate || collectionDate < start || collectionDate > end) {
      return acc;
    }
    const province = item.province || 'Unknown';
    acc[province] = (acc[province] || 0) + Number(item.amount || 0);
    return acc;
  }, {});

  return Object.entries(totals)
    .map(([province, amount]) => ({
      province,
      amount,
      amountDisplay: `RWF ${Number(amount).toLocaleString()}`,
    }))
    .sort((a, b) => b.amount - a.amount);
};

export const complianceBarColor = (rate) => {
  if (rate >= 85) return '#10b981';
  if (rate >= 80) return '#f59e0b';
  return '#ef4444';
};

export const parseAmount = (value) => {
  if (value == null || value === '') return 0;
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const parsed = Number(value.replace(/[^\d.-]/g, ''));
    return Number.isFinite(parsed) ? parsed : 0;
  }
  if (typeof value === 'object') {
    const candidate = value.value ?? value.amount ?? value.revenue ?? value;
    return parseAmount(candidate);
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

export const formatRwf = (value, { compact = false } = {}) => {
  const amount = parseAmount(value);
  if (compact) {
    if (amount >= 1_000_000_000) return `RWF ${(amount / 1_000_000_000).toFixed(1)}B`;
    if (amount >= 1_000_000) return `RWF ${(amount / 1_000_000).toFixed(1)}M`;
    if (amount >= 1_000) return `RWF ${(amount / 1_000).toFixed(0)}K`;
  }
  return `RWF ${Math.round(amount).toLocaleString()}`;
};

export const formatRwfAxis = (value) => formatRwf(value, { compact: true });
