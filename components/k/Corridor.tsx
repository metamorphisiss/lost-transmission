'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { audio } from '@/lib/audio';
import { findItem, useGame } from '@/lib/game';
import { useNear, useReducedMotion } from '@/lib/hooks';
import { GridScan } from './effects';

const HOLD_MS = 2200;

/** A pair of eyes in the wall. They all look the same; only one never blinks. */
function WallEyes({ x, y, scale, magic }: { x: number; y: number; scale: number; magic: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shut, setShut] = useState(false);
  const [hold, setHold] = useState(0);
  const [plucked, setPlucked] = useState(false);
  const has = useGame((s) => s.found.includes('eye'));
  const holdRef = useRef<number | null>(null);

  useEffect(() => {
    const move = (e: PointerEvent) => {
      const r = ref.current?.getBoundingClientRect();
      if (!r) return;
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      if (!magic) setShut(Math.hypot(e.clientX - cx, e.clientY - cy) < 150);
      const a = Math.atan2(e.clientY - cy, e.clientX - cx);
      ref.current?.querySelectorAll<SVGGElement>('[data-pupil]').forEach((p) => p.setAttribute('transform', `translate(${Math.cos(a) * 4} ${Math.sin(a) * 2.5})`));
    };
    addEventListener('pointermove', move);
    // the others blink on their own, out of sync
    const blink = magic ? null : setInterval(() => { setShut(true); setTimeout(() => setShut(false), 160); }, 3000 + Math.random() * 6000);
    return () => { removeEventListener('pointermove', move); if (blink) clearInterval(blink); };
  }, [magic]);

  const start = () => {
    if (!magic || holdRef.current) return;
    const t0 = performance.now();
    audio.loop('struggle', 'whispers', 0.6, 1.2);
    audio.play('heartbeat', 0.6);
    const tick = () => {
      const v = Math.min(1, (performance.now() - t0) / HOLD_MS);
      setHold(v);
      if (v >= 1) {
        holdRef.current = null;
        audio.stopLoop('struggle');
        audio.play('glitch', 0.7);
        setPlucked(true);
        setTimeout(() => findItem('eye'), 700);
        return;
      }
      holdRef.current = requestAnimationFrame(tick);
    };
    holdRef.current = requestAnimationFrame(tick);
  };
  const stop = () => {
    if (holdRef.current) cancelAnimationFrame(holdRef.current);
    holdRef.current = null;
    audio.stopLoop('struggle');
    setHold(0);
  };

  if (magic && has) return null;
  const dart = hold > 0 ? { transform: `translate(${(Math.random() - 0.5) * 10 * hold}px, ${(Math.random() - 0.5) * 6 * hold}px)` } : undefined;
  const svg = (
    <svg viewBox="0 0 90 30" className="h-full w-full" style={dart}>
      {[16, 64].map((cx) => (
        <g key={cx}>
          <path d={`M${cx - 15} 15 Q${cx} 0 ${cx + 15} 15 Q${cx} 30 ${cx - 15} 15Z`} fill="#d9cdbd" />
          <g data-pupil><circle cx={cx} cy="15" r="6" fill="#ff5c61" opacity=".85" /><circle cx={cx} cy="15" r="2.6" fill="#12090c" /></g>
        </g>
      ))}
    </svg>
  );
  return (
    <div
      ref={ref}
      className={`absolute transition-[transform,opacity] ${plucked ? 'duration-700' : 'duration-150'}`}
      style={{ left: `${x}%`, top: `${y}%`, width: 90 * scale, height: 30 * scale, opacity: plucked ? 0 : 0.55 + scale * 0.25, transform: plucked ? 'translate(0,-120px) scale(2.4)' : `scaleY(${shut ? 0.05 : 1})` }}
    >
      {magic ? (
        <button
          data-hidden-item="eye"
          onPointerDown={start}
          onPointerUp={stop}
          onPointerLeave={stop}
          onPointerCancel={stop}
          onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) start(); }}
          onKeyUp={stop}
          aria-label="A pair of eyes that never blinks. Press and hold to take it."
          className="relative h-full w-full"
        >
          {svg}
          {hold > 0 && (
            <svg className="pointer-events-none absolute left-1/2 top-1/2 h-[220%] w-[160%] -translate-x-1/2 -translate-y-1/2" viewBox="0 0 100 100" aria-hidden>
              <circle cx="50" cy="50" r="46" fill="none" stroke="#9dff7a" strokeWidth="2" strokeDasharray={`${hold * 289} 289`} transform="rotate(-90 50 50)" />
            </svg>
          )}
        </button>
      ) : (
        <div aria-hidden className="h-full w-full">{svg}</div>
      )}
    </div>
  );
}

