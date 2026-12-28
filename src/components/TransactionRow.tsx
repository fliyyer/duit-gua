import { Art, CategoryIcon, WalletIcon } from './FinanceIcon';
import { useState } from 'react';
import type { AppState, Transaction } from '../types';
import { formatDateIndo, formatRupiah } from '../utils/currency';
import { Icon } from './Icon';
import { Dialog, DialogContent, DialogTitle } from './ui/dialog';
import { Button } from './ui/button';

interface Props {
  state: AppState;
  tx: Transaction;
  hidden?: boolean;
  onEdit: (tx: Transaction) => void;
  onDelete: (id: string) => void;
}

export function TransactionRow({ state, tx, hidden, onEdit, onDelete }: Props) {
  const [open, setOpen] = useState(false);
  const category = state.categories.find(c => c.id === tx.categoryId);
  const walletName = (id?: string) => state.wallets.find(w => w.id === id)?.name || 'Dompet lama';
  const transfer = tx.type === 'transfer';
  const income = tx.type === 'income';
  const title = transfer ? 'Transfer' : category?.name || (income ? 'Pemasukan' : 'Pengeluaran');
  const wallet = walletName(tx.walletId) + (transfer ? ' → ' + walletName(tx.toWalletId) : '');
  const source = state.wallets.find(w => w.id === tx.walletId);
  const note = hidden ? undefined : tx.note;
  const amount = hidden ? '••••••' : (transfer ? '' : income ? '+' : '−') + formatRupiah(tx.amount);
  return (
    <div>
      <button className="ledger-row" onClick={() => setOpen(true)} aria-haspopup="dialog">
        {transfer ? <Art name="money-with-wings" /> : <CategoryIcon id={tx.categoryId} />}
        <span className="min-w-0">
          <strong className="block truncate">{note || title}</strong>
          <span className="block truncate text-muted-foreground text-xs">{formatDateIndo(tx.date, true)} · {wallet}</span>
        </span>
        <strong className={transfer ? '' : income ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}>{amount}</strong>
        <Icon name="chevron-right" className="size-4 text-muted-foreground" />
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogTitle>{title}</DialogTitle>
          <div className="space-y-2 text-sm break-words">
            <p className="font-bold text-2xl">{amount}</p>
            <p className="flex items-center gap-2">{source && <WalletIcon wallet={source} size={30} />}{wallet}</p>
            <p className="text-muted-foreground">{formatDateIndo(tx.date)}</p>
            {note && <p>{note}</p>}
          </div>
          <div className="flex gap-3">
            <Button className="flex-1 gap-2" variant="outline" onClick={() => { setOpen(false); onDelete(tx.id); }}>
              <Icon name="trash" className="size-4 text-destructive"/>Hapus
            </Button>
            <Button className="flex-1 gap-2" onClick={() => { setOpen(false); onEdit(tx); }}>
              <Icon name="edit" className="size-4"/>Ubah
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
