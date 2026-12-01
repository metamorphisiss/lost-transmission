'use client';
import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Slider } from '@/components/ui/slider';
import { audio, type Sound } from '@/lib/audio';
import { hearFragment, useGame } from '@/lib/game';
import { useNear, useReducedMotion } from '@/lib/hooks';
import { FuzzyText, LetterGlitch } from './effects';
import { HiddenItem } from './Chrome';

/** The boy's last night, scattered across the dial, in story order. */
export const FRAGMENTS: { f: number; time: string; line: string; sound: Sound }[] = [
  { f: 33.3, time: '16:02', line: 'Weather for the thirtieth. Fog all night. No stars.', sound: 'musicbox' },
  { f: 51.7, time: '16:31', line: 'A mother calls in. Her boy typed an address and never came back.', sound: 'whispers' },
  { f: 70.5, time: '16:48', line: 'I traced his request. It leads to a page nobody built.', sound: 'numbers' },
  { f: 88.1, time: '17:16', line: 'Something is knocking on the studio door.', sound: 'tape' },
  { f: 101.4, time: '17:17', line: 'I am taking the radio apart. Whoever finds the pieces: bring him home.', sound: 'ominous' },
];
const LOCK_MS = 1400;

/** Scene 1: tune through the boy's last night. Glowing marks show where the static breaks. */
export function Receiver() {
  const [ref, near] = useNear<HTMLElement>('20% 0px');
  const reduced = useReducedMotion();
  const power = useGame((s) => s.power);
  const heard = useGame((s) => s.fragments);
  const hasKnob = useGame((s) => s.found.includes('knob'));
  const [freq, setFreq] = useState(20);
  const [lock, setLock] = useState(0); // 0..1, how long you have held a station
  const lockRef = useRef(0);

  const dists = FRAGMENTS.map((fr) => Math.abs(freq - fr.f));
  const idx = dists.indexOf(Math.min(...dists));
  const d = dists[idx];
  const onStation = d < 1.6;
  const clarity = Math.max(0, 1 - d / 1.6);
  const already = heard.includes(idx);

  // hold on a station and the signal locks
  useEffect(() => {
    if (!onStation || clarity < 0.6 || already) { lockRef.current = 0; setLock(0); return; }
    const t0 = performance.now();
    let raf = 0;
    const tick = () => {
      const v = Math.min(1, (performance.now() - t0) / LOCK_MS);
      setLock(v);
      if (v >= 1) { hearFragment(idx); audio.play('click', 0.9, 0.8); audio.play('glitch', 0.3); return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [onStation, idx, already, clarity > 0.6]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!near || !power) { audio.loop('rx-static', 'static2', 0); FRAGMENTS.forEach((fr, i) => audio.loop(`rx-${i}`, fr.sound, 0)); return; }
    audio.loop('rx-static', 'static2', 0.15 + (1 - clarity) * 0.45, 1, 2000 + clarity * 9000);
    FRAGMENTS.forEach((fr, i) => audio.loop(`rx-${i}`, fr.sound, i === idx ? clarity * 0.7 : 0, 1, 900 + clarity * 6000));
  }, [near, power, clarity, idx]);

  const allHeard = heard.length === FRAGMENTS.length;
  const x = (f: number) => ((f - 17) / 91) * 100;
  const valueText = onStation ? `${freq.toFixed(1)}, a voice from ${FRAGMENTS[idx].time}` : `${freq.toFixed(1)}, static`;

  return (
    <section ref={ref} id="receiver" aria-labelledby="receiver-title" className="relative flex min-h-dvh flex-col justify-center overflow-hidden px-6 py-32 sm:px-10 lg:px-[6vw]">
      <div aria-hidden className="absolute inset-0 transition-opacity duration-1000" style={{ opacity: 0.12 + (1 - clarity) * 0.25 }}>
        {near && !reduced && (
          <LetterGlitch glitchColors={['#ff5c61', '#6e5c61', '#e3a857']} baseColor="#3d2c31" backgroundColor="#12090c" characters="KLST17:17ABCDEFGHIJKLMNOPQRSTUVWXYZ/." fontFamily="JetBrains Mono, monospace" speed={0.15 + (1 - clarity) * 0.9} glitchAmount={0.05 + (1 - clarity) * 0.6} centerFade={0.7} edgeFade={0.3} interactive clickEffect="tear" dpr={1} />
        )}
      </div>

      <div className="relative z-10 mx-auto grid w-full max-w-7xl gap-14 xl:grid-cols-[1fr_380px]">
        <div className="flex min-w-0 flex-col gap-8">
          <p className="text-[length:calc(20px*var(--ks))] tracking-[0.2em] text-amber">I &middot; THE RECEIVER</p>
          <h2 id="receiver-title" className="f-display text-[clamp(30px,4.4vw,68px)] leading-tight">his last night</h2>
          <p className="max-w-2xl text-[length:calc(22px*var(--ks))] leading-9 text-lettering-muted">Five voices from that night are still on the air. Find where the static breaks, and stay there.</p>

          {/* what you are hearing */}
          <div className="flex min-h-[170px] items-center" aria-live="polite">
            {onStation ? (
              <div className="flex w-full min-w-0 flex-col gap-3 overflow-hidden">
                <span className="text-[length:calc(20px*var(--ks))] tracking-[0.18em] text-amber">{FRAGMENTS[idx].time}</span>
                {reduced ? <p className="text-[length:calc(30px*var(--ks))]">{FRAGMENTS[idx].line}</p> : (
                  <FuzzyText fontSize="clamp(22px, 2.6vw, 36px)" fontWeight={400} fontFamily="JetBrains Mono, monospace" color="#f1e6d6" baseIntensity={0.02 + (1 - clarity) * 0.9} hoverIntensity={0.05 + (1 - clarity)} fuzzRange={40} enableHover>
                    {FRAGMENTS[idx].line}
                  </FuzzyText>
                )}
                <span className="sr-only">{FRAGMENTS[idx].line}</span>
              </div>
            ) : (
              <p className="f-glitch text-5xl text-static">static</p>
            )}
          </div>

          {/* the dial */}
          <div className="relative w-full">
            <div aria-hidden className="relative h-32 w-full">
              <div className="absolute inset-x-0 top-1/2 h-px bg-lettering-muted/40" />
              {Array.from({ length: 92 }, (_, i) => 17 + i).map((t) => (
                <span key={t} className="absolute top-1/2 w-px bg-lettering-muted/50" style={{ left: `${x(t)}%`, height: t % 10 === 0 ? 28 : 10, transform: 'translateY(-50%)' }} />
              ))}
              {[20, 40, 60, 80, 100].map((t) => <span key={t} className="absolute top-0 -translate-x-1/2 text-[length:calc(18px*var(--ks))] text-lettering-muted" style={{ left: `${x(t)}%` }}>{t}</span>)}
              {FRAGMENTS.map((fr, i) => (
                <span key={fr.f} className={`absolute bottom-1 h-4 w-4 -translate-x-1/2 rounded-full ${heard.includes(i) ? 'bg-phosphor shadow-[0_0_14px_#9dff7a]' : 'hint-pulse bg-amber/70'}`} style={{ left: `${x(fr.f)}%` }} />
              ))}
              <motion.span className="absolute bottom-0 top-6 w-[3px] bg-ink shadow-[0_0_16px_#ff5c61]" animate={{ left: `${x(freq)}%` }} transition={{ type: 'spring', stiffness: 220, damping: 26 }} />
            </div>
            <Slider min={17} max={108} step={0.05} value={[freq]} onValueChange={(v) => { setFreq(v[0]); if (Math.random() < 0.12) audio.play('click', 0.12, 1.5); }} thumbLabel="Tuning dial" valueText={valueText} className="-mt-20 h-20 opacity-0 focus-within:opacity-100 [&_[role=slider]]:h-20" />
            <div className="mt-8 flex flex-wrap items-center gap-8">
              <span className="f-display text-6xl text-ink">{freq.toFixed(1)}</span>
              {/* the signal meter */}
              <div className="flex flex-1 flex-col gap-2" aria-hidden>
                <div className="flex gap-1">
                  {Array.from({ length: 20 }, (_, i) => {
                    const lit = already && onStation ? true : i / 20 < (onStation ? Math.max(clarity * 0.5, lock) : 0.05);
                    return <span key={i} className={`h-6 flex-1 ${lit ? (lock >= 1 || (already && onStation) ? 'bg-phosphor' : i > 14 ? 'bg-ink' : 'bg-amber') : 'bg-hairline'}`} />;
                  })}
                </div>
                <span className="text-[length:calc(18px*var(--ks))] tracking-[0.18em] text-lettering-muted">
                  {already && onStation ? 'SIGNAL LOCKED' : onStation ? (lock > 0 ? 'HOLD STEADY...' : 'TUNING...') : 'NO SIGNAL'}
                </span>
              </div>
            </div>
          </div>
        </div>

        <aside className="flex flex-col gap-5 border-l border-hairline pl-8" aria-label="Recovered voices">
          <p className="text-[length:calc(20px*var(--ks))] tracking-[0.18em] text-lettering-muted">VOICES &middot; <span className={allHeard ? 'text-phosphor' : 'text-amber'}>{heard.length}/5</span></p>
          <ol className="flex flex-col gap-5">
            {FRAGMENTS.map((fr, i) => (
              <li key={i} className="text-[length:calc(20px*var(--ks))] leading-8">
                <span className="block text-amber">{fr.time}</span>
                {heard.includes(i) ? (
                  <motion.span initial={{ opacity: 0, filter: 'blur(6px)' }} animate={{ opacity: 1, filter: 'blur(0px)' }} transition={{ duration: 1 }} className="block text-lettering">{fr.line}</motion.span>
                ) : (
                  <span className="block tracking-tight text-static">&#9608;&#9608;&#9608;&#9608;&#9608;&#9608; &#9608;&#9608;&#9608; &#9608;&#9608;&#9608;&#9608;&#9608;</span>
                )}
              </li>
            ))}
          </ol>
          {allHeard && !hasKnob && (
            <motion.div initial={{ y: -160, rotate: -40, opacity: 0 }} animate={{ y: 0, rotate: 12, opacity: 1 }} transition={{ type: 'spring', stiffness: 120, damping: 9 }} className="mt-2 flex items-center gap-5">
              <HiddenItem id="knob" className="hint-pulse h-28 w-28 rounded-full" label="The tuning knob came loose. Pick it up." />
              <span className="text-[length:calc(20px*var(--ks))] text-phosphor">Something came loose from the dial.</span>
            </motion.div>
          )}
        </aside>
      </div>
    </section>
  );
}
