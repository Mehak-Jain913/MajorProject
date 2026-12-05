/**
 * Common formatting helpers for construction metrics & data display
 */

export const formatCurrency = (amount, currency = 'INR') => {
  if (amount === undefined || amount === null || Number.isNaN(Number(amount))) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(Number(amount));
};

export const formatNumber = (val) => {
  if (val === undefined || val === null || Number.isNaN(Number(val))) return '0';
  return new Intl.NumberFormat('en-IN').format(Number(val));
};

export const formatPercent = (val) => {
  if (val === undefined || val === null) return '0%';
  return `${val > 0 ? '+' : ''}${val}%`;
};

export const formatDate = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
};

export const formatLakhs = (amountInLakhs) => {
  if (amountInLakhs === undefined || amountInLakhs === null) return '₹0.0 L';
  return `₹${amountInLakhs.toFixed(1)} L`;
};

export const capitalize = (str) => {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
};
