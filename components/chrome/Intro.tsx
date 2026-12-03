'use client';
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useReducedMotion } from '@/lib/hooks';
import { INTRO } from '@/lib/story';

/** Remembered for a year, so the full story plays once and returning visitors get the short loader. */
const remember = () => { document.cookie = 'klst-intro=1; path=/; max-age=31536000; samesite=lax'; };

/**
 * The opening narration: a silent, skippable "film" of fog, a live signal, and one caption at a time.
 * It tells the story of that night and why the visitor is part of it. Esc or Skip ends it. With reduced motion it is paced by the visitor.
 */
export function Intro() {
  const reduced = useReducedMotion();
  const [i, setI] = useState(-1); // -1: not started yet (the server and the first paint show only black)
  const [years, setYears] = useState(51);
  const [out, setOut] = useState(false);
  const [gone, setGone] = useState(false);

  const finish = () => { if (out) return; remember(); setOut(true); window.setTimeout(() => setGone(true), 900); };

  useEffect(() => { setYears(new Date().getFullYear() - 1975); setI(0); document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = ''; }; }, []);
  useEffect(() => { if (gone) document.body.style.overflow = ''; }, [gone]);
  useEffect(() => {
    if (i < 0 || reduced || out) return;
    if (i >= INTRO.length) { finish(); return; }
    const t = window.setTimeout(() => setI((n) => n + 1), INTRO[i].ms);
    return () => clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, reduced, out]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') finish(); };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [out]);

  if (gone) return null;
  const scene = INTRO[Math.min(Math.max(i, 0), INTRO.length - 1)];
  const last = i >= INTRO.length - 1;
  return (
    <div role="dialog" aria-modal="true" aria-label="The story so far" className={`intro-root fixed inset-0 z-[210] overflow-hidden bg-cabinet transition-opacity duration-700 ${out ? 'pointer-events-none opacity-0' : 'opacity-100'}`}>
      <noscript><style>{'.intro-root{display:none}'}</style></noscript>
      <div aria-hidden className="intro-fog" /><div aria-hidden className="intro-fog b" />
      {/* the picture shakes and inverts for a moment when the transmitter dies */}
      <div key={scene.cut ? i : 'steady'} className={`absolute inset-0 grid place-items-center ${scene.cut && !reduced ? 'intro-cut' : ''}`}>
        <div className="flex w-full max-w-[1100px] flex-col items-center gap-14 px-8 text-center">
          <div className="intro-wave" data-dead={!!scene.dead} aria-hidden>
            {Array.from({ length: 56 }, (_, n) => <span key={n} style={{ ['--i' as string]: n }} />)}
          </div>
          <div className="min-h-[9.5rem] max-w-[46rem]" aria-live="polite">
            {i >= 0 && (
              <AnimatePresence mode="wait">
                <motion.p
                  key={i}
                  initial={reduced ? false : { opacity: 0, filter: 'blur(10px)', y: 10 }} animate={{ opacity: 1, filter: 'blur(0px)', y: 0 }} exit={reduced ? { opacity: 0 } : { opacity: 0, filter: 'blur(8px)' }} transition={{ duration: 0.9 }}
                  className={`text-[clamp(22px,2.7vw,40px)] leading-[1.35] ${last ? 'text-ink' : 'text-lettering'}`}
                >
                  {scene.text(years)}
                </motion.p>
              </AnimatePresence>
            )}
          </div>
        </div>
      </div>
      <p className="readout absolute left-[5vw] top-[7vh] text-[13px] tracking-[0.2em] text-lettering-muted" aria-hidden>{scene.clock || 'KLST \u00b7 off the air'}</p>
      {/* film bars */}
      <div aria-hidden className="absolute inset-x-0 top-0 h-[6vh] bg-black" /><div aria-hidden className="absolute inset-x-0 bottom-0 h-[6vh] bg-black" />
      <div className="absolute bottom-[8vh] right-[5vw] flex items-center gap-6">
        {reduced && <button onClick={() => (last ? finish() : setI((n) => n + 1))} className="key key-sm key-go">{last ? 'Continue' : 'Next'}</button>}
        <button onClick={finish} className="link">Skip intro</button>
      </div>
    </div>
  );
}
