const STORAGE_KEY = 'rra-analytics-preferences';

export const DEFAULT_ANALYTICS_PREFS = {
  fiscalYear: new Date().getFullYear(),
  trendMonths: 12,
  provinceFilter: '',
  chartLayout: 'stacked',
  listDisplay: 'all',
  showSummaryStats: true,
  showProvinceChart: true,
  showTrendsChart: true,
  showOverviewPanels: true,
  showForecasting: true,
  showAnomalies: true,
};

export const loadAnalyticsPrefs = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_ANALYTICS_PREFS };
    return { ...DEFAULT_ANALYTICS_PREFS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_ANALYTICS_PREFS };
  }
};

export const saveAnalyticsPrefs = (prefs) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // ignore quota errors
  }
};

export const applyListLimit = (items, listDisplay) => {
  if (!Array.isArray(items)) return [];
  if (listDisplay === 'all') return items;
  const limit = Number(listDisplay) || 5;
  return items.slice(0, limit);
};
