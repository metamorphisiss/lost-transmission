'use client';
import { useEffect, useRef, useState } from 'react';
import { Progress } from '@/components/ui/progress';
import { useNear, useReducedMotion } from '@/lib/hooks';
import { sound } from '@/lib/sound';
import { setStore, useStore } from '@/lib/store';
import { DecayCard, GridScan } from './effects';

const CARDS = [
  { year: 1975, caption: 'First broadcast. The light was on.', digit: '1' },
  { year: 1992, caption: 'Nobody came to the night shift.', digit: '7' },
  { year: 2009, caption: 'The tape kept running.', digit: '1' },
  { year: 2026, caption: 'You are here. You were always here.', digit: '7' },
  { year: 2043, caption: 'Still broadcasting.', digit: '' },
];

/** Hold the Signal: keep a drifting needle inside the green band for three seconds. */
function HoldTheSignal() {
  const reduced = useReducedMotion();
  const secret = useStore((s) => s.secret);
  const [needle, setNeedle] = useState(0.2);
  const [held, setHeld] = useState(0);
  const target = useRef(0.5);
  const user = useRef(0);
  const box = useRef<HTMLDivElement>(null);
  const BAND = [0.44, 0.56];

  useEffect(() => {
    let raf = 0, last = performance.now(), drift = 0, pos = 0.2, hold = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      drift += (Math.random() - 0.5) * (reduced ? 0.6 : 1.4) * dt;
      drift *= 0.98;
      pos = Math.max(0, Math.min(1, pos + drift * dt * 6 + (user.current - pos) * 0.04));
      const inside = pos > BAND[0] && pos < BAND[1];
      hold = inside ? hold + dt : Math.max(0, hold - dt * 2);
      setNeedle(pos);
      setHeld(Math.min(3, hold));
      sound.setStatic(inside ? 0.08 : 0.7);
      if (hold >= 3) {
        setStore({ secret: true });
        sound.interval(true);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    if (!secret) raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [reduced, secret]);

  const fromPointer = (x: number) => {
    const r = box.current!.getBoundingClientRect();
    user.current = Math.max(0, Math.min(1, (x - r.left) / r.width));
  };

  return (
    <div className="mx-auto w-full max-w-xl">
      <p className="label text-amber">Hold the signal</p>
      <p className="mt-2 text-[15px] text-lettering-muted">
        Keep the needle inside the green band for three seconds. Move your mouse or finger across the dial, or use the left and right arrow keys.
      </p>
      <div
        ref={box}
        role="slider"
        tabIndex={0}
        aria-label="Hold the signal"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(needle * 100)}
        aria-valuetext={secret ? 'Signal held. The ticket is stamped.' : `${Math.round((held / 3) * 100)} percent held`}
        onPointerMove={(e) => fromPointer(e.clientX)}
        onPointerDown={(e) => fromPointer(e.clientX)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') user.current = Math.max(0, user.current - 0.04);
          if (e.key === 'ArrowRight') user.current = Math.min(1, user.current + 0.04);
        }}
        className="relative mt-5 h-20 cursor-ew-resize touch-none border border-hairline bg-cabinet-raised/70"
      >
        <div className="absolute inset-y-0 bg-phosphor/15" style={{ left: `${BAND[0] * 100}%`, width: `${(BAND[1] - BAND[0]) * 100}%` }} />
        <div className="absolute inset-y-2 w-[2px] bg-ink shadow-[0_0_10px_#ff5c61]" style={{ left: `${needle * 100}%` }} />
      </div>
      <Progress className="mt-4" value={secret ? 100 : (held / 3) * 100} />
      <p className="label mt-3 text-lettering-muted" aria-live="polite">
        {secret ? 'Signal held. Your ticket has been stamped.' : held > 0.1 ? 'Holding...' : 'Searching'}
      </p>
    </div>
  );
}

/** Scene 3: the corridor. The same empty place across five years, and a game nobody needs to play. */
export function Corridor() {
  const [ref, near] = useNear<HTMLElement>();
  const reduced = useReducedMotion();
  const [playing, setPlaying] = useState(false);

  useEffect(() => { sound.setDrone(near); }, [near]);

  return (
    <section ref={ref} id="corridor" aria-labelledby="corridor-title" className="relative overflow-hidden px-4 py-28">
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-70">
        {near && !reduced && (
          <GridScan linesColor="#3d2c31" scanColor="#ff5c61" cells={14} lineStyle="dotted" depth={1} depthFade={0.8} scanDirection="forward" scanDuration={5} glow={0.6} autoScan interactive={false} enableWebcam={false} dpr={1.5} />
        )}
      </div>
      <div className="relative z-10 mx-auto flex max-w-6xl flex-col gap-16">
        <header className="text-center">
          <p className="label text-amber">Scene 3 &middot; The corridor</p>
          <h2 id="corridor-title" className="mt-4 text-[clamp(28px,5vw,56px)] font-light uppercase tracking-[0.2em]">Same room. Different years.</h2>
          <p className="mx-auto mt-4 max-w-md text-[15px] text-lettering-muted">Hover or focus a photograph and it starts to rot. Each one hides a digit.</p>
        </header>

        <ul className="grid grid-cols-1 gap-12 sm:grid-cols-2 lg:grid-cols-5 lg:gap-6">
          {CARDS.map((c, i) => (
            <li key={c.year} className={i % 2 ? 'lg:translate-y-16' : ''}>
              <figure tabIndex={0} className="group flex flex-col items-center gap-3">
                <div className="relative h-[300px] w-[225px]">
                  {near && !reduced ? (
                    <DecayCard image={`/corridor/${c.year}.webp`} width={225} height={300} intensity={0.8} grayscale={c.year === 2043} radius={0} />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={`/corridor/${c.year}.webp`} alt="" width={225} height={300} />
                  )}
                  {c.digit && (
                    <span aria-hidden className="readout pointer-events-none absolute bottom-3 right-3 text-[40px] text-lettering/25 transition-opacity duration-700 group-hover:text-amber group-focus:text-amber">
                      {c.digit}
                    </span>
                  )}
                </div>
                <figcaption className="text-center">
                  <span className="readout block text-sm text-amber">{c.year}</span>
                  <span className="block text-[15px] text-lettering-muted">{c.caption}</span>
                  {c.digit && <span className="sr-only">Hidden digit: {c.digit}</span>}
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>

        <div className="pt-10">
          {playing ? (
            <HoldTheSignal />
          ) : (
            <div className="text-center">
              <button onClick={() => setPlaying(true)} className="label min-h-11 border border-lettering/60 px-5 text-lettering hover:bg-lettering hover:text-cabinet">
                Play: hold the signal
              </button>
              <p className="label mt-3 text-lettering-muted">Optional. Nothing is locked behind it.</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
