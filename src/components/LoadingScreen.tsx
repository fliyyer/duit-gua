import { useEffect, useState } from 'react';

interface LoadingScreenProps {
  message?: string;
  error?: string;
  retry?: () => void;
  logout?: () => void;
}

export function LoadingScreen({ message = 'Memuat Finity…', error, retry, logout }: LoadingScreenProps) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (error) return;
    const timer = window.setTimeout(() => setSlow(true), 8000);
    return () => window.clearTimeout(timer);
  }, [error]);

  return (
    <main className="launch">
      <div className="launch-mark"><img src="/finity.svg" alt="" /></div>
      <h1>Finity</h1>
      {!error && <div className="launch-bar" role="progressbar" aria-label={message} />}
      <p role={error ? 'alert' : 'status'}>{error || message}</p>
      {(error || slow) && (
        <div className="launch-actions">
          <button onClick={retry ?? (() => window.location.reload())}>Coba lagi</button>
          {logout && <button onClick={logout}>Keluar</button>}
        </div>
      )}
    </main>
  );
}
