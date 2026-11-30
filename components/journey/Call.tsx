'use client';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { BlurIn } from '@/components/chrome/BlurIn';
import { DottedFrame } from '@/components/chrome/DottedFrame';
import { useNear, usePath, useReducedMotion } from '@/lib/hooks';
import { sound } from '@/lib/sound';
import { useStore } from '@/lib/store';
import { HalftoneReveal, ParticleText, SlideCommit } from './effects';

const MAIN = (path: string) => [
  'This is the night operator of K L S T.',
  'If you can hear this, you followed a road that was never built.',
  `You asked for ${path}.`,
  'There is nothing at that address. Not anymore. Not yet.',
  "Don't stay too long. The clocks here run back to seventeen seventeen.",
  'There is one frequency the static never touched. It leads home.',
];
const CALLBACKS = [
  ['You called back.', 'Nobody calls back.', 'Go home before the hour repeats.'],
  ["I can see you. I've always been able to see you.", 'The ticket is at the end of the hall.'],
];
const SECRET = ['Seventeen seventeen.', 'You found the worn frequency.', 'Thank you for listening. K L S T, signing off.'];

/** Scene 2: the call. The station rings you, and the night operator reads the final broadcast. */
export function Call() {
  const [ref, near] = useNear<HTMLElement>();
  const reduced = useReducedMotion();
  const path = usePath() || '/';
  const soundOn = useStore((s) => s.sound);
  const secret = useStore((s) => s.secret);
  const [phase, setPhase] = useState<'ringing' | 'talking' | 'ended'>('ringing');
  const [lines, setLines] = useState<string[]>([]);
  const [calls, setCalls] = useState(0);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    if (near && phase === 'ringing' && soundOn) sound.startRing();
    else sound.stopRing();
    return () => sound.stopRing();
  }, [near, phase, soundOn]);

  const play = (script: string[]) => {
    timers.current.forEach(clearTimeout);
    setLines([]);
    setPhase('talking');
    sound.pickup();
    script.forEach((l, i) => {
      timers.current.push(window.setTimeout(() => {
        setLines((cur) => [...cur, l]);
        sound.speak(l.replace(path, 'something that is not here'));
      }, 900 + i * 3400));
    });
    timers.current.push(window.setTimeout(() => setPhase('ended'), 900 + script.length * 3400 + 1200));
  };

  const answer = () => play(secret ? [...MAIN(path), ...SECRET] : MAIN(path));
  const callBack = () => { play(CALLBACKS[calls % 2]); setCalls((c) => c + 1); };
  const hangUp = () => { timers.current.forEach(clearTimeout); window.speechSynthesis?.cancel(); sound.hangup(); setPhase('ended'); };

  return (
    <section ref={ref} id="call" aria-labelledby="call-title" className="relative flex min-h-dvh items-center justify-center overflow-hidden px-4 py-24">
      <div className="relative z-10 grid w-full max-w-6xl items-center gap-12 md:grid-cols-[1fr_1.1fr]">
        {/* the operator, only visible where you look */}
        <figure className="relative mx-auto aspect-[269/500] w-full max-w-[320px]">
          {near && !reduced ? (
            <HalftoneReveal
              src="/operator.webp"
              fit="contain"
              mode="duotone"
              shape="dot"
              cellSize={7}
              inkColor="#f1e6d6"
              accentColor="#ff5c61"
              paperColor="#12090c"
              revealRadius={110}
              softness={0.5}
              linger={0.6}
              wander
              intro
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src="/operator.webp" alt="" className="h-full w-full object-contain opacity-80 grayscale" />
          )}
          <figcaption className="label mt-3 text-center text-lettering-muted">
            The night operator. Move your cursor over him to see him clearly.
          </figcaption>
          <span className="sr-only">The night operator: a man in a rust pinstripe suit whose head is a cluster of eyeballs.</span>
        </figure>

        <div className="relative flex flex-col items-start gap-8 p-6 sm:p-10">
          <DottedFrame />
          <p className="label text-amber">Scene 2 &middot; The call</p>
          <h2 id="call-title" className={`label text-lg text-lettering ${phase === 'ringing' && !reduced ? 'ringing' : ''}`}>
            {phase === 'ringing' ? 'Incoming call · KLST' : phase === 'talking' ? 'Connected · KLST' : 'Line closed'}
          </h2>

          {phase === 'ringing' && (
            <div className="flex flex-col gap-4">
              {near && (
                <SlideCommit
                  label="Slide to answer"
                  doneLabel="Connected"
                  onConfirm={() => new Promise((r) => setTimeout(r, 500))}
                  onDone={answer}
                  trackColor="#1f1317"
                  handleColor="#f1e6d6"
                  successColor="#9dff7a"
                  width={280}
                  height={52}
                  radius={0}
                />
              )}
              <Button variant="ghost" onClick={answer} className="self-start px-0">Or press to answer</Button>
              {!soundOn && <p className="label text-lettering-muted">Turn sound on to hear him. The words appear either way.</p>}
            </div>
          )}

          <div aria-live="polite" className="flex min-h-[220px] flex-col gap-3">
            {lines.map((l, i) => (
              <p key={i + l} className="text-[17px] leading-[26px] text-lettering">
                {l.includes(path) ? (
                  <>You asked for <span className="readout text-ink">{path}</span>.</>
                ) : (
                  <BlurIn text={l} />
                )}
              </p>
            ))}
          </div>

          {phase === 'talking' && <Button variant="ghost" className="px-0" onClick={hangUp}>Hang up</Button>}

          {phase === 'ended' && (
            <div className="flex w-full flex-col gap-6">
              <div className="h-[120px] w-full" aria-hidden>
                {!reduced && <ParticleText text="HOME" color="#9dff7a" highlightColor="#f1e6d6" fontFamily="Jost Variable, Jost, sans-serif" fontWeight={300} fontSize={96} particleSize={2} intro="gather" pointerRepel={1} idleDrift={0.6} clickBurst />}
              </div>
              <div className="flex flex-wrap gap-4">
                <Button variant="home" asChild><a href="/">Go home</a></Button>
                <Button onClick={callBack}>Call back</Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
