import { AppState } from '../types';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_WALLETS,
} from '../data/defaultData';
import { getCurrentMonthString } from './currency';

export function exportDataAsJSON(state: AppState): void {
  const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(state, null, 2));
  const downloadAnchor = document.createElement('a');
  const dateStr = new Date().toISOString().slice(0, 10);
  downloadAnchor.setAttribute('href', dataStr);
  downloadAnchor.setAttribute('download', `finity-cadangan-${dateStr}.json`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
}

export function importDataFromJSON(jsonText: string): AppState | null {
  try {
    const parsed = JSON.parse(jsonText);
    if (!parsed || typeof parsed !== 'object') return null;

    if (!Array.isArray(parsed.wallets) || !Array.isArray(parsed.transactions)) {
      return null;
    }

    const currentMonth = getCurrentMonthString();
    const state: AppState = {
      wallets: parsed.wallets,
      categories: Array.isArray(parsed.categories) ? parsed.categories : DEFAULT_CATEGORIES,
      transactions: parsed.transactions,
      budgets: Array.isArray(parsed.budgets) ? parsed.budgets : [],
      plans: Array.isArray(parsed.plans) ? parsed.plans : [],
      dailyExpenses: Array.isArray(parsed.dailyExpenses) ? parsed.dailyExpenses : [],
      jajanItems: Array.isArray(parsed.jajanItems) ? parsed.jajanItems : [],
      selectedMonth: parsed.selectedMonth || currentMonth,
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
    };

    return state;
  } catch (err) {
    console.error('Gagal import data:', err);
    return null;
  }
}

export function clearAllData(): AppState {
  const currentMonth = getCurrentMonthString();
  const blankState: AppState = {
    wallets: DEFAULT_WALLETS,
    categories: DEFAULT_CATEGORIES,
    transactions: [],
    budgets: [],
    plans: [],
    dailyExpenses: [],
    jajanItems: [],
    selectedMonth: currentMonth,
    theme: 'light',
  };
  return blankState;
}
