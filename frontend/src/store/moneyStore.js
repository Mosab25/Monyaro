import { validateOuting, validateTransaction } from '../utils/validation.js';
import { isSameDay, isSameMonth } from '../utils/dates.js';

const STORAGE_KEY = 'monyaro_transactions';
let transactions = loadTransactions();
let lastAction = null;
const listeners = new Set();
let snapshot = makeSnapshot();

function loadTransactions() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function persist() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
  snapshot = makeSnapshot();
  listeners.forEach((listener) => listener());
}

function createId() {
  return `tx_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

export function calculateSummary(items = transactions) {
  const balance = items.reduce((sum, tx) => (tx.type === 'deposit' ? sum + tx.amount : sum - tx.amount), 0);
  const monthItems = items.filter((tx) => isSameMonth(tx.date));
  const todayItems = items.filter((tx) => isSameDay(tx.date));
  const monthIncome = monthItems.filter((tx) => tx.type === 'deposit').reduce((sum, tx) => sum + tx.amount, 0);
  const monthExpense = monthItems.filter((tx) => tx.type === 'withdrawal').reduce((sum, tx) => sum + tx.amount, 0);
  const todayExpense = todayItems.filter((tx) => tx.type === 'withdrawal').reduce((sum, tx) => sum + tx.amount, 0);
  const categoryTotals = monthItems
    .filter((tx) => tx.type === 'withdrawal')
    .reduce((acc, tx) => {
      acc[tx.category] = (acc[tx.category] || 0) + tx.amount;
      return acc;
    }, {});
  const topCategories = Object.entries(categoryTotals)
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 5);
  const outings = monthItems.filter((tx) => tx.source === 'outing');
  const outingTotal = outings.reduce((sum, tx) => sum + tx.amount, 0);

  return {
    balance,
    monthIncome,
    monthExpense,
    monthNet: monthIncome - monthExpense,
    saved: Math.max(monthIncome - monthExpense, 0),
    todayExpense,
    topCategories,
    outings: {
      count: outings.length,
      total: outingTotal,
      average: outings.length ? outingTotal / outings.length : 0,
      highest: outings.reduce((max, tx) => Math.max(max, tx.amount), 0)
    }
  };
}

function makeSnapshot() {
  const summary = calculateSummary(transactions);
  return {
    transactions,
    balance: summary.balance,
    summary
  };
}

export function getMoneySnapshot() {
  return snapshot;
}

export const moneyStore = {
  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  addTransaction(payload) {
    const clean = validateTransaction(payload);
    const transaction = {
      id: createId(),
      ...clean,
      created_at: new Date().toISOString()
    };
    transactions = [transaction, ...transactions];
    lastAction = { type: 'add', transaction };
    persist();
    return transaction;
  },
  deleteTransaction(id) {
    const transaction = transactions.find((tx) => tx.id === id);
    transactions = transactions.filter((tx) => tx.id !== id);
    if (transaction) lastAction = { type: 'delete', transaction };
    persist();
  },
  addOuting(payload) {
    return this.addTransaction(validateOuting(payload));
  },
  undoLastAction() {
    if (!lastAction) return false;
    if (lastAction.type === 'add') {
      transactions = transactions.filter((tx) => tx.id !== lastAction.transaction.id);
    }
    if (lastAction.type === 'delete') {
      transactions = [lastAction.transaction, ...transactions];
    }
    lastAction = null;
    persist();
    return true;
  },
  calculateSummary,
  clear() {
    transactions = [];
    lastAction = null;
    persist();
  }
};
