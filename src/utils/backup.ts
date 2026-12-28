import type { AppState } from '../types';

const text = (value: unknown): value is string => typeof value === 'string' && !!value.trim();
const optionalText = (value: unknown) => value === undefined || typeof value === 'string';
const positive = (value: number) => Number.isSafeInteger(value) && value > 0;
const month = (value: string) => text(value) && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
function date(value: string) {
  if (!text(value) || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().startsWith(value);
}

function validBackup(data: AppState) {
  if (!data || !month(data.selectedMonth) || !['light', 'dark'].includes(data.theme)) return false;
  const { wallets, categories, transactions, plans, dailyExpenses, jajanItems, budgets } = data;
  for (const rows of [wallets, categories, transactions, plans, dailyExpenses, jajanItems, budgets]) {
    if (!Array.isArray(rows)) return false;
    const ids = new Set<string>();
    for (const row of rows) {
      if (!text(row?.id) || ids.has(row.id)) return false;
      ids.add(row.id);
    }
  }
  if (!wallets.length || !categories.length) return false;
  if (!wallets.every(w => text(w.name) && text(w.color) && Number.isSafeInteger(w.balance)
    && ['cash', 'bank', 'ewallet', 'investment'].includes(w.type)
    && [w.accountNumber, w.heroId, w.providerId].every(optionalText))) return false;
  if (!categories.every(c => text(c.name) && text(c.color) && text(c.icon)
    && ['expense', 'income'].includes(c.type))) return false;
  const categoryIds = new Set(categories.map(c => c.id));
  if (!budgets.every(b => month(b.month) && positive(b.monthlyLimit) && categoryIds.has(b.categoryId))) return false;

  // History can legitimately refer to a wallet the user has since deleted.
  const ledger = new Map(transactions.map(tx => [tx.id, tx]));
  for (const tx of transactions) {
    if (!positive(tx.amount) || !date(tx.date) || !text(tx.walletId) || !positive(tx.createdAt)
      || !optionalText(tx.note) || !optionalText(tx.categoryId) || !optionalText(tx.toWalletId)
      || !['expense', 'income', 'transfer'].includes(tx.type)
      || (tx.type === 'transfer' && (!text(tx.toWalletId) || tx.toWalletId === tx.walletId))
      || (tx.sourceTracker !== undefined && !['daily_expense', 'jajan'].includes(tx.sourceTracker))) return false;
  }

  const linked = new Set<string>();
  for (const item of [...dailyExpenses, ...jajanItems]) {
    if (!text(item.title) || !date(item.date) || item.month !== item.date.slice(0, 7)
      || !positive(item.createdAt) || !text(item.transactionId) || linked.has(item.transactionId)) return false;
    const tx = ledger.get(item.transactionId);
    if (!tx || tx.walletId !== item.walletId || tx.type !== 'expense' || tx.date !== item.date) return false;
    linked.add(tx.id);
  }
  for (const item of dailyExpenses) {
    const tx = ledger.get(item.transactionId!);
    if (!positive(item.price) || !positive(item.quantity) || item.price * item.quantity !== item.total
      || tx?.amount !== item.total || tx.sourceTracker !== 'daily_expense') return false;
  }
  for (const item of jajanItems) {
    const tx = ledger.get(item.transactionId!);
    if (!optionalText(item.note) || tx?.amount !== item.amount || tx.sourceTracker !== 'jajan') return false;
  }
  if (transactions.some(tx => tx.sourceTracker && !linked.has(tx.id))) return false;
  for (const plan of plans) {
    if (!text(plan.title) || !month(plan.month) || !optionalText(plan.walletId)
      || (plan.incomeType !== undefined && !['Utama', 'Sampingan', 'Hutang', 'Lainnya'].includes(plan.incomeType))
      || (plan.isAutoCalculated !== undefined && typeof plan.isAutoCalculated !== 'boolean')
      || !['income', 'saving', 'fixed_cost', 'variable_cost', 'subscription_debt'].includes(plan.group)
      || !['High', 'Medium', 'Low'].includes(plan.priority)
      || ![plan.actualAmount, plan.plannedAmount].every(n => n === 0 || positive(n))) return false;
    if (plan.transactionId === undefined) {
      if (plan.actualAmount > 0 && plan.walletId) return false;
      continue;
    }
    const tx = ledger.get(plan.transactionId);
    if (!tx || linked.has(tx.id) || tx.amount !== plan.actualAmount || tx.walletId !== plan.walletId
      || tx.type !== (plan.group === 'income' ? 'income' : 'expense') || !tx.date.startsWith(plan.month)) return false;
    linked.add(tx.id);
  }
  return true;
}

export function importDataFromJSON(jsonText: string): AppState | null {
  try {
    const data = JSON.parse(jsonText);
    if (!validBackup(data)) return null;
    const { wallets, categories, transactions, plans, dailyExpenses, jajanItems, budgets, theme, selectedMonth } = data;
    return { wallets, categories, transactions, plans, dailyExpenses, jajanItems, budgets, theme, selectedMonth };
  } catch {
    return null;
  }
}
