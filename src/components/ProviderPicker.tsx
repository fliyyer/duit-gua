import { useState } from 'react';
import { ChevronRight, Search } from 'lucide-react';
import { PROVIDERS, searchKey, type Provider } from '../data/providers';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from './ui/dialog';
import { Input } from './ui/input';
import { Art } from './FinanceIcon';

interface Props {
  type: Provider['type'];
  selected?: Provider;
  onChoose: (provider?: Provider) => void;
}

export function ProviderPicker({ type, selected, onChoose }: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const label = type === 'bank' ? 'bank' : 'dompet digital';
  const matches = PROVIDERS.filter(p => p.type === type &&
    [p.name, p.id, ...p.aliases].some(value => searchKey(value).includes(searchKey(query))));
  function choose(provider?: Provider) {
    onChoose(provider);
    setOpen(false);
  }
  return (
    <Dialog open={open} onOpenChange={value => { setQuery(''); setOpen(value); }}>
      <DialogTrigger asChild>
        <button type="button" className="provider-trigger">
          {selected ? <img className="provider-logo" src={'/icons/providers/' + selected.id + '.webp'} alt="" width="38" height="38" />
            : <Art name={type === 'bank' ? 'bank' : 'credit-card'} />}
          <span className="flex-1 text-left">{selected?.name || 'Pilih ' + label}</span>
          <ChevronRight size={18} />
        </button>
      </DialogTrigger>
      <DialogContent className="provider-picker" onOpenAutoFocus={event => {
          if (window.matchMedia('(pointer: coarse)').matches) event.preventDefault();
        }}>
        <DialogTitle>Pilih {label}</DialogTitle>
        <div className="relative">
          <Search className="absolute left-3 top-3 text-muted-foreground" size={19} />
          <Input type="search" className="pl-10" aria-label={'Cari ' + label} placeholder={'Cari ' + label} value={query} onChange={e => setQuery(e.target.value)} />
        </div>
        <div className="provider-options">
          {matches.map(provider => (
            <button type="button" key={provider.id} aria-pressed={selected?.id === provider.id} onClick={() => choose(provider)}>
              <img className="provider-logo" width="40" height="40" src={'/icons/providers/' + provider.id + '.webp'} alt="" />
              {provider.name}
            </button>
          ))}
        </div>
        {!matches.length && <p role="status" className="text-sm">Tidak ditemukan. Kamu bisa memakai nama sendiri.</p>}
        <button type="button" className="text-primary font-bold text-sm min-h-11" onClick={() => choose()}>Gunakan ikon umum</button>
      </DialogContent>
    </Dialog>
  );
}
