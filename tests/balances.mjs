// node --experimental-strip-types --test tests/balances.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { updateBalances } from '../src/utils/transactionBalance.ts';

const wallets = [{ id: 'bank', balance: 100000 }, { id: 'cash', balance: 5000 }];
const amounts = rows => rows.map(w => w.balance);
const income = { walletId: 'bank', type: 'income', amount: 15000 };
const transfer = { walletId: 'bank', toWalletId: 'cash', type: 'transfer', amount: 30000 };

test('edit income into an expense in another wallet, then undo', () => {
  const credited = updateBalances(wallets, undefined, income);
  assert.deepEqual(amounts(credited), [115000, 5000]);
  const expense = { type: 'expense', amount: 4000, walletId: 'cash' };
  const edited = updateBalances(credited, income, expense);
  assert.deepEqual(amounts(edited), [100000, 1000]);
  assert.deepEqual(updateBalances(edited, expense), wallets);
});

test('editing transfer reverses both previous entries and keeps total unchanged', () => {
  const sent = updateBalances(wallets, undefined, transfer);
  assert.deepEqual(amounts(sent), [70000, 35000]);
  const changed = { ...transfer, amount: 45000 };
  const edited = updateBalances(sent, transfer, changed);
  assert.deepEqual(amounts(edited), [55000, 50000]);
  assert.deepEqual(updateBalances(edited, changed), wallets);
});
