import { useEffect, useRef, useState } from 'react';
import { firebase } from '../lib/firebase';
import { commitAccount, subscribeAccount, type Account } from '../services/firebaseSync';
import type { AppState } from '../types';

export function useAccount(uid: string) {
  const [account, setAccount] = useState<Account | null>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);

  useEffect(() => {
    if (!firebase) return;
    let active = true;
    setAccount(null);
    setError('');
    const reconnect = () => setAttempt(value => value + 1);
    const disconnect = () => {
      setAccount(null);
      setError('Koneksi terputus. Periksa koneksi internet.');
    };
    window.addEventListener('online', reconnect);
    window.addEventListener('offline', disconnect);
    if (!navigator.onLine) disconnect();
    const unsubscribe = subscribeAccount(firebase.db, uid, value => {
      if (active) setAccount(navigator.onLine ? value : null);
    }, err => {
      if (!active) return;
      console.error(err);
      setAccount(null);
      if (navigator.onLine) setError('Data akun gagal dimuat. Periksa koneksi dan akses akun.');
    });
    return () => {
      active = false;
      unsubscribe();
      window.removeEventListener('online', reconnect);
      window.removeEventListener('offline', disconnect);
    };
  }, [uid, attempt]);

  async function save(next: AppState) {
    if (!firebase || !navigator.onLine || !account || busy.current || firebase.auth.currentUser?.uid !== uid) {
      throw new Error('Belum tersambung atau masih menyimpan. Coba lagi.');
    }
    busy.current = true;
    setSaving(true);
    try {
      await commitAccount(firebase.db, uid, account, next);
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  return { account, error, saving, save, retry: () => setAttempt(value => value + 1) };
}
