'use client';
import { useEffect } from 'react';
import { Switch } from '@/components/ui/switch';
import { sound } from '@/lib/sound';
import { setStore, useStore } from '@/lib/store';

export function SoundToggle({ showHint = false }: { showHint?: boolean }) {
  const on = useStore((s) => s.sound);
  useEffect(() => {
    const hide = () => { if (document.hidden) sound.setEnabled(false); else if (on) sound.setEnabled(true); };
    document.addEventListener('visibilitychange', hide);
    return () => document.removeEventListener('visibilitychange', hide);
  }, [on]);
  const toggle = (v: boolean) => {
    sound.setEnabled(v);
    setStore({ sound: v });
    if (v) sound.interval(false, true);
  };
  return (
    <div className="flex items-center gap-3">
      <Switch id="sound" checked={on} onCheckedChange={toggle} aria-describedby={showHint ? 'sound-hint' : undefined} />
      <label htmlFor="sound" className="label cursor-pointer text-lettering-muted">
        {on ? 'Speaker on' : 'Speaker off'}
      </label>
      {showHint && !on && (
        <span id="sound-hint" className="label hidden text-amber sm:inline">Turn the speaker on for the full transmission</span>
      )}
    </div>
  );
}
