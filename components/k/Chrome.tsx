'use client';
import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { audio, type Mix } from '@/lib/audio';
import { itemSrc, ITEMS, ITEM_ORDER, findItem, game, objective, setGame, useGame, type ItemId } from '@/lib/game';
import { ITEM_LINE, NOTICE, VOICES, noticeIndex } from '@/lib/story';
import { useReducedMotion, useUnit } from '@/lib/hooks';
import { HalftoneReveal, SplitFlapText } from './effects';

/** Scroll to a scene the way the station does it: a breath of static, then a slow glide. */
export function goTo(id: string) {
  audio.play('glitch', 0.3);
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

const SIGNOFF = 17 * 3600 + 17 * 60;

/** Counts toward the 17:17 sign-off and holds there. Only finishing the notice lets it tick to 17:18. */
function Clock() {
  const [s, setS] = useState<number | null>(null);
  const delivered = useGame((g) => g.delivered);
  const sec = useRef(16 * 3600 + 59 * 60);
  useEffect(() => {
    setS(sec.current);
    const id = setInterval(() => {
      if (!game().delivered && sec.current >= SIGNOFF) return; // held at 17:17
      sec.current += 1;
      if (!game().delivered && sec.current >= SIGNOFF - 10) audio.play('tick', 0.2);
      setS(sec.current);
    }, 1000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => { if (delivered) { sec.current = SIGNOFF + 60; setS(sec.current); audio.play('tick', 0.5); } }, [delivered]);
  const p = (n: number) => String(n).padStart(2, '0');
  const held = s !== null && s >= SIGNOFF && !delivered;
  return (
    <span className={`text-[length:calc(19*var(--u))] tracking-[0.1em] ${delivered ? 'text-phosphor' : 'text-amber'} ${held ? 'blink-rec' : ''}`} aria-label={delivered ? 'Station clock: past 17:17. The station is back on the air.' : 'Station clock, held at the 17:17 sign-off'}>
      {s === null ? '--:--:--' : `${p(Math.floor(s / 3600))}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`}
      {!delivered && <span className="text-lettering-muted"> / 17:17</span>}
    </span>
  );
}

/** The speaker switch. Sound is off until the visitor turns it on, and turning it off is the mute. */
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
    <button onClick={toggle} role="switch" aria-checked={on} aria-label={on ? 'Speaker on. Press to mute all sound.' : 'Speaker off. Press to turn the sound on.'} className={`group flex items-center gap-4 text-left ${big ? 'min-h-14' : 'min-h-11'}`}>
      <span aria-hidden className={`relative inline-flex shrink-0 items-center rounded-full border transition-colors ${big ? 'h-8 w-14' : 'h-6 w-10'} ${on ? 'border-phosphor bg-phosphor/15' : 'border-lettering-muted'} ${!on && big ? 'hint-pulse' : ''}`}>
        <span className={`absolute rounded-full transition-all duration-200 ${big ? 'h-5 w-5' : 'h-4 w-4'} ${on ? (big ? 'left-8 bg-phosphor' : 'left-5 bg-phosphor') : 'left-1.5 bg-lettering'}`} />
      </span>
      <span className="flex flex-col gap-0.5">
        <span className={`whitespace-nowrap tracking-[0.14em] ${big ? 'text-[length:calc(21*var(--u))]' : 'text-[length:calc(17*var(--u))]'} ${on ? 'text-phosphor' : 'text-lettering'}`}>Speaker {on ? 'on' : 'off'}</span>
        {big && !on && <span className="text-[length:calc(19*var(--u))] text-lettering-muted">Sound is off. Turn the speaker on to hear the station. Headphones help.</span>}
        {big && on && <span className="text-[length:calc(19*var(--u))] text-lettering-muted">The station is listening.</span>}
      </span>
    </button>
  );
}

/** Levels: separate faders for the building and the effects. (Speaker off is the mute.) */
function Mixer() {
  const on = useGame((s) => s.power);
  const [open, setOpen] = useState(false);
  const [mix, setMixState] = useState<Mix>({ volume: 0.9, ambience: 1, effects: 1, muted: false });
  useEffect(() => { setMixState(audio.getMix()); }, []);
  const set = (next: Partial<Mix>) => { audio.setMix(next); setMixState(audio.getMix()); };
  if (!on) return null;
  const faders: [keyof Omit<Mix, 'muted'>, string][] = [['volume', 'Volume'], ['ambience', 'Ambience'], ['effects', 'Effects']];
  return (
    <div className="relative flex items-center">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="klst-mixer" className="link text-[length:calc(16*var(--u))]">Levels</button>
      <AnimatePresence>
        {open && (
          <motion.div id="klst-mixer" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }} transition={{ duration: 0.25 }} className="absolute bottom-full left-0 mb-3 flex w-[min(300px,calc(100vw-32px))] flex-col gap-4 border border-hairline bg-cabinet/95 p-5 backdrop-blur">
            {faders.map(([k, label]) => (
              <label key={k} className="flex flex-col gap-2">
                <span className="flex justify-between text-[length:calc(16*var(--u))] tracking-[0.12em] text-lettering-muted">{label}<span className="text-lettering">{Math.round(mix[k] * 100)}</span></span>
                <input type="range" min={0} max={100} value={Math.round(mix[k] * 100)} onChange={(e) => set({ [k]: Number(e.target.value) / 100 })} className="h-2 w-full accent-[#9dff7a]" />
              </label>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** The radio, small: which of its six parts you have, and the way into the notes. */
function RadioPanel() {
  const found = useGame((s) => s.found);
  const notes = useGame((s) => s.notes);
  return (
    <div className="pointer-events-auto flex items-center gap-3 border border-hairline bg-cabinet/85 px-3 py-1.5 backdrop-blur-sm sm:gap-4 sm:px-4 sm:py-2">
      <span className="sr-only">Radio parts found: {found.length} of 6.</span>
      <span className="hidden text-[length:calc(16*var(--u))] tracking-[0.12em] text-lettering-muted sm:inline">Radio</span>
      <span aria-hidden className="hidden items-center gap-1.5 sm:flex">
        {ITEM_ORDER.map((id) => (
          <span key={id} title={found.includes(id) ? ITEMS[id].name : 'Not found yet'} className={`h-2.5 w-2.5 rounded-full ${found.includes(id) ? 'bg-phosphor' : 'border border-lettering-muted/60'}`} />
        ))}
      </span>
      <span className="text-[length:calc(16*var(--u))] text-lettering">{found.length}/6</span>
      <button onClick={() => { setGame({ notes: !notes }); audio.play('typewriter', 0.25, 1.4); }} aria-expanded={notes} className="key key-sm">Notes</button>
    </div>
  );
}

/** The operator's notes: what to do next, which lines of the notice you have, and where the missing ones came from. */
function Notes() {
  const notes = useGame((s) => s.notes);
  const st = useGame((s) => s);
  const next = objective(st);
  return (
    <AnimatePresence>
      {notes && (
        <motion.aside initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }} transition={{ duration: 0.35 }} aria-label="The operator's notes" className="pointer-events-auto fixed bottom-24 left-1/2 z-[60] max-h-[70dvh] w-[min(820px,calc(100vw-32px))] -translate-x-1/2 overflow-y-auto border border-hairline bg-cabinet/95 p-6 backdrop-blur sm:p-8">
          <p className="text-[length:calc(18*var(--u))] tracking-[0.14em] text-lettering-muted">The notice for Ansel &middot; {st.notice.length} of {NOTICE.length} lines</p>
          <p className="mt-3 text-[length:calc(20*var(--u))] leading-8 text-lettering-muted">KLST was reading it on the air when the signal died. Every part of the radio you find brings back a line.</p>
          <ol className="mt-5 flex flex-col gap-3">
            {NOTICE.map((n, i) => {
              const has = st.notice.includes(n.id);
              return (
                <li key={n.id} className="grid grid-cols-[2.2rem_1fr] gap-2 text-[length:calc(20*var(--u))] leading-8">
                  <span className="text-lettering-muted">{i + 1}.</span>
                  {has ? <span className="text-lettering">{n.text}</span> : <span className="text-lettering-muted">&#9608;&#9608;&#9608;&#9608;&#9608;&#9608; <span className="text-[length:calc(17*var(--u))]">(from {n.from})</span></span>}
                </li>
              );
            })}
          </ol>
          {st.fragments.length > 0 && (
            <>
              <p className="mt-6 text-[length:calc(18*var(--u))] tracking-[0.14em] text-lettering-muted">What you heard that night</p>
              <ul className="mt-3 flex flex-col gap-2">
                {[...st.fragments].sort((a, b) => a - b).map((i) => (
                  <li key={i} className="text-[length:calc(19*var(--u))] leading-7 text-lettering-muted"><span className="text-lettering">{VOICES[i].time}</span> {VOICES[i].line}</li>
                ))}
              </ul>
            </>
          )}
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <button onClick={() => { setGame({ notes: false }); goTo(next.target); }} className="key key-go key-sm">Next: {next.text.toLowerCase()}</button>
            <button onClick={() => setGame({ notes: false })} className="link">Close</button>
          </div>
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
  const follow = () => { setGame({ discovery: null, openRoom: null, ...(id === 'valve' ? { calling: false, called: true } : {}) }); setTimeout(() => goTo(next.target), 350); };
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
            <p className="max-w-xl text-[length:calc(21*var(--u))] leading-8 text-lettering">The notice now reads: <span className="text-ink">&ldquo;{NOTICE[noticeIndex(ITEM_LINE[id])].text}&rdquo;</span></p>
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
        <motion.div initial={{ opacity: 0, x: 30, filter: 'blur(8px)' }} animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }} exit={{ opacity: 0 }} transition={{ duration: 1.2 }} className="pointer-events-auto fixed right-6 top-24 z-[58] w-[min(calc(440*var(--u)),calc(100vw-3rem))] border-l-2 border-ink bg-cabinet/90 p-5 backdrop-blur" role="status">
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

/** Six chapters down the left edge, DARK-style: where you are, and a way to jump. */
const CHAPTERS: [string, string][] = [['gate', 'The gate'], ['receiver', 'The night'], ['call', 'The operator'], ['archive', 'The search'], ['corridor', 'The wall'], ['workbench', 'The broadcast']];
function ChapterRail() {
  const [cur, setCur] = useState('gate');
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) setCur(e.target.id); }), { rootMargin: '-45% 0px -45% 0px' });
    CHAPTERS.forEach(([id]) => { const el = document.getElementById(id); if (el) io.observe(el); });
    return () => io.disconnect();
  }, []);
  return (
    <nav aria-label="Chapters" className="pointer-events-none fixed left-3 top-1/2 z-50 hidden -translate-y-1/2 lg:block">
      <ol className="pointer-events-auto flex flex-col gap-1">
        {CHAPTERS.map(([id, label], i) => (
          <li key={id}>
            <button onClick={() => goTo(id)} aria-label={`Go to chapter ${i}: ${label}`} aria-current={cur === id ? 'true' : undefined} className="group flex h-8 items-center gap-3">
              <span className={`block h-px transition-all ${cur === id ? 'w-7 bg-ink' : 'w-3 bg-lettering-muted/60 group-hover:w-5 group-hover:bg-lettering'}`} />
              <span className={`text-[length:calc(15*var(--u))] tracking-[0.1em] transition-opacity ${'opacity-0 text-lettering group-hover:opacity-100 group-focus-visible:opacity-100'}`}>{label}</span>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function Chrome() {
  const room = useGame((s) => s.openRoom);
  const call = useGame((s) => s.calling);
  if (room || call) return <><Notes /><Discovery /></>;
  return (
    <>
      <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-40 h-20 bg-gradient-to-b from-cabinet via-cabinet/70 to-transparent" />
      <div aria-hidden className="pointer-events-none fixed inset-x-0 bottom-0 z-40 h-24 bg-gradient-to-t from-cabinet via-cabinet/80 to-transparent" />
      <header className="pointer-events-none fixed inset-x-0 top-0 z-50 flex items-start justify-between gap-4 px-5 pt-4 sm:px-8">
        <a href="/" className="key key-sm pointer-events-auto">&larr; Home</a>
        <div className="pointer-events-auto flex min-h-10 items-center"><Clock /></div>
      </header>
      <ChapterRail />
      <footer className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex flex-wrap items-end justify-between gap-x-3 gap-y-1 px-4 pb-3 sm:px-8 sm:pb-4">
        <div className="pointer-events-auto flex items-end gap-5"><PowerSwitch /><Mixer /></div>
        <RadioPanel />
        <a href="#exit" className="pointer-events-auto inline-flex min-h-11 items-center text-[length:calc(17*var(--u))] tracking-[0.14em] text-lettering-muted hover:text-lettering"><span className="hidden sm:inline">Skip to the exit</span><span className="sm:hidden">Skip</span></a>
      </footer>
      <Notes />
      <Discovery />
      <Whisper />
    </>
  );
}
