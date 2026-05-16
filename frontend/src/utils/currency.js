export function formatMoney(amount, { privateMode, currency = 'EGP' } = {}) {
  if (privateMode) return '••••';
  return new Intl.NumberFormat('en-EG', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2
  }).format(Number(amount || 0));
}
