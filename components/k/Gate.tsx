'use client';
import { useEffect, useMemo, useState } from 'react';
import { audio } from '@/lib/audio';
import { useGame, findItem } from '@/lib/game';
import { usePath, useReducedMotion, useUnit } from '@/lib/hooks';
import { ParticleText, SplitFlapText } from '@/components/journey/effects';
import { PowerSwitch } from './Chrome';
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

/** One line on the arrivals board: it flips to a new lost request every few seconds. */
function BoardRow({ seed, antenna = false }: { seed: number; antenna?: boolean }) {
  const u = useUnit();
  const [i, setI] = useState(seed);
  const [showAntenna, setShowAntenna] = useState(false);
  const has = useGame((s) => s.found.includes('antenna'));
  useEffect(() => {
    let n = 0;
    const id = setInterval(() => {
      n++;
      if (antenna && !has && n % 3 === 0) {
        setShowAntenna(true);
        setTimeout(() => setShowAntenna(false), 4200);
      } else {
        setI((v) => (v + 3) % STRANGERS.length);
      }
      audio.play('click', 0.15, 0.8 + Math.random() * 0.4);
    }, 5200 + seed * 700);
    return () => clearInterval(id);
  }, [antenna, has, seed]);
  const [d, p] = STRANGERS[i];
  const text = showAntenna ? row('??.??.????', 'ANTENNA') : row(d, p);
  return (
    <div className="relative">
      <SplitFlapText text={text} charset="ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789./-? " tileColor="#1a1013" textColor={showAntenna ? '#9dff7a' : '#a99a8c'} fontSize={Math.round(19 * u)} padTo={COLS} gap={2} tileRadius={1} align="left" loop={false} intro={false} />
      {showAntenna && !has && (
        <button
          data-hidden-item="antenna"
          onClick={() => findItem('antenna')}
          className="absolute inset-0 focus-visible:outline-2 focus-visible:outline-phosphor"
          aria-label="A request that is not a request: ANTENNA. Pick it up."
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
    <section aria-labelledby="gate-title" className="relative grid min-h-dvh items-center gap-12 px-4 pb-28 pt-24 sm:px-8 lg:grid-cols-[1.15fr_1fr] lg:px-[6vw]">
      <div className="relative z-10 flex max-w-2xl flex-col gap-7">
        <p className="text-[length:calc(20*var(--u))] tracking-[0.2em] text-amber">KLST &middot; LOST REQUESTS DESK &middot; SINCE 30.11.1975</p>
        <h1 id="gate-title" className="f-display sig-glitch text-[clamp(30px,4vw,64px)] leading-[1.02]">
          nothing is broadcasting here
        </h1>

        <div className="relative h-[calc(96*var(--u))] w-full max-w-xl overflow-hidden" aria-hidden>
          {path && !reduced && (
            <ParticleText text={path} color="#ff5c61" highlightColor="#f1e6d6" fontFamily="JetBrains Mono, monospace" fontWeight={500} fontSize={Math.min(40, 560 / Math.max(8, path.length)) * u} particleSize={1.6} density={0.9} style={{ minHeight: 0 }} intro="scan" pointerRepel={2.2} repelRadius={90} idleDrift={0.4} clickBurst />
          )}
        </div>
        <p className="sr-only">You asked for {path || 'this address'}.</p>
        {reduced && <p className="text-xl text-ink">{path}</p>}

        <p className="max-w-2xl text-[length:calc(22*var(--u))] leading-9 text-lettering">
          This page doesn&rsquo;t exist. Requests that go nowhere end up here, at KLST, a radio station that went silent at 17:17 on
          30 November 1975. Yours arrived at <span className="text-amber">{arrived || 'just now'}</span>.
        </p>
        <p className="max-w-2xl text-[length:calc(22*var(--u))] leading-9 text-lettering-muted">
          That night a boy asked for a page nobody had built, and never came back. The night operator took the station&rsquo;s radio
          apart so it couldn&rsquo;t take anyone else. Six pieces are hidden here. Rebuild it and it will bring you home.
        </p>
        <div className="border-y border-hairline py-4"><PowerSwitch big /></div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <a href="/" className="key">Return home</a>
          <a href="#receiver" onClick={() => audio.play('glitch', 0.4)} className="key key-go">Begin the search &darr;</a>
        </div>
      </div>

      <div className="relative z-10 flex flex-col items-center gap-6 lg:items-end">
        <WatcherCam size={Math.round(260 * u)} />
        <div className="w-full max-w-[calc(720*var(--u))] overflow-hidden border border-hairline bg-cabinet/70 p-4 backdrop-blur-sm">
          <div className="mb-3 flex justify-between text-[length:calc(20*var(--u))] tracking-[0.18em] text-lettering-muted">
            <span>LOST REQUESTS</span><span className="text-ink"><span className="blink-rec">&#9679;</span> LIVE</span>
          </div>
          <div className="flex flex-col gap-1.5 overflow-hidden">
            {[0, 1, 2, 3, 4, 5].map((s) => <BoardRow key={s} seed={s} antenna={s === 3} />)}
            <div className="mt-2 border-t border-hairline pt-2">
              <SplitFlapText text={yours} charset="ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789./-? " tileColor="#2a1215" textColor="#ff5c61" fontSize={Math.round(19 * u)} padTo={COLS} gap={2} tileRadius={1} align="left" loop={false} />
            </div>
          </div>
          <p className="mt-3 text-[length:calc(20*var(--u))] tracking-[0.2em] text-lettering-muted">Watch the board. One line is not a request.</p>
        </div>
      </div>
    </section>
  );
}
