export const CURRENCY_CODE = 'RWF';

export const formatRwf = (value, options = {}) => {
  const num = Number(value);
  if (Number.isNaN(num)) {
    return `${CURRENCY_CODE} 0`;
  }

  const { compact = false, maximumFractionDigits = 0 } = options;

  if (compact) {
    if (num >= 1_000_000_000) {
      return `${CURRENCY_CODE} ${(num / 1_000_000_000).toFixed(1)}B`;
    }
    if (num >= 1_000_000) {
      return `${CURRENCY_CODE} ${(num / 1_000_000).toFixed(1)}M`;
    }
    if (num >= 1_000) {
      return `${CURRENCY_CODE} ${(num / 1_000).toFixed(1)}K`;
    }
  }

  return `${CURRENCY_CODE} ${num.toLocaleString(undefined, { maximumFractionDigits })}`;
};

export const formatRwfAxis = formatRwf;
