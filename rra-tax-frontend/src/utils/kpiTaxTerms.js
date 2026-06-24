export const KPI_TAX_CATEGORIES = [
  'Tax Compliance',
  'Revenue & Collections',
  'Declarations & Filing',
  'Audit & Enforcement',
  'Digital Tax Services',
];

export const KPI_FILING_STATUS = {
  UP: { value: 'UP', label: 'Filing Compliant (On Target)' },
  DOWN: { value: 'DOWN', label: 'Below Threshold (At Risk)' },
  STABLE: { value: 'STABLE', label: 'Under Tax Review' },
};

export const KPI_STATUS_LABEL = {
  UP: 'Filing Compliant',
  DOWN: 'Below Threshold',
  STABLE: 'Under Review',
  Inactive: 'Inactive',
};

export const KPI_STATUS_COLOR = {
  UP: '#16a34a',
  DOWN: '#dc2626',
  STABLE: '#64748b',
  Inactive: '#94a3b8',
};

export const parseKpiNumeric = (value) => {
  if (value == null || value === '') return null;
  const cleaned = String(value).replace(/[^0-9.-]/g, '');
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
};

export const isKpiTargetAchieved = (currentValue, targetValue) => {
  const current = parseKpiNumeric(currentValue);
  const target = parseKpiNumeric(targetValue);
  if (current == null || target == null) return false;
  return current >= target;
};

export const buildBonusMessage = (kpi) => {
  if (!kpi?.bonusEligible) return null;
  if (!isKpiTargetAchieved(kpi.currentValue, kpi.targetValue)) return null;
  const rate = kpi.bonusPercentage ? `${kpi.bonusPercentage}%` : 'the configured';
  return `Target achieved — eligible for ${rate} performance bonus on tax KPI attainment.`;
};
