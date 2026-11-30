'use client';
import { useEffect, useRef } from 'react';

/**
 * A tuning reticle instead of a cursor. It sharpens and turns green when it
 * passes near a hidden item: the only free hint the hunt gives.
 */
export function Reticle() {
  const ring = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!matchMedia('(pointer: fine)').matches) return;
    let x = innerWidth / 2, y = innerHeight / 2, rx = x, ry = y, raf = 0, hot = 0;
    const move = (e: PointerEvent) => { x = e.clientX; y = e.clientY; };
    addEventListener('pointermove', move);
    const tick = () => {
      rx += (x - rx) * 0.18;
      ry += (y - ry) * 0.18;
      // how close is the nearest hidden item?
      let near = Infinity;
      document.querySelectorAll<HTMLElement>('[data-hidden-item]').forEach((el) => {
        const r = el.getBoundingClientRect();
        const d = Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2));
        near = Math.min(near, d);
      });
      hot += ((near < 160 ? 1 - near / 160 : 0) - hot) * 0.1;
      const interactive = (document.elementFromPoint(x, y) as HTMLElement | null)?.closest('a,button,[role=slider],input,[tabindex]');
      if (ring.current && dot.current) {
        const s = 1 - hot * 0.45 + (interactive ? 0.35 : 0);
        ring.current.style.transform = `translate(${rx}px, ${ry}px) translate(-50%, -50%) scale(${s}) rotate(${hot * 90}deg)`;
        ring.current.style.borderColor = hot > 0.4 ? '#9dff7a' : interactive ? '#f1e6d6' : 'rgba(241,230,214,.45)';
        ring.current.style.boxShadow = hot > 0.4 ? `0 0 ${12 + hot * 20}px rgba(157,255,122,${hot * 0.6})` : 'none';
        dot.current.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); removeEventListener('pointermove', move); };
  }, []);
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[70] hidden [@media(pointer:fine)]:block">
      <div ref={ring} className="absolute left-0 top-0 h-9 w-9 rounded-full border border-dashed transition-[border-color] duration-200" />
      <div ref={dot} className="absolute left-0 top-0 h-1 w-1 bg-ink" />
    </div>
  );
}
