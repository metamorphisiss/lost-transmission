'use client';
import { useEffect, useRef, useState } from 'react';
import { audio } from '@/lib/audio';
import { game, setGame, useGame, ROOMS, type Room } from '@/lib/game';
import { Eyes } from '@/components/chrome/Eyes';
import { Noise } from './effects';
import { useReducedMotion } from '@/lib/hooks';
import { Chrome } from './Chrome';
import { Smoke } from './Smoke';
import { Reticle } from './Reticle';
import { Gate } from './Gate';
import { Receiver } from './Receiver';
import { Call } from './Call';
import { Archive } from './Archive';
import { Corridor } from './Corridor';
import { Workbench } from './Workbench';

/** Scroll past the ticket and the hour starts again, slightly wrong. */
function Loop() {
  const ref = useRef<HTMLDivElement>(null);
  const [fade, setFade] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      setFade(true);
      audio.play('static', 0.5, 1, true);
      setTimeout(() => {
        setGame((s) => ({ loop: s.loop + 1 }));
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
        setTimeout(() => setFade(false), 900);
      }, 1600);
    }, { threshold: 0.95 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className="flex h-[70vh] items-end justify-center pb-20">
      <p className="text-[length:calc(20px*var(--ks))] tracking-[0.2em] text-static">THE HOUR WILL REPEAT</p>
      <div aria-hidden className={`pointer-events-none fixed inset-0 z-[75] bg-black transition-opacity duration-[1400ms] ${fade ? 'opacity-100' : 'opacity-0'}`} />
    </div>
  );
}

/** The whole 404: chrome, atmosphere, and the six scenes. */
export function Station() {
  const reduced = useReducedMotion();
  const loop = useGame((s) => s.loop);
  const [depth, setDepth] = useState(1);

  // deep-link to a room (#1975) still lands on the 404, with the room open
  useEffect(() => {
    const y = Number(location.hash.slice(1));
    if ((ROOMS as readonly number[]).includes(y)) setGame({ openRoom: y as Room });
  }, []);

  // more eyes the deeper you go; scene changes breathe static
  useEffect(() => {
    const ids = ['receiver', 'call', 'archive', 'corridor', 'workbench'];
    const counts = [1, 2, 3, 6, 4];
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      setDepth(counts[ids.indexOf(e.target.id)]);
      if (game().power) audio.play('glitch', 0.25);
    }), { threshold: 0.3 });
    ids.forEach((id) => { const el = document.getElementById(id); if (el) io.observe(el); });
    return () => io.disconnect();
  }, []);

  // the secret for the curious
  useEffect(() => {
    let buf = '';
    const key = (e: KeyboardEvent) => {
      buf = (buf + e.key).slice(-4);
      if (buf === '1717' && !game().secret) { setGame({ secret: true, notes: true }); audio.play('musicbox', 0.6); }
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, []);

  return (
    <>
      <Smoke />
      {!reduced && <Noise opacity={0.06} fps={16} scanlines={0.12} flicker={0.04} fixed zIndex={1} blendMode="screen" />}
      <Reticle />
      <Eyes count={Math.min(7, depth + loop)} />
      <Chrome />
      <main id="main" className="relative z-[2]">
        <Gate />
        <Receiver />
        <Call />
        <Archive />
        <Corridor />
        <Workbench />
        <Loop />
      </main>
    </>
  );
}
