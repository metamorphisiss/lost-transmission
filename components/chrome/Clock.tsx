'use client';
import { useEffect, useState } from 'react';
import { sound } from '@/lib/sound';

/** Counts up toward 17:17 and snaps back to 16:17 when it gets there. */
export function Clock() {
  const [t, setT] = useState<number | null>(null);
  useEffect(() => {
    // start 18 minutes before the sign-off, wherever the real clock is
    let s = 16 * 3600 + 59 * 60;
    setT(s);
    const id = setInterval(() => {
      s += 1;
      if (s >= 17 * 3600 + 17 * 60) { s = 16 * 3600 + 17 * 60; sound.glitch(); }
      setT(s);
    }, 1000);
    return () => clearInterval(id);
  }, []);
  if (t === null) return <span className="readout text-[12px] text-amber">--:--:--</span>;
  const p = (n: number) => String(n).padStart(2, '0');
  return (
    <span className="readout text-[12px] text-amber" aria-label="Station clock, counting toward the 17:17 sign-off">
      {p(Math.floor(t / 3600))}:{p(Math.floor(t / 60) % 60)}:{p(t % 60)} <span className="text-lettering-muted">/ 17:17</span>
    </span>
  );
}
