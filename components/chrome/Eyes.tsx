'use client';
import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '@/lib/hooks';

type Pair = { id: number; x: number; y: number; open: boolean; scale: number };

const rand = (a: number, b: number) => a + Math.random() * (b - a);

/** A spot near an edge or corner of the screen, never in the middle where people read. */
function edgeSpot(): { x: number; y: number } {
  const w = window.innerWidth, h = window.innerHeight;
  const side = Math.floor(Math.random() * 4);
  if (side === 0) return { x: rand(24, w * 0.08), y: rand(80, h - 120) };
  if (side === 1) return { x: rand(w * 0.92 - 60, w - 90), y: rand(80, h - 120) };
  if (side === 2) return { x: rand(40, w - 120), y: rand(70, h * 0.18) };
  return { x: rand(40, w - 120), y: rand(h * 0.8, h - 90) };
}

/**
 * Eyes that watch the cursor from the edges of the screen and vanish when you
 * come close. More of them open the deeper the visitor goes.
 */
export function Eyes({ count }: { count: number }) {
  const reduced = useReducedMotion();
  const [pairs, setPairs] = useState<Pair[]>([]);
  const pupils = useRef<Map<number, SVGGElement>>(new Map());
  const pairsRef = useRef<Pair[]>([]);
  pairsRef.current = pairs;

  // keep the number of pairs in step with how deep the visitor is
  useEffect(() => {
    setPairs((cur) => {
      if (cur.length >= count) return cur.slice(0, count);
      const add: Pair[] = [];
      for (let i = cur.length; i < count; i++) add.push({ id: Date.now() + i, ...edgeSpot(), open: false, scale: rand(0.7, 1.15) });
      return [...cur, ...add];
    });
  }, [count]);

  // open new pairs after a delay
  useEffect(() => {
    const closed = pairs.filter((p) => !p.open);
    if (!closed.length) return;
    const t = setTimeout(() => setPairs((cur) => cur.map((p) => (p.open ? p : { ...p, open: true }))), rand(3000, 7000));
    return () => clearTimeout(t);
  }, [pairs]);

  useEffect(() => {
    if (reduced) return;
    let mx = window.innerWidth / 2, my = window.innerHeight / 2;
    const move = (e: PointerEvent) => {
      mx = e.clientX; my = e.clientY;
      for (const p of pairsRef.current) {
        if (!p.open) continue;
        const d = Math.hypot(mx - (p.x + 45 * p.scale), my - (p.y + 14 * p.scale));
        if (d < 140) {
          // looked at: blink shut, then reappear somewhere else 8-15s later
          setPairs((cur) => cur.map((q) => (q.id === p.id ? { ...q, open: false } : q)));
          setTimeout(() => setPairs((cur) => cur.map((q) => (q.id === p.id ? { ...q, ...edgeSpot() } : q))), 400);
          setTimeout(() => setPairs((cur) => cur.map((q) => (q.id === p.id ? { ...q, open: true } : q))), rand(8000, 15000));
        }
      }
    };
    let raf = 0;
    const loop = () => {
      for (const p of pairsRef.current) {
        const g = pupils.current.get(p.id);
        if (!g) continue;
        const cx = p.x + 45 * p.scale, cy = p.y + 14 * p.scale;
        const a = Math.atan2(my - cy, mx - cx);
        const r = Math.min(5, Math.hypot(mx - cx, my - cy) / 60);
        g.setAttribute('transform', `translate(${(Math.cos(a) * r).toFixed(2)} ${(Math.sin(a) * r * 0.6).toFixed(2)})`);
      }
      raf = requestAnimationFrame(loop);
    };
    window.addEventListener('pointermove', move);
    raf = requestAnimationFrame(loop);
    return () => { window.removeEventListener('pointermove', move); cancelAnimationFrame(raf); };
  }, [reduced]);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {pairs.map((p) => (
        <svg
          key={p.id}
          width={90 * p.scale}
          height={28 * p.scale}
          viewBox="0 0 90 28"
          className="absolute transition-[opacity,transform] duration-300 ease-dark"
          style={{ left: p.x, top: p.y, opacity: p.open ? 0.85 : 0, transform: `scaleY(${p.open ? 1 : 0.05})` }}
        >
          {[14, 62].map((ex) => (
            <g key={ex}>
              <path d={`M${ex - 12} 14 Q${ex + 2} 0 ${ex + 16} 14 Q${ex + 2} 28 ${ex - 12} 14Z`} fill="#f1e6d6" opacity="0.9" />
              <path d={`M${ex - 6} 9 Q${ex} 11 ${ex - 2} 16`} stroke="#ff5c61" strokeWidth="0.5" fill="none" opacity="0.7" />
            </g>
          ))}
          <g ref={(el) => { if (el) pupils.current.set(p.id, el); }}>
            <circle cx="16" cy="14" r="5" fill="#12090c" />
            <circle cx="64" cy="14" r="5" fill="#12090c" />
            <circle cx="17.5" cy="12.5" r="1.2" fill="#f1e6d6" />
            <circle cx="65.5" cy="12.5" r="1.2" fill="#f1e6d6" />
          </g>
        </svg>
      ))}
    </div>
  );
}
