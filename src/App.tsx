import { deleteTransaction, replaceLinkedTransaction } from './utils/linkedTransactions';
import { updateBalances } from './utils/transactionBalance';
import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  AppState,
  Budget,
  DailyExpenseItem,
  FinancialPlanItem,
  IncomeCategoryType,
  JajanItem,
  PlanGroupType,
  TabType,
  Transaction,
  Wallet,
} from './types';
import { clearAllData } from './utils/storage';
import { Navbar } from './components/Navbar';
import { MonthPicker } from './components/MonthPicker';
import { BottomNav } from './components/BottomNav';
import { DesktopSidebar } from './components/DesktopSidebar';
import { ToastContainer, ToastMessage } from './components/Toast';
import { TransactionModal } from './components/TransactionModal';
import { TransferModal } from './components/TransferModal';
import { WalletModal } from './components/WalletModal';
import { BudgetModal } from './components/BudgetModal';
import { PlanItemModal } from './components/PlanItemModal';
import { DailyExpenseModal } from './components/DailyExpenseModal';
import { JajanModal } from './components/JajanModal';
import { SettingsModal } from './views/SettingsModal';
import { DashboardView } from './views/DashboardView';
import { PlannerView } from './views/PlannerView';
import { DailyTrackersView } from './views/DailyTrackersView';
import { TransactionsView } from './views/TransactionsView';
import { BudgetsView } from './views/BudgetsView';
import { WalletsView } from './views/WalletsView';
import { ConfirmDialog } from './components/ConfirmDialog';
import { getCurrentMonthString, getTodayString } from './utils/currency';
import { useAuth } from './context/AuthContext';
import { LoadingScreen } from './components/LoadingScreen';
import { AuthView } from './views/AuthView';
import { useDailyUniverse } from './hooks/useDailyUniverse';
import { useAccount } from './hooks/useAccount';
import { PwaInstallPrompt } from './components/PwaInstallPrompt';

export const App: React.FC = () => {
  const { user, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!user) return <AuthView />;
  return <FinanceApp key={user.uid} uid={user.uid} />;
};

