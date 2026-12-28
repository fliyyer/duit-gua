import { useState, type CSSProperties } from 'react';
import { ChevronDown, Pencil, Trash2 } from 'lucide-react';
import { walletHero } from '../data/heroes';
import { walletProvider, walletTypeNames } from '../data/providers';
import type { AppState, Wallet } from '../types';
import { formatRupiah } from '../utils/currency';
import { WalletIcon } from './FinanceIcon';
import '../views/wallets.css';

interface WalletStackProps {
  state: AppState;
  hidden?: boolean;
  onEditWallet?: (wallet: Wallet) => void;
  onDeleteWallet?: (id: string) => void;
}

export function WalletStack({ state, hidden = false, onEditWallet, onDeleteWallet }: WalletStackProps) {
  const { wallets, transactions } = state;
  const [selected, setSelected] = useState<string | null>();
  const active = selected === null || wallets.some(w => w.id === selected)
    ? selected : wallets[wallets.length - 1]?.id;
  const count = transactions.filter(t => t.walletId === active || t.toWalletId === active).length;

  return (
    <section aria-label="Kartu dompet" className={onEditWallet ? 'wallet-stack' : 'wallet-stack compact-stack'}>
      {wallets.map(wallet => {
        const balance = hidden ? '••••••' : formatRupiah(wallet.balance);
        const expanded = active === wallet.id;
        const provider = walletProvider(wallet);
        const hero = walletHero(wallet);
        const subtitle = provider && wallet.name !== provider.name ? provider.name : walletTypeNames[wallet.type];
        const suffix = hidden ? undefined : wallet.accountNumber?.replace(/\s/g, '').slice(-4);
        return (
          <article key={wallet.id} className="wallet-pass" data-expanded={expanded}
            style={{ '--pass-color': hero.color, '--focus': hero.focus } as CSSProperties}>
            <img className="pass-hero" src={'/heroes/' + hero.id + '.webp'} alt={hero.name} />
            <button type="button" className="pass-header" aria-expanded={expanded}
              aria-controls={'wallet-' + wallet.id}
              onClick={() => setSelected(expanded ? null : wallet.id)}>
              <WalletIcon wallet={wallet} size={38} />
              <span className="min-w-0">
                <strong className="pass-name">{wallet.name}</strong>
                {expanded ? <span className="pass-type">
                  {subtitle !== wallet.name && subtitle}{suffix && ' •••• ' + suffix}
                </span> : <span className="pass-mini tabular-nums">{balance}</span>}
              </span>
              <ChevronDown size={18} aria-hidden />
            </button>
            <div id={'wallet-' + wallet.id} className="pass-details" aria-hidden={!expanded}>
              <div>
                <div className="pass-balance">
                  <span>Saldo tersedia</span>
                  <strong className="tabular-nums">{balance}</strong>
                </div>
                <div className="pass-actions">
                  <span>{count} transaksi</span>
                  {!onEditWallet && <strong>{hero.name}</strong>}
                  {onEditWallet && <button tabIndex={expanded ? 0 : -1} onClick={() => onEditWallet(wallet)}>
                    <Pencil size={15}/>Ubah
                  </button>}
                  {onDeleteWallet && wallets.length > 1 && (
                    <button tabIndex={expanded ? 0 : -1} onClick={() => onDeleteWallet(wallet.id)}>
                      <Trash2 size={15}/>Hapus
                    </button>
                  )}
                </div>
              </div>
            </div>
          </article>
        );
      })}
    </section>
  );
}
