import { Icon } from './Icon';
import type { AuthUser } from '../context/AuthContext';

interface NavbarProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenSettings: () => void;
  user?: AuthUser | null;
}

export function Navbar({ theme, onToggleTheme, onOpenSettings, user }: NavbarProps) {
  const name = user?.displayName || user?.email?.split('@')[0] || 'Profil';
  return (
    <header className="mobile-header lg:hidden">
      <div className="flex items-center gap-2 text-xl tracking-tight font-extrabold">
        <img className="brand-icon" src="/finity.svg" alt="" />Finity
      </div>
      <div className="flex items-center gap-1">
        <button aria-label={theme === 'dark' ? 'Tema terang' : 'Tema gelap'} onClick={onToggleTheme}>
          <Icon name={theme === 'dark' ? 'sun' : 'moon'} className="size-5" />
        </button>
        <button onClick={onOpenSettings} aria-label={'Pengaturan akun ' + name}>
          <span className="grid place-items-center size-9 rounded-full bg-primary/10 text-primary font-bold">{name.charAt(0).toUpperCase()}</span>
        </button>
      </div>
    </header>
  );
}
