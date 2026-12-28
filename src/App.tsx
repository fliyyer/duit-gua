import React, { useState, useEffect, useCallback } from 'react';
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
import { getCurrentMonthString } from './utils/currency';
import { useAuth } from './context/AuthContext';
import { AuthView } from './views/AuthView';
import { useAccount } from './hooks/useAccount';
import { PwaInstallPrompt } from './components/PwaInstallPrompt';

export const App: React.FC = () => {
  const { user, loading } = useAuth();
  if (loading) return <p className="p-6">Memuat Duit Gua...</p>;
  if (!user) return <AuthView />;
  return <FinanceApp key={user.uid} uid={user.uid} />;
};

function FinanceApp({ uid }: { uid: string }) {
  const { user, logout } = useAuth();
  const { account, saving, save, error, retry } = useAccount(uid);
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthString);
  const state = { ...(account?.state ?? clearAllData()), selectedMonth };
  const [currentTab, setCurrentTab] = useState<TabType>('dashboard');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  // Modals state
  const [isTxModalOpen, setIsTxModalOpen] = useState(false);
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
  useEffect(() => {
    setIsTxModalOpen(false);
    setIsTransferModalOpen(false);
    setIsWalletModalOpen(false);
    setIsBudgetModalOpen(false);
    setIsPlanModalOpen(false);
    setIsDailyExpenseModalOpen(false);
    setIsJajanModalOpen(false);
    setConfirmDialog(current => ({ ...current, isOpen: false }));
  }, [account?.revision]);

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
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  const handleDismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const setState = (update: React.SetStateAction<AppState>) => {
    const next = typeof update === 'function' ? update(state) : update;
    if (next === state) return;
    save(next)
      .then(() => showToast('Perubahan tersimpan.', 'success'))
      .catch((err: Error) => {
        console.error(err);
        showToast('code' in err ? 'Gagal menyimpan ke Firestore. Periksa koneksi dan izin akun.' : err.message, 'error');
      });
  };

  // Toggle Theme
  const handleToggleTheme = () => {
    setState((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  };

  const handleSelectMonth = setSelectedMonth;

  // Keyboard shortcut: '+' to add transaction when outside inputs
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeTag = (document.activeElement?.tagName || '').toLowerCase();
      if (activeTag === 'input' || activeTag === 'textarea' || activeTag === 'select') {
        return;
      }
      if (e.key === '+' || e.key === 'n') {
        e.preventDefault();
        setEditingTx(null);
        setIsTxModalOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Save Transaction (Add or Edit)
  const handleSaveTransaction = (
    txData: Omit<Transaction, 'id' | 'createdAt'>,
    existingId?: string
  ) => {
    setState((prev) => {
      let updatedWallets = [...prev.wallets];
      let updatedTransactions = [...prev.transactions];

      if (existingId) {
        // Revert efek transaksi lama pada saldo dompet
        const oldTx = prev.transactions.find((t) => t.id === existingId);
        if (oldTx) {
          if (oldTx.type === 'expense') {
            updatedWallets = updatedWallets.map((w) =>
              w.id === oldTx.walletId ? { ...w, balance: w.balance + oldTx.amount } : w
            );
          } else if (oldTx.type === 'income') {
            updatedWallets = updatedWallets.map((w) =>
              w.id === oldTx.walletId ? { ...w, balance: w.balance - oldTx.amount } : w
            );
          }
        }

        // Terapkan efek transaksi baru pada saldo dompet
        if (txData.type === 'expense') {
          updatedWallets = updatedWallets.map((w) =>
            w.id === txData.walletId ? { ...w, balance: w.balance - txData.amount } : w
          );
        } else if (txData.type === 'income') {
          updatedWallets = updatedWallets.map((w) =>
            w.id === txData.walletId ? { ...w, balance: w.balance + txData.amount } : w
          );
        }

        updatedTransactions = updatedTransactions.map((t) =>
          t.id === existingId ? { ...t, ...txData } : t
        );
      } else {
        // Transaksi Baru
        const newTx: Transaction = {
          ...txData,
          id: 'tx-' + Date.now(),
          createdAt: Date.now(),
        };

        if (txData.type === 'expense') {
          updatedWallets = updatedWallets.map((w) =>
            w.id === txData.walletId ? { ...w, balance: w.balance - txData.amount } : w
          );
        } else if (txData.type === 'income') {
          updatedWallets = updatedWallets.map((w) =>
            w.id === txData.walletId ? { ...w, balance: w.balance + txData.amount } : w
          );
        }

        updatedTransactions = [newTx, ...updatedTransactions];
      }

      return {
        ...prev,
        wallets: updatedWallets,
        transactions: updatedTransactions,
      };
    });
  };

  // Delete Transaction
  const handleDeleteTransaction = (id: string) => {
    const tx = state.transactions.find((t) => t.id === id);
    if (!tx) return;

    setConfirmDialog({
      isOpen: true,
      title: 'Hapus Transaksi',
      description: 'Yakin ingin menghapus catatan transaksi ini? Saldo dompet akan disesuaikan secara otomatis.',
      confirmText: 'Ya, Hapus',
      cancelText: 'Batal',
      variant: 'destructive',
      onConfirm: () => {
        setState((prev) => {
          let updatedWallets = [...prev.wallets];

          if (tx.type === 'expense') {
            updatedWallets = updatedWallets.map((w) =>
              w.id === tx.walletId ? { ...w, balance: w.balance + tx.amount } : w
            );
          } else if (tx.type === 'income') {
            updatedWallets = updatedWallets.map((w) =>
              w.id === tx.walletId ? { ...w, balance: w.balance - tx.amount } : w
            );
          } else if (tx.type === 'transfer' && tx.toWalletId) {
            // Revert transfer
            updatedWallets = updatedWallets.map((w) => {
              if (w.id === tx.walletId) return { ...w, balance: w.balance + tx.amount };
              if (w.id === tx.toWalletId) return { ...w, balance: w.balance - tx.amount };
              return w;
            });
          }

          return {
            ...prev,
            wallets: updatedWallets,
            transactions: prev.transactions.filter((t) => t.id !== id),
            dailyExpenses: prev.dailyExpenses.filter((d) => d.transactionId !== id),
            jajanItems: prev.jajanItems.filter((j) => j.transactionId !== id),
          };
        });
      },
    });
  };

  // Transfer between wallets
  const handleTransfer = (data: {
    fromWalletId: string;
    toWalletId: string;
    amount: number;
    date: string;
    note: string;
  }) => {
    setState((prev) => {
      const fromW = prev.wallets.find((w) => w.id === data.fromWalletId);
      const toW = prev.wallets.find((w) => w.id === data.toWalletId);
      if (!fromW || !toW) return prev;

      const updatedWallets = prev.wallets.map((w) => {
        if (w.id === data.fromWalletId) return { ...w, balance: w.balance - data.amount };
        if (w.id === data.toWalletId) return { ...w, balance: w.balance + data.amount };
        return w;
      });

      const newTx: Transaction = {
        id: 'tx-' + Date.now(),
        type: 'transfer',
        amount: data.amount,
        walletId: data.fromWalletId,
        toWalletId: data.toWalletId,
        date: data.date,
        note: data.note,
        createdAt: Date.now(),
      };

      return {
        ...prev,
        wallets: updatedWallets,
        transactions: [newTx, ...prev.transactions],
      };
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
    setState((prev) => {
      let updatedWallets = [...prev.wallets];
      let updatedTxs = [...prev.transactions];
      let updatedPlans = [...prev.plans];

      const planDate = (() => {
        const today = new Date().toISOString().slice(0, 10);
        if (today.startsWith(planData.month)) return today;
        return `${planData.month}-01`;
      })();

      if (existingId) {
        const oldPlan = prev.plans.find((p) => p.id === existingId);
        if (oldPlan) {
          if (oldPlan.actualAmount > 0 && oldPlan.walletId) {
            updatedWallets = updatedWallets.map((w) => {
              if (w.id === oldPlan.walletId) {
                const revertAmount = oldPlan.group === 'income' ? -oldPlan.actualAmount : oldPlan.actualAmount;
                return { ...w, balance: w.balance + revertAmount };
              }
              return w;
            });
          }

          let finalTxId = oldPlan.transactionId;
          if (planData.actualAmount > 0 && planData.walletId) {
            updatedWallets = updatedWallets.map((w) => {
              if (w.id === planData.walletId) {
                const applyAmount = planData.group === 'income' ? planData.actualAmount : -planData.actualAmount;
                return { ...w, balance: w.balance + applyAmount };
              }
              return w;
            });

            if (oldPlan.transactionId && updatedTxs.some((t) => t.id === oldPlan.transactionId)) {
              updatedTxs = updatedTxs.map((t) =>
                t.id === oldPlan.transactionId
                  ? {
                      ...t,
                      type: planData.group === 'income' ? 'income' : 'expense',
                      amount: planData.actualAmount,
                      walletId: planData.walletId!,
                      categoryId: getPlanCategory(planData.group, planData.incomeType),
                      note: `[Rencana] ${planData.title}`,
                    }
                  : t
              );
            } else {
              const newTxId = 'tx-plan-' + Date.now();
              finalTxId = newTxId;
              updatedTxs = [
                {
                  id: newTxId,
                  type: planData.group === 'income' ? 'income' : 'expense',
                  amount: planData.actualAmount,
                  walletId: planData.walletId,
                  categoryId: getPlanCategory(planData.group, planData.incomeType),
                  date: planDate,
                  note: `[Rencana] ${planData.title}`,
                  createdAt: Date.now(),
                },
                ...updatedTxs,
              ];
            }
          } else if (oldPlan.transactionId) {
            updatedTxs = updatedTxs.filter((t) => t.id !== oldPlan.transactionId);
            finalTxId = undefined;
          }

          updatedPlans = updatedPlans.map((p) =>
            p.id === existingId ? { ...p, ...planData, transactionId: finalTxId } : p
          );
        }
      } else {
        const newPlanId = 'plan-' + Date.now();
        let newTxId: string | undefined = undefined;

        if (planData.actualAmount > 0 && planData.walletId) {
          updatedWallets = updatedWallets.map((w) => {
            if (w.id === planData.walletId) {
              const applyAmount = planData.group === 'income' ? planData.actualAmount : -planData.actualAmount;
              return { ...w, balance: w.balance + applyAmount };
            }
            return w;
          });

          newTxId = 'tx-plan-' + Date.now();
          updatedTxs = [
            {
              id: newTxId,
              type: planData.group === 'income' ? 'income' : 'expense',
              amount: planData.actualAmount,
              walletId: planData.walletId,
              categoryId: getPlanCategory(planData.group, planData.incomeType),
              date: planDate,
              note: `[Rencana] ${planData.title}`,
              createdAt: Date.now(),
            },
            ...updatedTxs,
          ];
        }

        updatedPlans = [
          ...updatedPlans,
          {
            ...planData,
            id: newPlanId,
            transactionId: newTxId,
          },
        ];
      }

      return {
        ...prev,
        plans: updatedPlans,
        wallets: updatedWallets,
        transactions: updatedTxs,
      };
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
        setState((prev) => {
          let updatedWallets = [...prev.wallets];
          if (plan.actualAmount > 0 && plan.walletId) {
            updatedWallets = updatedWallets.map((w) => {
              if (w.id === plan.walletId) {
                const revertAmount = plan.group === 'income' ? -plan.actualAmount : plan.actualAmount;
                return { ...w, balance: w.balance + revertAmount };
              }
              return w;
            });
          }

          return {
            ...prev,
            wallets: updatedWallets,
            plans: prev.plans.filter((p) => p.id !== id),
            transactions: plan.transactionId
              ? prev.transactions.filter((t) => t.id !== plan.transactionId)
              : prev.transactions,
          };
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
    setState((prev) => {
      let updatedDaily = [...prev.dailyExpenses];
      let updatedWallets = [...prev.wallets];
      let updatedTxs = [...prev.transactions];

      if (existingId) {
        const oldItem = prev.dailyExpenses.find((d) => d.id === existingId);
        if (oldItem) {
          // Revert old transaction effect
          updatedWallets = updatedWallets.map((w) =>
            w.id === oldItem.walletId ? { ...w, balance: w.balance + oldItem.total } : w
          );
          // Apply new effect
          updatedWallets = updatedWallets.map((w) =>
            w.id === data.walletId ? { ...w, balance: w.balance - totalAmount } : w
          );
          // Update linked transaction
          if (oldItem.transactionId) {
            updatedTxs = updatedTxs.map((t) =>
              t.id === oldItem.transactionId
                ? {
                    ...t,
                    amount: totalAmount,
                    walletId: data.walletId,
                    date: data.date,
                    note: `${data.title} (${data.quantity}x @ Rp ${data.price})`,
                  }
                : t
            );
          }
        }

        updatedDaily = updatedDaily.map((d) =>
          d.id === existingId
            ? { ...d, ...data, total: totalAmount }
            : d
        );
      } else {
        const txId = 'tx-de-' + Date.now();
        const newTx: Transaction = {
          id: txId,
          type: 'expense',
          amount: totalAmount,
          walletId: data.walletId,
          date: data.date,
          note: `${data.title} (${data.quantity}x @ Rp ${data.price})`,
          createdAt: Date.now(),
          sourceTracker: 'daily_expense',
        };

        const newItem: DailyExpenseItem = {
          ...data,
          id: 'de-' + Date.now(),
          total: totalAmount,
          transactionId: txId,
          createdAt: Date.now(),
        };

        updatedWallets = updatedWallets.map((w) =>
          w.id === data.walletId ? { ...w, balance: w.balance - totalAmount } : w
        );

        updatedDaily = [newItem, ...updatedDaily];
        updatedTxs = [newTx, ...updatedTxs];
      }

      return {
        ...prev,
        dailyExpenses: updatedDaily,
        wallets: updatedWallets,
        transactions: updatedTxs,
      };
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
        setState((prev) => {
          const updatedWallets = prev.wallets.map((w) =>
            w.id === item.walletId ? { ...w, balance: w.balance + item.total } : w
          );

          return {
            ...prev,
            wallets: updatedWallets,
            dailyExpenses: prev.dailyExpenses.filter((d) => d.id !== id),
            transactions: prev.transactions.filter((t) => t.id !== item.transactionId),
          };
        });
      },
    });
  };

  // Jajan & Nongkrong CRUD with automatic wallet deduction & transaction sync
  const handleSaveJajan = (
    data: Omit<JajanItem, 'id' | 'createdAt'>,
    existingId?: string
  ) => {
    setState((prev) => {
      let updatedJajan = [...prev.jajanItems];
      let updatedWallets = [...prev.wallets];
      let updatedTxs = [...prev.transactions];

      if (existingId) {
        const oldItem = prev.jajanItems.find((j) => j.id === existingId);
        if (oldItem) {
          // Revert old effect
          updatedWallets = updatedWallets.map((w) =>
            w.id === oldItem.walletId ? { ...w, balance: w.balance + oldItem.amount } : w
          );
          // Apply new effect
          updatedWallets = updatedWallets.map((w) =>
            w.id === data.walletId ? { ...w, balance: w.balance - data.amount } : w
          );
          // Update linked transaction
          if (oldItem.transactionId) {
            updatedTxs = updatedTxs.map((t) =>
              t.id === oldItem.transactionId
                ? {
                    ...t,
                    amount: data.amount,
                    walletId: data.walletId,
                    date: data.date,
                    note: `Jajan: ${data.title}${data.note ? ` (${data.note})` : ''}`,
                  }
                : t
            );
          }
        }

        updatedJajan = updatedJajan.map((j) =>
          j.id === existingId ? { ...j, ...data } : j
        );
      } else {
        const txId = 'tx-jj-' + Date.now();
        const newTx: Transaction = {
          id: txId,
          type: 'expense',
          amount: data.amount,
          walletId: data.walletId,
          date: data.date,
          note: `Jajan: ${data.title}${data.note ? ` (${data.note})` : ''}`,
          createdAt: Date.now(),
          sourceTracker: 'jajan',
        };

        const newItem: JajanItem = {
          ...data,
          id: 'jj-' + Date.now(),
          transactionId: txId,
          createdAt: Date.now(),
        };

        updatedWallets = updatedWallets.map((w) =>
          w.id === data.walletId ? { ...w, balance: w.balance - data.amount } : w
        );

        updatedJajan = [newItem, ...updatedJajan];
        updatedTxs = [newTx, ...updatedTxs];
      }

      return {
        ...prev,
        jajanItems: updatedJajan,
        wallets: updatedWallets,
        transactions: updatedTxs,
      };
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
        setState((prev) => {
          const updatedWallets = prev.wallets.map((w) =>
            w.id === item.walletId ? { ...w, balance: w.balance + item.amount } : w
          );

          return {
            ...prev,
            wallets: updatedWallets,
            jajanItems: prev.jajanItems.filter((j) => j.id !== id),
            transactions: prev.transactions.filter((t) => t.id !== item.transactionId),
          };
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
      <main className="min-h-screen bg-background text-foreground grid place-content-center gap-4 text-center p-6">
        <p role="status">{error || (navigator.onLine ? 'Menghubungkan ke Firestore...' : 'Koneksi terputus. Menunggu internet...')}</p>
        <button onClick={retry} className="font-bold text-primary">Coba lagi</button>
        <button onClick={logout}>Keluar</button>
      </main>
    );
  }

  const totalBalance = state.wallets.reduce((sum, w) => sum + w.balance, 0);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col lg:flex-row w-full transition-colors">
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
        totalBalance={totalBalance}
        selectedMonth={state.selectedMonth}
        theme={state.theme}
        onToggleTheme={handleToggleTheme}
        onOpenSettings={() => setIsSettingsOpen(true)}
        user={user}
        onLogout={handleLogout}
        onOpenAddTransaction={() => {
          setEditingTx(null);
          setIsTxModalOpen(true);
        }}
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
      <div className="flex-1 flex flex-col min-w-0 min-h-screen overflow-x-hidden">
        {/* Sticky Mobile Topbar (Hidden on lg: desktop) */}
        <Navbar
          totalBalance={totalBalance}
          selectedMonth={state.selectedMonth}
          theme={state.theme}
          onToggleTheme={handleToggleTheme}
          onOpenSettings={() => setIsSettingsOpen(true)}
          user={user}
          onLogout={handleLogout}
        />

        {/* Content Container (Full width responsive) */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-3.5 sm:px-6 lg:px-8 py-3.5 sm:py-6">
          {currentTab === 'dashboard' && (
            <DashboardView
              state={state}
              onSelectTab={setCurrentTab}
              onOpenAddTransaction={() => {
                setEditingTx(null);
                setIsTxModalOpen(true);
              }}
              onOpenTransfer={() => setIsTransferModalOpen(true)}
              onEditTransaction={(tx) => {
                setEditingTx(tx);
                setIsTxModalOpen(true);
              }}
              onDeleteTransaction={handleDeleteTransaction}
            />
          )}

          {currentTab === 'planner' && (
            <PlannerView
              state={state}
              onSelectMonth={handleSelectMonth}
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
              onSelectMonth={handleSelectMonth}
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
              onOpenAddTransaction={() => {
                setEditingTx(null);
                setIsTxModalOpen(true);
              }}
              onEditTransaction={(tx) => {
                setEditingTx(tx);
                setIsTxModalOpen(true);
              }}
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
          currentTab={currentTab}
          onSelectTab={setCurrentTab}
          onOpenAddTransaction={() => {
            setEditingTx(null);
            setIsTxModalOpen(true);
          }}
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
        onSave={handleSaveTransaction}
        categories={state.categories}
        wallets={state.wallets}
        editTransaction={editingTx}
      />

      <TransferModal
        isOpen={isTransferModalOpen}
        onClose={() => setIsTransferModalOpen(false)}
        onTransfer={handleTransfer}
        wallets={state.wallets}
      />

      <WalletModal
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
        month={state.selectedMonth || getCurrentMonthString()}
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
