import type { Wallet } from '../types';

export interface Provider {
  id: string;
  name: string;
  type: 'bank' | 'ewallet';
  aliases: string[];
}

function providers(type: Provider['type'], entries: string[][]): Provider[] {
  return entries.map(([id, name, ...aliases]) => ({ id, name, type, aliases }));
}

export const PROVIDERS = [
  ...providers('bank', [
    ['bca', 'BCA', 'Bank Central Asia', 'myBCA'],
    ['mandiri', 'Mandiri', 'Livin'],
    ['bri', 'BRI', 'BRImo', 'Bank Rakyat Indonesia'],
    ['bni', 'BNI', 'wondr', 'Bank Negara Indonesia'],
    ['bsi', 'BSI', 'BYOND', 'Bank Syariah Indonesia'],
    ['btn', 'BTN', 'bale', 'Bank Tabungan Negara'],
    ['cimb', 'CIMB Niaga', 'OCTO'],
    ['jago', 'Bank Jago'],
    ['seabank', 'SeaBank', 'Sea Bank'],
    ['blu', 'blu', 'BCA Digital'],
    ['jenius', 'Jenius', 'BTPN'],
    ['bankneo', 'neobank', 'Neo Commerce', 'BNC'],
    ['superbank', 'Superbank'],
    ['krom', 'Krom'],
    ['aladin', 'Bank Aladin'],
    ['danamon', 'Danamon', 'D-Bank'],
    ['dbs', 'DBS', 'digibank'],
    ['ocbc', 'OCBC', 'NISP'],
    ['permata', 'PermataBank'],
    ['mega', 'Bank Mega'],
    ['muamalat', 'Muamalat'],
    ['sinarmas', 'Sinarmas', 'SimobiPlus'],
    ['raya', 'Bank Raya'],
    ['dki', 'Bank DKI', 'JakOne'],
    ['jatim', 'Bank Jatim', 'JConnect'],
  ]),
  ...providers('ewallet', [
    ['gopay', 'GoPay', 'Go Pay'],
    ['dana', 'DANA'],
    ['ovo', 'OVO'],
    ['shopeepay', 'ShopeePay', 'Shopee Pay'],
    ['linkaja', 'LinkAja', 'Link Aja'],
    ['isaku', 'i.saku'],
    ['astrapay', 'AstraPay'],
    ['sakuku', 'Sakuku'],
    ['flip', 'Flip'],
  ]),
];

export const searchKey = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, '');

// Only infer a logo for older wallets without an explicit provider choice.
export function walletProvider(wallet: Pick<Wallet, 'providerId' | 'name' | 'type'>) {
  const choices = PROVIDERS.filter(p => p.type === wallet.type);
  if (wallet.providerId !== undefined) return choices.find(p => p.id === wallet.providerId);
  const name = searchKey(wallet.name).replace(/^bank/, '');
  return choices.find(p => [p.name, p.id, ...p.aliases].some(alias => searchKey(alias).replace(/^bank/, '') === name));
}

export const walletTypeNames: Record<Wallet['type'], string> = {
  bank: 'Rekening Bank',
  cash: 'Dompet Tunai',
  ewallet: 'Dompet Digital',
  investment: 'Investasi',
};

export function defaultWalletName(type: Wallet['type'], provider: Provider | undefined, others: Wallet[]) {
  const base = provider?.name || walletTypeNames[type];
  const names = new Set(others.map(w => w.name.trim().toLowerCase()));
  let candidate = base;
  for (let n = 2; names.has(candidate.toLowerCase()); n++) candidate = base + ' ' + n;
  return candidate;
}
