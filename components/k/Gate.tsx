'use client';
import { useEffect, useMemo, useState } from 'react';
import { audio } from '@/lib/audio';
import { useGame, findItem, findNotice } from '@/lib/game';
import { usePath, useReducedMotion, useUnit } from '@/lib/hooks';
import { ParticleText, SplitFlapText } from '@/components/journey/effects';
import { WatcherCam } from './WatcherCam';

const STRANGERS = [
  ['03.04.1981', '/GRANDMA/RECIPES'],
  ['19.07.1987', '/MISSING/CAT'],
  ['02.02.1992', '/EXAM-RESULTS'],
  ['30.11.1999', '/Y2K/SURVIVED'],
  ['14.08.2004', '/MY-FIRST-BLOG'],
  ['11.11.2011', '/BRING-HIM-HOME'],
  ['01.01.2016', '/RESOLUTIONS'],
  ['22.06.2020', '/OUTSIDE'],
  ['30.11.1975', '/NIGHT-OPERATOR'],
  ['05.05.2023', '/WHERE-AM-I'],
  ['17.11.1977', '/LAST-SONG'],
];
const COLS = 26;
const row = (d: string, p: string) => `${d} ${p}`.slice(0, COLS);

/** One line on the arrivals board. It flips to a new lost request every few seconds; the odd one is Ansel's. */
function BoardRow({ seed, odd = false }: { seed: number; odd?: boolean }) {
  const u = useUnit();
  const [i, setI] = useState(seed);
  const [showOdd, setShowOdd] = useState(false);
  const has = useGame((s) => s.found.includes('antenna'));
  useEffect(() => {
    const id = setInterval(() => {
      setI((v) => (v + 3) % STRANGERS.length);
      audio.play('click', 0.15, 0.8 + Math.random() * 0.4);
    }, 5200 + seed * 700);
    return () => clearInterval(id);
  }, [seed]);
  // the odd line shows up within a few seconds, stays long enough to read, and comes back until it is taken
  useEffect(() => {
    if (!odd || has) { setShowOdd(false); return; }
    let hide: ReturnType<typeof setTimeout>;
    const show = () => { setShowOdd(true); audio.play('glitch', 0.2); hide = setTimeout(() => setShowOdd(false), 9000); };
    const first = setTimeout(show, 3500);
    const again = setInterval(show, 16000);
    return () => { clearTimeout(first); clearTimeout(hide); clearInterval(again); };
  }, [odd, has]);
  const [d, p] = STRANGERS[i];
  const text = showOdd ? row('30.11.1975', 'ANSEL IN FOG') : row(d, p);
  return (
    <div className="relative">
      <SplitFlapText text={text} charset="ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789./-? " tileColor="#1a1013" textColor={showOdd ? '#9dff7a' : '#a99a8c'} fontSize={u <= 0.8 ? 12 : Math.round(19 * u)} padTo={COLS} gap={2} tileRadius={1} align="left" loop={false} intro={false} />
      {showOdd && !has && (
        <button
          data-hidden-item="antenna"
          onClick={() => { findItem('antenna'); findNotice('who'); }}
          className="absolute -inset-1 border border-phosphor/70 focus-visible:outline-2 focus-visible:outline-phosphor"
          aria-label="A request from 1975: Ansel, in fog. Open it."
        />
      )}
    </div>
  );
}

/** The Gate: what happened, in plain words; the way home; and the board of everyone lost before you. */
export function Gate() {
  const path = usePath();
  const reduced = useReducedMotion();
  const u = useUnit();
  const loop = useGame((s) => s.loop);
  const [arrived, setArrived] = useState('');
  useEffect(() => {
    const d = new Date();
    setArrived(`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`);
  }, []);
  const yours = useMemo(() => row(loop > 0 ? 'LAST TIME ' : 'NOW       ', (path || '/').toUpperCase()), [path, loop]);

  return (
    <section id="gate" aria-labelledby="gate-title" className="wrap relative grid min-h-dvh grid-cols-[minmax(0,1fr)] items-center gap-8 pb-32 pt-[4.5rem] lg:grid-cols-[1.15fr_1fr] lg:pb-20">
      <div className="relative z-10 flex min-w-0 max-w-2xl flex-col gap-4">
        <p className="text-[length:calc(19*var(--u))] tracking-[0.14em] text-amber">KLST &middot; Lost requests desk &middot; silent since 1975</p>
        <h1 id="gate-title" className="f-display sig-glitch text-[clamp(42px,5.2vw,88px)] leading-[1.02]">
          nothing is broadcasting here
        </h1>

        <div className="relative h-[calc(80*var(--u))] w-full max-w-xl overflow-hidden" aria-hidden>
          {path && !reduced && (
            <ParticleText text={path} color="#ff5c61" highlightColor="#f1e6d6" fontFamily="JetBrains Mono, monospace" fontWeight={500} fontSize={Math.min(40, 560 / Math.max(8, path.length)) * u} particleSize={1.6} density={0.9} style={{ minHeight: 0 }} intro="scan" pointerRepel={2.2} repelRadius={90} idleDrift={0.4} clickBurst />
          )}
        </div>
        <p className="sr-only">You asked for {path || 'this address'}.</p>
        {reduced && <p className="text-xl text-ink">{path}</p>}

        <p className="max-w-2xl text-[length:calc(22*var(--u))] leading-8 text-lettering">
          This page doesn&rsquo;t exist. Requests that go nowhere end up here, at KLST, a radio station that read out lost-person notices until it went silent in 1975. Yours arrived at <span className="text-ink">{arrived || 'just now'}</span>.
        </p>
        <p className="max-w-2xl text-[length:calc(22*var(--u))] leading-8 text-lettering-muted">
          It is stuck in the queue behind one from that night: a notice for a lost boy that the operator never finished. Finish it and the line moves. Or go home right now; nothing here stops you.
        </p>

        <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-6">
          <a href="/" className="key key-go">Return home</a>
          <a href="#receiver" onClick={() => audio.play('glitch', 0.4)} className="link">Help finish the notice</a>
        </div>
        <p className="text-[length:calc(18*var(--u))] text-lettering-muted">Sound is off. The speaker switch is bottom left; headphones help.</p>
      </div>

      <div className="relative z-10 flex flex-col items-center gap-6 lg:items-end">
        <WatcherCam size={Math.round(260 * u)} />
        <div className="w-full max-w-[calc(720*var(--u))] overflow-hidden border border-hairline bg-cabinet/70 p-4 backdrop-blur-sm">
          <div className="mb-3 flex justify-between text-[length:calc(20*var(--u))] tracking-[0.18em] text-lettering-muted">
            <span>LOST REQUESTS</span><span className="text-ink"><span className="blink-rec">&#9679;</span> LIVE</span>
          </div>
          <div className="flex flex-col gap-1.5 overflow-hidden">
            {[0, 1, 2, 3, 4, 5].map((s) => <BoardRow key={s} seed={s} odd={s === 3} />)}
            <div className="mt-2 border-t border-hairline pt-2">
              <SplitFlapText text={yours} charset="ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789./-? " tileColor="#2a1215" textColor="#ff5c61" fontSize={u <= 0.8 ? 12 : Math.round(19 * u)} padTo={COLS} gap={2} tileRadius={1} align="left" loop={false} />
            </div>
          </div>
          <p className="mt-3 text-[length:calc(19*var(--u))] tracking-[0.1em] text-lettering-muted">Your request: waiting behind 1 from 1975. Watch the board. One line is not an ordinary request.</p>
        </div>
      </div>
    </section>
  );
}
