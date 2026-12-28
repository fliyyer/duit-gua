import { effectOnWallet } from '../utils/transactionBalance';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowDownLeft, ArrowUpRight, Check, X } from 'lucide-react';
import type { Category, Transaction, Wallet } from '../types';
import { formatRupiah, getTodayString, parseNumberInput } from '../utils/currency';
import { Dialog, DialogContent, DialogTitle } from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { DatePicker } from './ui/date-picker';
import { CategoryIcon, WalletLabel } from './FinanceIcon';

type Direction = 'expense' | 'income';
interface TransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (tx: Omit<Transaction, 'id' | 'createdAt'>, existingId?: string) => Promise<boolean>;
  categories: Category[];
  wallets: Wallet[];
  initialType: Direction;
  editTransaction?: Transaction | null;
}

const labels: Record<string, string> = {
  'cat-food': 'Makan', 'cat-transport': 'Transport', 'cat-shopping': 'Belanja',
  'cat-bills': 'Tagihan', 'cat-fun': 'Hiburan', 'cat-health': 'Kesehatan',
  'cat-other-exp': 'Lainnya', 'cat-salary': 'Gaji', 'cat-freelance': 'Freelance',
  'cat-investment': 'Investasi', 'cat-other-inc': 'Lainnya',
};

