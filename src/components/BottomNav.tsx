import { Art } from './FinanceIcon';
import { useState } from 'react';
import { House, ReceiptText, Plus, Wallet, LayoutGrid } from 'lucide-react';
import type { TabType } from '../types';
import { Dialog, DialogContent, DialogTitle } from './ui/dialog';

interface BottomNavProps {
  currentTab: TabType;
  onSelectTab: (tab: TabType) => void;
  onOpenAddTransaction: (type: 'expense' | 'income') => void;
  onOpenAddDailyExpense: () => void;
  onOpenAddJajan: () => void;
  onOpenTransfer: () => void;
}

export function BottomNav({ currentTab, onSelectTab, onOpenAddTransaction, onOpenAddDailyExpense, onOpenAddJajan, onOpenTransfer }: BottomNavProps) {
  const [menu, setMenu] = useState<'add' | 'more' | null>(null);
  const shortcuts = [
    { label: 'Pengeluaran', icon: 'money-with-wings', action: () => onOpenAddTransaction('expense') },
    { label: 'Pemasukan', icon: 'money-bag', action: () => onOpenAddTransaction('income') },
    { label: 'Transfer antar dompet', icon: 'credit-card', action: onOpenTransfer },
    { label: 'Belanja harian', icon: 'shopping-bags', action: onOpenAddDailyExpense },
    { label: 'Jajan dan nongkrong', icon: 'hot-beverage', action: onOpenAddJajan },
  ];
  const extra = [
    { label: 'Rencana keuangan', icon: 'clipboard', action: () => onSelectTab('planner') },
    { label: 'Catatan harian', icon: 'hot-beverage', action: () => onSelectTab('trackers') },
    { label: 'Anggaran', icon: 'bullseye', action: () => onSelectTab('budgets') },
  ];
  const items = [
    { label: 'Beranda', icon: House, id: 'dashboard' },
    { label: 'Riwayat', icon: ReceiptText, id: 'transactions' },
    { label: 'Catat', icon: Plus, id: 'add' },
    { label: 'Dompet', icon: Wallet, id: 'wallets' },
    { label: 'Lainnya', icon: LayoutGrid, id: 'more' },
  ] as const;
  return (
    <>
      <nav className="dock lg:hidden" aria-label="Menu utama">
        {items.map(({ id, label, icon: Glyph }) => {
          const active = currentTab === id || (id === 'more' && ['trackers', 'planner', 'budgets'].includes(currentTab));
          return <button key={id} aria-current={active ? 'page' : undefined} className={id === 'add' ? 'dock-add' : ''}
            onClick={() => id === 'add' || id === 'more' ? setMenu(id) : onSelectTab(id)}>
            <Glyph size={21} strokeWidth={active ? 2.5 : 1.9} />
            <span className={id === 'add' ? 'sr-only' : ''}>{label}</span>
          </button>;
        })}
      </nav>
      <Dialog open={!!menu} onOpenChange={open => !open && setMenu(null)}>
        <DialogContent>
          <DialogTitle>{menu === 'add' ? 'Catat cepat' : 'Menu lainnya'}</DialogTitle>
          <div className="divide-y">
            {(menu === 'add' ? shortcuts : extra).map(({ label, icon, action }) => (
              <button key={label} className="flex items-center w-full gap-4 py-4 text-sm font-semibold hover:text-primary"
                onClick={() => { setMenu(null); action(); }}>
                <Art name={icon} />{label}
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
