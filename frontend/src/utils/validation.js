import { todayISO } from './dates.js';

export function sanitizeText(value) {
  return String(value || '').replace(/[<>]/g, '').trim().slice(0, 500);
}

export function toAmount(value) {
  const amount = Number(String(value).replace(',', '.'));
  return Number.isFinite(amount) ? Math.round(amount * 100) / 100 : 0;
}

export function validateDate(date) {
  const value = date || todayISO();
  const parsed = new Date(`${value}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) throw new Error('Invalid date');
  return value;
}

export function validateTransaction(payload) {
  const amount = toAmount(payload.amount);
  if (amount <= 0) throw new Error('Amount must be greater than 0');
  if (!['deposit', 'withdrawal'].includes(payload.type)) throw new Error('Invalid transaction type');
  return {
    type: payload.type,
    amount,
    category: sanitizeText(payload.category || 'Other') || 'Other',
    note: sanitizeText(payload.note),
    date: validateDate(payload.date),
    source: ['manual', 'outing', 'group_outing'].includes(payload.source) ? payload.source : 'manual',
    metadata: payload.metadata || null
  };
}

export function validateOuting({ takenAmount, returnedAmount, detailCategory, note }) {
  const taken = toAmount(takenAmount);
  const returned = toAmount(returnedAmount);
  if (taken <= 0) throw new Error('Taken amount must be greater than 0');
  if (returned < 0) throw new Error('Returned amount cannot be negative');
  if (returned > taken) throw new Error('Returned amount cannot be greater than taken amount');
  const spent = Math.round((taken - returned) * 100) / 100;
  if (spent <= 0) throw new Error('Spent amount must be greater than 0');
  return validateTransaction({
    type: 'withdrawal',
    amount: spent,
    category: 'Outing',
    note,
    source: 'outing',
    metadata: { takenAmount: taken, returnedAmount: returned, detailCategory: sanitizeText(detailCategory || '') }
  });
}
