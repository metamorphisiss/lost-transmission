'use client';
import { useEffect, useRef, useState } from 'react';
import { audio } from '@/lib/audio';
import { useReducedMotion } from '@/lib/hooks';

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
  const [lid, setLid] = useState(0.35);
  const [zoom, setZoom] = useState(false);
  const reduced = useReducedMotion();

  const blink = (ms = 140) => { setLid(1); setTimeout(() => setLid(0.35), ms); };

  useEffect(() => {
    if (reduced) return;
    let tx = 0, ty = 0, x = 0, y = 0, raf = 0, stare = 0, lastMove = 0, dil = 9, tdil = 9, sway = 0, tsway = 0;
    const move = (e: PointerEvent) => {
      const r = ref.current?.getBoundingClientRect();
      if (!r) return;
      lastMove = performance.now();
      const cx = r.left + r.width / 2, cy = r.top + r.height * 0.62;
      const dist = Math.hypot(e.clientX - cx, e.clientY - cy);
      const a = Math.atan2(e.clientY - cy, e.clientX - cx);
      const d = Math.min(1, dist / 500);
      tx = Math.cos(a) * 26 * d;
      ty = Math.sin(a) * 14 * d;
      tsway = Math.max(-8, Math.min(8, (e.clientX - cx) / 60)); // the whole dome swivels a little
      tdil = 6 + Math.max(0, 1 - dist / 600) * 9; // closer = wider pupil
      stare = dist < r.width * 0.4 ? stare + 1 : 0;
      if (stare === 90) { blink(); stare = 0; }
    };
    const tick = (now: number) => {
      // idle: slow motorised pan, with a pause at each end, like a real camera
      if (now - lastMove > 2500) {
        const phase = (now / 1000) % 9;
        const pan = phase < 3.5 ? -1 + (phase / 3.5) * 2 : phase < 4.5 ? 1 : phase < 8 ? 1 - ((phase - 4.5) / 3.5) * 2 : -1;
        tx = pan * 24; ty = 6; tsway = pan * 6; tdil = 8;
      }
      x += (tx - x) * 0.07; y += (ty - y) * 0.07; dil += (tdil - dil) * 0.08; sway += (tsway - sway) * 0.05;
      iris.current?.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
      pupil.current?.setAttribute('r', dil.toFixed(2));
      housing.current?.setAttribute('transform', `rotate(${sway.toFixed(2)} 120 10)`);
      raf = requestAnimationFrame(tick);
    };
    // every so often it twitches, as if it heard something
    const twitch = setInterval(() => { tx += (Math.random() - 0.5) * 30; ty += (Math.random() - 0.5) * 10; }, 4000 + Math.random() * 3000);
    const blinker = setInterval(() => blink(), 7000 + Math.random() * 5000);
    addEventListener('pointermove', move);
    raf = requestAnimationFrame(tick);
    return () => { removeEventListener('pointermove', move); cancelAnimationFrame(raf); clearInterval(twitch); clearInterval(blinker); };
  }, [reduced]);

  const snap = () => {
    setZoom(true);
    audio.play('click', 0.9, 0.7);
    audio.play('glitch', 0.4);
    setTimeout(() => blink(220), 300);
    setTimeout(() => setZoom(false), 900);
  };

  return (
    <div className={`relative ${className}`} style={{ width: size, height: size * 0.83 }}>
      <svg
        ref={ref}
        viewBox="0 0 240 200"
        width={size}
        height={size * 0.83}
        onClick={snap}
        aria-hidden
        className="transition-transform duration-500 ease-[cubic-bezier(.65,0,.35,1)]"
        style={{ transform: zoom ? 'scale(1.35)' : 'scale(1)', transformOrigin: '50% 30%' }}
      >
        <defs>
          <radialGradient id="wc-ball" cx=".42" cy=".38" r=".7">
            <stop offset="0" stopColor="#f6efe6" /><stop offset=".7" stopColor="#cdbfb2" /><stop offset="1" stopColor="#6e5c61" />
          </radialGradient>
          <radialGradient id="wc-iris" cx=".5" cy=".5" r=".5">
            <stop offset="0" stopColor="#1a2a12" /><stop offset=".45" stopColor="#6f9a3e" /><stop offset="1" stopColor="#2c3d1c" />
          </radialGradient>
          <linearGradient id="wc-skin" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#d9bfa8" /><stop offset="1" stopColor="#a8846c" />
          </linearGradient>
          <clipPath id="wc-clip"><ellipse cx="120" cy="120" rx="62" ry="58" /></clipPath>
        </defs>
        <rect x="60" y="0" width="120" height="10" fill="#1f1317" />
        <g ref={housing}>
          <path d="M44 34 Q120 6 196 34 L188 72 Q120 54 52 72 Z" fill="url(#wc-skin)" opacity=".92" />
          <path d="M70 30 Q90 24 104 30" stroke="#8a6a58" strokeWidth="1" fill="none" opacity=".6" />
          <g clipPath="url(#wc-clip)">
            <ellipse cx="120" cy="120" rx="62" ry="58" fill="url(#wc-ball)" />
            <path d="M70 100 q20 6 30 -4 M150 140 q14 -8 24 4 M84 150 q10 -4 18 4 M160 96 q6 10 16 8" stroke="#ff5c61" strokeWidth="1" fill="none" opacity=".55" />
            <ellipse cx="172" cy="132" rx="16" ry="22" fill="#ff5c61" opacity=".18" />
            <g ref={iris}>
              <circle cx="120" cy="126" r="22" fill="url(#wc-iris)" />
              <circle ref={pupil} cx="120" cy="126" r="9" fill="#05030a" />
              <circle cx="113" cy="119" r="3.5" fill="#fff" opacity=".85" />
            </g>
            <rect x="50" y="40" width="140" height={20 + lid * 120} fill="url(#wc-skin)" style={{ transition: 'height .12s' }} />
            <path d={`M56 ${60 + lid * 120} Q120 ${76 + lid * 120} 184 ${60 + lid * 120}`} stroke="#5a4034" strokeWidth="3" fill="none" />
            {[64, 76, 88, 100, 112].map((lx) => (
              <line key={lx} x1={lx} y1={60 + lid * 120 + (lx - 56) * 0.18} x2={lx - 6} y2={70 + lid * 120 + (lx - 56) * 0.18} stroke="#3a2a22" strokeWidth="1" />
            ))}
          </g>
          <ellipse cx="120" cy="120" rx="62" ry="58" fill="none" stroke="#3d2c31" strokeWidth="2" />
        </g>
        <circle cx="176" cy="44" r="3" fill="#ff5c61" className="blink-rec" />
      </svg>
      {zoom && <div aria-hidden className="pointer-events-none fixed inset-0 z-[66] bg-lettering/20" style={{ animation: 'powerflick .5s steps(1) 1' }} />}
    </div>
  );
}
