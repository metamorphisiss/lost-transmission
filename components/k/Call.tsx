'use client';
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { audio } from '@/lib/audio';
import { game, setGame, useGame } from '@/lib/game';
import { usePath, useReducedMotion } from '@/lib/hooks';
import { BlurIn } from '@/components/chrome/BlurIn';
import { HalftoneReveal, SlideCommit } from './effects';
import { HiddenItem } from './Chrome';

type Node = { say: (path: string) => string[]; choices?: { label: string; next: string }[]; valve?: boolean; end?: boolean };

/** He thinks you might be the boy. */
const SCRIPT: Record<string, Node> = {
  start: { say: () => ['KLST.', 'Is that you?', 'Are you the boy?'], choices: [{ label: "Who's asking?", next: 'who' }, { label: "I'm not him.", next: 'not' }] },
  who: { say: () => ['The night operator.', 'I have been on this line since 1975.'], choices: [{ label: 'Why did you call me?', next: 'path' }] },
  not: { say: () => ['No. You never are.', 'But you came the same way he did.'], choices: [{ label: 'What way?', next: 'path' }] },
  path: {
    say: (p) => [`You asked for ${p}.`, 'He asked for a page nobody built, too.', 'Same hour. Same static.'],
    choices: [{ label: 'Where is he?', next: 'where' }, { label: 'Can you send me back?', next: 'back' }],
  },
  where: { say: () => ['Somewhere between the pages.', 'His mother called at 16:31. I tried to reach him on the air.', 'Then something knocked on the door.'], choices: [{ label: 'What did you do?', next: 'apart' }] },
  back: { say: () => ['Not on this set.', 'I took it apart, so it could not take anyone else.'], choices: [{ label: 'Then how do I get home?', next: 'apart' }] },
  apart: { say: () => ['Six pieces. I hid them where the night left them.', 'The valve is still warm.', 'It is right here. By the phone.'], valve: true, choices: [{ label: 'What year is it?', next: 'year' }, { label: "I'll find the rest.", next: 'bye' }] },
  year: { say: () => ['1975.', 'It is always 1975, at sixteen minutes past five.'], choices: [{ label: "I'll find the rest.", next: 'bye' }] },
  bye: { say: () => ['If you find him,', 'take him with you.'], end: true },
};

