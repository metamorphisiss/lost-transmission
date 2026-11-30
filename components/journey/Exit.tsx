'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { useNear, usePath, useReducedMotion } from '@/lib/hooks';
import { guessRoute } from '@/lib/guessRoute';
import { sound } from '@/lib/sound';
import { YEARS, setStore, getStore, useStore } from '@/lib/store';
import { TearTicket } from './effects';

/** The exit: a one-way ticket home. Keep scrolling instead and the hour starts again. */
export function Exit() {
  const router = useRouter();
  const path = usePath() || '/';
  const reduced = useReducedMotion();
  const secret = useStore((s) => s.secret);
  const [torn, setTorn] = useState(false);
  const [glitch, setGlitch] = useState(false);
  const guess = guessRoute(path);
  const [ref, near] = useNear<HTMLElement>('0px');

  const leave = () => {
    sound.tear();
    sound.glitch();
    setGlitch(true);
    window.setTimeout(() => { sound.interval(true); router.push('/?arrived=1'); }, reduced ? 100 : 900);
  };

  return (
    <section ref={ref} id="exit" aria-labelledby="exit-title" className="relative flex min-h-dvh flex-col items-center justify-center gap-10 px-4 py-24">
      <p className="label text-amber">The exit</p>
      <h2 id="exit-title" className="text-center text-[clamp(26px,4.5vw,48px)] font-light uppercase tracking-[0.2em]">One way. Departs 17:17.</h2>

      <div className="w-full max-w-[560px]">
        {near ? (
          <TearTicket
            torn={torn}
            onTear={() => { setTorn(true); leave(); }}
            width={560}
            height={230}
            stubSize={150}
            radius={2}
            background="#1f1317"
            color="#f1e6d6"
            stubBackground="#12090c"
            border
            borderColor="#3d2c31"
            tilt={!reduced}
            ariaLabel="One-way ticket home. Drag the stub to tear it."
            stub={
              <div className="flex h-full flex-col justify-between p-4 font-mono text-[11px] uppercase tracking-[0.15em]">
                <span className="text-amber">No. 404</span>
                <span className="text-lettering-muted">Did you mean</span>
                <a href={guess} className="text-phosphor underline underline-offset-4">{guess === '/' ? 'home' : guess}</a>
                {secret && <span className="border border-ink px-1 text-center text-ink">KLST 17.17</span>}
              </div>
            }
          >
            <div className="flex h-full flex-col justify-between p-6">
              <span className="label text-lettering-muted">KLST &middot; One way</span>
              <span className="text-[34px] font-light uppercase tracking-[0.25em]">Home</span>
              <div className="readout flex justify-between text-[12px] text-lettering-muted">
                <span>Departs <span className="text-amber">17:17</span></span>
                <span>Platform &mdash;</span>
                <span>Valid once</span>
              </div>
            </div>
          </TearTicket>
        ) : (
          <div className="h-[230px]" />
        )}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-4">
        <Button variant="home" onClick={() => { setTorn(true); leave(); }}>Tear ticket and go home</Button>
        <Button variant="ghost" asChild><a href={guess}>{guess === '/' ? 'Return home' : `Go to ${guess}`}</a></Button>
      </div>
      <p className="label max-w-md text-center text-lettering-muted">Or keep scrolling, and the hour starts again.</p>

      {glitch && <div aria-hidden className="glitch-out fixed inset-0 z-50 bg-[repeating-linear-gradient(0deg,#12090c_0_3px,#ff5c61_3px_4px,#12090c_4px_9px)]" />}
    </section>
  );
}

/** Scrolling past the ticket: fade to black, and the Gate returns slightly wrong. */
export function Loop() {
  const ref = useRef<HTMLDivElement>(null);
  const [fade, setFade] = useState(false);
  const loop = useStore((s) => s.loop);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      setFade(true);
      sound.glitch();
      window.setTimeout(() => {
        setStore({ loop: getStore().loop + 1 });
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
        window.setTimeout(() => setFade(false), 600);
      }, 1400);
    }, { threshold: 0.9 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const next = YEARS[(loop + 1) % YEARS.length];
  return (
    <div ref={ref} className="flex h-[60vh] items-end justify-center pb-16">
      <p className="label text-static">The broadcast will repeat &middot; {next}</p>
      <div aria-hidden className={`pointer-events-none fixed inset-0 z-50 bg-cabinet transition-opacity duration-[1200ms] ease-scene ${fade ? 'opacity-100' : 'opacity-0'}`} />
    </div>
  );
}
