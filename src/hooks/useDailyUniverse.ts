import { useEffect, useState } from 'react';

const stones = ['power', 'space', 'reality', 'time', 'soul', 'mind'];

function todaysStone() {
  const now = new Date();
  // Count calendar days independently of daylight saving and the selected report month.
  const day = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000;
  return stones[day % stones.length];
}

export function useDailyUniverse() {
  const [stone, setStone] = useState(todaysStone);

  useEffect(() => {
    let timer: number;
    function refresh() {
      window.clearTimeout(timer);
      setStone(todaysStone());
      const midnight = new Date();
      midnight.setHours(24, 0, 0, 0);
      timer = window.setTimeout(refresh, Math.max(1, midnight.getTime() - Date.now()));
    }
    refresh();
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);

  return stone;
}
