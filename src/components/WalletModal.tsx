import { Shuffle } from 'lucide-react';
import { heroes, randomHero, walletHero } from '../data/heroes';
import { ProviderPicker } from './ProviderPicker';
import { defaultWalletName, walletProvider, walletTypeNames, type Provider } from '../data/providers';
import { Art } from './FinanceIcon';
import React, { useState, useEffect } from 'react';
import { Wallet, WalletType } from '../types';
import { formatRupiah, parseNumberInput } from '../utils/currency';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';

interface WalletModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (wallet: Omit<Wallet, 'id'>, existingId?: string) => void;
  editWallet?: Wallet | null;
  wallets: Wallet[];
}

const WALLET_COLORS = [
  '#059669', // Emerald
  '#1d4ed8', // Blue
  '#0284c7', // Sky
  '#7c3aed', // Purple
  '#d97706', // Amber
  '#dc2626', // Red
  '#475569', // Slate
];

export const WalletModal: React.FC<WalletModalProps> = ({
  isOpen,
  onClose,
  onSave,
  editWallet,
  wallets,
}) => {
  const [hero, setHero] = useState(heroes[0]);
  const [name, setName] = useState<string>('');
  const [type, setType] = useState<WalletType>('bank');
  const [provider, setProvider] = useState<Provider>();
  const [generic, setGeneric] = useState(false);
  const selected = provider ?? (generic ? undefined : walletProvider({ type, name }));
  const [rawBalance, setRawBalance] = useState<string>('');
  const [color, setColor] = useState<string>(WALLET_COLORS[0]);
  const [accountNumber, setAccountNumber] = useState<string>('');
  const fallback = defaultWalletName(type, selected, wallets.filter(w => w.id !== editWallet?.id));

  useEffect(() => {
    if (!isOpen) return;
    setHero(editWallet ? walletHero(editWallet) : randomHero(wallets));
    setGeneric(editWallet?.providerId === 'generic');
    setProvider(editWallet ? walletProvider(editWallet) : undefined);
    if (editWallet) {
      const original = walletProvider(editWallet)?.name || walletTypeNames[editWallet.type];
      setName(editWallet.name === original && !wallets.some(w => w.id !== editWallet.id && w.name === original)
        ? '' : editWallet.name);
      setType(editWallet.type);
      setRawBalance(editWallet.balance.toString());
      setColor(editWallet.color || WALLET_COLORS[0]);
      setAccountNumber(editWallet.accountNumber || '');
    } else {
      setName('');
      setType('bank');
      setRawBalance('');
      setColor(WALLET_COLORS[0]);
      setAccountNumber('');
    }
  }, [isOpen, editWallet, wallets]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const balance = editWallet && rawBalance === String(editWallet.balance)
      ? editWallet.balance : parseNumberInput(rawBalance);

    onSave(
      {
        name: name.trim() || fallback,
        type,
        heroId: hero.id,
        providerId: selected?.id ?? 'generic',
        balance,
        color,
        accountNumber: accountNumber.trim() || undefined,
      },
      editWallet?.id
    );

    onClose();
  };

  const numericBalance = Number(rawBalance);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="p-4 sm:p-5 sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-primary/10 text-primary border-2 border-border shadow-brutal-xs flex items-center justify-center">
              <Art name="credit-card" size={24} />
            </div>
            <DialogTitle>
              {editWallet ? 'Ubah dompet' : 'Tambah dompet'}
            </DialogTitle>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:gap-4 pt-1">
          <div className="wallet-kinds" role="group" aria-label="Jenis dompet">
            {([
              ['bank', 'Bank', 'bank'], ['ewallet', 'E-wallet', 'credit-card'],
              ['cash', 'Tunai', 'dollar-banknote'], ['investment', 'Investasi', 'chart-increasing'],
            ] as const).map(([kind, label, art]) => (
              <button type="button" key={kind} aria-pressed={type === kind} onClick={() => {
                if (kind === type) return;
                setGeneric(false);
                setProvider(undefined);
                setType(kind);
              }}>
                <Art name={art} size={27} />{label}
              </button>
            ))}
          </div>
          {(type === 'bank' || type === 'ewallet') && (
            <ProviderPicker type={type} selected={selected} onChoose={choice => {
              setGeneric(!choice);
              setProvider(choice);
            }} />
          )}

          {/* Nama Dompet */}
          <div>
            <label htmlFor="wallet-name" className="block text-xs font-bold text-foreground mb-1">
              Nama dompet <span className="font-normal text-muted-foreground">(opsional)</span>
            </label>
            <Input
              id="wallet-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={fallback}
              aria-describedby="wallet-name-help"
            />
            <p id="wallet-name-help" className="mt-1.5 text-xs text-muted-foreground">
              {name.trim() ? 'Nama ini akan tampil di kartu dan riwayat.' : 'Jika kosong, nama kartu akan menjadi ' + fallback + '.'}
            </p>
          </div>

          <div className="hero-picker" style={{ backgroundColor: hero.color }}>
            <img src={'/heroes/' + hero.id + '.webp'} alt="" style={{ objectPosition: 'center ' + hero.focus }} />
            <div>
              <span className="text-xs">Tema kartu</span>
              <strong aria-live="polite">{hero.name}</strong>
            </div>
            <button type="button" onClick={() => setHero(randomHero(wallets, hero.id))}>
              <Shuffle size={16}/>Acak
            </button>
          </div>

          {/* Saldo Saat Ini / Saldo Awal */}
          <div>
            <label htmlFor="wallet-balance" className="block text-xs font-bold text-foreground mb-1.5">
              {editWallet ? 'Saldo Saat Ini' : 'Saldo Awal'}
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted-foreground">
                Rp
              </span>
              <Input
                id="wallet-balance"
                type="text"
                inputMode="numeric"
                value={numericBalance !== 0 ? formatRupiah(numericBalance, false) : ''}
                onChange={(e) => {
                  const num = parseNumberInput(e.target.value);
                  setRawBalance(num === 0 ? '' : num.toString());
                }}
                placeholder="0"
                className="pl-11 font-semibold tabular-nums"
              />
            </div>
          </div>

          {/* Nomor Rekening / Akun (Opsional) */}
          <div>
            <label htmlFor="acc-number" className="block text-xs font-bold text-foreground mb-1.5">
              Nomor Rekening / Akun (Opsional)
            </label>
            <Input
              id="acc-number"
              type="text"
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
              placeholder="Contoh: 123-456-7890"
            />
          </div>

          {!selected && <div>
            <label className="block text-xs font-bold text-foreground mb-2">
              Warna ikon dompet
            </label>
            <div className="flex flex-wrap gap-2">
              {WALLET_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`w-11 h-11 rounded-xl border-2 border-border transition-all active:translate-x-[1px] active:translate-y-[1px] ${
                    color === c ? 'scale-110 shadow-brutal ring-2 ring-offset-2 ring-primary' : 'opacity-80 hover:opacity-100 shadow-brutal-xs'
                  }`}
                  style={{ backgroundColor: c }}
                  aria-label={`Pilih warna ${c}`}
                />
              ))}
            </div>
          </div>}

          <div className="pt-2 flex gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="flex-1"
            >
              Batal
            </Button>
            <Button
              type="submit"
              className="flex-[2] bg-primary text-primary-foreground font-bold"
            >
              {editWallet ? 'Simpan' : 'Buat Dompet'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