/** Scene 4: the walls are watching. Find the pair that never blinks, and hold on to it. */
export function Corridor() {
  const [ref, near] = useNear<HTMLElement>('10% 0px');
  const reduced = useReducedMotion();
  const power = useGame((s) => s.power);
  const [magicIdx, setMagicIdx] = useState(-1);
  const [shaking, setShaking] = useState(false);
  // scattered over both walls and the ceiling, never over the words at the bottom centre
  const eyes = useMemo(() => {
    const rnd = (n: number) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
    const out: { x: number; y: number; scale: number }[] = [];
    for (let i = 0; out.length < 30 && i < 400; i++) {
      const x = 3 + rnd(i) * 88, y = 6 + rnd(i + 99) * 58;
      if (x > 24 && x < 70 && y > 40) continue;
      if (out.some((o) => Math.abs(o.x - x) < 7 && Math.abs(o.y - y) < 5)) continue;
      const edge = Math.abs(x - 47) / 47; // nearer the walls = nearer to you = bigger
      out.push({ x, y, scale: 0.45 + edge * 0.9 });
    }
    return out;
  }, []);
  useEffect(() => { setMagicIdx(8 + Math.floor(Math.random() * 14)); }, []);
  useEffect(() => {
    if (near && power) { audio.loop('corridor', 'ominous', 0.45); audio.loop('fluoro', 'fluoro', 0.12); }
    else { audio.loop('corridor', 'ominous', 0); audio.loop('fluoro', 'fluoro', 0); }
  }, [near, power]);
  // the room shakes while you hold on to it
  useEffect(() => {
    const on = () => setShaking(true), off = () => setShaking(false);
    const el = ref.current;
    // touch screens often end a press with pointercancel instead of pointerup
    el?.addEventListener('pointerdown', on); addEventListener('pointerup', off); addEventListener('pointercancel', off); addEventListener('blur', off);
    return () => { el?.removeEventListener('pointerdown', on); removeEventListener('pointerup', off); removeEventListener('pointercancel', off); removeEventListener('blur', off); };
  }, [ref]);

  return (
    <section ref={ref} id="corridor" aria-labelledby="corridor-title" className={`relative h-[150dvh] overflow-hidden ${shaking && !reduced ? 'shake' : ''}`}>
      <div aria-hidden className="absolute inset-0">
        {near && !reduced && <GridScan linesColor="#3d2c31" scanColor="#ff5c61" cells={16} lineStyle="dotted" depth={1.2} depthFade={0.85} scanDirection="forward" scanDuration={4} trail={0.6} glow={0.7} autoScan interactive enableWebcam={false} dpr={1} />}
      </div>
      <div className="absolute inset-0">{eyes.map((e, i) => <WallEyes key={i} {...e} magic={i === magicIdx} />)}</div>
      <div className="pointer-events-none relative z-10 flex h-[100dvh] flex-col items-center justify-end gap-5 px-6 pb-32 text-center">
        <p className="text-[length:calc(20px*var(--ks))] tracking-[0.2em] text-amber">IV &middot; THE CORRIDOR</p>
        <h2 id="corridor-title" className="f-display text-[clamp(30px,4.4vw,68px)] leading-tight">the walls are listening</h2>
        <p className="max-w-2xl text-[length:calc(22px*var(--ks))] leading-9 text-lettering-muted">Every eye in the wall blinks. Except one. When you find it, don&rsquo;t let go.</p>
      </div>
    </section>
  );
}