function FinanceApp({ uid }: { uid: string }) {
  const stone = useDailyUniverse();
  const { user, logout } = useAuth();
  const { account, saving, save, error, retry } = useAccount(uid);
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthString);
  const state = { ...(account?.state ?? clearAllData()), selectedMonth };
  const [currentTab, setCurrentTab] = useState<TabType>('dashboard');
  const titles: Record<TabType, string> = {
    dashboard: 'Ringkasan', transactions: 'Riwayat transaksi', wallets: 'Dompet',
    budgets: 'Anggaran', trackers: 'Catatan harian', planner: 'Rencana keuangan',
  };
  useEffect(() => { window.scrollTo(0, 0); }, [currentTab]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  // Modals state
  const [isTxModalOpen, setIsTxModalOpen] = useState(false);
  const [initialType, setInitialType] = useState<'expense' | 'income'>('expense');
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);

  const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);
  const [editingWallet, setEditingWallet] = useState<Wallet | null>(null);

  const [isBudgetModalOpen, setIsBudgetModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);

  const [isPlanModalOpen, setIsPlanModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<FinancialPlanItem | null>(null);
  const [defaultPlanGroup, setDefaultPlanGroup] = useState<PlanGroupType>('fixed_cost');

  const [isDailyExpenseModalOpen, setIsDailyExpenseModalOpen] = useState(false);
  const [editingDailyExpense, setEditingDailyExpense] = useState<DailyExpenseItem | null>(null);

  const [isJajanModalOpen, setIsJajanModalOpen] = useState(false);
  const [editingJajan, setEditingJajan] = useState<JajanItem | null>(null);

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Global confirm dialog modal state
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    title: string;
    description: string;
    confirmText?: string;
    cancelText?: string;
    variant?: 'destructive' | 'default' | 'warning';
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    description: '',
    onConfirm: () => {},
  });

  // Close stale forms when another device updates the account.
  const revision = account?.revision;
  const previousRevision = useRef(revision);
  useEffect(() => {
    if (previousRevision.current === revision) return;
    previousRevision.current = revision;
    setIsTxModalOpen(false);
    setEditingTx(null);
    setIsTransferModalOpen(false);
    setIsWalletModalOpen(false);
    setIsBudgetModalOpen(false);
    setIsPlanModalOpen(false);
    setIsDailyExpenseModalOpen(false);
    setIsJajanModalOpen(false);
    setConfirmDialog(current => ({ ...current, isOpen: false }));
  }, [revision]);

  // Sync theme to HTML class
  useEffect(() => {
    if (state.theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [state.theme]);

  // Toast helper
  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = Date.now().toString() + Math.random().toString(36).substring(2, 5);
    setToasts((prev) => [...prev.filter(t => t.message !== message), { id, message, type }].slice(-2));
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  const handleDismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const setState = (update: React.SetStateAction<AppState>) => {
    const next = typeof update === 'function' ? update(state) : update;
    if (next === state) return Promise.resolve(false);
    return save(next)
      .then(() => {
        showToast('Perubahan tersimpan.', 'success');
        return true;
      })
      .catch((err: Error) => {
        console.error(err);
        showToast('code' in err ? 'Perubahan belum tersimpan. Periksa koneksi dan akses akun.' : err.message, 'error');
        return false;
      });
  };

  // Toggle Theme
  const handleToggleTheme = () => {
    setState((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  };


  const openTransaction = useCallback((type: 'expense' | 'income' = 'expense') => {
    setInitialType(type);
    setEditingTx(null);
    setIsTxModalOpen(true);
  }, []);

  // Consume an installed-app shortcut once, after the first server snapshot.
  useEffect(() => {
    if (!account) return;
    const url = new URL(window.location.href);
    const action = url.searchParams.get('action');
    if (action === 'add-tx') openTransaction('expense');
    else if (action === 'add-jajan') {
      setEditingJajan(null);
      setIsJajanModalOpen(true);
    } else return;
    url.searchParams.delete('action');
    window.history.replaceState(window.history.state, '', url);
  }, [account, openTransaction]);

  // Keyboard shortcut: '+' to add transaction when outside inputs
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeTag = (document.activeElement?.tagName || '').toLowerCase();
      if (activeTag === 'input' || activeTag === 'textarea' || activeTag === 'select') {
        return;
      }
      if (e.key === '+' || e.key === 'n') {
        e.preventDefault();
        openTransaction();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [openTransaction]);

  // Save Transaction (Add or Edit)
  const handleSaveTransaction = (
    txData: Omit<Transaction, 'id' | 'createdAt'>,
    existingId?: string
  ) => {
    return setState((prev) => {
      const previous = existingId ? prev.transactions.find(t => t.id === existingId) : undefined;
      if (existingId && !previous) return prev;
      const next: Transaction = previous
        ? { ...previous, ...txData }
        : { ...txData, id: 'tx-' + Date.now(), createdAt: Date.now() };
      return {
        ...prev,
        wallets: updateBalances(prev.wallets, previous, next),
        transactions: previous ? prev.transactions.map(t => t.id === existingId ? next : t) : [next, ...prev.transactions],
      };
    });
  };

  const editTransaction = (tx: Transaction) => {
    // Edit the source so unit price, quantity, date and wallet stay together.
    const daily = state.dailyExpenses.find(item => item.transactionId === tx.id);
    if (daily) {
      setEditingDailyExpense(daily);
      setIsDailyExpenseModalOpen(true);
      return;
    }
    const snack = state.jajanItems.find(item => item.transactionId === tx.id);
    if (snack) {
      setEditingJajan(snack);
      setIsJajanModalOpen(true);
      return;
    }
    const plan = state.plans.find(item => item.transactionId === tx.id);
    if (plan) {
      setEditingPlan(plan);
      setIsPlanModalOpen(true);
      return;
    }
    setEditingTx(tx);
    if (tx.type === 'transfer') setIsTransferModalOpen(true);
    else setIsTxModalOpen(true);
  };

  // Delete Transaction
  const handleDeleteTransaction = (id: string) => {
    const tx = state.transactions.find((t) => t.id === id);
    if (!tx) return;

    setConfirmDialog({
      isOpen: true,
      title: 'Hapus Transaksi',
      description: state.plans.some(plan => plan.transactionId === id)
        ? 'Hapus transaksi dan kembalikan realisasi rencana ke Rp 0? Target rencana tetap tersimpan.'
        : tx.sourceTracker
          ? 'Hapus transaksi beserta catatan hariannya? Saldo dompet akan disesuaikan.'
          : 'Hapus transaksi ini? Saldo dompet akan disesuaikan.',
      confirmText: 'Ya, Hapus',
      cancelText: 'Batal',
      variant: 'destructive',
      onConfirm: () => {
        setState(prev => deleteTransaction(prev, id));
      },
    });
  };

  // Wallet CRUD
  const handleSaveWallet = (walletData: Omit<Wallet, 'id'>, existingId?: string) => {
    setState((prev) => {
      if (existingId) {
        return {
          ...prev,
          wallets: prev.wallets.map((w) =>
            w.id === existingId ? { ...w, ...walletData } : w
          ),
        };
      } else {
        const newWallet: Wallet = {
          ...walletData,
          id: 'w-' + Date.now(),
        };
        return {
          ...prev,
          wallets: [...prev.wallets, newWallet],
        };
      }
    });

  };

  const moveWallet = (id: string, targetId: string) => {
    setState(prev => {
      const from = prev.wallets.findIndex(wallet => wallet.id === id);
      const to = prev.wallets.findIndex(wallet => wallet.id === targetId);
      if (from < 0 || to < 0 || from === to) return prev;
      const wallets = [...prev.wallets];
      wallets.splice(to, 0, wallets.splice(from, 1)[0]);
      return { ...prev, wallets };
    });
  };

  const handleDeleteWallet = (id: string) => {
    if (state.wallets.length <= 1) {
      showToast('Minimal harus ada 1 dompet aktif.', 'error');
      return;
    }

    const wallet = state.wallets.find((w) => w.id === id);
    const walletName = wallet ? `"${wallet.name}"` : 'ini';

    setConfirmDialog({
      isOpen: true,
      title: 'Hapus Dompet',
      description: `Hapus dompet ${walletName}? Transaksi lama yang terkait akan tetap tersimpan di riwayat.`,
      confirmText: 'Ya, Hapus',
      cancelText: 'Batal',
      variant: 'destructive',
      onConfirm: () => {
        setState((prev) => ({
          ...prev,
          wallets: prev.wallets.filter((w) => w.id !== id),
        }));
      },
    });
  };

  // Budget CRUD
  const handleSaveBudget = (budgetData: Omit<Budget, 'id'>, existingId?: string) => {
    setState((prev) => {
      if (existingId) {
        return {
          ...prev,
          budgets: prev.budgets.map((b) =>
            b.id === existingId ? { ...b, ...budgetData } : b
          ),
        };
      } else {
        const exists = prev.budgets.find(
          (b) => b.categoryId === budgetData.categoryId && b.month === budgetData.month
        );
        if (exists) {
          return {
            ...prev,
            budgets: prev.budgets.map((b) =>
              b.id === exists.id ? { ...b, monthlyLimit: budgetData.monthlyLimit } : b
            ),
          };
        }

        const newBudget: Budget = {
          ...budgetData,
          id: 'b-' + Date.now(),
        };
        return {
          ...prev,
          budgets: [...prev.budgets, newBudget],
        };
      }
    });

  };

  const handleDeleteBudget = (id: string) => {
    setConfirmDialog({
      isOpen: true,
      title: 'Hapus Batas Anggaran',
      description: 'Hapus batas anggaran kategori ini? Batas pengeluaran untuk kategori ini akan direset.',
      confirmText: 'Ya, Hapus',
      cancelText: 'Batal',
      variant: 'destructive',
      onConfirm: () => {
        setState((prev) => ({
          ...prev,
          budgets: prev.budgets.filter((b) => b.id !== id),
        }));
      },
    });
  };

  const getPlanCategory = (group: PlanGroupType, incType?: IncomeCategoryType): string => {
    if (group === 'income') {
      if (incType === 'Utama') return 'cat-salary';
      if (incType === 'Sampingan') return 'cat-freelance';
      return 'cat-other-inc';
    }
    if (group === 'fixed_cost' || group === 'subscription_debt') return 'cat-bills';
    if (group === 'saving') return 'cat-investment';
    return 'cat-other-exp';
  };

  const handleSavePlan = (planData: Omit<FinancialPlanItem, 'id'>, existingId?: string) => {
    setState(prev => {
      const old = prev.plans.find(plan => plan.id === existingId);
      if (existingId && !old) return prev;
      const today = getTodayString();
      const originalDate = prev.transactions.find(tx => tx.id === old?.transactionId)?.date ?? today;
      const { transactions, wallets, transactionId } = replaceLinkedTransaction(prev, old?.transactionId,
        planData.actualAmount > 0 && planData.walletId ? {
          type: planData.group === 'income' ? 'income' : 'expense',
          amount: planData.actualAmount,
          walletId: planData.walletId,
          categoryId: getPlanCategory(planData.group, planData.incomeType),
          date: originalDate.startsWith(planData.month) ? originalDate : planData.month + '-01',
          note: `[Rencana] ${planData.title}`,
        } : undefined);
      const plan = { ...old, ...planData, id: old?.id ?? 'plan-' + Date.now(), transactionId };
      const plans = old ? prev.plans.map(p => p === old ? plan : p) : [...prev.plans, plan];
      return { ...prev, wallets, transactions, plans };
    });
  };

  const handleDeletePlan = (id: string) => {
    const plan = state.plans.find((p) => p.id === id);
    if (!plan) return;
    const planTitle = `"${plan.title}"`;

    setConfirmDialog({
      isOpen: true,
      title: 'Hapus Rencana',
      description: `Hapus rencana ${planTitle}? Saldo dompet akan disesuaikan kembali jika realisasi sudah pernah diisi.`,
      confirmText: 'Ya, Hapus',
      cancelText: 'Batal',
      variant: 'destructive',
      onConfirm: () => {
        setState(prev => {
          const current = prev.plans.find(row => row.id === id);
          if (!current) return prev;
          const { transactions, wallets } = replaceLinkedTransaction(prev, current.transactionId);
          return { ...prev, wallets, transactions, plans: prev.plans.filter(row => row !== current) };
        });
      },
    });
  };

  // Daily Expense CRUD with automatic wallet deduction & transaction sync
  const handleSaveDailyExpense = (
    data: Omit<DailyExpenseItem, 'id' | 'createdAt' | 'total'>,
    existingId?: string
  ) => {
    const totalAmount = data.quantity * data.price;
    setState(prev => {
      const old = prev.dailyExpenses.find(item => item.id === existingId);
      if (existingId && !old) return prev;
      const { transactions, wallets, transactionId } = replaceLinkedTransaction(prev, old?.transactionId, {
        type: 'expense', sourceTracker: 'daily_expense',
        amount: totalAmount, walletId: data.walletId, date: data.date,
        note: data.title,
      });
      const item = {
        ...old, ...data, total: totalAmount, transactionId,
        id: old?.id ?? 'de-' + Date.now(), createdAt: old?.createdAt ?? Date.now(),
      };
      const dailyExpenses = old ? prev.dailyExpenses.map(row => row === old ? item : row) : [item, ...prev.dailyExpenses];
      return { ...prev, transactions, wallets, dailyExpenses };
    });
  };

  const handleDeleteDailyExpense = (id: string) => {
    const item = state.dailyExpenses.find((d) => d.id === id);
    if (!item) return;

    setConfirmDialog({
      isOpen: true,
      title: 'Hapus Catatan Pengeluaran',
      description: `Hapus catatan "${item.title}"? Saldo dompet akan dikembalikan secara otomatis.`,
      confirmText: 'Ya, Hapus',
      cancelText: 'Batal',
      variant: 'destructive',
      onConfirm: () => {
        setState(prev => {
          const current = prev.dailyExpenses.find(row => row.id === id);
          if (!current) return prev;
          const { transactions, wallets } = replaceLinkedTransaction(prev, current.transactionId);
          return { ...prev, wallets, transactions, dailyExpenses: prev.dailyExpenses.filter(row => row !== current) };
        });
      },
    });
  };

  // Jajan & Nongkrong CRUD with automatic wallet deduction & transaction sync
  const handleSaveJajan = (
    data: Omit<JajanItem, 'id' | 'createdAt'>,
    existingId?: string
  ) => {
    setState(prev => {
      const old = prev.jajanItems.find(item => item.id === existingId);
      if (existingId && !old) return prev;
      const { transactions, wallets, transactionId } = replaceLinkedTransaction(prev, old?.transactionId, {
        type: 'expense', sourceTracker: 'jajan',
        amount: data.amount, walletId: data.walletId, date: data.date,
        note: `Jajan: ${data.title}${data.note ? ` (${data.note})` : ''}`,
      });
      const item = {
        ...old, ...data, transactionId,
        id: old?.id ?? 'jj-' + Date.now(), createdAt: old?.createdAt ?? Date.now(),
      };
      const jajanItems = old ? prev.jajanItems.map(row => row === old ? item : row) : [item, ...prev.jajanItems];
      return { ...prev, transactions, wallets, jajanItems };
    });
  };

  const handleDeleteJajan = (id: string) => {
    const item = state.jajanItems.find((j) => j.id === id);
    if (!item) return;

    setConfirmDialog({
      isOpen: true,
      title: 'Hapus Catatan Jajan',
      description: `Hapus catatan jajan "${item.title}"? Saldo dompet akan dikembalikan secara otomatis.`,
      confirmText: 'Ya, Hapus',
      cancelText: 'Batal',
      variant: 'destructive',
      onConfirm: () => {
        setState(prev => {
          const current = prev.jajanItems.find(row => row.id === id);
          if (!current) return prev;
          const { transactions, wallets } = replaceLinkedTransaction(prev, current.transactionId);
          return { ...prev, wallets, transactions, jajanItems: prev.jajanItems.filter(row => row !== current) };
        });
      },
    });
  };

  const handleLogout = () => {
    setConfirmDialog({
      isOpen: true,
      title: 'Keluar dari Akun?',
      description: 'Anda akan keluar dari sesi ini. Data Anda tetap tersimpan dan dapat diakses kembali.',
      confirmText: 'Ya, Keluar',
      cancelText: 'Batal',
      variant: 'destructive',
      onConfirm: async () => {
        await logout();
        showToast('Berhasil keluar dari akun.', 'info');
      },
    });
  };

  if (!account) {
    return (
      <LoadingScreen
        message="Memuat data keuangan…"
        error={error}
        retry={retry}
        logout={logout}
      />
    );
  }


  return (
    <div className="universe min-h-screen text-foreground flex flex-col lg:flex-row w-full"
      data-stone={stone} style={{ '--scene': `url(/universe/${stone}.webp)` } as React.CSSProperties}>
      {saving && (
        <div role="status" className="fixed inset-0 z-[100] flex items-start justify-center bg-background/30 pt-4">
          <span className="rounded-lg bg-card p-3 shadow">Menyimpan...</span>
        </div>
      )}
      {/* Toast Notification Container */}
      <ToastContainer toasts={toasts} onDismiss={handleDismissToast} />

      {/* PWA Install Prompt Banner for Mobile */}
      <PwaInstallPrompt />

      {/* Desktop Sidebar (Only visible on lg: screens) */}
      <DesktopSidebar
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        theme={state.theme}
        onToggleTheme={handleToggleTheme}
        onOpenSettings={() => setIsSettingsOpen(true)}
        user={user}
        onLogout={handleLogout}
        onOpenAddTransaction={() => openTransaction()}
        onOpenAddDailyExpense={() => {
          setEditingDailyExpense(null);
          setIsDailyExpenseModalOpen(true);
        }}
        onOpenAddJajan={() => {
          setEditingJajan(null);
          setIsJajanModalOpen(true);
        }}
      />

      {/* Main Content Area (Expands responsive on Desktop, native mobile feel on phone) */}
      <div className="flex-1 flex flex-col min-w-0 min-h-dvh">
        {/* Sticky Mobile Topbar (Hidden on lg: desktop) */}
        <Navbar
          theme={state.theme}
          onToggleTheme={handleToggleTheme}
          onOpenSettings={() => setIsSettingsOpen(true)}
          user={user}
        />

        {/* Content Container (Full width responsive) */}
        <main className="workspace flex-1 max-w-7xl w-full mx-auto" data-page={currentTab}>
          {currentTab !== 'dashboard' && (
            <div className="page-heading">
              <h1 className="page-title">{titles[currentTab]}</h1>
              {['planner', 'trackers', 'budgets'].includes(currentTab) &&
                <MonthPicker month={selectedMonth} onChange={setSelectedMonth} />}
            </div>
          )}
          {currentTab === 'dashboard' && (
            <DashboardView
              onMoveWallet={moveWallet}
              onSelectMonth={setSelectedMonth}
              state={state}
              onSelectTab={setCurrentTab}
              onOpenAddTransaction={openTransaction}
              onOpenTransfer={() => setIsTransferModalOpen(true)}
              onEditTransaction={editTransaction}
              onDeleteTransaction={handleDeleteTransaction}
            />
          )}

          {currentTab === 'planner' && (
            <PlannerView
              state={state}
              onOpenAddPlan={(group) => {
                setEditingPlan(null);
                setDefaultPlanGroup(group || 'fixed_cost');
                setIsPlanModalOpen(true);
              }}
              onEditPlan={(plan) => {
                setEditingPlan(plan);
                setIsPlanModalOpen(true);
              }}
              onDeletePlan={handleDeletePlan}
              onNavigateToTrackers={() => setCurrentTab('trackers')}
            />
          )}

          {currentTab === 'trackers' && (
            <DailyTrackersView
              state={state}
              onOpenAddDailyExpense={() => {
                setEditingDailyExpense(null);
                setIsDailyExpenseModalOpen(true);
              }}
              onEditDailyExpense={(item) => {
                setEditingDailyExpense(item);
                setIsDailyExpenseModalOpen(true);
              }}
              onDeleteDailyExpense={handleDeleteDailyExpense}
              onOpenAddJajan={() => {
                setEditingJajan(null);
                setIsJajanModalOpen(true);
              }}
              onEditJajan={(item) => {
                setEditingJajan(item);
                setIsJajanModalOpen(true);
              }}
              onDeleteJajan={handleDeleteJajan}
            />
          )}

          {currentTab === 'transactions' && (
            <TransactionsView
              state={state}
              onOpenAddTransaction={() => openTransaction()}
              onEditTransaction={editTransaction}
              onDeleteTransaction={handleDeleteTransaction}
            />
          )}

          {currentTab === 'budgets' && (
            <BudgetsView
              state={state}
              onOpenAddBudget={() => {
                setEditingBudget(null);
                setIsBudgetModalOpen(true);
              }}
              onEditBudget={(budget) => {
                setEditingBudget(budget);
                setIsBudgetModalOpen(true);
              }}
              onDeleteBudget={handleDeleteBudget}
            />
          )}

          {currentTab === 'wallets' && (
            <WalletsView
              onMoveWallet={moveWallet}
              state={state}
              onOpenAddWallet={() => {
                setEditingWallet(null);
                setIsWalletModalOpen(true);
              }}
              onOpenTransfer={() => setIsTransferModalOpen(true)}
              onEditWallet={(wallet) => {
                setEditingWallet(wallet);
                setIsWalletModalOpen(true);
              }}
              onDeleteWallet={handleDeleteWallet}
            />
          )}
        </main>

        {/* Bottom Navigation (Only visible on mobile / tablet < lg) */}
        <BottomNav
          onOpenTransfer={() => setIsTransferModalOpen(true)}
          currentTab={currentTab}
          onSelectTab={setCurrentTab}
          onOpenAddTransaction={openTransaction}
          onOpenAddDailyExpense={() => {
            setEditingDailyExpense(null);
            setIsDailyExpenseModalOpen(true);
          }}
          onOpenAddJajan={() => {
            setEditingJajan(null);
            setIsJajanModalOpen(true);
          }}
        />
      </div>

      {/* Modals */}
      <TransactionModal
        isOpen={isTxModalOpen}
        onClose={() => {
          setIsTxModalOpen(false);
          setEditingTx(null);
        }}
        initialType={initialType}
        onSave={handleSaveTransaction}
        categories={state.categories}
        wallets={state.wallets}
        editTransaction={editingTx}
      />

      <TransferModal
        isOpen={isTransferModalOpen}
        onClose={() => { setIsTransferModalOpen(false); setEditingTx(null); }}
        editTransfer={editingTx?.type === 'transfer' ? editingTx : null}
        onTransfer={handleSaveTransaction}
        wallets={state.wallets}
      />

      <WalletModal
        wallets={state.wallets}
        isOpen={isWalletModalOpen}
        onClose={() => {
          setIsWalletModalOpen(false);
          setEditingWallet(null);
        }}
        onSave={handleSaveWallet}
        editWallet={editingWallet}
      />

      <BudgetModal
        isOpen={isBudgetModalOpen}
        onClose={() => {
          setIsBudgetModalOpen(false);
          setEditingBudget(null);
        }}
        onSave={handleSaveBudget}
        categories={state.categories}
        existingBudget={editingBudget}
        currentMonth={state.selectedMonth || getCurrentMonthString()}
      />

      <PlanItemModal
        isOpen={isPlanModalOpen}
        onClose={() => {
          setIsPlanModalOpen(false);
          setEditingPlan(null);
        }}
        onSave={handleSavePlan}
        editItem={editingPlan}
        defaultGroup={defaultPlanGroup}
        month={editingPlan?.month ?? (state.selectedMonth || getCurrentMonthString())}
        wallets={state.wallets}
      />

      <DailyExpenseModal
        isOpen={isDailyExpenseModalOpen}
        onClose={() => {
          setIsDailyExpenseModalOpen(false);
          setEditingDailyExpense(null);
        }}
        onSave={handleSaveDailyExpense}
        wallets={state.wallets}
        editItem={editingDailyExpense}
        defaultMonth={state.selectedMonth || getCurrentMonthString()}
      />

      <JajanModal
        isOpen={isJajanModalOpen}
        onClose={() => {
          setIsJajanModalOpen(false);
          setEditingJajan(null);
        }}
        onSave={handleSaveJajan}
        wallets={state.wallets}
        editItem={editingJajan}
        defaultMonth={state.selectedMonth || getCurrentMonthString()}
      />

      <SettingsModal
        key={account.revision}
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        state={state}
        onUpdateState={setState}
        onToggleTheme={handleToggleTheme}
        onShowToast={showToast}
      />

      {/* Global Confirm Dialog */}
      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        onClose={() => setConfirmDialog((prev) => ({ ...prev, isOpen: false }))}
        onConfirm={confirmDialog.onConfirm}
        title={confirmDialog.title}
        description={confirmDialog.description}
        confirmText={confirmDialog.confirmText}
        cancelText={confirmDialog.cancelText}
        variant={confirmDialog.variant}
      />
    </div>
  );
}
