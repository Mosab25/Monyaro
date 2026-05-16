const STORAGE_KEYS = {
  goals: 'monyaro_saving_goals',
  budgets: 'monyaro_category_budgets',
  groupOutings: 'monyaro_group_outings',
  frequentFriends: 'monyaro_frequent_friends'
};

const listeners = new Set();
let state = loadState();
let snapshot = makeSnapshot();

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function loadState() {
  return {
    goals: read(STORAGE_KEYS.goals, []),
    budgets: read(STORAGE_KEYS.budgets, []),
    groupOutings: read(STORAGE_KEYS.groupOutings, []),
    frequentFriends: read(STORAGE_KEYS.frequentFriends, [])
  };
}

function persist() {
  localStorage.setItem(STORAGE_KEYS.goals, JSON.stringify(state.goals));
  localStorage.setItem(STORAGE_KEYS.budgets, JSON.stringify(state.budgets));
  localStorage.setItem(STORAGE_KEYS.groupOutings, JSON.stringify(state.groupOutings));
  localStorage.setItem(STORAGE_KEYS.frequentFriends, JSON.stringify(state.frequentFriends));
  snapshot = makeSnapshot();
  listeners.forEach((listener) => listener());
}

function makeId(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

function makeSnapshot() {
  const groupTotal = state.groupOutings.reduce((sum, outing) => sum + Number(outing.total_amount || 0), 0);
  const net = state.groupOutings.reduce((sum, outing) => sum + Number(outing.net_amount || 0), 0);
  const buddyMap = state.frequentFriends.reduce((acc, friend) => {
    acc[friend.name] = friend.count;
    return acc;
  }, {});
  const mostFrequentBuddy = Object.entries(buddyMap).sort((a, b) => b[1] - a[1])[0]?.[0] || 'None';

  return {
    ...state,
    groupSummary: {
      count: state.groupOutings.length,
      total: groupTotal,
      net,
      average: state.groupOutings.length ? groupTotal / state.groupOutings.length : 0,
      mostFrequentBuddy
    }
  };
}

function normalizeName(name) {
  return String(name || '').trim().slice(0, 60);
}

export function calculateSettlement(participants) {
  const clean = participants
    .map((participant) => ({ ...participant, paid: Number(participant.paid || 0) }))
    .filter((participant) => normalizeName(participant.name));
  const total = clean.reduce((sum, participant) => sum + participant.paid, 0);
  const share = clean.length ? total / clean.length : 0;
  const balances = clean.map((participant) => ({
    name: participant.name,
    balance: +(participant.paid - share).toFixed(2)
  }));
  const creditors = balances.filter((item) => item.balance > 0).sort((a, b) => b.balance - a.balance);
  const debtors = balances.filter((item) => item.balance < 0).sort((a, b) => a.balance - b.balance);
  const settlement = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const amount = Math.min(Math.abs(debtors[i].balance), creditors[j].balance);
    settlement.push({ from: debtors[i].name, to: creditors[j].name, amount: +amount.toFixed(2) });
    debtors[i].balance = +(debtors[i].balance + amount).toFixed(2);
    creditors[j].balance = +(creditors[j].balance - amount).toFixed(2);
    if (Math.abs(debtors[i].balance) < 0.01) i++;
    if (creditors[j].balance < 0.01) j++;
  }

  return { total: +total.toFixed(2), share: +share.toFixed(2), balances, settlement };
}

export function getPlanningSnapshot() {
  return snapshot;
}

export const planningStore = {
  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  addGoal(goal) {
    state = {
      ...state,
      goals: [
        {
          id: makeId('goal'),
          title: normalizeName(goal.title) || 'Goal',
          target_amount: Number(goal.target_amount || 0),
          current_amount: Number(goal.current_amount || 0),
          deadline: goal.deadline || '',
          created_at: new Date().toISOString()
        },
        ...state.goals
      ]
    };
    persist();
  },
  deleteGoal(id) {
    state = { ...state, goals: state.goals.filter((goal) => goal.id !== id) };
    persist();
  },
  addBudget(budget) {
    const category = normalizeName(budget.category) || 'Other';
    const next = state.budgets.filter((item) => item.category !== category);
    state = {
      ...state,
      budgets: [{ id: makeId('budget'), category, monthly_limit: Number(budget.monthly_limit || 0), created_at: new Date().toISOString() }, ...next]
    };
    persist();
  },
  deleteBudget(id) {
    state = { ...state, budgets: state.budgets.filter((budget) => budget.id !== id) };
    persist();
  },
  addGroupOuting(outing) {
    const participants = outing.participants.map((participant) => normalizeName(participant.name)).filter(Boolean);
    const friends = participants.filter((name) => name.toLowerCase() !== 'me' && name !== 'أنا');
    const friendCounts = new Map(state.frequentFriends.map((friend) => [friend.name, friend.count]));
    friends.forEach((name) => friendCounts.set(name, (friendCounts.get(name) || 0) + 1));

    state = {
      ...state,
      groupOutings: [{ id: makeId('go'), date: new Date().toISOString().slice(0, 10), ...outing }, ...state.groupOutings],
      frequentFriends: Array.from(friendCounts.entries())
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10)
    };
    persist();
  },
  clearAll() {
    state = { goals: [], budgets: [], groupOutings: [], frequentFriends: [] };
    persist();
  }
};
