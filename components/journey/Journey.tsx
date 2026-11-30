'use client';
import { useEffect, useState } from 'react';
import { Eyes } from '@/components/chrome/Eyes';
import { BlurIn } from '@/components/chrome/BlurIn';
import { usePath, useReducedMotion } from '@/lib/hooks';
import { sound } from '@/lib/sound';
import { YEARS, setStore, useStore } from '@/lib/store';
import { Receiver } from './Receiver';
import { Call } from './Call';
import { Corridor } from './Corridor';
import { Exit, Loop } from './Exit';
import { Noise, ParticleText } from './effects';

/** The broken path, read back in recording ink. */
export function BrokenPath() {
  const path = usePath();
  return (
    <p className="readout min-h-[1.6em] break-all text-[clamp(16px,2.4vw,22px)] text-ink">
      {path ? <BlurIn text={path} /> : <span className="text-lettering-muted">this address</span>}
    </p>
  );
}

/** The log line on the Gate; its year changes every loop. */
export function LogLine() {
  const loop = useStore((s) => s.loop);
  return <span>Transmission log &middot; 30.11.{YEARS[loop % YEARS.length]} &middot; 16:59</span>;
}

/** Dim drifting particles behind the Gate, like smoke in an empty room. */
export function GateBackground() {
  const reduced = useReducedMotion();
  if (reduced) return null;
  return (
    <div aria-hidden className="drift absolute inset-0 opacity-40">
      <ParticleText text="17:17" color="#3d2c31" highlightColor="#ff5c61" fontFamily="JetBrains Mono, monospace" fontWeight={400} fontSize="38vw" particleSize={1.4} density={0.5} intro="rain" idleDrift={1.2} pointerRepel={1.4} repelRadius={140} />
    </div>
  );
}

/** Everything after the Gate, plus the effects that run across the whole page. */
export function Journey() {
  const reduced = useReducedMotion();
  const loop = useStore((s) => s.loop);
  const [depth, setDepth] = useState(1);

  // more eyes the deeper the visitor goes
  useEffect(() => {
    const ids = ['receiver', 'call', 'corridor', 'exit'];
    const counts = [1, 2, 4, 7];
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => {
        if (!e.isIntersecting) return;
        const i = ids.indexOf(e.target.id);
        setDepth(counts[i]);
        setStore({ scene: e.target.id });
        sound.glitch();
      });
    }, { threshold: 0.35 });
    ids.forEach((id) => { const el = document.getElementById(id); if (el) io.observe(el); });
    return () => io.disconnect();
  }, []);

  // the secret for the curious: type 1717 anywhere
  useEffect(() => {
    let buf = '';
    const key = (e: KeyboardEvent) => {
      buf = (buf + e.key).slice(-4);
      if (buf === '1717') { setStore({ secret: true }); sound.interval(true); }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);

  return (
    <>
      {!reduced && <Noise opacity={0.07} fps={18} scanlines={0.15} flicker={0.05} fixed zIndex={5} blendMode="screen" />}
      <Eyes count={Math.min(7, depth + loop)} />
      <Receiver />
      <Call />
      <Corridor />
      <Exit />
      <Loop />
    </>
  );
}
