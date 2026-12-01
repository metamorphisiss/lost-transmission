'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { audio } from '@/lib/audio';
import { ROOMS, game, setGame, useGame, visitRoom, type Room } from '@/lib/game';
import { useNear, usePath, useReducedMotion } from '@/lib/hooks';
import { DecayCard, DitherVeil, FaultyTerminal, MorphSlider, ParticleText } from './effects';
import { HiddenItem } from './Chrome';

export const ROOM_INFO: Record<Room, { title: string; line: string; cover: string }> = {
  1975: { title: 'The studio', line: 'The last record is still on the turntable.', cover: '/archive/1975.webp' },
  1992: { title: 'The night log', line: 'His mother came back every year. The log remembers.', cover: '/archive/1992.webp' },
  2009: { title: 'Camera 4', line: 'The corridor was always being watched.', cover: '/archive/2009.webp' },
  2026: { title: 'Missing', line: 'They are still putting up posters.', cover: '/archive/2026.webp' },
  2043: { title: 'Still', line: 'Something only forms if you are completely still.', cover: '/archive/2043.webp' },
};

/* ---------- 1975: scratch the last record backwards ---------- */
function Studio() {
  const reduced = useReducedMotion();
  const [angle, setAngle] = useState(0);
  const [turns, setTurns] = useState(0);
  const disc = useRef<HTMLDivElement>(null);
  const last = useRef<number | null>(null);
  const LINES = ['Good night, wherever you are.', 'Your mother is waiting by the radio.', 'If you can hear this, the dial is the door.', 'This is KLST, calling the boy.'];
  const shown = Math.min(LINES.length, Math.floor(turns));
  const lifted = turns >= 4;
  useEffect(() => { audio.loop('room', 'musicbox', 0.25, 0.92, 2600); return () => audio.stopLoop('room'); }, []);
  const spin = (deg: number) => {
    setAngle((a) => a + deg);
    if (deg < 0) setTurns((r) => {
      const n = r - deg / 360;
      if (Math.floor(n) > Math.floor(r)) { audio.play('musicbox', 0.5, 1.3, true); audio.play('rewind', 0.35, 0.8); }
      return n;
    });
  };
  const onMove = (e: React.PointerEvent) => {
    if (e.buttons !== 1 || !disc.current || lifted) return;
    const r = disc.current.getBoundingClientRect();
    const a = (Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180) / Math.PI;
    if (last.current !== null) { let d = a - last.current; if (d > 180) d -= 360; if (d < -180) d += 360; spin(d); }
    last.current = a;
  };
  return (
    <div className="relative grid h-full w-full place-items-center">
      <div className="absolute inset-0 opacity-70">{!reduced && <DitherVeil src="/archive/1975-onair.webp" fit="cover" pattern="bayer" pixelSize={3} palette="duotone" inkColor="#6e5c61" paperColor="#12090c" revealRadius={220} linger={0.7} wander />}</div>
      <div className="relative z-10 grid w-full max-w-6xl items-center gap-12 px-8 lg:grid-cols-[auto_1fr]">
        <div className="relative mx-auto h-[calc(440*var(--u))] w-[calc(480*var(--u))] rounded-md border border-hairline bg-gradient-to-b from-[#2a1b1f] to-[#120a0c] shadow-[0_30px_60px_rgba(0,0,0,.6)]">
          {lifted && <HiddenItem id="grille" className="hint-pulse absolute left-[calc(70*var(--u))] top-[calc(50*var(--u))] h-[calc(300*var(--u))] w-[calc(300*var(--u))] rounded-full" label="Under the record: a speaker grille. Pick it up." />}
          <div
            ref={disc}
            onPointerMove={onMove}
            onPointerDown={(e) => { (e.target as HTMLElement).setPointerCapture(e.pointerId); last.current = null; }}
            onPointerUp={() => { last.current = null; }}
            className={`absolute left-[calc(50*var(--u))] top-[calc(30*var(--u))] h-[calc(340*var(--u))] w-[calc(340*var(--u))] cursor-grab touch-none rounded-full transition-[transform,opacity] duration-1000 ${lifted ? 'pointer-events-none -translate-y-[60%] translate-x-[40%] rotate-12 opacity-30' : ''}`}
            style={{ rotate: `${angle}deg` }}
            aria-hidden
          >
            <svg viewBox="0 0 200 200" className="h-full w-full">
              <circle cx="100" cy="100" r="98" fill="#0b0607" />
              {Array.from({ length: 22 }, (_, i) => <circle key={i} cx="100" cy="100" r={36 + i * 2.8} fill="none" stroke="#2a1d21" strokeWidth=".6" />)}
              <path d="M100 4 A96 96 0 0 1 180 46" stroke="#6e5c61" strokeWidth="1.5" fill="none" opacity=".5" />
              <circle cx="100" cy="100" r="30" fill="#ff5c61" />
              <text x="100" y="96" textAnchor="middle" fontFamily="monospace" fontSize="8" fill="#12090c" letterSpacing="1">KLST</text>
              <text x="100" y="108" textAnchor="middle" fontFamily="monospace" fontSize="7" fill="#12090c">17:17</text>
              <circle cx="100" cy="100" r="3" fill="#12090c" />
            </svg>
          </div>
          <svg viewBox="0 0 100 200" className="pointer-events-none absolute right-6 top-6 h-[calc(300*var(--u))] w-[calc(150*var(--u))]" aria-hidden>
            <circle cx="70" cy="20" r="14" fill="#3d2c31" stroke="#a99a8c" />
            <path d="M70 20 L64 150 L40 176" stroke="#a99a8c" strokeWidth="5" fill="none" strokeLinecap="round" />
            <rect x="30" y="170" width="20" height="14" fill="#f1e6d6" transform="rotate(30 40 177)" />
          </svg>
        </div>
        <div className="flex flex-col gap-6">
          <p className="text-[length:calc(22*var(--u))] leading-9 text-lettering-muted">Some messages only play in reverse.</p>
          <button onPointerDown={() => spin(-140)} className="key key-sm self-start" aria-label="Scratch the record backwards">&#9664;&#9664; Scratch back</button>
          <div className="flex min-h-[calc(200*var(--u))] flex-col gap-3" aria-live="polite">
            {LINES.slice(0, shown).map((l) => (
              <motion.p key={l} initial={{ opacity: 0, filter: 'blur(8px)', scaleX: -1 }} animate={{ opacity: 1, filter: 'blur(0px)', scaleX: 1 }} transition={{ duration: 1.2 }} className="text-[length:calc(26*var(--u))] leading-10 text-lettering">{l}</motion.p>
            ))}
          </div>
          {lifted && <p className="text-[length:calc(22*var(--u))] text-phosphor">Something was under the record.</p>}
        </div>
      </div>
    </div>
  );
}

