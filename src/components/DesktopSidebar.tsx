import { Art } from './FinanceIcon';
import React from 'react';
import { TabType } from '../types';
import { Icon } from './Icon';

import { Button } from './ui/button';

import { AuthUser } from '../context/AuthContext';

interface DesktopSidebarProps {
  currentTab: TabType;
  onSelectTab: (tab: TabType) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenSettings: () => void;
  onOpenAddTransaction: () => void;
  onOpenAddDailyExpense: () => void;
  onOpenAddJajan: () => void;
  user?: AuthUser | null;
  onLogout?: () => void;
}

export const DesktopSidebar: React.FC<DesktopSidebarProps> = ({
  currentTab,
  onSelectTab,
  theme,
  onToggleTheme,
  onOpenSettings,
  onOpenAddTransaction,
  onOpenAddDailyExpense,
  onOpenAddJajan,
  user,
  onLogout,
}) => {
  const navItems: { id: TabType; label: string; icon: string; badge?: string }[] = [
    { id: 'dashboard', label: 'Ringkasan', icon: 'bar-chart' },
    { id: 'planner', label: 'Rencana keuangan', icon: 'clipboard' },
    { id: 'trackers', label: 'Catatan harian', icon: 'hot-beverage' },
    { id: 'transactions', label: 'Riwayat transaksi', icon: 'receipt' },
    { id: 'wallets', label: 'Dompet', icon: 'credit-card' },
    { id: 'budgets', label: 'Anggaran', icon: 'bullseye' },
  ];

  return (
    <aside className="hidden lg:flex w-64 xl:w-72 flex-col border-r-2 border-border bg-card p-5 shrink-0 min-h-screen sticky top-0 h-screen overflow-y-auto justify-between shadow-none">
      {/* Top Branding & Balance Widget */}
      <div className="space-y-6">
        <div className="flex items-center gap-3 text-xl font-extrabold tracking-tight">
          <img className="brand-icon" src="/finity.svg" alt="" />Finity
        </div>

        {/* Primary Action Button */}
        <div className="space-y-1.5">
          <Button
            onClick={onOpenAddTransaction}
            className="w-full font-bold text-xs rounded-lg gap-2 h-10"
          >
            <Icon name="plus" className="w-4 h-4" />
            <span>Catat transaksi</span>
          </Button>

          <div className="grid grid-cols-2 gap-1.5 pt-1">
            <button
              onClick={onOpenAddDailyExpense}
              className="py-1.5 px-2 rounded-lg border-2 border-border text-[11px] font-bold bg-card hover:bg-accent text-foreground shadow-brutal-xs active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all text-center flex items-center justify-center gap-1"
            >
              <Art name="shopping-bags" size={20} />
              <span>Harian</span>
            </button>
            <button
              onClick={onOpenAddJajan}
              className="py-1.5 px-2 rounded-lg border-2 border-border text-[11px] font-bold bg-card hover:bg-accent text-foreground shadow-brutal-xs active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all text-center flex items-center justify-center gap-1"
            >
              <Art name="hot-beverage" size={20} />
              <span>Jajan</span>
            </button>
          </div>
        </div>

        {/* Navigation Menu */}
        <nav className="space-y-1 pt-2" aria-label="Menu Desktop">
          <span className="text-[10px] font-extrabold text-muted-foreground uppercase tracking-wider px-3 pb-1 block">
            Menu Utama
          </span>
          {navItems.map((item) => {
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-bold transition-all ${
                  isActive
                    ? 'bg-primary/10 text-primary border border-transparent'
                    : 'text-muted-foreground hover:text-foreground hover:bg-accent border-2 border-transparent hover:border-border/60'
                }`}
                aria-current={isActive ? 'page' : undefined}
              >
                <div className="flex items-center gap-2.5">
                  <Art name={item.icon} size={23} />
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md border border-border bg-accent text-accent-foreground">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Controls: Theme & Settings */}
      <div className="pt-4 border-t-2 border-border space-y-2">
        <button
          onClick={onToggleTheme}
          className="w-full flex items-center justify-between px-3 py-2 rounded-lg border-2 border-transparent hover:border-border hover:bg-accent text-xs font-bold text-muted-foreground hover:text-foreground transition-all"
        >
          <div className="flex items-center gap-2.5">
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} className="w-4 h-4 text-primary" />
            <span>Gunakan mode {theme === 'dark' ? 'terang' : 'gelap'}</span>
          </div>
        </button>

        <button
          onClick={onOpenSettings}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg border-2 border-transparent hover:border-border hover:bg-accent text-xs font-bold text-muted-foreground hover:text-foreground transition-all"
        >
          <Icon name="settings" className="w-4 h-4" />
          <span>Pengaturan</span>
        </button>

        {user && (
          <div className="pt-2 border-t-2 border-border/60 flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 border border-border flex items-center justify-center text-xs font-extrabold uppercase shrink-0">
                {user.photoURL ? (
                  <img src={user.photoURL} alt="Avatar" className="w-full h-full rounded-lg object-cover" />
                ) : (
                  user.displayName?.charAt(0) || user.email?.charAt(0) || 'U'
                )}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-foreground truncate leading-tight">
                  {user.displayName || 'Pengguna'}
                </p>
                <p className="text-[10px] text-muted-foreground truncate leading-tight mt-0.5">
                  {user.email}
                </p>
              </div>
            </div>

            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="w-7 h-7 rounded-lg border-2 border-border/80 bg-card hover:bg-destructive/10 text-muted-foreground hover:text-destructive flex items-center justify-center shrink-0 active:translate-x-[1px] active:translate-y-[1px] transition-all"
                title="Keluar Akun"
                aria-label="Keluar Akun"
              >
                <Icon name="log-out" className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </div>
    </aside>
  );
};
