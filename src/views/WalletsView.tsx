import { ArrowLeftRight, Plus } from 'lucide-react';
import { WalletStack } from '../components/WalletStack';
import type { AppState, Wallet } from '../types';
import { formatRupiah } from '../utils/currency';
import { Button } from '../components/ui/button';
import './wallets.css';

interface WalletsViewProps {
  state: AppState;
  onMoveWallet: (id: string, targetId: string) => void;
  onOpenAddWallet: () => void;
  onOpenTransfer: () => void;
  onEditWallet: (wallet: Wallet) => void;
  onDeleteWallet: (id: string) => void;
}

export function WalletsView({ state, onMoveWallet, onOpenAddWallet, onOpenTransfer, onEditWallet, onDeleteWallet }: WalletsViewProps) {
  const { wallets } = state;
  const totalBalance = wallets.reduce((sum, w) => sum + w.balance, 0);

  return (
    <div className="wallet-layout">
      <section className="wallet-summary">
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>Total saldo</span><span>{wallets.length} dompet</span>
        </div>
        <p className="text-3xl font-extrabold tracking-tight tabular-nums">{formatRupiah(totalBalance)}</p>
        <div className="grid grid-cols-2 gap-2 mt-5">
          <Button variant="outline" disabled={wallets.length < 2} onClick={onOpenTransfer} className="gap-2 px-1">
            <ArrowLeftRight size={17}/>Transfer
          </Button>
          <Button onClick={onOpenAddWallet} className="gap-2 px-1"><Plus size={18}/>Dompet baru</Button>
        </div>
      </section>

      <WalletStack onMoveWallet={onMoveWallet} state={state} onEditWallet={onEditWallet} onDeleteWallet={onDeleteWallet} />
    </div>
  );
}
