import { useState, type CSSProperties } from 'react';
import { DndContext, MouseSensor, TouchSensor, closestCenter, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { restrictToVerticalAxis } from '@dnd-kit/modifiers';
import { CSS } from '@dnd-kit/utilities';
import { ArrowUpDown, Check, ChevronDown, Copy, Pencil, Trash2 } from 'lucide-react';
import { walletHero } from '../data/heroes';
import { walletProvider, walletTypeNames } from '../data/providers';
import type { AppState, Wallet } from '../types';
import { formatRupiah } from '../utils/currency';
import { WalletIcon } from './FinanceIcon';
import '../views/wallets.css';

interface WalletStackProps {
  state: AppState;
  hidden?: boolean;
  onMoveWallet: (id: string, targetId: string) => void;
  onEditWallet?: (wallet: Wallet) => void;
  onDeleteWallet?: (id: string) => void;
}

export function WalletStack({ state, hidden = false, onMoveWallet, onEditWallet, onDeleteWallet }: WalletStackProps) {
  const { wallets, transactions } = state;
  const [sorting, setSorting] = useState(false);
  const [selected, setSelected] = useState<string | null>();
  const active = selected === null || wallets.some(w => w.id === selected)
    ? selected : wallets[wallets.length - 1]?.id;
  const count = transactions.filter(t => t.walletId === active || t.toWalletId === active).length;

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 7 } }),
  );

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} modifiers={[restrictToVerticalAxis]}
      onDragEnd={({ active, over }) => {
        if (over && active.id !== over.id) onMoveWallet(String(active.id), String(over.id));
      }}>
      <section aria-label="Kartu dompet" className={onEditWallet ? 'wallet-stack' : 'wallet-stack compact-stack'}>
        {wallets.length > 1 && (
          <button type="button" className="wallet-sort-mode" aria-pressed={sorting}
            onClick={() => setSorting(current => !current)}>
            {sorting ? <Check size={15} /> : <ArrowUpDown size={15} />}
            {sorting ? 'Selesai' : 'Atur urutan'}
          </button>
        )}
        <SortableContext items={wallets.map(wallet => wallet.id)} strategy={verticalListSortingStrategy}>
          {wallets.map((wallet, index) => (
            <WalletCard key={wallet.id} wallet={wallet} expanded={!sorting && active === wallet.id} hidden={hidden}
              onStep={direction => {
                const target = wallets[index + direction];
                if (target) onMoveWallet(wallet.id, target.id);
              }}
              sortable={sorting && wallets.length > 1} count={count} onToggle={() => setSelected(active === wallet.id ? null : wallet.id)}
              onEditWallet={onEditWallet} onDeleteWallet={wallets.length > 1 ? onDeleteWallet : undefined} />
          ))}
        </SortableContext>
      </section>
    </DndContext>
  );
}

interface WalletCardProps extends Pick<WalletStackProps, 'onEditWallet' | 'onDeleteWallet'> {
  wallet: Wallet;
  expanded: boolean;
  hidden: boolean;
  sortable: boolean;
  count: number;
  onToggle: () => void;
  onStep: (direction: number) => void;
}

function WalletCard({ wallet, expanded, hidden, sortable, count, onToggle, onStep, onEditWallet, onDeleteWallet }: WalletCardProps) {
  const { listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id: wallet.id, disabled: !sortable });
  const [copyStatus, setCopyStatus] = useState('');
  const balance = hidden ? '••••••' : formatRupiah(wallet.balance);
  const provider = walletProvider(wallet);
  const hero = walletHero(wallet);
  const subtitle = provider && wallet.name !== provider.name ? provider.name : walletTypeNames[wallet.type];
  const accountNumber = hidden ? undefined : wallet.accountNumber?.trim();
  return (
    <article ref={setNodeRef} data-dragging={isDragging} className="wallet-pass" data-expanded={expanded}
      style={{ '--pass-color': hero.color, '--focus': hero.focus, transform: CSS.Transform.toString(transform), transition } as CSSProperties}>
      <img className="pass-hero" src={'/heroes/' + hero.id + '.webp'} alt={hero.name} />
      <div className="pass-header" data-expanded={expanded}
        onClick={sortable ? undefined : () => { setCopyStatus(''); onToggle(); }}>
        <WalletIcon wallet={wallet} size={38} />
        <span className="min-w-0">
        <button type="button" ref={setActivatorNodeRef} {...(sortable ? listeners : {})}
          className="pass-toggle" data-sortable={sortable} aria-expanded={expanded}
          title={sortable ? 'Tahan dan geser untuk mengurutkan, atau gunakan Alt + panah atas/bawah' : undefined}
          onKeyDown={event => {
            if (!sortable || !event.altKey || !['ArrowUp', 'ArrowDown'].includes(event.key)) return;
            event.preventDefault();
            onStep(event.key === 'ArrowUp' ? -1 : 1);
          }}
          aria-controls={'wallet-' + wallet.id}>
            <strong className="pass-name">{wallet.name}</strong>
          </button>
          {expanded || accountNumber ? <span className="pass-type">
            {subtitle !== wallet.name && subtitle}{accountNumber && (expanded ? ' ' + accountNumber : ' •••• ' + accountNumber.replace(/\s/g, '').slice(-4))}
            {expanded && accountNumber && (
              <span className="pass-account">
                <button type="button" title="Salin nomor rekening" aria-label="Salin nomor rekening" onClick={async event => {
                  event.stopPropagation();
                  try {
                    await navigator.clipboard.writeText(accountNumber);
                    setCopyStatus('Tersalin');
                  } catch {
                    setCopyStatus('Gagal menyalin nomor');
                  }
                }}>{copyStatus === 'Tersalin' ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}</button>
                <small className={copyStatus.startsWith('Gagal') ? 'copy-error' : 'sr-only'} role="status">{copyStatus}</small>
              </span>
            )}
          </span> : <span className="pass-mini tabular-nums">{balance}</span>}
        </span>
        {!sortable && <ChevronDown size={18} aria-hidden />}
      </div>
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
            {onDeleteWallet && (
              <button tabIndex={expanded ? 0 : -1} onClick={() => onDeleteWallet(wallet.id)}>
                <Trash2 size={15}/>Hapus
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
