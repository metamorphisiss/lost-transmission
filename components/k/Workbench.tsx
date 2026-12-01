'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import { Slider } from '@/components/ui/slider';
import { audio, type Sound } from '@/lib/audio';
import { itemSrc, ITEMS, ITEM_ORDER, setGame, useGame, type ItemId } from '@/lib/game';
import { guessRoute } from '@/lib/guessRoute';
import { useNear, usePath, useReducedMotion, useUnit } from '@/lib/hooks';
import { FuzzyText, SplitFlapText, TearTicket } from './effects';
import { FRAGMENTS } from './Receiver';

/** Where each part sits on the radio (percent of the chassis). */
const SLOTS: Record<ItemId, { x: number; y: number; w: number; sound: Sound; life: string }> = {
  antenna: { x: 78, y: -18, w: 18, sound: 'static', life: 'The antenna catches static.' },
  valve: { x: 8, y: 14, w: 14, sound: 'valve', life: 'The valve glows. The set is warm.' },
  grille: { x: 58, y: 22, w: 30, sound: 'musicbox', life: 'The speaker breathes. You can hear it now.' },
  knob: { x: 10, y: 66, w: 14, sound: 'sweep', life: 'The dial turns.' },
  crystal: { x: 30, y: 64, w: 14, sound: 'tick', life: 'Numbers light up on the scale.' },
  eye: { x: 30, y: 16, w: 16, sound: 'heartbeat', life: 'The magic eye opens. It is looking at you.' },
};