export function TransactionModal({ isOpen, onClose, onSave, categories, wallets, initialType, editTransaction }: TransactionModalProps) {
  const [type, setType] = useState<Direction>(initialType);
  const [amount, setAmount] = useState(0);
  const [choices, setChoices] = useState({ income: '', expense: '' });
  const [walletId, setWalletId] = useState('');
  const [date, setDate] = useState(getTodayString);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [saveFailed, setSaveFailed] = useState(false);
  const [pending, setPending] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const income = type === 'income';
  const categoryId = choices[type];
  const wallet = wallets.find(w => w.id === walletId);
  const presets = income ? [100000, 500000, 1000000, 5000000] : [10000, 25000, 50000, 100000];

  useEffect(() => {
    if (!isOpen) return;
    const direction = editTransaction?.type === 'income' ? 'income' : editTransaction ? 'expense' : initialType;
    setType(direction);
    setAmount(editTransaction?.amount ?? 0);
    const selected = { income: '', expense: '' };
    if (editTransaction?.categoryId) selected[direction] = editTransaction.categoryId;
    setChoices(selected);
    setWalletId(editTransaction?.walletId ?? wallets[0]?.id ?? '');
    setDate(editTransaction?.date ?? getTodayString());
    setNote(editTransaction?.note ?? '');
    setError('');
    setSaveFailed(false);
    setPending(false);
  }, [isOpen, editTransaction, initialType, wallets]);

  const originalEffect = effectOnWallet(walletId, editTransaction ?? undefined);
  const projected = (wallet?.balance ?? 0) - originalEffect + (income ? amount : -amount);

  function changeAmount(next: number) {
    if (!Number.isSafeInteger(next) || next > 999_999_999_999_999) {
      setError('Gunakan maksimal 15 digit.');
      return;
    }
    setAmount(next);
    setError('');
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    if (error || !amount) {
      if (!amount) setError('Masukkan nominal lebih dari Rp 0.');
      input.current?.focus();
      return;
    }
    if (!wallet || !categoryId) return;
    setSaveFailed(false);
    setPending(true);
    const saved = await onSave({ type, amount, categoryId, walletId, date, note: note.trim() }, editTransaction?.id);
    setPending(false);
    if (saved) onClose();
    else setSaveFailed(true);
  }

  return (
    <Dialog open={isOpen} onOpenChange={open => !open && !pending && onClose()}>
      <DialogContent className="entry-sheet" onOpenAutoFocus={event => {
        event.preventDefault();
        if (!window.matchMedia('(pointer: coarse)').matches) input.current?.focus();
      }}>
        <DialogTitle className="pr-10">{editTransaction ? 'Ubah transaksi' : 'Catat transaksi'}</DialogTitle>
        <form className="entry-form" data-direction={type} onSubmit={submit}>
          <div className="direction" role="group" aria-label="Jenis transaksi">
            <button type="button" aria-pressed={!income} onClick={() => setType('expense')}><ArrowUpRight size={18}/>Pengeluaran</button>
            <button type="button" aria-pressed={income} onClick={() => setType('income')}><ArrowDownLeft size={18}/>Pemasukan</button>
          </div>
          <div>
            <label htmlFor="amount-input">Nominal</label>
            <div className="entry-amount" onClick={() => input.current?.focus()}>
              <span aria-hidden="true">Rp</span>
              <input ref={input} id="amount-input" type="text" inputMode="numeric" placeholder="0"
                aria-label="Nominal transaksi" aria-invalid={!!error} autoComplete="off"
                value={amount ? formatRupiah(amount, false) : ''}
                onChange={e => changeAmount(parseNumberInput(e.target.value))} />
              {amount > 0 && <button type="button" aria-label="Hapus nominal" onClick={() => { changeAmount(0); input.current?.focus(); }}><X size={17} /></button>}
            </div>
            {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
            <div className="amount-presets">
              {presets.map(value => <button type="button" key={value} aria-label={'Tambah ' + formatRupiah(value)}
                onClick={() => changeAmount(amount + value)}>
                +{value >= 1_000_000 ? value / 1_000_000 + ' jt' : value / 1000 + ' rb'}
              </button>)}
            </div>
          </div>
          <div>
            <label htmlFor="wallet-select">{income ? 'Masuk ke' : 'Bayar dari'}</label>
            <Select value={wallet?.id ?? ''} onValueChange={setWalletId}>
              <SelectTrigger id="wallet-select"><SelectValue placeholder="Pilih dompet" /></SelectTrigger>
              <SelectContent>
                {wallets.map(w => <SelectItem key={w.id} value={w.id} textValue={w.name}><WalletLabel wallet={w} /></SelectItem>)}
              </SelectContent>
            </Select>
            {wallet && amount > 0 && <p aria-live="polite" className={'balance-preview ' + (projected < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-muted-foreground')}>
              <span>{projected < 0 ? 'Saldo akan minus' : 'Saldo setelah transaksi'}</span><strong>{formatRupiah(projected)}</strong>
            </p>}
          </div>
          <fieldset>
            <legend>{income ? 'Pilih sumber pemasukan' : 'Pilih kategori pengeluaran'}</legend>
            <div className="category-options">
              {categories.filter(c => c.type === type).map(c =>
                <button type="button" key={c.id} aria-pressed={c.id === categoryId} title={c.name}
                  onClick={() => setChoices({ ...choices, [type]: c.id })}>
                  {c.id === categoryId && <Check className="category-check" size={14} aria-hidden />}
                  <CategoryIcon id={c.id} size={29} />{labels[c.id] ?? c.name}
                </button>)}
            </div>
          </fieldset>
          <div className="entry-extra">
            <div><label htmlFor="tx-date">Tanggal</label><DatePicker id="tx-date" value={date} onChange={setDate} /></div>
            <div><label htmlFor="tx-note">Catatan <span className="font-normal text-muted-foreground">(opsional)</span></label>
              <Input id="tx-note" value={note} onChange={e => setNote(e.target.value)} placeholder={income ? 'Contoh: Bonus' : 'Makan siang'} />
            </div>
          </div>
          <div>
            {saveFailed && <p role="alert" className="text-xs text-destructive mb-2">Belum tersimpan. Periksa koneksi lalu coba lagi.</p>}
            <Button type="submit" className="w-full" disabled={!!error || pending || !amount || !categoryId || !wallet}>
              {pending ? 'Menyimpan…' : !amount ? 'Masukkan nominal' : !wallet ? 'Pilih dompet' : !categoryId ? 'Pilih kategori' :
                editTransaction ? 'Simpan perubahan' : income ? 'Simpan pemasukan' : 'Simpan pengeluaran'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
