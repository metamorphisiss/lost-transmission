'use client';
import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Reveal } from '@/components/chrome/Reveal';
import { BlurIn } from '@/components/chrome/BlurIn';
import { audio } from '@/lib/audio';
import { findNotice, hearFragment, setGame, useGame } from '@/lib/game';
import { CALLS, WHERE } from '@/lib/story';
import { useNear, useReducedMotion } from '@/lib/hooks';
import { goTo } from './Chrome';

/** Jack n sits on a 4 x 2 grid inside the panel's 400 x 230 drawing. */
const jackPos = (jack: number) => ({ x: 62 + ((jack - 1) % 4) * 92, y: 54 + Math.floor((jack - 1) / 4) * 78 });
const REST = { x: 200, y: 198 };
const ANCHOR = { x: 200, y: 226 };
const LINE_MS = 2200;

/** Candidate places on the town map. Only the three that callers named can be marked. */
const PLACES = [
  { id: 'shelter', label: 'Bus shelter, Harrow Road', x: 120, y: 178 },
  { id: 'church', label: 'The church', x: 308, y: 62 },
  { id: 'canal', label: 'Canal Row', x: 318, y: 214 },
];

/** Chapter 1: Mr. Vale's switchboard. Take the night's calls, weigh who to believe, and mark where Ansel is. */
export function Receiver() {
  const [ref, near] = useNear<HTMLElement>('20% 0px');
  const reduced = useReducedMotion();
  const heard = useGame((s) => s.fragments);
  const located = useGame((s) => s.located);
  const [lit, setLit] = useState(0); // how many lines have rung so far
  const [done, setDone] = useState<string[]>([]);
  const [on, setOn] = useState<string | null>(null); // the call on the cord
  const [shown, setShown] = useState(0);
  const [last, setLast] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null);
  const [mark, setMark] = useState<{ id: string; ok: boolean } | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const timers = useRef<number[]>([]);
  const started = useRef(false);

  const clear = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  const ringer = useRef(0);
  useEffect(() => () => { clear(); clearInterval(ringer.current); audio.stopLoop('sb-voice'); }, []);

  // the lines ring in one after another, once the visitor first reaches the desk (and keep ringing if they scroll away)
  useEffect(() => {
    if (!near || started.current) return;
    started.current = true;
    let n = 0;
    const ring = () => { n++; setLit(n); audio.play('tick', 0.4, 1.4); if (n >= CALLS.length) clearInterval(ringer.current); };
    window.setTimeout(ring, 700);
    ringer.current = window.setInterval(ring, 1900);
  }, [near]);

  const pull = () => { clear(); audio.stopLoop('sb-voice'); setOn(null); };

  /** Plug in: his lines come one at a time. Only a call heard to the end goes in the log. */
  const connect = (id: string) => {
    const c = CALLS.find((x) => x.id === id)!;
    if (CALLS.indexOf(c) >= lit) { audio.play('click', 0.15, 0.7); return; }
    clear();
    setOn(id); setLast(id); setShown(0);
    audio.play('switch', 0.6);
    audio.loop('sb-voice', c.sound, 0.4, 0.9, 2600);
    c.lines.forEach((_, i) => timers.current.push(window.setTimeout(() => { setShown(i + 1); audio.play('whisper2', 0.3, 0.7 + Math.random() * 0.2); }, 500 + i * LINE_MS)));
    timers.current.push(window.setTimeout(() => {
      audio.stopLoop('sb-voice'); audio.play('click', 0.5, 0.8);
      setOn(null);
      setDone((d) => (d.includes(id) ? d : [...d, id]));
      if (c.voice !== null) hearFragment(c.voice);
    }, 500 + c.lines.length * LINE_MS + 300));
  };

  const toSvg = (e: React.PointerEvent) => {
    const el = svg.current!;
    const pt = el.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
    const p = pt.matrixTransform(el.getScreenCTM()!.inverse());
    return { x: p.x, y: p.y };
  };
  const drop = (e: React.PointerEvent) => {
    const p = toSvg(e); setDrag(null);
    let best: { id: string; d: number } | null = null;
    for (const c of CALLS) { const j = jackPos(c.jack); const d = Math.hypot(j.x - p.x, j.y - p.y); if (d < 30 && (!best || d < best.d)) best = { id: c.id, d }; }
    if (best) connect(best.id);
  };

  const call = CALLS.find((c) => c.id === (on ?? last));
  const canMark = heard.length >= 5;
  const plugAt = drag ?? (on ? jackPos(CALLS.find((c) => c.id === on)!.jack) : REST);
  const cord = `M${ANCHOR.x} ${ANCHOR.y} Q${(ANCHOR.x + plugAt.x) / 2} ${Math.max(ANCHOR.y, plugAt.y) + 26} ${plugAt.x} ${plugAt.y}`;

  const place = (id: string) => {
    if (located) return;
    if (!canMark) { setMark({ id, ok: false }); return; }
    const ok = id === WHERE;
    setMark({ id, ok });
    audio.play(ok ? 'switch' : 'click', 0.6);
    if (ok) { setGame({ located: true }); findNotice('seen'); audio.tone(880, 1.4, 0.12); }
  };

  return (
    <section ref={ref} id="receiver" aria-labelledby="receiver-title" className="relative flex min-h-dvh flex-col justify-center overflow-hidden pb-24 pt-16">
      <div className="wrap relative z-10 flex flex-col gap-6">
        <header className="flex flex-col gap-3">
          <p className="text-[length:calc(20*var(--u))] tracking-[0.2em] text-amber">Chapter 1 &middot; The night desk</p>
          <h2 id="receiver-title" className="f-display text-[clamp(40px,4.8vw,80px)] leading-none"><BlurIn text="take the calls" /></h2>
          <Reveal delay={0.15}><p className="max-w-3xl text-[length:calc(21*var(--u))] leading-8 text-lettering-muted">It is 30 November 1975. Mr. Vale has stepped away and the lines are lighting up. Plug the cord into a lit jack and listen to the end, and it goes in the log. Not everyone who rings knows what they are talking about.</p></Reveal>
        </header>

        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-x-14 gap-y-8 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <div className="flex min-w-0 flex-col gap-5">
          {/* the switchboard */}
          <div className="w-full max-w-[calc(700*var(--u))]">
            <svg ref={svg} viewBox="0 0 400 240" className="w-full touch-none select-none" role="group" aria-label="Switchboard with eight lines">
              <rect x="2" y="2" width="396" height="236" rx="6" fill="#170d10" stroke="#3d2c31" strokeWidth="2" />
              <rect x="14" y="10" width="372" height="164" rx="3" fill="#1d1115" stroke="#2c1d22" />
              {CALLS.map((c, i) => {
                const j = jackPos(c.jack);
                const ringing = i < lit && !done.includes(c.id) && on !== c.id;
                const live = on === c.id;
                const fin = done.includes(c.id);
                return (
                  <g key={c.id} role="button" tabIndex={0} aria-label={`Line ${c.jack}: ${i >= lit ? 'quiet' : fin ? `${c.who}, heard` : ringing ? 'ringing, connect' : 'connected'}`}
                    className="cursor-pointer outline-none [&:focus-visible_circle:first-child]:stroke-[#f1e6d6]"
                    onClick={() => connect(c.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); connect(c.id); } }}>
                    <circle cx={j.x} cy={j.y} r="17" fill="#0e0709" stroke="#6e5c61" strokeWidth="2" />
                    <circle cx={j.x} cy={j.y} r="7" fill="#000" stroke="#3d2c31" />
                    <circle data-lamp={ringing ? 'ringing' : live ? 'live' : fin ? 'done' : 'off'} cx={j.x} cy={j.y - 30} r="5" className={ringing && !reduced ? 'lamp' : ''} fill={live ? '#9dff7a' : ringing ? '#ffd98a' : fin ? '#4a3a3f' : '#2c1d22'} style={ringing || live ? { filter: `drop-shadow(0 0 6px ${live ? '#9dff7a' : '#ffd98a'})` } : undefined} />
                    <text x={j.x} y={j.y + 32} textAnchor="middle" fontSize="11" fill="#a8998a" fontFamily="JetBrains Mono, monospace">{c.jack}</text>
                  </g>
                );
              })}
              {/* the cord rack and the one cord */}
              <rect x="150" y="214" width="100" height="14" rx="3" fill="#0e0709" stroke="#3d2c31" />
              <path d={cord} fill="none" stroke="#cdbba4" strokeWidth="3.5" strokeLinecap="round" opacity="0.9" />
              <g className="cursor-grab active:cursor-grabbing" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); pull(); setDrag(toSvg(e)); }} onPointerMove={(e) => { if (drag) setDrag(toSvg(e)); }} onPointerUp={drop} onPointerCancel={() => setDrag(null)}>
                <circle cx={plugAt.x} cy={plugAt.y} r="16" fill="transparent" />
                <rect x={plugAt.x - 5} y={plugAt.y - 12} width="10" height="22" rx="3" fill="#ff5c61" stroke="#12090c" strokeWidth="1.5" />
                <circle cx={plugAt.x} cy={plugAt.y - 14} r="3" fill="#f1e6d6" />
              </g>
            </svg>
            <p className="mt-2 text-[length:calc(18*var(--u))] text-lettering-muted">Drag the red plug onto a blinking lamp, or press a jack. {lit === 0 ? 'The lines are quiet for now.' : on ? <button onClick={pull} className="link">Pull the cord</button> : `${done.length} of ${CALLS.length} calls heard.`}</p>
          </div>

          <div>
            <p className="text-[length:calc(20*var(--u))] tracking-[0.18em] text-lettering-muted">NIGHT LOG &middot; <span className={heard.length >= 5 ? 'text-phosphor' : 'text-amber'}>{heard.length}/5 of the night</span></p>
            <ol className="mt-3 grid gap-x-8 gap-y-3 sm:grid-cols-2">
              {done.length === 0 && <li className="text-[length:calc(20*var(--u))] text-static sm:col-span-2">Nothing written yet.</li>}
              {CALLS.filter((c) => done.includes(c.id)).map((c) => (
                <li key={c.id} className="text-[length:calc(19*var(--u))] leading-7"><span className="text-amber">{c.time} {c.who}</span><span className="block text-lettering">{c.gist}</span></li>
              ))}
            </ol>
          </div>

          </div>

          <div className="flex min-w-0 flex-col gap-7" aria-label="The call and the map">
          {/* the call in progress */}
          <div className="min-h-[calc(150*var(--u))] w-full max-w-[calc(600*var(--u))] border border-hairline bg-cabinet/60 p-5" aria-live="polite">
            {call ? (
              <>
                <p className="text-[length:calc(19*var(--u))] tracking-[0.16em] text-amber">{call.time} &middot; {call.who}</p>
                <div className="mt-3 flex flex-col gap-2">
                  {call.lines.slice(0, on === call.id ? shown : call.lines.length).map((l, i) => <motion.p key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-[length:calc(22*var(--u))] leading-9">&ldquo;{l}&rdquo;</motion.p>)}
                  {on === call.id && shown < call.lines.length && <span className="text-[length:calc(22*var(--u))] text-static">&middot; &middot; &middot;</span>}
                </div>
              </>
            ) : <p className="text-[length:calc(21*var(--u))] text-lettering-muted">No one on the line.</p>}
          </div>
          <div>
            <p className="text-[length:calc(20*var(--u))] tracking-[0.18em] text-lettering-muted">TOWN MAP</p>
            <svg viewBox="0 0 400 260" className="mt-3 w-full max-w-[calc(600*var(--u))] border border-hairline bg-cabinet/60" role="group" aria-label="Map of the town. Choose where Ansel is.">
              <g stroke="#3d2c31" strokeWidth="6" fill="none" strokeLinecap="round">
                <path d="M10 178 H390" /><path d="M200 178 V70" /><path d="M308 90 V150 L330 178" />
              </g>
              <g stroke="#6e5c61" strokeWidth="1" strokeDasharray="4 6" fill="none"><path d="M10 178 H390" /><path d="M200 178 V70" /></g>
              <path d="M260 222 q30 -16 60 0 t70 0" stroke="#3d4a58" strokeWidth="5" fill="none" />
              <g fontFamily="JetBrains Mono, monospace" fontSize="9" fill="#a8998a">
                <text x="340" y="170">Harrow Road</text>
                <text x="206" y="198">chemist</text>
                <rect x="198" y="170" width="6" height="6" fill="#a8998a" />
                {[0, 1, 2].map((n) => <rect key={n} x="206" y={150 - n * 24} width="10" height="14" fill={located && n === 2 ? '#ffd98a' : '#2c1d22'} stroke="#6e5c61" />)}
                <text x="222" y="100">his house</text>
                <text x="20" y="40">KLST</text><rect x="20" y="46" width="14" height="14" fill="none" stroke="#a8998a" />
              </g>
              {PLACES.map((p) => {
                const sel = mark?.id === p.id;
                const bad = sel && !mark!.ok;
                return (
                  <g key={p.id} role="button" tabIndex={0} aria-label={`Mark ${p.label}`} className="cursor-pointer outline-none [&:focus-visible_circle]:stroke-[#f1e6d6]"
                    onClick={() => place(p.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); place(p.id); } }}>
                    <circle cx={p.x} cy={p.y} r="13" fill={located && p.id === WHERE ? '#9dff7a' : bad ? '#ff5c61' : 'transparent'} fillOpacity={located && p.id === WHERE ? 0.35 : 0.3} stroke={canMark && !located ? '#ff5c61' : '#6e5c61'} strokeWidth="2" className={canMark && !located && !reduced ? 'lamp' : ''} />
                    <circle cx={p.x} cy={p.y} r="3" fill={located && p.id === WHERE ? '#9dff7a' : '#f1e6d6'} />
                    <text x={p.x} y={p.y + 26} textAnchor="middle" fontSize="9" fill="#f1e6d6" fontFamily="JetBrains Mono, monospace">{p.label}</text>
                  </g>
                );
              })}
            </svg>
            <p className="mt-3 text-[length:calc(20*var(--u))] leading-8" aria-live="polite">
              {located ? <span className="text-phosphor">Marked. That is where he said he was, and the driver saw him there.</span>
                : mark && !canMark ? <span className="text-lettering-muted">Not yet. Take the whole night&rsquo;s calls first ({heard.length}/5).</span>
                : mark ? <span className="text-ink">Not there. Two of the callers guessed. One of them laughed.</span>
                : canMark ? <span className="text-lettering">Where is Ansel waiting? Mark it on the map.</span>
                : <span className="text-lettering-muted">Once you have heard the night, mark where Ansel is.</span>}
            </p>
            {located && <button onClick={() => goTo('call')} className="key key-go mt-4">Go to the phone</button>}
          </div>
          </div>
        </div>
      </div>
    </section>
  );
}