/* ---------- 1992: search the night log on the typewriter ---------- */
const MATCH = /\b(boy|son|him|kid|child|mother|30\.?11|1975|missing)\b/i;
function NightLog({ onLead }: { onLead: () => void }) {
  const path = usePath() || '/';
  const reduced = useReducedMotion();
  const [q, setQ] = useState('');
  const [result, setResult] = useState<'none' | 'miss' | 'hit'>('none');
  const [n, setN] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const ENTRIES = [
    ['30.11.1992 16:31', 'She came in again. Seventeen years to the minute. She still asks for the night operator.'],
    ['30.11.1992 16:40', 'She left a photograph of a boy on a stairwell. Corridor B.'],
    ['30.11.1992 16:48', `The request he typed is still in the log: a page nobody built. Tonight someone asked for ${path}.`],
    ['30.11.1992 17:02', 'Camera 4 covers corridor B. The tapes go all the way back. Nobody has ever watched them.'],
  ];
  useEffect(() => { audio.loop('room', 'fluoro', 0.35); const t = setTimeout(() => input.current?.focus(), 400); return () => { clearTimeout(t); audio.stopLoop('room'); }; }, []);
  useEffect(() => {
    if (result !== 'hit' || n >= ENTRIES.length) return;
    const t = setTimeout(() => { setN((v) => v + 1); audio.play('typewriter', 0.4, 1.1); }, 1400);
    return () => clearTimeout(t);
  }, [result, n, ENTRIES.length]);
  const submit = (e: React.FormEvent) => { e.preventDefault(); audio.play('typewriter', 0.5, 0.9); setN(0); setResult(MATCH.test(q) ? 'hit' : 'miss'); };
  return (
    <div className="relative h-full w-full">
      <div className="absolute inset-0 opacity-40">{!reduced && <FaultyTerminal tint="#e3a857" scale={1.6} digitSize={1.4} timeScale={0.4} scanlineIntensity={0.6} glitchAmount={1} flickerAmount={1} curvature={0.15} brightness={0.45} mouseReact mouseStrength={0.3} pageLoadAnimation dpr={1} />}</div>
      <div className="relative z-10 mx-auto flex min-h-full max-w-4xl flex-col justify-start gap-6 px-8 pt-2">
        <form onSubmit={submit} className="border border-amber/40 bg-[#f1e6d6] p-6 text-[#1a1013] shadow-[0_30px_60px_rgba(0,0,0,.6)]">
          <label htmlFor="logq" className="block text-[length:calc(20*var(--u))] tracking-[0.18em] text-[#6e5c61]">KLST NIGHT LOG &middot; SEARCH</label>
          <div className="mt-3 flex items-center gap-4">
            <span className="text-[length:calc(28*var(--u))]">&gt;</span>
            <input id="logq" ref={input} value={q} onChange={(e) => { setQ(e.target.value); audio.play('typewriter', 0.25, 1.2 + Math.random() * 0.3); }} autoComplete="off" spellCheck={false} placeholder="what do you know about that night?" className="w-full bg-transparent text-[length:calc(28*var(--u))] outline-none placeholder:text-[#a99a8c]" />
            <button type="submit" className="key key-sm">Search</button>
          </div>
        </form>
        <div aria-live="polite" className="flex min-h-[calc(280*var(--u))] flex-col gap-3">
          {result === 'miss' && <p className="text-[length:calc(24*var(--u))] text-ink">No entries. The log only remembers one night.</p>}
          {result === 'hit' && ENTRIES.slice(0, n).map(([d, t]) => (
            <motion.p key={d} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} className="border-l-2 border-amber/60 bg-cabinet/80 py-1.5 pl-5 text-[length:calc(21*var(--u))] leading-8">
              <span className="block text-[length:calc(18*var(--u))] text-amber">{d}</span>{t}
            </motion.p>
          ))}
          {result === 'hit' && n >= ENTRIES.length && (
            <motion.button initial={{ opacity: 0 }} animate={{ opacity: 1 }} onClick={onLead} className="key key-go self-start">Corridor B &middot; Camera 4 &rarr;</motion.button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------- 2009: footage of corridor B, watched through a lens ---------- */
/** Static, made once: a few frames of grain and the scanlines, laid over the footage instead of touching every pixel. */
function makeGrain(w: number, h: number) {
  return Array.from({ length: 4 }, () => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d')!; const img = x.createImageData(w, h); const d = img.data;
    for (let i = 0; i < d.length; i += 4) { const v = Math.random() * 255; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 34; }
    x.putImageData(img, 0, 0);
    return c;
  });
}
function makeScanlines(w: number, h: number) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d')!; x.fillStyle = 'rgba(0,0,0,.18)';
  for (let y = 0; y < h; y += 3) x.fillRect(0, y, w, 1);
  return c;
}

function Camera() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const lens = useRef<HTMLCanvasElement>(null);
  // the tape clock lives in a ref and drives the canvas; React only hears about it ten times a second
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [seen, setSeen] = useState<string | null>(null);
  const [pt, setPt] = useState<{ x: number; y: number } | null>(null);
  const tRef = useRef(0);
  const playingRef = useRef(true);
  const ptRef = useRef<{ x: number; y: number } | null>(null);
  const panRef = useRef(0);
  playingRef.current = playing;
  ptRef.current = pt;
  const W = 960, H = 540;
  const BOY: [number, number] = [0.3, 0.52];
  const OP: [number, number] = [0.84, 0.92];
  const figures = (time: number) => {
    const out: { id: string; x: number; y: number; h: number }[] = [];
    if (time > BOY[0] && time < BOY[1]) { const k = (time - BOY[0]) / (BOY[1] - BOY[0]); out.push({ id: 'boy', x: 300 + k * 330, y: 400 - k * 70, h: 130 - k * 40 }); }
    if (time > OP[0] && time < OP[1]) out.push({ id: 'op', x: 478, y: 300, h: 70 });
    return out;
  };
  useEffect(() => { audio.loop('room', 'valve', 0.25, 0.6); return () => audio.stopLoop('room'); }, []);
  useEffect(() => {
    const c = canvas.current!.getContext('2d')!;
    const grain = makeGrain(W / 2, H / 2);
    const lines = makeScanlines(W, H);
    let raf = 0, last = performance.now(), lastUi = 0, flick = 1;
    const draw = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      if (playingRef.current) tRef.current = (tRef.current + dt / 40) % 1;
      if (now - lastUi > 100) { lastUi = now; setT(tRef.current); }
      const time = tRef.current;
      const pan = Math.sin(now / 4000) * 30;
      panRef.current = pan;
      c.fillStyle = '#0d0b0b'; c.fillRect(0, 0, W, H);
      const vx = W / 2 + pan, vy = H * 0.42;
      c.strokeStyle = 'rgba(200,200,190,.35)'; c.lineWidth = 1.5;
      [[0, 0], [W, 0], [0, H], [W, H]].forEach(([x, y]) => { c.beginPath(); c.moveTo(x, y); c.lineTo(vx, vy); c.stroke(); });
      for (let k = 1; k < 10; k++) {
        const f = Math.pow(k / 10, 1.7);
        c.strokeStyle = `rgba(200,200,190,${0.08 + f * 0.25})`;
        c.strokeRect(vx - vx * f, vy - vy * f, (vx + (W - vx) * f) - (vx - vx * f), (vy + (H - vy) * f) - (vy - vy * f));
      }
      c.fillStyle = '#050404'; c.fillRect(vx - 22, vy - 46, 44, 60);
      c.fillStyle = 'rgba(220,220,200,.12)'; c.fillRect(vx - 150, vy - 60, 40, 110); c.fillRect(vx + 110, vy - 60, 40, 110);
      flick = Math.random() < 0.04 ? 0.2 : Math.min(1, flick + 0.05);
      const g = c.createRadialGradient(vx, 40, 4, vx, 40, 260); g.addColorStop(0, `rgba(230,230,210,${0.35 * flick})`); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      // the figures stand in the corridor, so they pan with it
      figures(time).forEach((f) => {
        const fx = f.x + pan;
        c.fillStyle = f.id === 'boy' ? 'rgba(15,12,12,.95)' : 'rgba(150,150,140,.45)';
        c.beginPath(); c.arc(fx, f.y - f.h * 0.86, f.h * 0.11, 0, Math.PI * 2); c.fill();
        c.fillRect(fx - f.h * 0.13, f.y - f.h * 0.74, f.h * 0.26, f.h * 0.5);
        c.fillRect(fx - f.h * 0.1, f.y - f.h * 0.26, f.h * 0.08, f.h * 0.26); c.fillRect(fx + f.h * 0.02, f.y - f.h * 0.26, f.h * 0.08, f.h * 0.26);
      });
      c.drawImage(grain[(Math.random() * grain.length) | 0], (Math.random() - 0.5) * 20, (Math.random() - 0.5) * 20, W + 20, H + 20);
      c.drawImage(lines, 0, 0);
      const bar = ((now / 12) % (H + 120)) - 60;
      c.fillStyle = 'rgba(230,230,210,.07)'; c.fillRect(0, bar - 40, W, 80);
      const p = ptRef.current, l = lens.current?.getContext('2d');
      if (p && l) {
        l.clearRect(0, 0, 220, 220);
        l.save(); l.beginPath(); l.arc(110, 110, 108, 0, Math.PI * 2); l.clip();
        l.drawImage(canvas.current!, p.x - 44, p.y - 44, 88, 88, 0, 0, 220, 220);
        l.restore();
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);
  const toCanvas = (e: React.PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  };
  const click = (e: React.PointerEvent) => {
    const p = toCanvas(e);
    setPt(p);
    const hit = figures(tRef.current).find((f) => { const fx = f.x + panRef.current; return Math.abs(p.x - fx) < f.h * 0.3 && p.y > f.y - f.h && p.y < f.y + 10; });
    if (hit) { setPlaying(false); setSeen(hit.id); audio.play('heartbeat', 0.7); audio.play('glitch', 0.4); }
  };
  const scrub = (v: number) => { tRef.current = v; setT(v); };
  const stamp = (v: number) => { const s = Math.floor(2 * 3600 + 14 * 60 + v * 600); return `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
  return (
    <div className="relative grid w-full place-items-start justify-center px-6 pb-10">
      <div className="flex w-full max-w-6xl flex-col gap-5">
        <div className="relative overflow-hidden rounded-[calc(18*var(--u))] border-[calc(10*var(--u))] border-[#1a1314] shadow-[0_0_0_2px_#3d2c31,0_30px_80px_rgba(0,0,0,.7)]">
          <canvas ref={canvas} width={W} height={H} onPointerMove={(e) => setPt(toCanvas(e))} onPointerLeave={() => setPt(null)} onPointerDown={click} className="block aspect-video max-h-[62vh] w-full touch-none grayscale pointer-fine:cursor-none" aria-label="Security footage of corridor B. Scrub the tape and look closely." />
          <div className="pointer-events-none absolute left-5 top-4 text-[length:calc(20*var(--u))] tracking-[0.15em] text-lettering"><span className="blink-rec text-ink">&#9679;</span> REC &middot; CAM 4 &middot; CORRIDOR B</div>
          <div className="pointer-events-none absolute right-5 top-4 text-[length:calc(20*var(--u))] tracking-[0.15em] text-amber">30.11.1975 &middot; {stamp(t)}</div>
          {pt && <canvas ref={lens} width={220} height={220} className="pointer-events-none absolute aspect-square w-[min(220px,32vw)] rounded-full border-2 border-lettering/70 grayscale shadow-[0_0_30px_rgba(0,0,0,.8)]" style={{ left: (pt.x / W) * 100 + '%', top: (pt.y / H) * 100 + '%', transform: 'translate(-50%,-50%)' }} />}
        </div>
        <div className="flex items-center gap-5">
          <button onClick={() => setPlaying((p) => !p)} className="key key-sm w-40">{playing ? 'Pause' : 'Play'}</button>
          <input type="range" min={0} max={1000} value={Math.round(t * 1000)} onChange={(e) => { setPlaying(false); scrub(Number(e.target.value) / 1000); audio.play('click', 0.1, 1.6); }} aria-label="Scrub the tape" className="h-2 flex-1 accent-[#ff5c61]" />
          <span className="w-40 text-right text-[length:calc(20*var(--u))] text-amber">{stamp(t)}</span>
        </div>
        <div aria-live="polite" className="min-h-[calc(90*var(--u))] text-[length:calc(24*var(--u))] leading-10">
          {seen === 'boy' && <p>A boy, maybe twelve, looking straight into the camera. <span className="text-amber">He stood there, perfectly still, until the tape ran out.</span></p>}
          {seen === 'op' && <p className="text-ink">The night operator, at the end of the corridor. He is walking toward the boy.</p>}
          {!seen && <p className="text-lettering-muted">The tape runs ten minutes. Look closely.</p>}
        </div>
      </div>
    </div>
  );
}

/* ---------- 2026: the missing poster becomes you ---------- */
function poster(lines: { big: string; who: string; seen: string; req: string }): string {
  const c = document.createElement('canvas'); c.width = 900; c.height = 1200;
  const x = c.getContext('2d')!;
  x.fillStyle = '#d8cbb8'; x.fillRect(0, 0, 900, 1200);
  for (let i = 0; i < 9000; i++) { x.fillStyle = `rgba(40,20,20,${Math.random() * 0.08})`; x.fillRect(Math.random() * 900, Math.random() * 1200, 2, 2); }
  x.fillStyle = '#12090c'; x.font = 'bold 150px monospace'; x.textAlign = 'center'; x.fillText(lines.big, 450, 200);
  x.fillStyle = '#2a1d21'; x.fillRect(200, 260, 500, 520);
  x.fillStyle = '#12090c'; x.beginPath(); x.arc(450, 450, 90, 0, Math.PI * 2); x.fill(); x.fillRect(330, 560, 240, 220);
  x.fillStyle = '#ff5c61'; x.font = '60px monospace'; x.fillText('?', 450, 470);
  x.fillStyle = '#12090c'; x.font = 'bold 64px monospace'; x.fillText(lines.who, 450, 880);
  x.font = '38px monospace'; x.fillText(lines.seen, 450, 960);
  x.fillStyle = '#6e5c61'; x.font = '30px monospace'; x.fillText('LAST REQUEST:', 450, 1040);
  x.fillStyle = '#b8323a'; x.fillText(lines.req.slice(0, 34), 450, 1090);
  return c.toDataURL('image/jpeg', 0.85);
}
const posters = new Map<string, { image: string }[]>();
function Missing() {
  const path = usePath() || '/';
  const [items, setItems] = useState<{ image: string }[] | null>(null);
  useEffect(() => {
    const day = new Date().toLocaleDateString('en-GB');
    const key = `${path}|${day}`;
    if (!posters.has(key)) posters.set(key, [
      { image: poster({ big: 'MISSING', who: 'BOY, 12', seen: 'LAST SEEN 30.11.1975', req: 'A PAGE NOBODY BUILT' }) },
      { image: poster({ big: 'MISSING', who: 'YOU', seen: `LAST SEEN ${day}`, req: path.toUpperCase() }) },
    ]);
    setItems(posters.get(key)!);
    audio.loop('drone', 'drone', 0); audio.loop('hum', 'hum', 0);
    // hand the building back at the level it should be: quiet if another room is open, full if we're back in the station
    return () => { audio.loop('drone', 'drone', game().openRoom ? 0.15 : 0.5); audio.loop('hum', 'hum', 0.25); };
  }, [path]);
  return (
    <div className="relative grid h-full w-full place-items-center px-8">
      <div className="grid w-full max-w-6xl items-center gap-12 lg:grid-cols-[calc(440*var(--u))_1fr]">
        <div className="relative mx-auto aspect-[3/4] w-[min(440px,80vw)] shadow-[0_30px_80px_rgba(0,0,0,.7)]">
          {items && <MorphSlider items={items} autoplay autoplayDelay={4200} loop showControls={false} showIndicators={false} showCaptions={false} intensity={0.8} radius={0} />}
        </div>
        <div className="flex flex-col gap-6 text-[length:calc(24*var(--u))] leading-10">
          <p className="text-lettering-muted">Every year someone puts up a new poster on the station door.</p>
          <p>This year, the face is gone. The name is <span className="text-ink">yours</span>.</p>
          <p className="text-amber">He waited, perfectly still, for someone to find him.</p>
        </div>
      </div>
    </div>
  );
}

/* ---------- 2043: only the patient see it ---------- */
function Still() {
  const reduced = useReducedMotion();
  const [still, setStill] = useState(0);
  const [caught, setCaught] = useState(false);
  const has = useGame((s) => s.found.includes('crystal'));
  const need = 5;
  useEffect(() => {
    audio.loop('room', 'heartbeat', 0.4, 0.8);
    let t = Date.now(), done = false;
    const reset = () => {
      if (done) return;
      if (Date.now() - t > 800) { setCaught(true); audio.play('glitch', 0.4); setTimeout(() => setCaught(false), 900); }
      t = Date.now(); setStill(0);
    };
    addEventListener('pointermove', reset); addEventListener('keydown', reset); addEventListener('touchstart', reset);
    const id = setInterval(() => { const s = (Date.now() - t) / 1000; setStill(s); if (s >= need) done = true; }, 100);
    return () => { audio.stopLoop('room'); clearInterval(id); removeEventListener('pointermove', reset); removeEventListener('keydown', reset); removeEventListener('touchstart', reset); };
  }, []);
  const formed = still >= need;
  const p = Math.min(1, still / need);
  return (
    <div className={`relative grid h-full w-full place-items-center transition-colors duration-300 ${caught ? 'bg-[#3a0d10]' : 'bg-black'}`}>
      <div className="absolute inset-x-0 top-[12%] h-56">
        {formed && !reduced && <ParticleText text="STILL BROADCASTING" color="#f1e6d6" highlightColor="#ff5c61" fontFamily="Major Mono Display, monospace" fontSize="7vw" particleSize={1.8} intro="gather" gatherDuration={2.4} idleDrift={0.2} style={{ minHeight: 0 }} />}
        {formed && reduced && <p className="text-center text-5xl">STILL BROADCASTING</p>}
      </div>
      <div className="relative z-10 mt-40 flex flex-col items-center gap-6 text-center">
        {!formed && (
          <svg width="200" height="200" viewBox="0 0 100 100" aria-hidden>
            <circle cx="50" cy="50" r="44" fill="none" stroke="#3d2c31" strokeWidth="3" />
            <circle cx="50" cy="50" r="44" fill="none" stroke={caught ? '#ff5c61' : '#f1e6d6'} strokeWidth="3" strokeDasharray={`${p * 276} 276`} transform="rotate(-90 50 50)" />
          </svg>
        )}
        {formed && !has && <HiddenItem id="crystal" className="hint-pulse h-32 w-32 rounded-full" label="A quartz crystal formed in the dark. Pick it up." />}
        <p className={`text-[length:calc(24*var(--u))] ${caught ? 'text-ink' : 'text-lettering-muted'}`} aria-live="polite">
          {caught ? 'It saw you move.' : formed ? (has ? 'It is still broadcasting. It always will be.' : 'Something formed in the dark.') : 'Something only forms if you are completely still.'}
        </p>
      </div>
    </div>
  );
}

/** A room opens over everything, with its own sound. */
function RoomOverlay() {
  const open = useGame((s) => s.openRoom);
  const close = () => { setGame({ openRoom: null }); audio.play('tvoff', 0.4); if (location.hash) history.replaceState(null, '', location.pathname); };
  useEffect(() => {
    if (!open) return;
    audio.loop('drone', 'drone', 0.15);
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    addEventListener('keydown', esc);
    document.body.style.overflow = 'hidden';
    return () => { removeEventListener('keydown', esc); document.body.style.overflow = ''; audio.loop('drone', 'drone', 0.5); };
  }, [open]);
  const views = useMemo(() => ({
    1975: () => <Studio />,
    1992: () => <NightLog onLead={() => { audio.play('glitch', 0.5); visitRoom(2009); }} />,
    2009: () => <Camera />,
    2026: () => <Missing />,
    2043: () => <Still />,
  }), []);
  return (
    <AnimatePresence>
      {open && (
        <motion.div key={open} role="dialog" aria-modal="true" aria-label={`${open}: ${ROOM_INFO[open].title}`} initial={{ opacity: 0, filter: 'blur(14px) brightness(.2)' }} animate={{ opacity: 1, filter: 'blur(0px) brightness(1)' }} exit={{ opacity: 0 }} transition={{ duration: 1 }} className="fixed inset-0 z-[55] overflow-hidden bg-cabinet pt-36">
          <div className="absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-6 px-8 pt-6">
            <div>
              <span className="f-display text-5xl text-amber">{open}</span>
              <span className="ml-5 text-[length:calc(24*var(--u))] tracking-[0.15em]">{ROOM_INFO[open].title.toUpperCase()}</span>
              <p className="mt-1 text-[length:calc(20*var(--u))] text-lettering-muted">{ROOM_INFO[open].line}</p>
            </div>
            <button autoFocus onClick={close} className="key key-sm">Leave the room</button>
          </div>
          <div className="h-full overflow-y-auto pb-24">{views[open]()}</div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Scene 3: five years of the search for the boy. Each photograph is a door. */
export function Archive() {
  const [ref, near] = useNear<HTMLElement>('10% 0px');
  const reduced = useReducedMotion();
  const visited = useGame((s) => s.rooms);
  const found = useGame((s) => s.found);
  const enter = (y: Room) => { audio.play('glitch', 0.5); audio.play('tvoff', 0.3, 0.6, true); history.replaceState(null, '', `#${y}`); visitRoom(y); };
  const glow: Partial<Record<Room, boolean>> = { 1975: found.includes('valve') && !found.includes('grille'), 2043: found.includes('grille') && !found.includes('crystal') };
  return (
    <section ref={ref} id="archive" aria-labelledby="archive-title" className="relative px-6 py-32 sm:px-10 lg:px-[6vw]">
      <div className="mx-auto flex max-w-7xl flex-col gap-14">
        <header className="flex flex-col gap-5">
          <p className="text-[length:calc(20*var(--u))] tracking-[0.2em] text-amber">III &middot; THE ARCHIVE</p>
          <h2 id="archive-title" className="f-display text-[clamp(30px,4.4vw,68px)] leading-tight">the search for him</h2>
          <p className="max-w-2xl text-[length:calc(22*var(--u))] leading-9 text-lettering-muted">Five years of looking for the boy. Every photograph is a door. {visited.length}/5 entered.</p>
        </header>
        <ul className="grid grid-cols-1 gap-12 sm:grid-cols-2 lg:grid-cols-5 lg:gap-6">
          {ROOMS.map((y, i) => (
            <li key={y} className={i % 2 ? 'lg:translate-y-16' : ''}>
              <button onClick={() => enter(y)} className="group flex w-full flex-col items-center gap-3 text-center" aria-label={`Enter ${y}: ${ROOM_INFO[y].title}`}>
                <div className={`relative h-[calc(330*var(--u))] w-[calc(248*var(--u))] ${glow[y] ? 'hint-pulse' : ''}`}>
                  {near && !reduced ? <DecayCard image={ROOM_INFO[y].cover} width={248} height={330} intensity={0.9} radius={0} /> : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={ROOM_INFO[y].cover} alt="" width={248} height={330} className="h-full w-full object-cover" />
                  )}
                  <span className="key key-sm pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 opacity-0 transition group-hover:opacity-100">{visited.includes(y) ? 'Return' : 'Enter'}</span>
                </div>
                <span className="f-display text-3xl text-amber">{y}</span>
                <span className="text-[length:calc(22*var(--u))] text-lettering">{ROOM_INFO[y].title}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <RoomOverlay />
    </section>
  );
}