/** The radio itself: a boxy set, drawn, with empty sockets that fill as you install parts. */
function Radio({ installed, target, onSlot, freq }: { installed: ItemId[]; target: ItemId | null; onSlot: (id: ItemId) => void; freq: number }) {
  const warm = installed.includes('valve');
  return (
    <div className="relative mx-auto aspect-[1.5] w-full max-w-[calc(980*var(--u))]">
      <svg viewBox="0 0 300 200" className="absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <linearGradient id="case" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3a2620" /><stop offset="1" stopColor="#1c110f" /></linearGradient>
          <radialGradient id="warm" cx=".2" cy=".3" r=".6"><stop offset="0" stopColor="#ffb35c" stopOpacity=".35" /><stop offset="1" stopColor="#ffb35c" stopOpacity="0" /></radialGradient>
        </defs>
        <rect x="6" y="10" width="288" height="184" rx="10" fill="url(#case)" stroke="#6e5c61" strokeWidth="2" />
        {warm && <rect x="6" y="10" width="288" height="184" rx="10" fill="url(#warm)" />}
        {/* dial window */}
        <rect x="20" y="100" width="150" height="22" fill="#0d0809" stroke="#3d2c31" />
        {[...Array(15)].map((_, i) => <line key={i} x1={26 + i * 10} y1="104" x2={26 + i * 10} y2={i % 5 === 0 ? 116 : 110} stroke={installed.includes('crystal') ? '#e3a857' : '#3d2c31'} />)}
        {installed.includes('knob') && <line x1={26 + ((freq - 17) / 91) * 140} y1="101" x2={26 + ((freq - 17) / 91) * 140} y2="121" stroke="#ff5c61" strokeWidth="2" />}
        <text x="226" y="186" textAnchor="middle" fontFamily="monospace" fontSize="9" fill="#a99a8c" letterSpacing="2">KLST &middot; MODEL 1717</text>
      </svg>
      {ITEM_ORDER.map((id) => {
        const s = SLOTS[id];
        const has = installed.includes(id);
        return (
          <button
            key={id}
            onClick={() => onSlot(id)}
            disabled={has}
            aria-label={has ? `${ITEMS[id].name}: installed` : `Socket for the ${ITEMS[id].name.toLowerCase()}`}
            className={`absolute grid place-items-center border border-dashed transition ${has ? 'border-transparent' : target === id ? 'border-phosphor bg-phosphor/10' : 'border-lettering-muted/40 hover:border-lettering'}`}
            style={{ left: `${s.x}%`, top: `${s.y}%`, width: `${s.w}%`, aspectRatio: '1' }}
            data-slot={id}
          >
            {has ? (
              <motion.img initial={{ scale: 1.6, opacity: 0, filter: 'blur(10px)' }} animate={{ scale: 1, opacity: 1, filter: 'blur(0px)' }} transition={{ type: 'spring', stiffness: 200, damping: 14 }} src={itemSrc(id)} alt="" className="h-full w-full" />
            ) : (
              <span className="text-[length:calc(9*var(--u))] tracking-[0.2em] text-lettering-muted/70">{ITEMS[id].engraved || 'EYE'}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Stage 2 and 3: assemble the radio from what you found, then use it to go home. */
export function Workbench() {
  const u = useUnit();
  const router = useRouter();
  const path = usePath() || '/';
  const reduced = useReducedMotion();
  const [ref, near] = useNear<HTMLElement>('10% 0px');
  const found = useGame((s) => s.found);
  const installed = useGame((s) => s.installed);
  const power = useGame((s) => s.power);
  const [picked, setPicked] = useState<ItemId | null>(null);
  const [lifeLine, setLifeLine] = useState('');
  const [freq, setFreq] = useState(88);
  const [broadcast, setBroadcast] = useState(-1);
  const [printed, setPrinted] = useState(false);
  const [torn, setTorn] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const dragRef = useRef<ItemId | null>(null);

  const complete = installed.length === 6;
  const canTune = installed.includes('knob');
  const locked = canTune && Math.abs(freq - 17.17) < 0.06;
  const guess = guessRoute(path);
  const digits = ['1', '7', '.', '1', '7'];
  const engraved = ['antenna', 'knob', 'valve', 'grille', 'crystal'] as ItemId[];

  const install = (id: ItemId) => {
    if (!found.includes(id) || installed.includes(id)) return;
    setGame((s) => ({ installed: [...s.installed, id] }));
    setPicked(null);
    audio.play('click', 1);
    audio.play(SLOTS[id].sound, 0.6);
    setLifeLine(SLOTS[id].life);
    if (id === 'antenna') audio.loop('wb-static', 'static', 0.2);
    if (id === 'valve') audio.loop('wb-valve', 'valve', 0.3);
  };

  // tuned to the worn frequency with the radio complete: the full last broadcast, in order
  const started = useRef(false);
  useEffect(() => {
    if (!locked || started.current) return;
    started.current = true;
    audio.loop('wb-static', 'static', 0.02);
    audio.loop('wb-music', 'musicbox', installed.includes('grille') ? 0.5 : 0.08);
    setBroadcast(0);
    FRAGMENTS.forEach((_, i) => window.setTimeout(() => setBroadcast(i), i * 2800));
    window.setTimeout(() => { setPrinted(true); audio.play('typewriter', 0.5, 0.8); }, FRAGMENTS.length * 2800 + 500);
  }, [locked, installed]);

  const leave = () => {
    if (leaving) return;
    setLeaving(true);
    setTorn(true);
    audio.play('tear', 0.9);
    setTimeout(() => audio.play('tvoff', 0.7), 350);
    ['wb-static', 'wb-valve', 'wb-music', 'drone', 'hum'].forEach((k) => audio.stopLoop(k));
    setTimeout(() => router.push('/?arrived=1'), reduced ? 100 : 1400);
  };

  return (
    <section ref={ref} id="workbench" aria-labelledby="workbench-title" className="relative px-4 py-28 sm:px-8 lg:px-[6vw]">
      <div className="mx-auto flex max-w-6xl flex-col gap-10">
        <header className="flex flex-col gap-4">
          <p className="text-[length:calc(20*var(--u))] tracking-[0.2em] text-amber">V &middot; THE WORKBENCH</p>
          <h2 id="workbench-title" className="f-display text-[clamp(30px,4.4vw,68px)] leading-tight">put it back together</h2>
          <p className="max-w-xl text-[length:calc(22*var(--u))] leading-9 text-lettering-muted">
            Every part has a socket. Drag it there, or choose a part and then its place. {installed.length}/6 installed. Read what is engraved on them.
          </p>
        </header>

        <div className="grid items-center gap-10 xl:grid-cols-[1fr_340px]">
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              const el = (document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null)?.closest('[data-slot]') as HTMLElement | null;
              if (el && dragRef.current && el.dataset.slot === dragRef.current) install(dragRef.current);
              dragRef.current = null;
            }}
          >
            <Radio installed={installed} target={picked} onSlot={(id) => (picked === id ? install(id) : picked ? (audio.play('glitch', 0.3), setLifeLine('That part does not go there.')) : null)} freq={freq} />
            <p className="mt-4 min-h-6 text-center text-[length:calc(21*var(--u))] text-phosphor" aria-live="polite">{lifeLine}</p>
          </div>

          <div className="flex flex-col gap-3" aria-label="Your satchel">
            <p className="text-[length:calc(20*var(--u))] tracking-[0.18em] text-lettering-muted">YOUR SATCHEL</p>
            {ITEM_ORDER.map((id) => {
              const has = found.includes(id);
              const done = installed.includes(id);
              return (
                <button
                  key={id}
                  draggable={has && !done}
                  onDragStart={() => { dragRef.current = id; }}
                  onClick={() => has && !done && (setPicked(id), audio.play('click', 0.4))}
                  disabled={!has || done}
                  aria-pressed={picked === id}
                  className={`flex min-h-16 items-center gap-4 border px-4 text-left text-[length:calc(21*var(--u))] ${picked === id ? 'border-phosphor text-phosphor' : 'border-hairline'} ${!has ? 'opacity-30' : done ? 'opacity-50' : 'hover:border-lettering'}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={itemSrc(id)} alt="" className={`h-11 w-11 object-contain ${has ? '' : 'brightness-0 invert-[.3]'}`} />
                  <span className="flex-1">{has ? ITEMS[id].name : 'Not found'}</span>
                  {has && ITEMS[id].engraved && <span className="f-display text-amber">{ITEMS[id].engraved}</span>}
                  {done && <span className="text-[length:calc(18*var(--u))] text-phosphor">IN</span>}
                </button>
              );
            })}
            {!found.length && <p className="text-[length:calc(20*var(--u))] text-lettering-muted">Empty. The parts are hidden in the scenes above. The notes can help.</p>}
          </div>
        </div>

        {/* Stage 3: use it */}
        <div id="exit" className="flex flex-col items-center gap-8 border-t border-hairline pt-14 text-center">
          <p className="text-[length:calc(20*var(--u))] tracking-[0.2em] text-amber">VI &middot; TUNE HOME</p>
          <div className="flex gap-2" aria-label="The engraved frequency">
            {digits.map((d, i) => {
              const lit = engraved[i] && installed.includes(engraved[i]);
              return <span key={i} className={`f-display grid h-20 w-16 place-items-center border text-5xl ${lit ? 'border-amber text-amber' : 'border-hairline text-static'}`}>{lit ? d : '_'}</span>;
            })}
          </div>
          {canTune ? (
            <div className="w-full max-w-xl">
              <Slider min={17} max={108} step={0.01} value={[freq]} onValueChange={(v) => { setFreq(v[0]); if (Math.random() < 0.2) audio.play('click', 0.1, 1.6); }} thumbLabel="The radio's dial" valueText={`${freq.toFixed(2)}`} />
              <p className="f-display mt-4 text-6xl text-ink">{freq.toFixed(2)}</p>
            </div>
          ) : (
            <p className="max-w-md text-[length:calc(21*var(--u))] text-lettering-muted">The dial won&rsquo;t turn without its knob.</p>
          )}

          <div className="min-h-[calc(120*var(--u))] max-w-2xl" aria-live="polite">
            {broadcast >= 0 && FRAGMENTS.slice(0, broadcast + 1).map((fr, i) => (
              <motion.p key={i} initial={{ opacity: 0, filter: 'blur(8px)' }} animate={{ opacity: i === broadcast ? 1 : 0.45, filter: 'blur(0px)' }} transition={{ duration: 1 }} className="text-[length:calc(22*var(--u))] leading-9">
                <span className="text-amber">{fr.time} </span>{fr.line}
              </motion.p>
            ))}
          </div>

          <AnimatePresence>
            {(printed || !complete) && (
              <motion.div initial={{ y: -40, opacity: 0, clipPath: 'inset(0 0 100% 0)' }} animate={{ y: 0, opacity: 1, clipPath: 'inset(0 0 0% 0)' }} transition={{ duration: 1.6, ease: [0.65, 0, 0.35, 1] }} className="flex flex-col items-center gap-6">
                {near && (
                  <TearTicket torn={torn} onTear={leave} width={780} height={300} stubSize={210} radius={2} background="#1f1317" color="#f1e6d6" stubBackground="#12090c" border borderColor="#3d2c31" tilt={!reduced} ariaLabel="One-way ticket home. Drag the stub to tear it."
                    stub={
                      <div className="flex h-full flex-col justify-between p-4 text-[length:calc(20*var(--u))] uppercase tracking-[0.15em]">
                        <span className="text-amber">No. 404</span>
                        <span className="text-lettering-muted">Did you mean</span>
                        <a href={guess} className="text-phosphor underline underline-offset-4">{guess === '/' ? 'home' : guess}</a>
                      </div>
                    }>
                    <div className="flex h-full flex-col justify-between p-6 text-left">
                      <span className="text-[length:calc(20*var(--u))] tracking-[0.18em] text-lettering-muted">KLST &middot; ONE WAY</span>
                      <SplitFlapText text={printed ? 'HOME 17.17' : 'DEFAULT ROUTE HOME'} charset="ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789. " tileColor="#12090c" textColor={printed ? '#9dff7a' : '#f1e6d6'} fontSize={Math.round(32 * u)} padTo={18} gap={2} align="left" loop={false} />
                      <span className="text-[length:calc(20*var(--u))] text-lettering-muted">Departs <span className="text-amber">17:17</span> &middot; for him, and everyone after</span>
                    </div>
                  </TearTicket>
                )}
                <div className="flex flex-wrap justify-center gap-4">
                  <button onClick={leave} className="key key-go">Tear ticket &middot; Go home</button>
                  <a href={guess} className="inline-flex min-h-12 items-center px-4 text-[length:calc(20*var(--u))] tracking-[0.18em] text-lettering-muted underline underline-offset-4 hover:text-lettering">{guess === '/' ? 'RETURN HOME' : `GO TO ${guess.toUpperCase()}`}</a>
                </div>
                {!complete && <p className="max-w-md text-[length:calc(20*var(--u))] text-lettering-muted">Without all six parts the ticket only knows the default route. It still gets you home.</p>}
              </motion.div>
            )}
          </AnimatePresence>
          {complete && !printed && !locked && (
            <div className="max-w-md">
              {reduced ? <p>Tune to what is engraved.</p> : <FuzzyText fontSize={Math.round(18 * u)} fontFamily="JetBrains Mono, monospace" color="#9dff7a" baseIntensity={0.2}>TUNE TO WHAT IS ENGRAVED</FuzzyText>}
            </div>
          )}
        </div>
      </div>
      {leaving && <div aria-hidden className="pointer-events-none fixed inset-0 z-[80] bg-cabinet transition-opacity duration-1000" style={{ animation: 'roomenter 1.2s both' }} />}
    </section>
  );
}
