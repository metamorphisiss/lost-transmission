'use client';
import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { audio, type Mix } from '@/lib/audio';
import { itemSrc, ITEMS, ITEM_ORDER, findItem, objective, setGame, useGame, type ItemId } from '@/lib/game';
import { useReducedMotion, useUnit } from '@/lib/hooks';
import { HalftoneReveal, SplitFlapText } from './effects';

/** Scroll to a scene the way the station does it: a breath of static, then a slow glide. */
export function goTo(id: string) {
  audio.play('glitch', 0.3);
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function Clock() {
  const [s, setS] = useState<number | null>(null);
  useEffect(() => {
    let v = 16 * 3600 + 59 * 60;
    setS(v);
    const id = setInterval(() => {
      v += 1;
      if (v >= 17 * 3600 + 17 * 60) { v = 16 * 3600 + 17 * 60; audio.play('glitch', 0.4); }
      if (v >= 17 * 3600 + 16 * 60 + 50) audio.play('tick', 0.25);
      setS(v);
    }, 1000);
    return () => clearInterval(id);
  }, []);
  const p = (n: number) => String(n).padStart(2, '0');
  return (
    <span className="text-[length:calc(20*var(--u))] tracking-[0.12em] text-amber" aria-label="Station clock, counting toward the 17:17 sign-off">
      {s === null ? '--:--:--' : `${p(Math.floor(s / 3600))}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`}
      <span className="text-lettering-muted"> / 17:17</span>
    </span>
  );
}

/** A physical power switch. Sound is off until the visitor throws it. */
export function PowerSwitch({ big = false }: { big?: boolean }) {
  const on = useGame((s) => s.power);
  const toggle = async () => {
    const next = !on;
    setGame({ power: next });
    if (next) {
      await audio.setPower(true);
      audio.play('switch', 1);
      audio.play('flicker', 0.5);
      const k = document.querySelector('.klst');
      k?.classList.remove('power-flicker');
      requestAnimationFrame(() => k?.classList.add('power-flicker'));
    } else {
      audio.play('switch', 1);
      setTimeout(() => audio.setPower(false), 120);
    }
  };
  return (
    <button onClick={toggle} role="switch" aria-checked={on} aria-label={on ? 'Power on. Sound is playing. Press to turn it off.' : 'Power off. Turn on for the full transmission, with sound.'} className={`group flex items-center gap-5 text-left ${big ? 'min-h-16' : 'min-h-12'}`}>
      <span className={`relative flex shrink-0 items-start justify-center rounded-[calc(3*var(--u))] border border-lettering-muted bg-gradient-to-b from-[#2c1d21] to-[#140b0e] shadow-[0_4px_0_#0a0506] ${big ? 'h-16 w-10' : 'h-11 w-7'} ${!on && big ? 'hint-pulse' : ''}`}>
        <span className={`absolute left-1/2 w-[62%] -translate-x-1/2 rounded-[calc(2*var(--u))] transition-all duration-200 ${big ? 'h-7' : 'h-5'} ${on ? 'top-1 bg-phosphor shadow-[0_0_14px_#9dff7a]' : 'bottom-1 bg-lettering'}`} />
      </span>
      <span className="flex flex-col gap-1">
        <span className={`tracking-[0.2em] ${big ? 'text-[length:calc(22*var(--u))]' : 'text-[length:calc(18*var(--u))]'} ${on ? 'text-phosphor' : 'text-lettering'}`}>POWER {on ? 'ON' : 'OFF'}</span>
        {big && !on && <span className="text-[length:calc(19*var(--u))] text-amber">Turn on for the full transmission. Headphones help.</span>}
        {big && on && <span className="text-[length:calc(19*var(--u))] text-lettering-muted">The station is listening.</span>}
      </span>
    </button>
  );
}

/** The station's mixing desk: master volume, mute, and separate faders for the building and the effects. */
function Mixer() {
  const on = useGame((s) => s.power);
  const [open, setOpen] = useState(false);
  const [mix, setMixState] = useState<Mix>({ volume: 0.9, ambience: 1, effects: 1, muted: false });
  useEffect(() => { setMixState(audio.getMix()); }, []);
  const set = (next: Partial<Mix>) => { audio.setMix(next); setMixState(audio.getMix()); };
  if (!on) return null;
  const faders: [keyof Omit<Mix, 'muted'>, string][] = [['volume', 'VOLUME'], ['ambience', 'AMBIENCE'], ['effects', 'EFFECTS']];
  return (
    <div className="relative flex items-center gap-2">
      <button onClick={() => set({ muted: !mix.muted })} aria-pressed={mix.muted} className="key key-sm">{mix.muted ? 'UNMUTE' : 'MUTE'}</button>
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="klst-mixer" className="key key-sm">MIX</button>
      <AnimatePresence>
        {open && (
          <motion.div id="klst-mixer" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }} transition={{ duration: 0.25 }} className="absolute bottom-full left-0 mb-3 flex w-[min(320px,calc(100vw-32px))] flex-col gap-4 border border-hairline bg-cabinet/95 p-5 backdrop-blur">
            {faders.map(([k, label]) => (
              <label key={k} className="flex flex-col gap-2">
                <span className="flex justify-between text-[length:calc(16*var(--u))] tracking-[0.18em] text-lettering-muted">{label}<span className="text-amber">{Math.round(mix[k] * 100)}</span></span>
                <input type="range" min={0} max={100} value={Math.round(mix[k] * 100)} onChange={(e) => set({ [k]: Number(e.target.value) / 100 })} disabled={mix.muted} className="h-2 w-full accent-[#9dff7a] disabled:opacity-40" />
              </label>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** The objective strip: always says what the station wants from you next. Click it to go there. */
function Objective() {
  const u = useUnit();
  const st = useGame((s) => s);
  const o = objective(st);
  return (
    <button onClick={() => goTo(o.target)} className="pointer-events-auto group flex items-center gap-4 border border-hairline bg-cabinet/85 px-4 py-2 backdrop-blur-sm hover:border-phosphor/60" aria-label={`Next: ${o.text}. Go there.`}>
      <span className="text-[length:calc(18*var(--u))] tracking-[0.18em] text-lettering-muted">NEXT</span>
      <SplitFlapText text={o.text} charset="ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/ " tileColor="#1a1013" textColor="#9dff7a" fontSize={Math.round(18 * u)} padTo={24} gap={2} tileRadius={1} align="left" loop={false} />
      <span className="text-[length:calc(20*var(--u))] text-phosphor transition group-hover:translate-y-1">&darr;</span>
    </button>
  );
}

function Satchel() {
  const found = useGame((s) => s.found);
  const notes = useGame((s) => s.notes);
  return (
    <div className="pointer-events-auto flex items-center gap-2 border border-hairline bg-cabinet/85 px-2 py-1.5 backdrop-blur-sm">
      <span className="sr-only">Parts found: {found.length} of 6.</span>
      {ITEM_ORDER.map((id) => {
        const has = found.includes(id);
        return (
          <span key={id} title={has ? ITEMS[id].name : 'Not found yet'} className={`relative grid h-12 w-12 place-items-center border ${has ? 'border-phosphor/60 bg-phosphor/5' : 'border-hairline'}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={itemSrc(id)} alt="" className={`h-9 w-9 object-contain ${has ? '' : 'opacity-15 brightness-0 invert-[.3]'}`} />
          </span>
        );
      })}
      <button onClick={() => { setGame({ notes: !notes }); audio.play('typewriter', 0.25, 1.4); }} aria-expanded={notes} className="key key-sm ml-1">NOTES</button>
    </div>
  );
}

function Notes() {
  const notes = useGame((s) => s.notes);
  const found = useGame((s) => s.found);
  return (
    <AnimatePresence>
      {notes && (
        <motion.aside initial={{ opacity: 0, y: 20, filter: 'blur(8px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} exit={{ opacity: 0, y: 10, filter: 'blur(6px)' }} transition={{ duration: 0.5 }} aria-label="The operator's notes" className="pointer-events-auto fixed bottom-28 left-1/2 z-[60] w-[min(760px,calc(100vw-32px))] -translate-x-1/2 border border-hairline bg-cabinet/95 p-8 backdrop-blur">
          <p className="text-[length:calc(20*var(--u))] tracking-[0.18em] text-amber">THE OPERATOR&rsquo;S NOTES &middot; 30.11.1975</p>
          <p className="mt-4 text-[length:calc(21*var(--u))] leading-9 text-lettering-muted">A boy is lost between the pages. I took the radio apart so it could not take anyone else. Six pieces. Put them back together, and it will bring you home. Bring him too.</p>
          <ol className="mt-6 flex flex-col gap-4">
            {ITEM_ORDER.map((id, i) => {
              const has = found.includes(id);
              return (
                <li key={id} className={`grid grid-cols-[calc(36*var(--u))_1fr] gap-2 text-[length:calc(21*var(--u))] leading-8 ${has ? 'text-lettering-muted line-through decoration-hairline' : 'text-lettering'}`}>
                  <span className="text-amber">{i + 1}.</span>
                  <span><span className="text-lettering-muted">{ITEMS[id].where}.</span> {ITEMS[id].riddle}</span>
                </li>
              );
            })}
          </ol>
          <button onClick={() => setGame({ notes: false })} className="key key-sm mt-6">CLOSE</button>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

/** The moment a part is found: the world freezes, the part resolves out of dots, its name clacks in, and the way on is shown. */
function Discovery() {
  const u = useUnit();
  const id = useGame((s) => s.discovery);
  const st = useGame((s) => s);
  const reduced = useReducedMotion();
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!id) return;
    audio.play('glitch', 0.5);
    setTimeout(() => audio.play('click', 0.9), 250);
    setTimeout(() => audio.play('whisper2', 0.6), 500);
    btn.current?.focus();
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setGame({ discovery: null }); };
    addEventListener('keydown', esc);
    return () => removeEventListener('keydown', esc);
  }, [id]);
  const next = objective(st);
  const follow = () => { setGame({ discovery: null, openRoom: null }); setTimeout(() => goTo(next.target), 350); };
  return (
    <AnimatePresence>
      {id && (
        <motion.div role="dialog" aria-modal="true" aria-label={`Found: ${ITEMS[id].name}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, filter: 'blur(10px)' }} transition={{ duration: 0.6 }} className="fixed inset-0 z-[65] grid place-items-center bg-cabinet/90 px-4 backdrop-blur-md backdrop-grayscale">
          <div className="flex flex-col items-center gap-7 text-center">
            <p className="text-[length:calc(20*var(--u))] tracking-[0.22em] text-amber">PART {st.found.length} OF 6 RECOVERED</p>
            <div className="relative h-[min(340px,60vw)] w-[min(340px,60vw)]">
              {reduced ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={itemSrc(id)} alt="" className="h-full w-full object-contain" />
              ) : (
                <HalftoneReveal src={itemSrc(id)} fit="contain" mode="color" shape="dot" cellSize={5} paperColor="#12090c" revealRadius={160} wander intro linger={0.9} style={{ minHeight: 0 }} />
              )}
            </div>
            <div className="min-h-[calc(56*var(--u))]"><SplitFlapText text={ITEMS[id].name.toUpperCase()} charset="alpha" tileColor="#1f1317" textColor="#f1e6d6" fontSize={Math.round(34 * u)} padTo={14} loop={false} /></div>
            {ITEMS[id].engraved && <p className="text-[length:calc(22*var(--u))] text-lettering-muted">Engraved on it: <span className="f-display text-4xl text-amber">{ITEMS[id].engraved}</span></p>}
            <div className="flex flex-wrap justify-center gap-5 pt-2">
              <button ref={btn} onClick={follow} className="key key-go">Follow the signal &darr;</button>
              <button onClick={() => setGame({ discovery: null })} className="key key-sm">Stay here</button>
            </div>
            <p className="text-[length:calc(19*var(--u))] text-lettering-muted">Next: {next.text.toLowerCase()}</p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** If nothing is found for a while, the operator whispers the riddle for the next part. */
function Whisper() {
  const st = useGame((s) => s);
  const [show, setShow] = useState(false);
  const next = ITEM_ORDER.find((id) => !st.found.includes(id));
  useEffect(() => {
    setShow(false);
    if (!next) return;
    const t = setTimeout(() => { setShow(true); audio.play('whispers', 0.35, 0.9); }, 35000);
    return () => clearTimeout(t);
  }, [next, st.found.length, st.fragments.length]);
  return (
    <AnimatePresence>
      {show && next && !st.discovery && !st.openRoom && (
        <motion.div initial={{ opacity: 0, x: 30, filter: 'blur(8px)' }} animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }} exit={{ opacity: 0 }} transition={{ duration: 1.2 }} className="pointer-events-auto fixed right-6 top-24 z-[58] max-w-[calc(440*var(--u))] border-l-2 border-ink bg-cabinet/90 p-5 backdrop-blur" role="status">
          <p className="text-[length:calc(18*var(--u))] tracking-[0.18em] text-ink">THE OPERATOR WHISPERS</p>
          <p className="mt-2 text-[length:calc(22*var(--u))] leading-9 text-lettering">&ldquo;{ITEMS[next].riddle}&rdquo;</p>
          <button onClick={() => setShow(false)} className="mt-2 text-[length:calc(18*var(--u))] text-lettering-muted underline underline-offset-4">dismiss</button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** A hidden part. */
export function HiddenItem({ id, className = '', children, label }: { id: ItemId; className?: string; children?: React.ReactNode; label?: string }) {
  const found = useGame((s) => s.found.includes(id));
  if (found) return null;
  return (
    <button data-hidden-item={id} onClick={() => findItem(id)} aria-label={label || 'Something strange: pick it up'} className={`group ${className}`}>
      {children ?? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={itemSrc(id)} alt="" className="h-full w-full object-contain opacity-70 transition duration-500 group-hover:opacity-100 group-hover:drop-shadow-[0_0_16px_#9dff7a] group-focus-visible:opacity-100" />
      )}
    </button>
  );
}

export function Chrome() {
  const room = useGame((s) => s.openRoom);
  const call = useGame((s) => s.calling);
  if (room || call) return <><Notes /><Discovery /></>;
  return (
    <>
      <header className="pointer-events-none fixed inset-x-0 top-0 z-50 flex items-start justify-between gap-4 px-6 pt-4 sm:px-10">
        <a href="/" className="key key-sm pointer-events-auto">&larr; Home</a>
        <div className="hidden lg:block"><Objective /></div>
        <div className="pointer-events-auto flex min-h-12 items-center"><Clock /></div>
      </header>
      <footer className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex items-end justify-between gap-3 px-6 pb-4 sm:px-10">
        <div className="pointer-events-auto flex items-end gap-4"><PowerSwitch /><Mixer /></div>
        <Satchel />
        <a href="#exit" className="pointer-events-auto inline-flex min-h-12 items-center text-[length:calc(18*var(--u))] tracking-[0.18em] text-lettering-muted hover:text-lettering">SKIP &darr;</a>
      </footer>
      <Notes />
      <Discovery />
      <Whisper />
    </>
  );
}
