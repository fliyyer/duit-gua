import { WalletLabel } from '../components/FinanceIcon';
import { TransactionRow } from '../components/TransactionRow';
import React, { useState, useMemo } from 'react';
import { AppState, Transaction } from '../types';
import { formatMonthIndo, formatDateIndo, formatRupiah, getCurrentMonthString } from '../utils/currency';
import { Icon } from '../components/Icon';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';


interface TransactionsViewProps {
  state: AppState;
  onOpenAddTransaction: () => void;
  onEditTransaction: (tx: Transaction) => void;
  onDeleteTransaction: (id: string) => void;
}

export const TransactionsView: React.FC<TransactionsViewProps> = ({
  state,
  onOpenAddTransaction,
  onEditTransaction,
  onDeleteTransaction,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [selectedWalletId, setSelectedWalletId] = useState<string>('all');
  const [selectedMonth, setSelectedMonth] = useState<string>(state.selectedMonth);
  const months = Array.from(new Set([getCurrentMonthString(), state.selectedMonth, ...state.transactions.map(t => t.date.slice(0, 7))])).sort().reverse();

  const filteredTransactions = useMemo(() => {
    return state.transactions.filter((tx) => {
      if (selectedMonth !== 'all' && !tx.date.startsWith(selectedMonth)) {
        return false;
      }

      if (selectedType !== 'all' && tx.type !== selectedType) {
        return false;
      }

      if (selectedWalletId !== 'all') {
        const matchSource = tx.walletId === selectedWalletId;
        const matchDest = tx.toWalletId === selectedWalletId;
        if (!matchSource && !matchDest) return false;
      }

      if (searchTerm.trim()) {
        const query = searchTerm.toLowerCase();
        const noteMatch = tx.note?.toLowerCase().includes(query);
        const category = state.categories.find((c) => c.id === tx.categoryId);
        const catMatch = category?.name.toLowerCase().includes(query);
        const wallet = state.wallets.find((w) => w.id === tx.walletId);
        const walletMatch = wallet?.name.toLowerCase().includes(query);
        if (!noteMatch && !catMatch && !walletMatch) return false;
      }

      return true;
    });
  }, [state.transactions, state.categories, state.wallets, selectedMonth, selectedType, selectedWalletId, searchTerm]);

  const sortedTransactions = useMemo(() => {
    return [...filteredTransactions].sort((a, b) => {
      if (a.date !== b.date) {
        return b.date.localeCompare(a.date);
      }
      return b.createdAt - a.createdAt;
    });
  }, [filteredTransactions]);

  const summaryIncome = filteredTransactions
    .filter((t) => t.type === 'income')
    .reduce((s, t) => s + t.amount, 0);

  const summaryExpense = filteredTransactions
    .filter((t) => t.type === 'expense')
    .reduce((s, t) => s + t.amount, 0);

  const groupedByDate = useMemo(() => {
    const map = new Map<string, Transaction[]>();
    sortedTransactions.forEach((tx) => {
      const currentList = map.get(tx.date) || [];
      currentList.push(tx);
      map.set(tx.date, currentList);
    });
    return Array.from(map.entries());
  }, [sortedTransactions]);

  const handleResetFilters = () => {
    setSearchTerm('');
    setSelectedType('all');
    setSelectedWalletId('all');
    setSelectedMonth('all');
  };

  return (
    <div className="flex flex-col gap-4 pb-28">
      {/* Search Bar & Add Button */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1 min-w-0">
          <Icon
            name="search"
            className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Cari transaksi"
            className="pl-10 pr-9 h-10 rounded-lg text-xs"
          />
          {searchTerm && (
            <button
              aria-label="Hapus pencarian" onClick={() => setSearchTerm('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <Icon name="x" className="w-4 h-4" />
            </button>
          )}
        </div>

        <Button
          onClick={onOpenAddTransaction}
          className="h-10 px-3.5 rounded-lg text-xs font-semibold gap-1.5 flex-shrink-0"
        >
          <Icon name="plus" className="w-4 h-4" />
          <span>Catat</span>
        </Button>
      </div>

      {/* Filter Chips Card */}
      <Card className="p-3 flex flex-col gap-2">
        {/* Tipe Transaksi */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-xs">
          {[
            { id: 'all', label: 'Semua Tipe' },
            { id: 'expense', label: 'Pengeluaran' },
            { id: 'income', label: 'Pemasukan' },
            { id: 'transfer', label: 'Transfer' },
          ].map((type) => (
            <button
              key={type.id}
              onClick={() => setSelectedType(type.id)}
              className={`px-1 min-h-11 rounded-lg text-xs font-bold border-2 transition-all ${
                selectedType === type.id
                  ? 'bg-primary text-primary-foreground border-border shadow-brutal-xs'
                  : 'bg-card border-border/50 text-muted-foreground hover:text-foreground hover:border-border'
              }`}
            >
              {type.label}
            </button>
          ))}
        </div>

        {/* Dompet & Bulan Selector */}
        <div className="grid grid-cols-2 gap-2 pt-2 border-t-2 border-border">
          <Select value={selectedWalletId} onValueChange={setSelectedWalletId}>
            <SelectTrigger className="h-9 text-xs bg-muted/60 border-input/40">
              <SelectValue placeholder="Dompet" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all" className="text-xs">Dompet</SelectItem>
              {state.wallets.map((w) => (
                <SelectItem key={w.id} value={w.id} className="text-xs">
                  <WalletLabel wallet={w} balance={false} />
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={selectedMonth} onValueChange={setSelectedMonth}>
            <SelectTrigger className="h-9 text-xs bg-muted/60 border-input/40">
              <SelectValue placeholder="Kapan saja" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all" className="text-xs">Kapan saja</SelectItem>
              {months.map(month => <SelectItem key={month} value={month} className="text-xs">
                {month === getCurrentMonthString() ? 'Bulan ini' : formatMonthIndo(month)}
              </SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </Card>

      {/* Ringkasan Hasil Filter */}
      <div className="flex flex-wrap gap-2 items-center justify-between text-xs px-1">
        <span className="text-muted-foreground font-medium">
          Ditemukan <strong className="text-foreground">{filteredTransactions.length}</strong> transaksi
        </span>
        <div className="flex items-center gap-3 font-semibold tabular-nums">
          {summaryIncome > 0 && (
            <span className="text-emerald-600 dark:text-emerald-400">
              +{formatRupiah(summaryIncome)}
            </span>
          )}
          {summaryExpense > 0 && (
            <span className="text-rose-600 dark:text-rose-400">
              -{formatRupiah(summaryExpense)}
            </span>
          )}
        </div>
      </div>

      {/* Daftar Transaksi (Grouped By Date) */}
      {groupedByDate.length === 0 ? (
        <Card className="p-8 text-center flex flex-col items-center justify-center">
          <div className="w-11 h-11 rounded-lg bg-muted text-muted-foreground flex items-center justify-center mb-2">
            <Icon name="search" className="w-5 h-5" />
          </div>
          <p className="text-sm font-bold text-foreground">
            {state.transactions.length ? 'Transaksi tidak ditemukan' : 'Belum ada transaksi'}
          </p>
          <p className="text-xs text-muted-foreground mt-1 max-w-[220px]">
            {state.transactions.length ? 'Coba ubah filter atau kata kunci.' : 'Mulai dengan mencatat uang masuk atau keluar.'}
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={state.transactions.length ? handleResetFilters : onOpenAddTransaction}
            className="mt-4 rounded-lg text-xs font-semibold"
          >
            {state.transactions.length ? 'Reset filter' : 'Catat transaksi'}
          </Button>
        </Card>
      ) : (
        <div className="flex flex-col gap-3">
          {groupedByDate.map(([date, txList]) => {
            const dayExpense = txList
              .filter((t) => t.type === 'expense')
              .reduce((s, t) => s + t.amount, 0);

            return (
              <Card key={date} className="p-4">
                {/* Date Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-2 border-b text-xs">
                  <span className="font-bold text-foreground">
                    {formatDateIndo(date)}
                  </span>
                  {dayExpense > 0 && (
                    <span className="text-muted-foreground tabular-nums">
                      Keluar: {formatRupiah(dayExpense)}
                    </span>
                  )}
                </div>

                {/* List Items */}
                <div className="divide-y">
                  {txList.map(tx => (
                    <TransactionRow key={tx.id} tx={tx} state={state}
                      onEdit={onEditTransaction} onDelete={onDeleteTransaction} />
                  ))}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
