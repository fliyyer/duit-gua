import type { Transaction, Wallet } from '../types';

export function effectOnWallet(id: string, tx?: Pick<Transaction, 'type' | 'walletId' | 'toWalletId' | 'amount'>) {
  if (!tx) return 0;
  if (id === tx.walletId) return tx.type === 'income' ? tx.amount : -tx.amount;
  return tx.type === 'transfer' && id === tx.toWalletId ? tx.amount : 0;
}

// Undo the old entry first, including both sides when editing a transfer.
export function updateBalances(wallets: Wallet[], previous?: Transaction, next?: Transaction) {
  return wallets.map(wallet => {
    const change = effectOnWallet(wallet.id, next) - effectOnWallet(wallet.id, previous);
    return change === 0 ? wallet : { ...wallet, balance: wallet.balance + change };
  });
}
