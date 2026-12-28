import type { Wallet } from '../types';
import { walletProvider } from '../data/providers';
import { formatRupiah } from '../utils/currency';

const categoryArt: Record<string, string> = {
  'cat-food': 'pot-of-food', 'cat-transport': 'automobile', 'cat-shopping': 'shopping-bags',
  'cat-bills': 'receipt', 'cat-fun': 'clapper-board', 'cat-health': 'pill',
  'cat-other-exp': 'package', 'cat-salary': 'briefcase', 'cat-freelance': 'laptop',
  'cat-investment': 'chart-increasing', 'cat-other-inc': 'money-bag',
};

export function Art({ name, size = 30 }: { name: string; size?: number }) {
  return <img src={'/icons/fluent/' + name + '.webp'} width={size} height={size} className="shrink-0" alt="" />;
}

export function CategoryIcon({ id, size }: { id?: string; size?: number }) {
  return <Art name={id && Object.prototype.hasOwnProperty.call(categoryArt, id) ? categoryArt[id] : 'receipt'} size={size} />;
}

export function WalletIcon({ wallet, size = 38 }: {
  wallet: Pick<Wallet, 'name' | 'type' | 'providerId' | 'color'>;
  size?: number;
}) {
  const provider = walletProvider(wallet);
  if (provider) return <img className="provider-logo" src={'/icons/providers/' + provider.id + '.webp'}
    alt={provider.name} width={size} height={size} />;
  const art = { bank: 'bank', ewallet: 'credit-card', investment: 'chart-increasing', cash: 'dollar-banknote' };
  return <span className="wallet-symbol" style={{ width: size, height: size, backgroundColor: wallet.color + '18' }}>
    <Art name={art[wallet.type] || 'credit-card'} size={Math.round(size * .78)} />
  </span>;
}

export function WalletLabel({ wallet, balance = true }: { wallet: Wallet; balance?: boolean }) {
  const provider = walletProvider(wallet);
  const name = provider && !wallet.name.toLowerCase().includes(provider.name.toLowerCase())
    ? provider.name + ' · ' + wallet.name : wallet.name;
  return <span className="wallet-label">
    <WalletIcon wallet={wallet} size={30} />
    <span className="min-w-0 text-left">
      <span className="block truncate font-semibold">{name}</span>
      {balance && <span className="block text-[11px] text-muted-foreground tabular-nums">Saldo {formatRupiah(wallet.balance)}</span>}
    </span>
  </span>;
}
