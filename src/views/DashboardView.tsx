import { WalletStack } from '../components/WalletStack';
import { Art } from '../components/FinanceIcon';
import { MonthPicker } from '../components/MonthPicker';
import { TransactionRow } from '../components/TransactionRow';
import React from 'react';
import { AppState, TabType, Transaction } from '../types';
import { formatRupiah, getCurrentMonthString, formatMonthIndo } from '../utils/currency';
import { Icon } from '../components/Icon';
import { CategoryExpenseChart } from '../components/Charts';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { ArrowDownLeft, ArrowUpRight, Plus } from 'lucide-react';
import { Progress } from '../components/ui/progress';

interface DashboardViewProps {
  state: AppState;
  onMoveWallet: (id: string, targetId: string) => void;
  onSelectMonth: (month: string) => void;
  onSelectTab: (tab: TabType) => void;
  onOpenAddTransaction: (type?: 'income' | 'expense') => void;
  onOpenTransfer: () => void;
  onEditTransaction: (tx: Transaction) => void;
  onDeleteTransaction: (id: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  state, onMoveWallet, onSelectMonth,
  onSelectTab,
  onOpenAddTransaction,
  onOpenTransfer,
  onEditTransaction,
  onDeleteTransaction,
}) => {
  const currentMonth = state.selectedMonth || getCurrentMonthString();

  const monthTransactions = state.transactions.filter((t) =>
    t.date.startsWith(currentMonth)
  );

  const totalIncome = monthTransactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpense = monthTransactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const netCashflow = totalIncome - totalExpense;

  const totalBalance = state.wallets.reduce((sum, w) => sum + w.balance, 0);

  const recentTransactions = [...monthTransactions]
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 5);

  const budgetsWithSpending = state.budgets.filter(b => b.month === currentMonth).map((b) => {
    const spent = monthTransactions
      .filter((t) => t.type === 'expense' && t.categoryId === b.categoryId)
      .reduce((sum, t) => sum + t.amount, 0);
    const category = state.categories.find((c) => c.id === b.categoryId);
    const percent = Math.min(100, (spent / b.monthlyLimit) * 100);
    return {
      ...b,
      categoryName: category ? category.name : 'Kategori Pengeluaran',
      categoryColor: category ? category.color : '#059669',
      spent,
      percent,
      isOver: spent > b.monthlyLimit,
    };
  });

  const [hidden, setHidden] = React.useState(false);
  const amount = (value: number) => hidden ? '••••••' : formatRupiah(value);
  const daily = state.dailyExpenses.filter(d => d.month === currentMonth);
  const snacks = state.jajanItems.filter(j => j.month === currentMonth);
  const shortcuts = [
    { label: 'Transfer', icon: 'money-with-wings', action: onOpenTransfer },
    { label: 'Harian', icon: 'hot-beverage', action: () => onSelectTab('trackers') },
    { label: 'Rencana', icon: 'clipboard', action: () => onSelectTab('planner') },
    { label: 'Anggaran', icon: 'bullseye', action: () => onSelectTab('budgets') },
  ];

  return (
    <div className="overview">
      <div className="overview-heading">
        <h1 className="page-title">Ringkasan</h1>
        <MonthPicker month={currentMonth} onChange={onSelectMonth} />
      </div>
      <div className="summary-grid">
        <section className="balance">
          <div className="balance-main">
            <div className="flex gap-1 items-center text-sm font-medium">Total saldo
              <button aria-label={hidden ? 'Tampilkan saldo' : 'Sembunyikan saldo'} onClick={() => setHidden(!hidden)}>
                <Icon name={hidden ? 'eye-off' : 'eye'} className="size-[18px]" />
              </button>
            </div>
            <p className="balance-value">{amount(totalBalance)}</p>
            <button className="flex gap-1 items-center text-xs font-semibold" onClick={() => onSelectTab('wallets')}>
              {state.wallets.length} dompet <Icon name="chevron-right" className="size-4" />
            </button>
          </div>
          <div className="flow">
            <button aria-label="Tambah pemasukan" onClick={() => onOpenAddTransaction('income')}><span><ArrowDownLeft />Pemasukan <Plus /></span><strong>{amount(totalIncome)}</strong></button>
            <button aria-label="Tambah pengeluaran" onClick={() => onOpenAddTransaction('expense')}><span><ArrowUpRight />Pengeluaran <Plus /></span><strong>{amount(totalExpense)}</strong></button>
          </div>
        </section>
        <div className="quick-area">
          <h2 className="hidden md:block font-bold">Akses cepat</h2>
          <div className="shortcuts">
            {shortcuts.map(({ label, icon, action }) => <button key={label} onClick={action}>
              <span><Art name={icon} size={33} /></span>{label}
            </button>)}
          </div>
          <Button onClick={() => onOpenAddTransaction()} className="hidden md:flex w-full gap-2"><Plus size={18} />Catat transaksi</Button>
        </div>
      </div>
      <div className="overview-detail">
        <section className="overview-wallets min-w-0">
          <div className="flex items-center justify-between mb-2">
            <h2 className="font-bold tracking-tight">Dompet saya</h2>
            <button onClick={() => onSelectTab('wallets')} className="text-xs text-primary font-bold">Kelola</button>
          </div>
          <WalletStack onMoveWallet={onMoveWallet} state={state} hidden={hidden} />
        </section>
        <div className="overview-ledger space-y-5 min-w-0">
          <Card>
            <CardHeader className="flex-row items-center justify-between gap-2 space-y-0 py-3">
              <CardTitle>Transaksi terbaru</CardTitle>
              <button onClick={() => onSelectTab('transactions')} className="text-xs font-bold text-primary">Lihat semua</button>
            </CardHeader>
            <CardContent>
              {recentTransactions.length === 0 ? (
                <div className="empty-ledger">
                  <Art name="receipt" size={45} />
                  <strong>Belum ada transaksi bulan ini</strong>
                  <p>Catat uang masuk atau keluar di sini.</p>
                  <Button onClick={() => onOpenAddTransaction()} className="gap-2 mt-2"><Plus size={17}/>Catat transaksi</Button>
                </div>
              ) : (
                <div className="divide-y">
                  {recentTransactions.map(tx => (
                    <TransactionRow key={tx.id} tx={tx} state={state} hidden={hidden}
                      onEdit={onEditTransaction} onDelete={onDeleteTransaction} />
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
          {totalExpense > 0 && !hidden && <CategoryExpenseChart transactions={monthTransactions} categories={state.categories} />}
        </div>
        <div className="space-y-5 min-w-0">
          <Card className="p-5 space-y-3">
            <CardTitle>Arus kas</CardTitle>
            <CardDescription>{formatMonthIndo(currentMonth)}</CardDescription>
            <p className="text-2xl font-bold tabular-nums">{amount(netCashflow)}</p>
            {totalIncome > 0 && <><Progress value={Math.min(100, totalExpense / totalIncome * 100)} />
              <p className="text-xs text-muted-foreground">{Math.round(totalExpense / totalIncome * 100)}% pemasukan terpakai</p></>}
          </Card>
          <Card className="p-5">
            <CardTitle>Catatan harian</CardTitle>
            <CardDescription className="mt-1">{formatMonthIndo(currentMonth)}</CardDescription>
            <button onClick={() => onSelectTab('trackers')} className="w-full space-y-3 text-xs mt-4">
              <span className="flex justify-between gap-2">Belanja ({daily.length})<strong>{amount(daily.reduce((sum, d) => sum + d.total, 0))}</strong></span>
              <span className="flex justify-between gap-2">Jajan ({snacks.length})<strong>{amount(snacks.reduce((sum, j) => sum + j.amount, 0))}</strong></span>
            </button>
          </Card>
          {/* Pantauan Anggaran Bulan Ini */}
          {budgetsWithSpending.length > 0 && (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <div>
                  <CardTitle>Pantauan Anggaran</CardTitle>
                  <CardDescription>Batas pengeluaran per kategori</CardDescription>
                </div>
                <button
                  onClick={() => onSelectTab('budgets')}
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  Kelola
                </button>
              </CardHeader>

              <CardContent className="flex flex-col gap-3">
                {budgetsWithSpending.slice(0, 4).map((item) => (
                  <div key={item.id} className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-foreground">
                        {item.categoryName}
                      </span>
                      <span
                        className={`font-semibold tabular-nums ${
                          item.isOver
                            ? 'text-rose-600 dark:text-rose-400 font-bold'
                            : 'text-muted-foreground'
                        }`}
                      >
                        {amount(item.spent)} / {amount(item.monthlyLimit)}
                      </span>
                    </div>
                    <Progress
                      value={item.percent}
                      className="h-2"
                      indicatorClassName={
                        item.isOver
                          ? 'bg-rose-500'
                          : item.percent > 80
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                      }
                    />
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

        </div>
      </div>
    </div>
  );
};
