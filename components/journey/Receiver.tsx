'use client';
import { useEffect, useMemo, useState } from 'react';
import { Slider } from '@/components/ui/slider';
import { BlurIn } from '@/components/chrome/BlurIn';
import { useNear, usePath, useReducedMotion } from '@/lib/hooks';
import { sound } from '@/lib/sound';
import { FuzzyText, LetterGlitch, SplitFlapText } from './effects';

const HOME_FREQ = 17.17;
const STATIONS = [
  { f: 91.7, line: 'IF YOU CAN HEAR THIS', name: 'a voice in the static' },
  { f: 99.1, line: 'A ROAD THAT WAS NEVER BUILT', name: 'a voice in the static' },
  { f: 104.4, line: 'THE CLOCKS RUN BACK', name: 'a voice in the static' },
];

/** Scene 1: the receiver. A departure board, a field of glitching letters and a dial worn smooth at 17.17. */
export function Receiver() {
  const [ref, near] = useNear<HTMLElement>();
  const reduced = useReducedMotion();
  const path = usePath() || '/';
  const [freq, setFreq] = useState(96.3);
  const [boardSize, setBoardSize] = useState(22);
  useEffect(() => {
    const fit = () => setBoardSize(Math.max(11, Math.min(26, Math.floor((window.innerWidth - 64) / 20 / 1.25))));
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);

  const locked = Math.abs(freq - HOME_FREQ) < 0.06;
  const station = STATIONS.find((s) => Math.abs(freq - s.f) < 0.35);
  const nearest = Math.min(Math.abs(freq - HOME_FREQ), ...STATIONS.map((s) => Math.abs(freq - s.f)));
  const noise = Math.min(1, nearest / 2);

  useEffect(() => {
    if (!near) return;
    sound.setStatic(locked ? 0.05 : noise, locked || station ? 0 : 600 + nearest * 420);
  }, [freq, near, locked, noise, station, nearest]);

  useEffect(() => { if (locked) sound.interval(false, false); }, [locked]);

  const words = useMemo(
    () => (locked
      ? ['SIGNAL LOCKED', 'NEXT STOP HOME']
      : ['NOW PLAYING NOTHING', path.toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim().slice(0, 20), 'STATUS NEVER BUILT', 'LAST SIGNAL 1717', 'NEXT DEPARTURE HOME']),
    [locked, path],
  );

  const valueText = locked ? '17.17, signal locked, the way home' : station ? `${freq.toFixed(1)}, ${station.name}` : `${freq.toFixed(1)}, static`;

  return (
    <section ref={ref} id="receiver" aria-labelledby="receiver-title" className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-4 py-24">
      <div aria-hidden className="absolute inset-0 opacity-30">
        {near && !reduced && (
          <LetterGlitch
            glitchColors={locked ? ['#9dff7a', '#3d2c31'] : ['#ff5c61', '#6e5c61', '#e3a857']}
            baseColor="#3d2c31"
            backgroundColor="#12090c"
            characters="KLST17:17ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/"
            fontFamily="JetBrains Mono, monospace"
            speed={locked ? 0.05 : 0.4 + noise}
            glitchAmount={locked ? 0.02 : 0.2 + noise * 0.5}
            centerFade={0.6}
            edgeFade={0.3}
            interactive
            clickEffect="tear"
            dpr={1.5}
          />
        )}
      </div>

      <div className="relative z-10 flex w-full max-w-4xl flex-col items-center gap-10 text-center">
        <p className="label text-amber">Scene 1 &middot; The receiver</p>
        <h2 id="receiver-title" className="sr-only">The receiver</h2>

        <div className="relative isolate z-20 min-h-[64px] w-full [transform:translateZ(0)]" aria-live="polite">
          {near && (
            <SplitFlapText
              words={words}
              cycleDelay={2600}
              charset="alphanumeric"
              tileColor="#1f1317"
              textColor={locked ? '#9dff7a' : '#f1e6d6'}
              fontSize={boardSize}
              align="center"
              padTo={20}
              loop
              onClick={() => sound.flap()}
            />
          )}
        </div>

        <div className="relative w-full max-w-3xl px-2 pt-8">
          <div aria-hidden className="readout mb-3 flex justify-between text-[11px] text-lettering-muted">
            <span className={locked ? 'text-phosphor' : 'text-amber'}>17.17</span>
            <span>60</span><span>80</span><span>90</span><span>100</span><span>108</span>
          </div>
          {/* the worn spot: where every lost listener before you tuned */}
          <div aria-hidden className="absolute left-2 top-[52px] h-6 w-6 -translate-x-1/2 rounded-full bg-phosphor/20 blur-md" />
          <Slider
            min={17}
            max={108}
            step={0.01}
            value={[freq]}
            onValueChange={(v) => { setFreq(v[0]); if (Math.random() < 0.3) sound.flap(); }}
            thumbLabel="Tuning dial"
            valueText={valueText}
          />
          <p className="readout mt-4 text-sm">
            <span className={locked ? 'text-phosphor' : 'text-ink'}>{freq.toFixed(2)}</span>
            <span className="text-lettering-muted"> MHz &middot; {locked ? 'signal locked' : station ? 'voice detected' : 'static'}</span>
          </p>
          <p className="label mt-2 text-lettering-muted">Drag the needle or use arrow keys. One frequency is worn smooth.</p>
        </div>

        <div className="flex min-h-[90px] items-center justify-center" aria-live="polite">
          {station && !locked && (
            reduced ? (
              <p className="text-2xl tracking-[0.2em] text-lettering">{station.line}</p>
            ) : (
              <FuzzyText fontSize="clamp(20px, 4vw, 44px)" fontWeight={300} fontFamily="Jost Variable, Jost, sans-serif" color="#f1e6d6" baseIntensity={0.25} hoverIntensity={0.6} letterSpacing={6}>
                {station.line}
              </FuzzyText>
            )
          )}
          {locked && (
            <div className="flex flex-col items-center gap-4">
              <BlurIn text="THE ONE FREQUENCY THE STATIC NEVER TOUCHED" className="label text-phosphor" />
              <a href="/" className="label inline-flex min-h-11 items-center border border-phosphor px-5 text-phosphor shadow-[0_0_24px_rgba(157,255,122,.25)] hover:bg-phosphor hover:text-cabinet">
                Follow it home
              </a>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
