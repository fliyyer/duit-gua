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

export { importDataFromJSON } from './backup';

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
