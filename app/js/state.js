import { householdProfile, budgetCategories, categoryByKey, archivedMonthlyTotals } from './data/household.js';
import { novemberBudget, octoberBudget } from './data/budget.js';
import { seedTransactions } from './data/transactions.js';
import { savingsGoals } from './data/goals.js';
import { recurringBills, debts } from './data/bills.js';
import { addMonthsToMonthKey, daysBetween, daysInMonth, monthKeyOf, parseIsoDate, toIsoDate } from './format.js';
import { sumBy } from './dom.js';

const STORAGE_KEY = 'saku-family-money-desk-v1';

export function createInitialState() {
  return {
    budget: { ...novemberBudget },
    userTransactions: [],
    paidBillIds: [],
    contributionOverrides: {},
    extraKprPayment: 0,
  };
}

export function loadPersistedState() {
  const fresh = createInitialState();
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
    if (!raw) return fresh;
    const saved = JSON.parse(raw);
    return {
      budget: { ...fresh.budget, ...(saved.budget && typeof saved.budget === 'object' ? saved.budget : {}) },
      userTransactions: Array.isArray(saved.userTransactions) ? saved.userTransactions : [],
      paidBillIds: Array.isArray(saved.paidBillIds) ? saved.paidBillIds : [],
      contributionOverrides: saved.contributionOverrides && typeof saved.contributionOverrides === 'object' ? saved.contributionOverrides : {},
      extraKprPayment: Number.isFinite(Number(saved.extraKprPayment)) ? Number(saved.extraKprPayment) : 0,
    };
  } catch {
    return fresh;
  }
}

export function persistState(state) {
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify({
      budget: state.budget,
      userTransactions: state.userTransactions,
      paidBillIds: state.paidBillIds,
      contributionOverrides: state.contributionOverrides,
      extraKprPayment: state.extraKprPayment,
    }));
  } catch {
  }
}

export function createBudgetStore() {
  let state = loadPersistedState();
  const listeners = new Set();
  const notify = () => {
    persistState(state);
    listeners.forEach((listener) => listener(state));
  };
  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    setBudgetAmount(key, amount) {
      if (!categoryByKey[key]) return;
      state = { ...state, budget: { ...state.budget, [key]: Math.max(0, Math.round(amount)) } };
      notify();
    },
    copyOctoberBudget() {
      state = { ...state, budget: { ...octoberBudget } };
      notify();
    },
    resetNovemberBudget() {
      state = { ...state, budget: { ...novemberBudget } };
      notify();
    },
    addTransaction(input) {
      const amount = Math.max(0, Math.round(Number(input.amount) || 0));
      if (!input.date || !input.description || !input.category || amount <= 0) return null;
      const transaction = {
        id: `user-${state.userTransactions.length + 1}`,
        date: input.date,
        type: input.type || 'expense',
        category: input.type === 'income' ? 'income' : input.category,
        payee: input.payee || input.description,
        description: input.description,
        amount,
        method: input.method || 'transfer',
        userAdded: true,
      };
      state = { ...state, userTransactions: [transaction, ...state.userTransactions] };
      notify();
      return transaction;
    },
    setContribution(key, amount) {
      state = {
        ...state,
        contributionOverrides: { ...state.contributionOverrides, [key]: Math.max(0, Math.round(amount)) },
      };
      notify();
    },
    resetContributions() {
      state = { ...state, contributionOverrides: {} };
      notify();
    },
    toggleBillPaid(id) {
      const paid = new Set(state.paidBillIds);
      if (paid.has(id)) paid.delete(id); else paid.add(id);
      state = { ...state, paidBillIds: [...paid] };
      notify();
    },
    setExtraKprPayment(amount) {
      state = { ...state, extraKprPayment: Math.max(0, Math.round(amount)) };
      notify();
    },
  };
}

export const store = createBudgetStore();

export function allTransactions(state) {
  return [...state.userTransactions, ...seedTransactions].sort((a, b) => {
    const byDate = b.date.localeCompare(a.date);
    return byDate || b.id.localeCompare(a.id);
  });
}

export function transactionsForMonth(state, month) {
  return allTransactions(state).filter((transaction) => monthKeyOf(transaction.date) === month);
}