/** The call takes over the whole screen. You cannot scroll past a ringing phone. */
function CallOverlay() {
  const reduced = useReducedMotion();
  const path = usePath() || '/';
  const calling = useGame((s) => s.calling);
  const power = useGame((s) => s.power);
  const hasValve = useGame((s) => s.found.includes('valve'));
  const [phase, setPhase] = useState<'ringing' | 'talking' | 'closed'>('ringing');
  const [log, setLog] = useState<{ who: 'op' | 'you'; text: string }[]>([]);
  const [node, setNode] = useState<string | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [showValve, setShowValve] = useState(false);
  const timers = useRef<number[]>([]);
  const logEnd = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!calling) return;
    setPhase('ringing'); setLog([]); setNode(null);
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, [calling]);
  useEffect(() => {
    if (calling && phase === 'ringing' && power) audio.loop('ring', 'ring', 0.6);
    else audio.stopLoop('ring');
    return () => audio.stopLoop('ring');
  }, [calling, phase, power]);
  useEffect(() => { logEnd.current?.scrollIntoView({ block: 'end', behavior: 'smooth' }); }, [log, node]);

  const run = (key: string) => {
    const n = SCRIPT[key];
    const lines = n.say(path);
    setNode(null);
    setSpeaking(true);
    audio.loop('voice', 'whispers', 0.35, 0.85, 2400);
    lines.forEach((l, i) => timers.current.push(window.setTimeout(() => { setLog((c) => [...c, { who: 'op', text: l }]); audio.play('whisper2', 0.35, 0.7 + Math.random() * 0.2); }, 600 + i * 1900)));
    timers.current.push(window.setTimeout(() => {
      setSpeaking(false);
      audio.loop('voice', 'whispers', 0);
      if (n.valve) setShowValve(true);
      if (n.end) { audio.play('hangup', 0.8); setPhase('closed'); } else setNode(key);
    }, 600 + lines.length * 1900 + 300));
  };
  const answer = () => { setPhase('talking'); audio.stopLoop('ring'); audio.play('pickup', 0.9); run('start'); };
  const decline = () => {
    audio.play('hangup', 0.6);
    setGame({ calling: false });
    // it rings back
    setTimeout(() => { if (!game().called && document.getElementById('call')?.getBoundingClientRect().top! < innerHeight) setGame({ calling: true }); }, 15000);
  };
  const choose = (label: string, next: string) => { setLog((c) => [...c, { who: 'you', text: label }]); audio.play('click', 0.3); run(next); };
  const close = () => { timers.current.forEach(clearTimeout); audio.loop('voice', 'whispers', 0); setGame({ calling: false, called: true }); };

  return (
    <AnimatePresence>
      {calling && (
        <motion.div role="dialog" aria-modal="true" aria-label="Incoming call from KLST" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, filter: 'blur(12px)' }} transition={{ duration: 0.25 }} className="fixed inset-0 z-[62] grid bg-black">
          <div className="mx-auto grid h-dvh w-full max-w-7xl gap-10 px-8 py-10 lg:grid-cols-[minmax(300px,440px)_1fr]">
            <figure className={`relative mx-auto aspect-[269/500] h-[min(78vh,760px)] self-center ${phase === 'ringing' && !reduced ? 'shake' : ''}`}>
              {!reduced ? (
                <HalftoneReveal src="/operator.webp" fit="contain" mode="duotone" shape="dot" cellSize={7} inkColor="#f1e6d6" accentColor="#ff5c61" paperColor="#000000" revealRadius={150} softness={0.6} linger={0.4} reverse intro style={{ minHeight: 0 }} />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src="/operator.webp" alt="" className="h-full w-full object-contain" />
              )}
              <span className="sr-only">The night operator: a man in a rust pinstripe suit whose head is a cluster of eyeballs.</span>
            </figure>

            <div className="flex min-h-0 flex-col justify-center gap-5 self-stretch overflow-hidden">
              <p className="text-[length:calc(20px*var(--ks))] tracking-[0.2em] text-ink"><span className="blink-rec">&#9679;</span> {phase === 'ringing' ? 'INCOMING CALL' : phase === 'talking' ? 'CONNECTED' : 'LINE CLOSED'} &middot; KLST &middot; 30.11.1975</p>
              <h2 className={`f-display leading-none ${phase === 'ringing' ? 'text-[clamp(34px,4.6vw,76px)]' : 'text-[clamp(26px,3vw,46px)]'} ${phase === 'ringing' && !reduced ? 'shake' : ''}`}>{phase === 'ringing' ? 'the station is calling' : 'the night operator'}</h2>

              {phase === 'ringing' && (
                <div className="flex flex-col gap-6">
                  <p className="text-[length:calc(22px*var(--ks))] text-lettering-muted">It has been calling since 1975.</p>
                  <SlideCommit label="slide to answer" doneLabel="connected" onConfirm={() => new Promise((r) => setTimeout(r, 300))} onDone={answer} trackColor="#1f1317" handleColor="#9dff7a" successColor="#9dff7a" width={420} height={72} radius={4} />
                  <div className="flex gap-5">
                    <button onClick={answer} className="key key-go">Answer</button>
                    <button onClick={decline} className="key">Decline</button>
                  </div>
                </div>
              )}

              {phase !== 'ringing' && (
                <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto border border-hairline bg-cabinet/60 p-6 text-left" aria-live="polite">
                  {log.map((l, i) => (
                    <p key={i} className={`text-[length:calc(22px*var(--ks))] leading-9 ${l.who === 'you' ? 'self-end text-amber' : 'text-lettering'}`}>
                      {l.who === 'you' ? `— ${l.text}` : l.text.includes(path) ? <>You asked for <span className="text-ink">{path}</span>.</> : <BlurIn text={l.text} />}
                    </p>
                  ))}
                  {speaking && <span className="text-[length:calc(22px*var(--ks))] text-static">&middot; &middot; &middot;</span>}
                  {node && SCRIPT[node].choices && (
                    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-2 flex flex-wrap gap-4">
                      {SCRIPT[node].choices!.map((c) => <button key={c.label} onClick={() => choose(c.label, c.next)} className="key key-sm">{c.label}</button>)}
                    </motion.div>
                  )}
                  <div ref={logEnd} />
                </div>
              )}

              <div className="flex flex-wrap items-center gap-6">
                {showValve && !hasValve && (
                  <motion.div initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 2 }} className="flex items-center gap-4">
                    <HiddenItem id="valve" className="hint-pulse h-24 w-24 rounded-full" label="A warm valve by the phone. Pick it up." />
                    <span className="text-[length:calc(22px*var(--ks))] text-amber">by the phone, still warm</span>
                  </motion.div>
                )}
                {phase === 'talking' && <button onClick={() => { audio.play('hangup', 0.8); close(); }} className="key key-sm">Hang up</button>}
                {phase === 'closed' && <button onClick={close} className="key key-go">Put the phone down</button>}
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Scene 2: as soon as you reach it, the phone rings and takes over the screen. */
export function Call() {
  const ref = useRef<HTMLElement>(null);
  const called = useGame((s) => s.called);
  const hasValve = useGame((s) => s.found.includes('valve'));
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !game().called && !game().calling && !game().openRoom) { audio.play('glitch', 0.6); setGame({ calling: true }); }
    }, { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <section ref={ref} id="call" aria-labelledby="call-title" className="relative flex min-h-[80dvh] flex-col items-center justify-center gap-8 px-6 text-center">
      <p className="text-[length:calc(20px*var(--ks))] tracking-[0.2em] text-amber">II &middot; THE CALL</p>
      <h2 id="call-title" className="f-display text-[clamp(30px,4.4vw,68px)] leading-tight">{called ? 'the line is quiet' : 'the line is ringing'}</h2>
      <p className="max-w-xl text-[length:calc(22px*var(--ks))] text-lettering-muted">{called ? (hasValve ? 'He said to bring the boy home.' : 'You left something warm by the phone.') : 'Someone is waiting on the other end.'}</p>
      <button onClick={() => setGame({ calling: true })} className="key">{called ? 'Call back' : 'Pick up'}</button>
      <CallOverlay />
    </section>
  );
}
