import {
  collection, doc, onSnapshot, runTransaction, serverTimestamp,
  type Firestore, type QuerySnapshot,
} from 'firebase/firestore';
import type { AppState } from '../types';
import { clearAllData } from '../utils/storage';

const groups = ['wallets', 'categories', 'transactions', 'budgets', 'plans', 'dailyExpenses', 'jajanItems'] as const;
type Group = typeof groups[number];
type Item = AppState[Group][number];
type Row = { group: Group; item: Item; position: number };
export type Account = { state: AppState; revision: number };

const key = (group: Group, id: string) => group + '-' + encodeURIComponent(id);

// A single query delivers the balance and its related transactions together.
function decode(snapshot: QuerySnapshot): Account {
  const state = clearAllData();
  if (snapshot.empty) return { state, revision: 0 };
  const meta = snapshot.docs.find(d => d.id === 'meta')?.data();
  if (!meta || !Number.isSafeInteger(meta.revision)) throw new Error('Versi data tidak valid.');
  state.theme = meta.theme === 'light' ? 'light' : 'dark';
  for (const group of groups) state[group] = [];
  const rows = snapshot.docs.filter(d => d.id !== 'meta').map(d => {
    const row = d.data() as Row;
    if (!groups.includes(row.group) || !row.item?.id || key(row.group, row.item.id) !== d.id) {
      throw new Error('Dokumen keuangan tidak valid.');
    }
    return row;
  });
  for (const row of rows.sort((a, b) => a.position - b.position)) {
    (state[row.group] as Item[]).push(row.item);
  }
  return { state, revision: meta.revision };
}

export function subscribeAccount(db: Firestore, uid: string,
  receive: (account: Account | null) => void, fail: (error: Error) => void) {
  return onSnapshot(collection(db, 'users', uid, 'finance'), { includeMetadataChanges: true },
    snapshot => {
      if (snapshot.metadata.fromCache) return receive(null);
      if (snapshot.metadata.hasPendingWrites) return;
      try {
        receive(decode(snapshot));
      } catch (error) {
        fail(error as Error);
      }
    }, fail);
}

export async function commitAccount(db: Firestore, uid: string, before: Account, next: AppState) {
  const records = collection(db, 'users', uid, 'finance');
  const meta = doc(records, 'meta');
  const writes = new Map<string, Row | null>();
  for (const group of groups) {
    const old = new Map<string, Item>();
    if (before.revision) {
      for (const item of before.state[group]) old.set(item.id, item);
    }
    const walletOrderChanged = group === 'wallets' && (
      next.wallets.length !== before.state.wallets.length ||
      next.wallets.some((wallet, index) => wallet.id !== before.state.wallets[index]?.id)
    );
    const seen = new Set<string>();
    for (const [index, item] of next[group].entries()) {
      if (!item || typeof item.id !== 'string' || !item.id || seen.has(item.id)) {
        throw new Error('ID catatan tidak valid atau duplikat.');
      }
      seen.add(item.id);
      if (walletOrderChanged || old.get(item.id) !== item) {
        // New transactions and tracker entries are prepended in the UI.
        const newestFirst = group === 'transactions' || group === 'dailyExpenses' || group === 'jajanItems';
        const position = newestFirst && 'createdAt' in item ? -item.createdAt : index;
        writes.set(key(group, item.id), { group, item, position });
      }
      old.delete(item.id);
    }
    for (const id of old.keys()) writes.set(key(group, id), null);
  }

  await runTransaction(db, async transaction => {
    const current = await transaction.get(meta);
    const revision = current.exists() ? current.get('revision') : 0;
    if (revision !== before.revision) {
      throw new Error('Data berubah di perangkat lain. Periksa data terbaru lalu ulangi.');
    }
    for (const [id, row] of writes) {
      const ref = doc(records, id);
      if (row) transaction.set(ref, JSON.parse(JSON.stringify(row)));
      else transaction.delete(ref);
    }
    transaction.set(meta, { revision: revision + 1, theme: next.theme, updatedAt: serverTimestamp() });
  });
}