export function selectMonthTotals(state, month = householdProfile.month) {
  const rows = transactionsForMonth(state, month);
  const income = sumBy(rows.filter((row) => row.type === 'income'), (row) => row.amount);
  const savings = sumBy(rows.filter((row) => row.type === 'savings'), (row) => row.amount);
  const spending = sumBy(rows.filter((row) => row.type === 'expense'), (row) => row.amount);
  return {
    income,
    savings,
    spending,
    outflow: spending + savings,
    net: income - spending - savings,
    count: rows.length,
    rows,
  };
}

export function selectActualByCategory(state, month = householdProfile.month) {
  const actual = Object.fromEntries(budgetCategories.map((category) => [category.key, 0]));
  for (const row of transactionsForMonth(state, month)) {
    if ((row.type === 'expense' || row.type === 'savings') && row.category in actual) actual[row.category] += row.amount;
  }
  return actual;
}

export function selectBudgetRows(state) {
  const actual = selectActualByCategory(state, householdProfile.month);
  return budgetCategories.map((category) => {
    const assigned = Math.round(Number(state.budget[category.key]) || 0);
    const spent = actual[category.key] || 0;
    const left = assigned - spent;
    return {
      ...category,
      assigned,
      spent,
      left,
      percent: assigned > 0 ? spent / assigned : spent > 0 ? Infinity : 0,
    };
  });
}

export function selectBudgetSummary(state) {
  const rows = selectBudgetRows(state);
  const totals = selectMonthTotals(state, householdProfile.month);
  const assigned = sumBy(rows, (row) => row.assigned);
  const spent = sumBy(rows, (row) => row.spent);
  const groupAssigned = { needs: 0, wants: 0, savings: 0, buffer: 0 };
  const groupSpent = { needs: 0, wants: 0, savings: 0, buffer: 0 };
  for (const row of rows) {
    groupAssigned[row.group] += row.assigned;
    groupSpent[row.group] += row.spent;
  }
  const income = householdProfile.incomeMonthly;
  return {
    rows,
    totals,
    assigned,
    spent,
    left: assigned - spent,
    unassigned: income - assigned,
    groupAssigned,
    groupSpent,
    ratios: {
      needs: groupAssigned.needs / income,
      wants: groupAssigned.wants / income,
      savings: (groupAssigned.savings + groupAssigned.buffer) / income,
      savingsOnly: groupAssigned.savings / income,
      bufferOnly: groupAssigned.buffer / income,
    },
  };
}

export function selectEnvelopeRows(state) {
  return selectBudgetRows(state).filter((row) => row.group !== 'savings');
}

export function selectSafeToSpend(state) {
  const rows = selectBudgetRows(state);
  const flexibleKeys = new Set(['groceries', 'transport', 'dining', 'familyFun', 'personal']);
  const flexibleLeft = sumBy(rows.filter((row) => flexibleKeys.has(row.key)), (row) => Math.max(0, row.left));
  const day = parseIsoDate(householdProfile.asOf).getDate();
  const daysLeft = daysInMonth(householdProfile.month) - day + 1;
  return {
    amount: Math.floor(flexibleLeft / daysLeft),
    flexibleLeft,
    daysLeft,
    formula: `sisa amplop fleksibel ÷ ${daysLeft} hari tersisa`,
  };
}

export function selectTrendSeries(state) {
  const rows = archivedMonthlyTotals.map((month) => ({ ...month }));
  for (const key of ['2026-10', householdProfile.month]) {
    const totals = selectMonthTotals(state, key);
    rows.push({
      month: key,
      income: totals.income,
      outflow: totals.outflow,
      closed: key !== householdProfile.month,
    });
  }
  return rows;
}

export function selectWaterfall(state) {
  const rows = selectBudgetRows(state);
  const needs = sumBy(rows.filter((row) => row.group === 'needs'), (row) => row.spent);
  const wants = sumBy(rows.filter((row) => row.group === 'wants'), (row) => row.spent);
  const savings = sumBy(rows.filter((row) => row.group === 'savings'), (row) => row.spent);
  const income = householdProfile.incomeMonthly;
  const unspent = income - needs - wants - savings;
  return [
    { key: 'income', label: 'Gaji masuk', value: income, kind: 'start' },
    { key: 'needs', label: 'Kebutuhan', value: -needs, kind: 'out' },
    { key: 'wants', label: 'Keinginan', value: -wants, kind: 'out' },
    { key: 'savings', label: 'Tabungan', value: -savings, kind: 'out' },
    { key: 'unspent', label: 'Sisa kas', value: unspent, kind: 'end' },
  ];
}

