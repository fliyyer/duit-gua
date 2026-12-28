import type { Wallet } from '../types';

export const heroes = [
  { id: '002irm', name: 'Iron Man', color: '#751714', focus: '49%' },
  { id: '003cap', name: 'Captain America', color: '#0c3c75', focus: '43%' },
  { id: '004tho', name: 'Thor', color: '#42355d', focus: '36%' },
  { id: '005smp', name: 'Spider-Man', color: '#92192e', focus: '32%' },
  { id: '006hbb', name: 'Hulk', color: '#11573e', focus: '32%' },
  { id: '008cmv', name: 'Captain Marvel', color: '#862834', focus: '36%' },
  { id: '009drs', name: 'Doctor Strange', color: '#253d65', focus: '42%' },
  { id: '011blw', name: 'Black Widow', color: '#622237', focus: '38%' },
];

export function walletHero(wallet: Wallet) {
  const saved = heroes.find(hero => hero.id === wallet.heroId);
  if (saved) return saved;
  // Stable artwork for existing wallets, without writing to Firestore on read.
  let seed = 0;
  for (const char of wallet.id) seed = (Math.imul(seed, 31) + char.charCodeAt(0)) >>> 0;
  return heroes[seed % heroes.length];
}

export function randomHero(wallets: Wallet[], current?: string) {
  const used = new Set(wallets.map(wallet => walletHero(wallet).id));
  const options = heroes.filter(hero => hero.id !== current);
  const unused = options.filter(hero => !used.has(hero.id));
  const pool = unused.length ? unused : options;
  return pool[Math.floor(Math.random() * pool.length)];
}
