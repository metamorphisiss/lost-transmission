'use client';
import { useEffect, useRef, useState } from 'react';
import { audio } from '@/lib/audio';
import { useReducedMotion } from '@/lib/hooks';

const STARE_MS = 1500;

/**
 * A ceiling security dome with an eye in it.
 * Idle: it pans the room like a camera on a motor.
 * When you move: it locks on to you, and its pupil dilates as you come closer.
 * Stare at it too long and it blinks; click it and it zooms in on you.
 */
export function WatcherCam({ size = 220, className = '' }: { size?: number; className?: string }) {
  const ref = useRef<SVGSVGElement>(null);
  const iris = useRef<SVGGElement>(null);
  const pupil = useRef<SVGCircleElement>(null);
  const housing = useRef<SVGGElement>(null);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  const [lid, setLid] = useState(0.35);
  const [zoom, setZoom] = useState(false);
  const reduced = useReducedMotion();

  // every timeout goes through here, so none of them fire after the camera is gone
  const later = (fn: () => void, ms: number) => {
    const id = setTimeout(() => { timers.current.delete(id); fn(); }, ms);
    timers.current.add(id);
  };
  const blink = (ms = 140) => { setLid(1); later(() => setLid(0.35), ms); };

  useEffect(() => {
    const pending = timers.current;
    return () => { pending.forEach(clearTimeout); pending.clear(); };
  }, []);

  useEffect(() => {
    if (reduced) return;
    let tx = 0, ty = 0, x = 0, y = 0, jx = 0, jy = 0, raf = 0, lastMove = 0, staredFrom = 0, near = false;
    let dil = 6, tdil = 6, sway = 0, tsway = 0;
    const move = (e: PointerEvent) => {
      const r = ref.current?.getBoundingClientRect();
      if (!r) return;
      lastMove = performance.now();
      const cx = r.left + r.width / 2, cy = r.top + r.height * 0.62;
      const dist = Math.hypot(e.clientX - cx, e.clientY - cy);
      const a = Math.atan2(e.clientY - cy, e.clientX - cx);
      const d = Math.min(1, dist / 500);
      tx = Math.cos(a) * 60 * d;
      ty = Math.sin(a) * 26 * d;
      tsway = Math.max(-8, Math.min(8, (e.clientX - cx) / 60)); // the whole dome swivels a little
      tdil = 4.5 + Math.max(0, 1 - dist / 600) * 7; // closer = wider pupil
      near = dist < r.width * 0.4;
    };
    const tick = (now: number) => {
      // idle: slow motorised pan, with a pause at each end, like a real camera
      if (now - lastMove > 2500) {
        near = false;
        const phase = (now / 1000) % 9;
        const pan = phase < 3.5 ? -1 + (phase / 3.5) * 2 : phase < 4.5 ? 1 : phase < 8 ? 1 - ((phase - 4.5) / 3.5) * 2 : -1;
        tx = pan * 55; ty = 8; tsway = pan * 6; tdil = 6;
      }
      // staring is measured in time, not in mouse events
      if (!near) staredFrom = 0;
      else if (!staredFrom) staredFrom = now;
      else if (now - staredFrom > STARE_MS) { blink(); staredFrom = now; }
      jx *= 0.94; jy *= 0.94;
      x += (tx + jx - x) * 0.07; y += (ty + jy - y) * 0.07; dil += (tdil - dil) * 0.08; sway += (tsway - sway) * 0.05;
      iris.current?.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
      pupil.current?.setAttribute('r', (dil * 3.6).toFixed(2));
      housing.current?.setAttribute('transform', `rotate(${(sway * 0.4).toFixed(2)} 620 260)`);
      raf = requestAnimationFrame(tick);
    };
    // every so often it twitches, as if it heard something
    const twitch = setInterval(() => { jx = (Math.random() - 0.5) * 70; jy = (Math.random() - 0.5) * 22; }, 4000 + Math.random() * 3000);
    const blinker = setInterval(() => blink(), 7000 + Math.random() * 5000);
    addEventListener('pointermove', move);
    raf = requestAnimationFrame(tick);
    return () => { removeEventListener('pointermove', move); cancelAnimationFrame(raf); clearInterval(twitch); clearInterval(blinker); };
  }, [reduced]);

  const snap = () => {
    setZoom(true);
    audio.play('click', 0.9, 0.7);
    audio.play('glitch', 0.4);
    later(() => blink(220), 300);
    later(() => setZoom(false), 900);
  };

  return (
    <div className={`relative ${className}`} style={{ width: size, height: size }}>
      <svg
        ref={ref}
        viewBox="270 240 690 690"
        width={size}
        height={size}
        onClick={snap}
        aria-hidden
        className="transition-transform duration-500 ease-[cubic-bezier(.65,0,.35,1)]"
        style={{
          transform: zoom ? 'scale(1.35)' : 'scale(1)', transformOrigin: '50% 30%',
          // the photo's concrete ceiling and black floor fade into the page instead of showing as a square
          WebkitMaskImage: 'radial-gradient(ellipse 50% 50% at 50% 52%, #000 55%, transparent 100%)',
          maskImage: 'radial-gradient(ellipse 50% 50% at 50% 52%, #000 55%, transparent 100%)',
        }}
      >
        <defs>
          <radialGradient id="wc-iris" cx=".5" cy=".5" r=".5">
            <stop offset="0" stopColor="#8d8a3f" /><stop offset=".4" stopColor="#66783a" /><stop offset=".85" stopColor="#34411f" /><stop offset="1" stopColor="#171f0e" />
          </radialGradient>
          <radialGradient id="wc-sclera" cx=".5" cy=".5" r=".5">
            <stop offset="0" stopColor="#dcddd2" /><stop offset=".7" stopColor="#d6d7cc" /><stop offset="1" stopColor="#d6d7cc" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="wc-lidskin" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#c9a791" /><stop offset="1" stopColor="#a98671" />
          </linearGradient>
          <filter id="wc-blur"><feGaussianBlur stdDeviation="6" /></filter>
          <clipPath id="wc-iris-cut"><circle cx="482" cy="765" r="78" /></clipPath>
          <clipPath id="wc-clip"><ellipse cx="592" cy="738" rx="232" ry="178" /></clipPath>
        </defs>
        <g ref={housing}>
          <image href="/watcher.jpg" x="0" y="0" width="1200" height="1200" />
          <g clipPath="url(#wc-clip)">
            {/* wipe the iris that is baked into the photo, then move a copy of it */}
            <circle cx="482" cy="765" r="96" fill="url(#wc-sclera)" filter="url(#wc-blur)" />
            <g ref={iris}>
              {/* the photo's own iris, cut out and moved, so nothing synthetic is drawn */}
              <g clipPath="url(#wc-iris-cut)">
                <image href="/watcher.jpg" x="0" y="0" width="1200" height="1200" />
              </g>
            </g>
            {/* the lid closes over the eyeball for a blink */}
            <g style={{ transform: lid > 0.5 ? 'translateY(0)' : 'translateY(-420px)', transition: 'transform .12s' }}>
              <rect x="300" y="500" width="640" height="430" fill="url(#wc-lidskin)" />
              <path d="M300 585 Q560 660 900 600" stroke="#2b1913" strokeWidth="5" fill="none" transform="translate(0 150)" />
            </g>
          </g>
        </g>
      </svg>
      {/* the shadow lives on the svg, not on a parent: a filter on any parent would shrink this flash to the camera's box */}
      {zoom && <div aria-hidden className="pointer-events-none fixed inset-0 z-[66] bg-lettering/20" style={{ animation: 'powerflick .5s steps(1) 1' }} />}
    </div>
  );
}
