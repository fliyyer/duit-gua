// Run with the Firestore emulator using firestore.rules on port 8793.
import assert from 'node:assert/strict';
import { initializeApp, deleteApp } from 'firebase/app';
import { connectFirestoreEmulator, getFirestore, collection, getDocsFromServer, disableNetwork, enableNetwork } from 'firebase/firestore';
import { createServer } from 'vite';

const vite = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false } });
const { subscribeAccount, commitAccount } = await vite.ssrLoadModule('/src/services/firebaseSync.ts');
const uid = 'user-' + Date.now();
const apps = [];
function client(name, sub) {
  const app = initializeApp({ projectId: 'demo-duit' }, name);
  apps.push(app);
  const db = getFirestore(app);
  connectFirestoreEmulator(db, '127.0.0.1', 8793, sub ? { mockUserToken: { sub } } : {});
  return db;
}
const a = client('phone', uid);
const b = client('desktop', uid);
let latest;
let failure;
const stop = subscribeAccount(b, uid, value => { latest = value; }, err => { failure = err; });
async function waitFor(predicate) {
  for (let i = 0; i < 200; i++) {
    if (failure) throw failure;
    if (predicate(latest)) return;
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  throw new Error('Snapshot timeout');
}
try {
  await waitFor(value => value?.revision === 0);
  const initial = latest;
  const state = initial.state;
  const tx = { id: 'tx-1', type: 'income', amount: 500, walletId: state.wallets[0].id, date: '2026-12-28', createdAt: Date.now() };
  await commitAccount(a, uid, initial, {
    ...state, transactions: [tx],
    wallets: state.wallets.map(w => w.id === tx.walletId ? { ...w, balance: 500 } : w),
  });
  await waitFor(value => value?.revision === 1);
  assert.deepEqual(latest.state.transactions, [tx]);
  assert.equal(latest.state.wallets[0].balance, 500);
  await assert.rejects(commitAccount(b, uid, initial, state), /Data berubah/);
  for (const db of [client('anonymous'), client('other', 'other')]) {
    await assert.rejects(getDocsFromServer(collection(db, 'users', uid, 'finance')), { code: 'permission-denied' });
  }
  await disableNetwork(b);
  await waitFor(value => value === null);
  await assert.rejects(commitAccount(b, uid, initial, state));
  await enableNetwork(b);
  await waitFor(value => value?.revision === 1);
  await commitAccount(a, uid, latest, state);
  await waitFor(value => value?.revision === 2);
  assert.deepEqual(latest.state.transactions, []);
  assert.equal(latest.state.wallets[0].balance, 0);
  const simultaneous = await Promise.allSettled([a, b].map(db =>
    commitAccount(db, uid, latest, { ...latest.state, theme: 'dark' })
  ));
  assert.equal(simultaneous.filter(r => r.status === 'fulfilled').length, 1);
  await waitFor(value => value?.revision === 3);
  assert.equal(latest.state.theme, 'dark');
  console.log('PASS realtime, balances, stale writes, access rules, reconnect, reset');
} finally {
  stop();
  await Promise.all(apps.map(deleteApp));
  await vite.close();
}
