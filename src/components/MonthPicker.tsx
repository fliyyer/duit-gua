import { formatMonthIndo, getCurrentMonthString, getNextMonth, getPrevMonth } from '../utils/currency';
import { Icon } from './Icon';

export function MonthPicker({ month, onChange }: { month: string; onChange: (month: string) => void }) {
  return (
    <div className="period">
      <button aria-label="Bulan sebelumnya" onClick={() => onChange(getPrevMonth(month))}><Icon name="chevron-left" /></button>
      <button title="Kembali ke bulan ini" onClick={() => onChange(getCurrentMonthString())}>{formatMonthIndo(month)}</button>
      <button aria-label="Bulan berikutnya" onClick={() => onChange(getNextMonth(month))}><Icon name="chevron-right" /></button>
    </div>
  );
}
