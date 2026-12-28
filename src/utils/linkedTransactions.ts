import type { AppState, Transaction } from '../types';
import { updateBalances } from './transactionBalance.ts';

type Entry = Omit<Transaction, 'id' | 'createdAt'>;

// Only a recorded transaction can be reversed. Older plans can still refer to
// transactions already removed from history.
export function replaceLinkedTransaction(state: AppState, id?: string, entry?: Entry) {
  const previous = id ? state.transactions.find(tx => tx.id === id) : undefined;
  const next = entry && {
    ...previous, ...entry,
    id: previous?.id ?? 'tx-' + crypto.randomUUID(),
    createdAt: previous?.createdAt ?? Date.now(),
  };
  const transactions = previous
    ? next ? state.transactions.map(tx => tx === previous ? next : tx)
           : state.transactions.filter(tx => tx !== previous)
    : next ? [next, ...state.transactions] : state.transactions;
  return { transactions, wallets: updateBalances(state.wallets, previous, next), transactionId: next?.id };
}

export function deleteTransaction(state: AppState, id: string): AppState {
  const { transactions, wallets } = replaceLinkedTransaction(state, id);
  return {
    ...state, transactions, wallets,
    plans: state.plans.map(plan => plan.transactionId === id
      ? { ...plan, transactionId: undefined, actualAmount: 0 } : plan),
    dailyExpenses: state.dailyExpenses.filter(item => item.transactionId !== id),
    jajanItems: state.jajanItems.filter(item => item.transactionId !== id),
  };
}
