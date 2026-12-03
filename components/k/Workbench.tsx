'use client';
import { Reveal } from '@/components/chrome/Reveal';
import { BlurIn } from '@/components/chrome/BlurIn';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import { Slider } from '@/components/ui/slider';
import { audio, type Sound } from '@/lib/audio';
import { game, itemSrc, ITEMS, ITEM_ORDER, setGame, useGame, type ItemId } from '@/lib/game';
import { guessRoute } from '@/lib/guessRoute';
import { useNear, usePath, useReducedMotion, useUnit } from '@/lib/hooks';
import { FuzzyText, SplitFlapText, TearTicket } from './effects';
import { NOTICE, BOY, WALK, writeNotice, writeOnAir } from '@/lib/story';

/** Where each part sits on the radio (percent of the chassis). */
const SLOTS: Record<ItemId, { x: number; y: number; w: number; sound: Sound; life: string }> = {
  antenna: { x: 80, y: 7, w: 11, sound: 'static', life: 'The antenna catches static.' },
  valve: { x: 8, y: 14, w: 14, sound: 'valve', life: 'The valve glows. The set is warm.' },
  grille: { x: 60, y: 34, w: 30, sound: 'musicbox', life: 'The speaker breathes. You can hear it now.' },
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
        <rect x="12" y="16" width="276" height="172" rx="6" fill="none" stroke="rgba(241,230,214,.1)" />
        {[[18, 22], [282, 22], [18, 182], [282, 182]].map(([cx, cy]) => <circle key={`${cx}${cy}`} cx={cx} cy={cy} r="2.4" fill="#120a0c" stroke="#6e5c61" strokeWidth=".6" />)}
        {Array.from({ length: 10 }, (_, i) => <line key={i} x1="186" x2="268" y1={104 + i * 6} y2={104 + i * 6} stroke="rgba(0,0,0,.35)" strokeWidth="2" />)}
        {warm && <rect x="6" y="10" width="288" height="184" rx="10" fill="url(#warm)" />}
        {/* dial window */}
        <rect x="20" y="100" width="150" height="22" fill="#0d0809" stroke="#3d2c31" />
        {[...Array(15)].map((_, i) => <line key={i} x1={26 + i * 10} y1="104" x2={26 + i * 10} y2={i % 5 === 0 ? 116 : 110} stroke={installed.includes('crystal') ? '#cdbba4' : '#3d2c31'} />)}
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
            className={`absolute grid place-items-center rounded-sm border transition ${has ? 'border-transparent' : target === id ? 'border-phosphor bg-phosphor/10 shadow-[inset_0_3px_8px_rgba(0,0,0,.8)]' : 'border-lettering-muted/25 bg-black/35 shadow-[inset_0_3px_8px_rgba(0,0,0,.85)] hover:border-lettering/60'}`}
            style={{ left: `${s.x}%`, top: `${s.y}%`, width: `${s.w}%`, aspectRatio: '1' }}
            data-slot={id}
          >
            {has ? (
              <motion.img initial={{ scale: 1.6, opacity: 0, filter: 'blur(10px)' }} animate={{ scale: 1, opacity: 1, filter: 'blur(0px)' }} transition={{ type: 'spring', stiffness: 200, damping: 14 }} src={itemSrc(id)} alt="" className="h-full w-full" />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={itemSrc(id)} alt="" aria-hidden className="h-[70%] w-[70%] object-contain opacity-[0.22] brightness-50 grayscale" />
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
  const [reply, setReply] = useState(false);
  const [walk, setWalk] = useState(0); // which question Ansel is waiting on; WALK.length means he is home
  const [walkMsg, setWalkMsg] = useState('');
  const [ticketW, setTicketW] = useState(780);
  const noticeIds = useGame((g) => g.notice);
  const delivered = useGame((g) => g.delivered);
  const full = noticeIds.length === NOTICE.length;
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

  useEffect(() => { const f = () => setTicketW(Math.max(280, Math.min(860, innerWidth - 56))); f(); addEventListener('resize', f); return () => removeEventListener('resize', f); }, []);

  // tuned to the worn frequency: the notice goes out, line by line, in order. Lines you never found come through as static.
  const started = useRef(false);
  useEffect(() => {
    if (!locked || started.current) return;
    started.current = true;
    audio.tone(880, 1.6, 0.12);
    audio.loop('wb-static', 'static', 0.02);
    audio.loop('wb-music', 'musicbox', installed.includes('grille') ? 0.4 : 0.06);
    setBroadcast(0);
    const gap = 3400;
    NOTICE.forEach((n, i) => window.setTimeout(() => { setBroadcast(i); audio.play('typewriter', 0.35, 0.9); }, i * gap));
    const end = NOTICE.length * gap;
    // then: silence, and (only if the whole notice went out) a faint answer
    window.setTimeout(() => { audio.loop('wb-music', 'musicbox', 0); audio.loop('wb-static', 'static', 0); }, end - 600);
    if (game().notice.length === NOTICE.length) {
      // he answers, then asks the way; delivery waits for the visitor's directions (see answerWalk)
      window.setTimeout(() => { setReply(true); audio.play('whisper2', 0.28, 0.6); }, end + 3000);
    } else {
      window.setTimeout(() => setPrinted(true), end + 1500);
    }
  }, [locked, installed]);

  /** Ansel can only follow the directions you actually recovered. A wrong turn sends him back. */
  const answerWalk = (i: number, o: number) => {
    const w = WALK[i];
    audio.play('click', 0.4);
    if (o !== w.answer) { setWalkMsg(w.no); audio.play('whisper2', 0.25, 0.6); return; }
    setWalkMsg(w.ok); audio.play('typewriter', 0.35, 0.9);
    if (i + 1 < WALK.length) { setWalk(i + 1); return; }
    setWalk(WALK.length);
    window.setTimeout(() => { setGame({ delivered: true }); audio.play('click', 0.4); audio.loop('wb-music', 'musicbox', 0.25); }, 3000);
    window.setTimeout(() => setPrinted(true), 5500);
  };

  const leave = () => {
    if (leaving) return;
    setLeaving(true);
    setTorn(true);
    audio.play('tear', 0.9);
    setTimeout(() => audio.play('tvoff', 0.7), 350);
    ['wb-static', 'wb-valve', 'wb-music', 'drone', 'hum'].forEach((k) => audio.stopLoop(k));
    writeNotice(game().notice);
    if (game().delivered) writeOnAir();
    setTimeout(() => router.push(guess === '/' ? '/?arrived=1' : guess), reduced ? 100 : 1400);
  };

  return (
    <section ref={ref} id="workbench" aria-labelledby="workbench-title" className="relative pb-40 pt-28">
      <div className="wrap flex flex-col gap-10">
        <header className="flex flex-col gap-4">
          <p className="text-[length:calc(19*var(--u))] tracking-[0.14em] text-amber">Chapter 5 &middot; The broadcast</p>
          <h2 id="workbench-title" className="f-display text-[clamp(46px,6.6vw,108px)] leading-tight"><BlurIn text="put the radio back together" /></h2>
          <p className="max-w-xl text-[length:calc(22*var(--u))] leading-9 text-lettering-muted">
            Every part you found has a socket. Drag it there, or choose a part and then its place. {installed.length} of 6 installed. Read what is engraved on them: it is the frequency the station went silent on.
          </p>
        </header>

        <div className="grid grid-cols-[minmax(0,1fr)] items-center gap-10 xl:grid-cols-[1fr_340px]">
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
            <p className="text-[length:calc(19*var(--u))] tracking-[0.12em] text-lettering-muted">Parts you found &middot; {found.length} of 6</p>
            {ITEM_ORDER.filter((id) => found.includes(id)).map((id) => {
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
            {!found.length && <p className="text-[length:calc(20*var(--u))] text-lettering-muted">Nothing yet. The parts are hidden in the chapters above, and the notes say where to look.</p>}
          </div>
        </div>

        {/* Stage 3: use it */}
        <div id="exit" className="flex flex-col items-center gap-8 border-t border-hairline pt-14 text-center">
          <p className="text-[length:calc(19*var(--u))] tracking-[0.14em] text-amber">Tune to what is engraved</p>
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

          <div className="min-h-[calc(120*var(--u))] max-w-2xl text-left" aria-live="polite">
            {broadcast >= 0 && NOTICE.slice(0, broadcast + 1).map((n, i) => {
              const have = noticeIds.includes(n.id);
              return (
                <motion.p key={n.id} initial={{ opacity: 0 }} animate={{ opacity: i === broadcast ? 1 : 0.5 }} transition={{ duration: 1 }} className="text-[length:calc(22*var(--u))] leading-9">
                  {have ? n.text : <span className="text-lettering-muted">[ static &mdash; this line was lost. It was in {n.from}. ]</span>}
                </motion.p>
              );
            })}
            {reply && (
              <div className="mt-5 flex flex-col gap-4">
                <motion.p initial={{ opacity: 0 }} animate={{ opacity: 0.85 }} transition={{ duration: 3 }} className="text-[length:calc(22*var(--u))] italic text-phosphor">&hellip;I can hear you. I am at the bus shelter. Which way do I go?</motion.p>
                {walkMsg && <p className="text-[length:calc(22*var(--u))] italic text-phosphor/80">&hellip;{walkMsg}</p>}
                {walk < WALK.length ? (
                  <div className="flex flex-col gap-3">
                    <p className="text-[length:calc(20*var(--u))] text-lettering-muted">{WALK[walk].q} Tell him, using the notice.</p>
                    <div className="flex flex-wrap gap-3">
                      {WALK[walk].options.map((o, oi) => <button key={o} onClick={() => answerWalk(walk, oi)} className="key key-sm">{o}</button>)}
                    </div>
                  </div>
                ) : (
                  <motion.p initial={{ opacity: 0 }} animate={{ opacity: 0.85 }} transition={{ duration: 3, delay: 1.2 }} className="text-[length:calc(22*var(--u))] italic text-phosphor">&hellip;I can see the light.</motion.p>
                )}
              </div>
            )}
            {broadcast >= NOTICE.length - 1 && !full && printed && <p className="mt-5 text-[length:calc(20*var(--u))] text-lettering-muted">The notice has gaps, so {BOY} could not follow it. The missing lines are in the places named above. The ticket will still take you home.</p>}
          </div>
          {delivered && (
            <div className="w-full max-w-xl border border-hairline p-4 text-left text-[length:calc(19*var(--u))] tracking-[0.06em]" role="status">
              <p className="text-lettering-muted">Lost requests desk</p>
              <p className="mt-2 flex justify-between"><span>30.11.1975 {BOY.toUpperCase()}</span><span className="text-phosphor">HOME</span></p>
              <p className="mt-1 flex justify-between"><span>NOW {path.toUpperCase().slice(0, 22)}</span><span className="text-phosphor">DELIVERED</span></p>
              <p className="mt-3 text-lettering-muted">The clock has passed 17:17. The line is moving.</p>
            </div>
          )}

          <AnimatePresence>
            {(printed || !complete) && (
              <motion.div initial={{ y: -40, opacity: 0, clipPath: 'inset(-90px -90px 100% -90px)' }} animate={{ y: 0, opacity: 1, clipPath: 'inset(-90px -90px -90px -90px)' }} transition={{ duration: 1.6, ease: [0.65, 0, 0.35, 1] }} className="flex w-full max-w-[860px] flex-col items-center gap-6">
                {near && (
                  <TearTicket torn={torn} onTear={leave} width={ticketW} height={Math.round(ticketW * 0.385)} stubSize={Math.round(ticketW * 0.27)} radius={2} background="#1f1317" color="#f1e6d6" stubBackground="#12090c" border borderColor="#3d2c31" tilt={!reduced} ariaLabel="One-way ticket home. Drag the stub to tear it."
                    stub={
                      <div className="flex h-full flex-col justify-between p-5 text-[length:calc(22*var(--u))] uppercase tracking-[0.15em]">
                        <span className="text-amber">No. 404</span>
                        <span className="text-lettering-muted">Did you mean</span>
                        <a href={guess} className="text-phosphor underline underline-offset-4">{guess === '/' ? 'home' : guess}</a>
                      </div>
                    }>
                    <div className="flex h-full flex-col justify-between p-6 text-left">
                      <span className="text-[length:calc(23*var(--u))] tracking-[0.18em] text-lettering-muted">KLST &middot; ONE WAY</span>
                      <SplitFlapText text={printed ? 'HOME 17.17' : 'DEFAULT ROUTE HOME'} charset="ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789. " tileColor="#1f1317" textColor={printed ? '#9dff7a' : '#f1e6d6'} fontSize={Math.round(38 * u)} padTo={18} gap={2} align="left" loop={false} />
                      <span className="text-[length:calc(23*var(--u))] text-lettering-muted">Departs <span className="text-amber">17:17</span> &middot; for {BOY}</span>
                    </div>
                  </TearTicket>
                )}
                <div className="flex flex-wrap justify-center gap-4">
                  <button onClick={leave} className="key key-go">Tear the ticket and go home</button>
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