export function selectUpcomingBills(state) {
  return recurringBills.map((bill) => ({
    ...bill,
    daysLeft: daysBetween(householdProfile.asOf, bill.dueDate),
    paid: state.paidBillIds.includes(bill.id),
  })).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}

export function monthDiff(fromMonth, toMonth) {
  const [fy, fm] = fromMonth.split('-').map(Number);
  const [ty, tm] = toMonth.split('-').map(Number);
  return (ty - fy) * 12 + (tm - fm);
}

export function selectGoalRows(state) {
  return savingsGoals.map((goal) => {
    const contribution = Math.round(Number(state.contributionOverrides[goal.key] ?? goal.monthlyContribution) || 0);
    const gap = Math.max(0, goal.target - goal.balance);
    const monthsNeeded = contribution > 0 ? Math.ceil(gap / contribution) : Infinity;
    const projectedMonth = Number.isFinite(monthsNeeded) ? addMonthsToMonthKey(householdProfile.month, monthsNeeded) : '—';
    const monthsToDue = Math.max(1, monthDiff(householdProfile.month, goal.dueMonth));
    const requiredMonthly = Math.ceil(gap / monthsToDue);
    return {
      ...goal,
      contribution,
      gap,
      percent: goal.target > 0 ? goal.balance / goal.target : 0,
      monthsNeeded,
      projectedMonth,
      monthsToDue,
      requiredMonthly,
      onTrack: Number.isFinite(monthsNeeded) && monthsNeeded <= monthsToDue,
    };
  });
}

export function projectDebtPayoff(debt, extraMonthly = 0) {
  const monthlyRate = debt.annualRate / 12;
  const payment = debt.monthlyPayment + Math.max(0, Number(extraMonthly) || 0);
  let balance = debt.balance;
  let months = 0;
  let interestTotal = 0;
  const schedule = [];
  while (balance > 0 && months < 720) {
    const interest = balance * monthlyRate;
    const principal = Math.min(balance, payment - interest);
    if (principal <= 0) return { months: Infinity, payoffMonth: '—', interestTotal: Infinity, schedule, payment };
    balance -= principal;
    interestTotal += interest;
    months += 1;
    if (months <= 12) {
      schedule.push({ month: addMonthsToMonthKey(householdProfile.month, months), payment, interest: Math.round(interest), principal: Math.round(principal), balance: Math.round(balance) });
    }
  }
  return {
    months,
    payoffMonth: addMonthsToMonthKey(householdProfile.month, months),
    interestTotal: Math.round(interestTotal),
    schedule,
    payment,
  };
}

export function selectDebtRows(state) {
  return debts.map((debt) => ({
    ...debt,
    baseline: projectDebtPayoff(debt, 0),
    projected: projectDebtPayoff(debt, state.extraKprPayment),
  }));
}

export function selectCategorySpending(state, month) {
  const rows = transactionsForMonth(state, month).filter((row) => row.type === 'expense');
  const totals = new Map();
  for (const row of rows) totals.set(row.category, (totals.get(row.category) || 0) + row.amount);
  return [...totals.entries()].map(([key, amount]) => ({
    key,
    amount,
    label: categoryByKey[key]?.label ?? key,
    group: categoryByKey[key]?.group ?? 'wants',
  })).sort((a, b) => b.amount - a.amount);
}

export function selectMerchantTotals(state, month) {
  const rows = transactionsForMonth(state, month).filter((row) => row.type === 'expense');
  const totals = new Map();
  for (const row of rows) {
    const current = totals.get(row.payee) || { payee: row.payee, amount: 0, count: 0 };
    current.amount += row.amount;
    current.count += 1;
    totals.set(row.payee, current);
  }
  return [...totals.values()].sort((a, b) => b.amount - a.amount);
}

export function selectAverageDailySpend(state, month = householdProfile.month) {
  const totals = selectMonthTotals(state, month);
  const divisor = month === householdProfile.month ? parseIsoDate(householdProfile.asOf).getDate() : daysInMonth(month);
  return { amount: totals.spending / divisor, days: divisor, spending: totals.spending };
}

export function selectNextUnsettledBill(state) {
  return selectUpcomingBills(state).find((bill) => !bill.paid) ?? selectUpcomingBills(state)[0];
}

export function selectEndOfMonthDate() {
  const [year, month] = householdProfile.month.split('-').map(Number);
  return toIsoDate(new Date(year, month, 0, 12));
}
