import test from 'node:test';
import assert from 'node:assert/strict';
import { importDataFromJSON } from '../src/utils/backup.ts';
import { deleteTransaction, replaceLinkedTransaction } from '../src/utils/linkedTransactions.ts';

function example() {
  return {
    selectedMonth: '2026-12', theme: 'light',
    wallets: [{ id: 'cash', type: 'cash', balance: 12200000, color: '#abc', name: 'Tunai' }],
    categories: [{ id: 'bill', type: 'expense', name: 'Tagihan', color: '#abc', icon: 'bill' }],
    transactions: [{ id: 'tx', type: 'expense', walletId: 'cash', date: '2026-12-01', createdAt: 1, amount: 300000 }],
    plans: [{ id: 'plan', title: 'Listrik', group: 'fixed_cost', month: '2026-12', priority: 'High',
      walletId: 'cash', plannedAmount: 350000, actualAmount: 300000, transactionId: 'tx' }],
    dailyExpenses: [], jajanItems: [], budgets: [],
  };
}

test('deleting a realized expense refunds it once, including a legacy stale plan link', () => {
  const state = deleteTransaction(example(), 'tx');
  assert.equal(state.wallets[0].balance, 12500000);
  assert.equal(state.plans[0].actualAmount, 0);
  assert.equal(state.plans[0].plannedAmount, 350000);
  assert.equal(state.plans[0].transactionId, undefined);
  assert.deepEqual(replaceLinkedTransaction(state, 'tx').wallets, state.wallets);
});

test('a complete linked backup round trips and incomplete or inconsistent backups are rejected', () => {
  const restore = state => importDataFromJSON(JSON.stringify(state));
  const state = example();
  assert.deepEqual(restore(state), state);
  for (const key of Object.keys(state)) {
    const incomplete = { ...state };
    delete incomplete[key];
    assert.equal(restore(incomplete), null, key);
  }
  assert.equal(restore({ ...state, wallets: [...state.wallets, ...state.wallets] }), null);
  assert.equal(restore({ ...state, transactions: [] }), null);
  state.plans[0].actualAmount++;
  assert.equal(restore(state), null);
});
