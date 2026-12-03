'use client';
import { Reveal } from '@/components/chrome/Reveal';
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { audio } from '@/lib/audio';
import { setGame, useGame } from '@/lib/game';
import { OPERATOR, QUIZ } from '@/lib/story';
import { useReducedMotion } from '@/lib/hooks';
import { BlurIn } from '@/components/chrome/BlurIn';
import { HalftoneReveal } from './effects';
import { HiddenItem, goTo } from './Chrome';

type Phase = 'ringing' | 'talking' | 'closed';
type Line = { who: 'op' | 'you'; text: string };

/** The call takes over the screen. He only trusts someone who listened, so he asks what you heard. */
function CallOverlay() {
  const reduced = useReducedMotion();
  const calling = useGame((s) => s.calling);
  const power = useGame((s) => s.power);
  const hasValve = useGame((s) => s.found.includes('valve'));
  const [phase, setPhase] = useState<Phase>('ringing');
  const [log, setLog] = useState<Line[]>([]);
  const [q, setQ] = useState<number | null>(null); // which question is waiting for an answer
  const [speaking, setSpeaking] = useState(false);
  const [passed, setPassed] = useState(false);
  const [failed, setFailed] = useState(false);
  const timers = useRef<number[]>([]);
  const logEnd = useRef<HTMLDivElement>(null);

  const clear = () => { timers.current.forEach(clearTimeout); timers.current = []; };

  useEffect(() => {
    if (!calling) return;
    clear();
    setPhase('ringing'); setLog([]); setQ(null); setPassed(false); setFailed(false); setSpeaking(false);
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; clear(); };
  }, [calling]);
  useEffect(() => {
    if (calling && phase === 'ringing' && power) audio.loop('ring', 'ring', 0.6);
    else audio.stopLoop('ring');
    return () => audio.stopLoop('ring');
  }, [calling, phase, power]);
  useEffect(() => { logEnd.current?.scrollIntoView({ block: 'end', behavior: reduced ? 'auto' : 'smooth' }); }, [log, q, reduced]);
  useEffect(() => {
    if (!calling) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') hangUp(); };
    addEventListener('keydown', esc);
    return () => removeEventListener('keydown', esc);
  });

  /** He speaks a few lines, one after another, then `then` runs. */
  const say = (lines: string[], then: () => void) => {
    setQ(null);
    setSpeaking(true);
    audio.loop('voice', 'whispers', 0.35, 0.85, 2400);
    lines.forEach((l, i) => timers.current.push(window.setTimeout(() => { setLog((c) => [...c, { who: 'op', text: l }]); audio.play('whisper2', 0.35, 0.7 + Math.random() * 0.2); }, 500 + i * 1800)));
    timers.current.push(window.setTimeout(() => { setSpeaking(false); audio.loop('voice', 'whispers', 0); then(); }, 500 + lines.length * 1800 + 200));
  };

  const ask = (i: number) => { setQ(i); };
  const answer = () => {
    setPhase('talking'); audio.stopLoop('ring'); audio.play('pickup', 0.9);
    say(['KLST.', 'You have been listening. Good.', 'Many reach this desk. Few hear him out. Tell me what you heard.'], () => ask(0));
  };
  const choose = (i: number, optionIdx: number) => {
    const quiz = QUIZ[i];
    setLog((c) => [...c, { who: 'you', text: quiz.options[optionIdx] }]);
    audio.play('click', 0.3);
    if (optionIdx !== quiz.answer) {
      setFailed(true);
      say(['No.', 'That is not what I heard. Listen again.'], () => { audio.play('hangup', 0.8); setPhase('closed'); });
      return;
    }
    if (i < QUIZ.length - 1) { say([i === 0 ? 'Yes. Half past four, nearly.' : 'Yes. Where he stood and waited.'], () => ask(i + 1)); return; }
    say(['Yes. All of it.', 'His mother is at the front window. She has left the light on.', 'Take this. The valve was by the phone. It is still warm.'], () => { setPassed(true); setPhase('closed'); audio.play('hangup', 0.5); });
  };
  const hangUp = () => { audio.play('hangup', 0.8); clear(); audio.loop('voice', 'whispers', 0); setGame({ calling: false, called: passed }); };

  return (
    <AnimatePresence>
      {calling && (
        <motion.div role="dialog" aria-modal="true" aria-label="Incoming call from KLST" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} className="fixed inset-0 z-[62] grid bg-black">
          <div className="mx-auto grid h-dvh w-full max-w-[1680px] gap-10 px-6 py-8 sm:px-10 lg:grid-cols-[minmax(300px,440px)_1fr]">
            <figure className={`relative mx-auto hidden aspect-[269/500] h-[min(78vh,760px)] self-center lg:block ${phase === 'ringing' && !reduced ? 'shake' : ''}`}>
              {!reduced ? (
                <HalftoneReveal src="/operator.webp" fit="contain" mode="duotone" shape="dot" cellSize={7} inkColor="#f1e6d6" accentColor="#ff5c61" paperColor="#000000" revealRadius={150} softness={0.6} linger={0.4} reverse intro style={{ minHeight: 0 }} />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src="/operator.webp" alt="" className="h-full w-full object-contain" />
              )}
              <span className="sr-only">The night operator: a man in a rust pinstripe suit whose head is a cluster of eyeballs.</span>
            </figure>

            <div className="flex min-h-0 flex-col justify-center gap-5 self-stretch overflow-hidden">
              <p className="text-[length:calc(19*var(--u))] tracking-[0.14em] text-ink"><span className="blink-rec">&#9679;</span> {phase === 'ringing' ? 'Incoming call' : phase === 'talking' ? 'Connected' : 'Line closed'} &middot; KLST &middot; 30.11.1975</p>
              <h2 className={`f-display leading-none ${phase === 'ringing' ? 'text-[clamp(52px,6.8vw,116px)]' : 'text-[clamp(38px,4.4vw,70px)]'} ${phase === 'ringing' && !reduced ? 'shake' : ''}`}>{phase === 'ringing' ? 'the station is calling' : OPERATOR.toLowerCase()}</h2>

              {phase === 'ringing' && (
                <div className="flex flex-col gap-6">
                  <p className="text-[length:calc(22*var(--u))] text-lettering-muted">It rang because you found where he is. Pick up.</p>
                  <div className="flex items-center gap-6">
                    <button onClick={answer} className="key key-go" autoFocus>Pick up</button>
                    <button onClick={hangUp} className="link">Let it ring</button>
                  </div>
                </div>
              )}

              {phase !== 'ringing' && (
                <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto border border-hairline bg-cabinet/60 p-6 text-left" aria-live="polite">
                  {log.map((l, i) => (
                    <p key={i} className={`text-[length:calc(22*var(--u))] leading-9 ${l.who === 'you' ? 'self-end text-ink' : 'text-lettering'}`}>
                      {l.who === 'you' ? <>&mdash; {l.text}</> : <BlurIn text={l.text} />}
                    </p>
                  ))}
                  {speaking && <span className="text-[length:calc(22*var(--u))] text-static">&middot; &middot; &middot;</span>}
                  {q !== null && phase === 'talking' && (
                    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-2 flex flex-col gap-3">
                      <p className="text-[length:calc(21*var(--u))] text-lettering-muted">{QUIZ[q].q} <span className="text-[length:calc(17*var(--u))]">(Your notes list what you heard.)</span></p>
                      <div className="flex flex-wrap gap-3">
                        {QUIZ[q].options.map((o, oi) => <button key={o} onClick={() => choose(q, oi)} className="key key-sm">{o}</button>)}
                      </div>
                    </motion.div>
                  )}
                  <div ref={logEnd} />
                </div>
              )}

              <div className="flex flex-wrap items-center gap-6">
                {phase === 'closed' && passed && !hasValve && (
                  <motion.div initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1.2 }} className="flex items-center gap-4">
                    <HiddenItem id="valve" className="hint-pulse h-24 w-24 rounded-full" label="The warm valve by the phone. Pick it up." />
                    <span className="text-[length:calc(22*var(--u))] text-lettering">Pick up the valve by the phone.</span>
                  </motion.div>
                )}
                {phase === 'talking' && <button onClick={hangUp} className="link">Hang up</button>}
                {phase === 'closed' && (passed ? hasValve && <button onClick={hangUp} className="key key-go">Put the phone down</button> : <button onClick={hangUp} className="key key-go">{failed ? 'Put the phone down and listen again' : 'Put the phone down'}</button>)}
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Chapter 2: the phone rings only for someone who has heard the five voices. */
export function Call() {
  const called = useGame((s) => s.called);
  const heard = useGame((s) => s.fragments.length);
  const hasValve = useGame((s) => s.found.includes('valve'));
  const located = useGame((s) => s.located);
  const ready = heard >= 5 && located;
  const room = useGame((s) => s.openRoom);
  const calling = useGame((s) => s.calling);
  const rang = useRef(false);

  // The moment the fifth voice comes clear the station rings by itself, once.
  // It waits if a room is open or the visitor is mid-call.
  useEffect(() => {
    if (!ready || called || rang.current || room || calling) return;
    const t = window.setTimeout(() => { rang.current = true; setGame({ calling: true }); }, 2800);
    return () => clearTimeout(t);
  }, [ready, called, room, calling]);

  return (
    <section id="call" aria-labelledby="call-title" className="relative flex min-h-[80dvh] flex-col items-center justify-center gap-6 px-6 text-center">
      <p className="text-[length:calc(19*var(--u))] tracking-[0.14em] text-amber">Chapter 2 &middot; The operator</p>
      <h2 id="call-title" className="f-display text-[clamp(46px,6.6vw,108px)] leading-tight"><BlurIn text={called ? 'the line is quiet' : ready ? 'the line is ringing' : 'the line is dead'} /></h2>
      <p className="max-w-xl text-[length:calc(22*var(--u))] leading-9 text-lettering-muted">
        {called ? (hasValve ? 'He took the valve from the desk and set it by the phone. You have it now.' : 'You left something warm by the phone.')
          : ready ? 'Someone is waiting on the other end. He will ask what you heard.'
          : `The station only rings for someone who has taken the whole night's calls and found where he is. ${heard} of 5 calls so far.`}
      </p>
      {ready ? (
        <button onClick={() => setGame({ calling: true })} className="key key-go">{called ? 'Call back' : 'Pick up'}</button>
      ) : (
        <button onClick={() => goTo('receiver')} className="link">Back to the desk</button>
      )}
      <CallOverlay />
    </section>
  );
}
