'use client';
import { Reveal } from '@/components/chrome/Reveal';
import { BlurIn } from '@/components/chrome/BlurIn';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { audio } from '@/lib/audio';
import { ROOMS, findNotice, game, setGame, useGame, visitRoom, type Room } from '@/lib/game';
import { useNear, usePath, useReducedMotion } from '@/lib/hooks';
import { DecayCard, DitherVeil, ParticleText } from './effects';
import { HiddenItem } from './Chrome';

export const ROOM_INFO: Record<Room, { title: string; line: string; cover: string }> = {
  1975: { title: 'The studio', line: 'The last record is still on the turntable. Some messages only play backwards.', cover: '/archive/1975.webp' },
  1992: { title: 'The night log', line: 'Seventeen years of entries. One night is missing from the book.', cover: '/archive/1992.webp' },
  2009: { title: 'Camera 4', line: 'Corridor B, from a tape nobody watched. Pause where something moves.', cover: '/archive/2009.webp' },
  2026: { title: 'Missing', line: 'They are still putting up posters. Someone is still waiting by the door.', cover: '/archive/2026.webp' },
  2043: { title: 'Still', line: 'Something forms only for those who do not move.', cover: '/archive/2043.webp' },
};

/* ---------- 1975: scratch the last record backwards ---------- */
function Studio() {
  const reduced = useReducedMotion();
  const [angle, setAngle] = useState(0);
  const [turns, setTurns] = useState(0);
  const disc = useRef<HTMLDivElement>(null);
  const last = useRef<number | null>(null);
  const LINES = ['Good night, wherever you are.', 'Ansel, if you can hear this: stay where there is light.', 'Do not walk on.', 'This is KLST. Still calling.'];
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
      <div className="relative z-10 grid w-full max-w-[1480px] items-center gap-12 px-8 lg:grid-cols-[auto_1fr]">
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
          <p className="text-[length:calc(22*var(--u))] leading-9 text-lettering-muted">Some messages only play in reverse. Drag the record round the wrong way (or press the button) and listen.</p>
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

/* ---------- 1992: the night log has a missing page. Rub the next one with a pencil. ---------- */
const IMPRESSION = ['30.11.1975   17:02', 'THE NOTICE IS NOT FINISHED.', 'IF ANYONE READS THIS:', 'HARROW ROAD, LEFT AT THE CHEMIST,', 'THE THIRD HOUSE.          - V.'];
const RW = 640, RH = 300, GX = 32, GY = 15;

/** A page with something pressed into it. Drag a pencil across it: the graphite skips the grooves and the writing appears. */
function RubPage({ done, onDone }: { done: boolean; onDone: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const mask = useRef<HTMLCanvasElement | null>(null);
  const last = useRef<{ x: number; y: number } | null>(null);
  const cells = useRef(new Set<number>());
  const lastSound = useRef(0);
  const finished = useRef(done);
  useEffect(() => {
    const m = document.createElement('canvas'); m.width = RW; m.height = RH;
    const x = m.getContext('2d')!;
    x.fillStyle = '#fff'; x.font = 'bold 25px "JetBrains Mono", monospace'; x.textBaseline = 'middle';
    IMPRESSION.forEach((l, i) => x.fillText(l, 22, 34 + i * 56));
    mask.current = m;
    if (finished.current) for (let y = 0; y < RH + 20; y += 24) stroke(20, y, RW - 20, y);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const stroke = (x0: number, y0: number, x1: number, y1: number) => {
    const c = canvas.current?.getContext('2d');
    if (!c || !mask.current) return;
    c.globalCompositeOperation = 'source-over';
    c.strokeStyle = 'rgba(30,20,22,.2)'; c.lineWidth = 34; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
    c.globalCompositeOperation = 'destination-out'; // the grooves stay clean
    c.drawImage(mask.current, 0, 0);
    // count how much of the page has been covered
    const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 8));
    for (let i = 0; i <= steps; i++) {
      const cx = Math.floor(((x0 + ((x1 - x0) * i) / steps) / RW) * GX), cy = Math.floor(((y0 + ((y1 - y0) * i) / steps) / RH) * GY);
      if (cx >= 0 && cx < GX && cy >= 0 && cy < GY) cells.current.add(cy * GX + cx);
    }
    if (!finished.current && cells.current.size > GX * GY * 0.62) { finished.current = true; audio.tone(660, 1.6, 0.1); onDone(); }
    const now = performance.now();
    if (now - lastSound.current > 90) { lastSound.current = now; audio.noise(0.1, 0.09, 2200 + Math.random() * 1200); }
  };
  const pos = (e: React.PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * RW, y: ((e.clientY - r.top) / r.height) * RH };
  };
  const shadeAll = () => {
    let y = 20, dir = 1, x = 20, n = 0;
    const id = setInterval(() => {
      const nx = dir > 0 ? RW - 20 : 20;
      stroke(x, y, nx, y); x = nx; dir = -dir; y += 24; n++;
      if (y > RH + 10 || n > 14) clearInterval(id);
    }, 110);
  };
  return (
    <div className="flex flex-col gap-3">
      <div className="relative aspect-[640/300] w-full overflow-hidden bg-[#e8dcc8]" style={{ backgroundImage: 'repeating-linear-gradient(0deg, transparent 0 27px, rgba(18,9,12,.08) 27px 28px)' }}>
        <canvas
          ref={canvas} width={RW} height={RH} aria-label="A page with writing pressed into it. Drag across it to rub with a pencil."
          className="absolute inset-0 h-full w-full touch-none"
          onPointerDown={(e) => { (e.target as HTMLElement).setPointerCapture(e.pointerId); last.current = pos(e); }}
          onPointerMove={(e) => { if (e.buttons !== 1 || !last.current) return; const p = pos(e); stroke(last.current.x, last.current.y, p.x, p.y); last.current = p; }}
          onPointerUp={() => { last.current = null; }}
        />
      </div>
      <div className="flex flex-wrap items-center gap-4">
        {!done && <button onClick={shadeAll} className="key key-sm">Shade the page for me</button>}
        <p className="text-[length:calc(19*var(--u))] text-[#6e5c61]" aria-live="polite">{done ? 'Copied into your notes. It may come in useful at the very end.' : 'The paper is pressed hard. Drag across it with the side of a pencil.'}</p>
      </div>
    </div>
  );
}

function NightLog() {
  const [pg, setPg] = useState(0);
  const [sawStub, setSawStub] = useState(false);
  const [hint, setHint] = useState(false);
  const routeFound = useGame((s) => s.notice.includes('route'));
  useEffect(() => { audio.loop('room', 'fluoro', 0.35); return () => audio.stopLoop('room'); }, []);
  useEffect(() => { const t = setTimeout(() => setHint(true), 25000); return () => clearTimeout(t); }, []);
  const go = (n: number) => { setPg(n); audio.play('typewriter', 0.3, 0.7); if (n === 1) setSawStub(true); };
  const pages = [
    { no: 41, body: (<><h3 className="text-[length:calc(22*var(--u))] font-bold">29.11.1975</h3><p className="mt-4 text-[length:calc(23*var(--u))] leading-9">Fog forecast. Transmitter steady. Nothing to report.<br />Quiet night on the lines.</p><p className="mt-5 text-[length:calc(23*var(--u))] leading-9">Tomorrow I read the lost-persons notices again. I always draft them on the pad first, and I press too hard. The shape of every word is left on the page underneath.</p><p className="mt-6 text-right">&mdash; V.</p></>) },
    { no: 42, stub: true, body: null },
    { no: 43, body: (<><h3 className="text-[length:calc(22*var(--u))] font-bold">1.12.1975</h3><p className="mt-4 text-[length:calc(23*var(--u))] leading-9">The station is off the air. Nobody has come in. I will keep the log anyway.</p><p className="mt-3 text-right">&mdash; V.</p><div className="mt-5"><RubPage done={routeFound} onDone={() => findNotice('route')} /></div></>) },
    { no: 44, body: (<><h3 className="text-[length:calc(22*var(--u))] font-bold">30.11.1992</h3><p className="mt-4 text-[length:calc(23*var(--u))] leading-9">She came again. Seventeen years to the minute. She asked whether the station was on the air. I did not answer.</p><p className="mt-6 text-right">&mdash; V.</p></>) },
  ];
  const page = pages[pg];
  return (
    <div className="relative mx-auto flex min-h-full max-w-[1100px] flex-col gap-5 px-6 pb-10 sm:px-10">
      <div className="flex items-center justify-between text-[length:calc(19*var(--u))] tracking-[0.1em] text-lettering-muted">
        <span>KLST night log &middot; 1975 &ndash; 1992</span>
        <span aria-live="polite">Page {page.no}</span>
      </div>
      <div className="relative min-h-[calc(560*var(--u))] bg-[#f1e6d6] p-6 text-[#12090c] shadow-[0_30px_80px_rgba(0,0,0,.7)] sm:p-10">
        {'stub' in page && page.stub ? (
          <div className="relative h-full min-h-[calc(480*var(--u))]">
            <div className="absolute inset-y-0 left-0 w-[14%] bg-[#e8dcc8]" style={{ clipPath: 'polygon(0 0, 100% 0, 78% 9%, 100% 18%, 70% 29%, 96% 41%, 74% 55%, 100% 68%, 80% 82%, 98% 100%, 0 100%)' }} />
            <p className="absolute left-[20%] top-1/2 max-w-[60%] -translate-y-1/2 text-[length:calc(23*var(--u))] leading-9 text-[#6e5c61]">A page has been torn out here. Page 42, the draft. Only the ragged edge is left. Whatever he pressed into it may have gone through to the next sheet.</p>
          </div>
        ) : page.body}
      </div>
      <div className="flex items-center justify-between gap-4">
        <button onClick={() => go(Math.max(0, pg - 1))} disabled={pg === 0} className="key key-sm disabled:opacity-30">&larr; Earlier page</button>
        <p className="text-[length:calc(19*var(--u))] text-lettering-muted" aria-live="polite">
          {pg === 2 && !routeFound && sawStub ? 'This page is pressed hard, as if something was written on the sheet above it.' : hint && !routeFound && !sawStub ? 'Page 42 is missing. Turn to the page after it.' : ''}
        </p>
        <button onClick={() => go(Math.min(pages.length - 1, pg + 1))} disabled={pg === pages.length - 1} className="key key-sm disabled:opacity-30">Later page &rarr;</button>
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
  const [torch, setTorch] = useState(false);
  const posterQ = useRef<number[][] | null>(null);
  const nearPoster = useRef(false);
  const hasKnob = useGame((g) => g.found.includes('knob'));
  const [pt, setPt] = useState<{ x: number; y: number } | null>(null);
  const tRef = useRef(0);
  const playingRef = useRef(true);
  const ptRef = useRef<{ x: number; y: number } | null>(null);
  const panRef = useRef(0);
  playingRef.current = playing;
  ptRef.current = pt;
  const W = 960, H = 540;
  const BOY: [number, number] = [0.28, 0.56];
  const OP: [number, number] = [0.84, 0.92];
  // the boy is small and far down the corridor; the operator is a darker shape near the end
  const figures = (time: number) => {
    const out: { id: string; x: number; y: number; h: number }[] = [];
    if (time > BOY[0] && time < BOY[1]) { const k = (time - BOY[0]) / (BOY[1] - BOY[0]); out.push({ id: 'boy', x: 330 + k * 230, y: 372 - k * 22, h: 96 - k * 26 }); }
    if (time > OP[0] && time < OP[1]) out.push({ id: 'op', x: 480, y: 292, h: 58 });
    return out;
  };
  useEffect(() => { audio.loop('room', 'valve', 0.25, 0.6); return () => audio.stopLoop('room'); }, []);
  useEffect(() => {
    const m = canvas.current!.getContext('2d')!;
    // the scene is drawn at half resolution and scaled up, like a cheap camera
    const off = document.createElement('canvas'); off.width = W / 2; off.height = H / 2;
    const c = off.getContext('2d')!;
    const grain = makeGrain(W / 2, H / 2);
    const lines = makeScanlines(W, H);
    let raf = 0, last = performance.now(), lastUi = 0, flick = 1;
    const lerp = (a: number, b: number, f: number) => a + (b - a) * f;
    const poly = (pts: number[][], fill: string | CanvasGradient) => { c.fillStyle = fill; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };
    const depth = (d: number) => (0.86 * d) / (d + 0.45 * (1 - d)); // 0 = at the lens, 1 = the far wall
    const draw = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      if (playingRef.current) tRef.current = (tRef.current + dt / 40) % 1;
      if (now - lastUi > 100) { lastUi = now; setT(tRef.current); if (nearPoster.current) setSeen((v) => v ?? 'poster'); }
      const time = tRef.current;
      const pan = Math.sin(now / 4000) * 30;
      panRef.current = pan;
      flick = Math.random() < 0.03 ? 0.25 : Math.min(1, flick + 0.06);
      c.setTransform(0.5, 0, 0, 0.5, 0, 0);
      c.filter = 'none';
      c.fillStyle = '#0a0909'; c.fillRect(0, 0, W, H);
      const vx = W / 2 + pan, vy = H * 0.43;
      const bf = 0.86;
      const bL = lerp(0, vx, bf), bR = lerp(W, vx, bf), bT = lerp(0, vy, bf), bB = lerp(H, vy, bf);
      // ceiling, floor, walls, far wall
      let g = c.createLinearGradient(0, 0, 0, vy); g.addColorStop(0, '#0b0a0a'); g.addColorStop(1, '#262523'); poly([[0, 0], [W, 0], [bR, bT], [bL, bT]], g);
      g = c.createLinearGradient(0, vy, 0, H); g.addColorStop(0, '#2a2927'); g.addColorStop(1, '#0c0b0b'); poly([[0, H], [W, H], [bR, bB], [bL, bB]], g);
      g = c.createLinearGradient(0, 0, bL, 0); g.addColorStop(0, '#0e0d0d'); g.addColorStop(1, '#2b2a28'); poly([[0, 0], [bL, bT], [bL, bB], [0, H]], g);
      g = c.createLinearGradient(W, 0, bR, 0); g.addColorStop(0, '#0e0d0d'); g.addColorStop(1, '#2b2a28'); poly([[W, 0], [bR, bT], [bR, bB], [W, H]], g);
      c.fillStyle = '#1b1a19'; c.fillRect(bL, bT, bR - bL, bB - bT);
      c.fillStyle = '#080707'; c.fillRect(vx - 26, vy - 34, 52, bB - vy + 34); // a dark doorway at the far end
      // doors along both walls, in perspective
      const wall = (side: 'L' | 'R', f: number, h: number) => { const x = side === 'L' ? lerp(0, vx, f) : lerp(W, vx, f); return [x, lerp(lerp(0, vy, f), lerp(H, vy, f), h)]; };
      (['L', 'R'] as const).forEach((side) => {
        [[0.1, 0.27], [0.42, 0.55], [0.7, 0.78]].forEach(([d1, d2]) => {
          const f1 = depth(d1), f2 = depth(d2);
          poly([wall(side, f1, 0.17), wall(side, f2, 0.17), wall(side, f2, 1), wall(side, f1, 1)], '#0b0a0a');
          const a = wall(side, f1, 0.17), b = wall(side, f2, 0.17), cc = wall(side, f2, 1), d = wall(side, f1, 1);
          c.strokeStyle = 'rgba(200,200,190,.2)'; c.lineWidth = 2; c.beginPath(); c.moveTo(d[0], d[1]); c.lineTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(cc[0], cc[1]); c.stroke();
          poly([wall(side, lerp(f1, f2, 0.3), 0.3), wall(side, lerp(f1, f2, 0.7), 0.3), wall(side, lerp(f1, f2, 0.7), 0.5), wall(side, lerp(f1, f2, 0.3), 0.5)], 'rgba(150,165,150,.10)');
        });
        const s0 = wall(side, 0, 0.9), s1 = wall(side, bf, 0.9);
        c.strokeStyle = 'rgba(255,255,255,.06)'; c.lineWidth = 2; c.beginPath(); c.moveTo(s0[0], s0[1]); c.lineTo(s1[0], s1[1]); c.stroke();
      });
      // a poster taped to the left wall: only a pale rectangle in the normal picture
      const pf1 = depth(0.31), pf2 = depth(0.385);
      const PQ = [wall('L', pf1, 0.2), wall('L', pf2, 0.2), wall('L', pf2, 0.5), wall('L', pf1, 0.5)];
      posterQ.current = PQ;
      poly(PQ, 'rgba(206,196,172,.26)');
      // ceiling lights, with a glow and a streak of reflection on the floor
      [0.08, 0.3, 0.52, 0.72].forEach((d, i) => {
        const f1 = depth(d), f2 = depth(d + 0.05);
        const ceil = (f: number, u: number) => [lerp(lerp(0, vx, f), lerp(W, vx, f), u), lerp(0, vy, f)];
        const a = i === 1 ? flick : 1;
        poly([ceil(f1, 0.38), ceil(f1, 0.62), ceil(f2, 0.62), ceil(f2, 0.38)], `rgba(238,238,218,${0.85 * a})`);
        const [cx, cy] = ceil((f1 + f2) / 2, 0.5);
        const gl = c.createRadialGradient(cx, cy, 2, cx, cy, 220 * (1 - f1)); gl.addColorStop(0, `rgba(235,235,215,${0.32 * a})`); gl.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = gl; c.fillRect(0, 0, W, H);
        const fl = (f: number, u: number) => [lerp(lerp(0, vx, f), lerp(W, vx, f), u), lerp(H, vy, f)];
        poly([fl(f1, 0.42), fl(f1, 0.58), fl(f1 * 0.4, 0.6), fl(f1 * 0.4, 0.4)], `rgba(220,220,200,${0.06 * a})`);
      });
      const haze = c.createRadialGradient(vx, vy, 10, vx, vy, 340); haze.addColorStop(0, 'rgba(150,150,140,.2)'); haze.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = haze; c.fillRect(0, 0, W, H);
      // the figures stand in the corridor, so they pan with it: soft dark shapes, nothing highlighted
      figures(time).forEach((f) => {
        const fx = f.x + pan;
        c.filter = 'blur(2px)';
        c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(fx, f.y + 3, f.h * 0.28, f.h * 0.06, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = f.id === 'boy' ? 'rgba(10,9,9,.9)' : 'rgba(10,9,9,.75)';
        c.beginPath(); c.arc(fx, f.y - f.h * 0.88, f.h * 0.1, 0, Math.PI * 2); c.fill();
        poly([[fx - f.h * 0.15, f.y - f.h * 0.76], [fx + f.h * 0.15, f.y - f.h * 0.76], [fx + f.h * 0.12, f.y - f.h * 0.34], [fx - f.h * 0.12, f.y - f.h * 0.34]], c.fillStyle);
        c.fillRect(fx - f.h * 0.11, f.y - f.h * 0.34, f.h * 0.09, f.h * 0.34); c.fillRect(fx + f.h * 0.02, f.y - f.h * 0.34, f.h * 0.09, f.h * 0.34);
        c.fillRect(fx + f.h * 0.14, f.y - f.h * 0.72, f.h * 0.06, f.h * 0.32); // the arm that holds the torch
        c.filter = 'none';
      });
      // back to the real canvas: scale up, then the camera's own faults
      m.setTransform(1, 0, 0, 1, 0, 0);
      m.imageSmoothingEnabled = true;
      m.drawImage(off, 0, 0, W, H);
      if (Math.random() < 0.012) { const y0 = Math.random() * H, hh = 8 + Math.random() * 28; m.drawImage(canvas.current!, 0, y0, W, hh, (Math.random() - 0.5) * 36, y0, W, hh); } // tape tracking glitch
      m.drawImage(grain[(Math.random() * grain.length) | 0], (Math.random() - 0.5) * 20, (Math.random() - 0.5) * 20, W + 20, H + 20);
      m.drawImage(lines, 0, 0);
      const vg = m.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, H * 0.85); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.6)');
      m.fillStyle = vg; m.fillRect(0, 0, W, H);
      const bar = ((now / 12) % (H + 120)) - 60;
      m.fillStyle = 'rgba(230,230,210,.05)'; m.fillRect(0, bar - 40, W, 80);
      // the lens: magnifies the picture, and only here does the torch show
      const p = ptRef.current, l = lens.current?.getContext('2d');
      if (p && l) {
        l.clearRect(0, 0, 220, 220);
        l.save(); l.beginPath(); l.arc(110, 110, 108, 0, Math.PI * 2); l.clip();
        l.drawImage(canvas.current!, p.x - 44, p.y - 44, 88, 88, 0, 0, 220, 220);
        // the lens is the only place the poster can be read: a boy in a flat cap, the top corner torn off, a red line under his name
        nearPoster.current = false;
        const Q = posterQ.current;
        if (Q && Math.hypot(p.x - (Q[0][0] + Q[2][0]) / 2, p.y - (Q[0][1] + Q[2][1]) / 2) < 34) {
          nearPoster.current = true;
          const [TL, TR, BR, BL] = Q.map(([x, y]) => [(x - (p.x - 44)) * 2.5, (y - (p.y - 44)) * 2.5]);
          const bq = (u: number, v: number) => { const ax = TL[0] + (TR[0] - TL[0]) * u, ay = TL[1] + (TR[1] - TL[1]) * u, bx = BL[0] + (BR[0] - BL[0]) * u, by = BL[1] + (BR[1] - BL[1]) * u; return [ax + (bx - ax) * v, ay + (by - ay) * v]; };
          const shape = (pts: number[][], fill: string) => { l.fillStyle = fill; l.beginPath(); pts.forEach(([u, v], i) => { const [x, y] = bq(u, v); if (i) l.lineTo(x, y); else l.moveTo(x, y); }); l.closePath(); l.fill(); };
          const head = Array.from({ length: 16 }, (_, i) => [0.5 + 0.16 * Math.cos((i / 16) * Math.PI * 2), 0.36 + 0.12 * Math.sin((i / 16) * Math.PI * 2)]);
          shape([[0, 0], [1, 0], [1, 1], [0, 1]], 'rgba(214,204,176,.9)');
          shape([[0.2, 0.06], [0.8, 0.06], [0.8, 0.12], [0.2, 0.12]], 'rgba(30,26,24,.85)');
          shape([[0.3, 0.5], [0.7, 0.5], [0.8, 0.66], [0.2, 0.66]], '#1c1614');
          shape(head, '#1c1614');
          shape([[0.34, 0.2], [0.66, 0.2], [0.7, 0.29], [0.3, 0.29]], '#2b241f');
          shape([[0.66, 0.27], [0.9, 0.3], [0.66, 0.31]], '#2b241f');
          shape([[0.18, 0.72], [0.82, 0.72], [0.82, 0.75], [0.18, 0.75]], 'rgba(40,34,30,.8)');
          shape([[0.15, 0.79], [0.85, 0.79], [0.85, 0.83], [0.15, 0.83]], '#c23a43');
          shape([[0.633, 0], [0.75, 0.056], [0.683, 0.1125], [0.85, 0.1625], [0.8, 0.2375], [1, 0.275], [1, 0]], 'rgb(30,29,27)');
        }
        const boy = figures(time).find((f) => f.id === 'boy');
        if (boy) {
          const tx = boy.x + pan + boy.h * 0.2, ty = boy.y - boy.h * 0.42;
          if (Math.abs(tx - p.x) < 52 && Math.abs(ty - p.y) < 52) {
            const lx = (tx - (p.x - 44)) * 2.5, ly = (ty - (p.y - 44)) * 2.5, pulse = 0.75 + 0.25 * Math.sin(now / 180);
            const gl = l.createRadialGradient(lx, ly, 1, lx, ly, 20); gl.addColorStop(0, `rgba(255,92,97,${0.6 * pulse})`); gl.addColorStop(1, 'rgba(255,92,97,0)');
            l.fillStyle = gl; l.fillRect(lx - 22, ly - 22, 44, 44);
            l.fillStyle = `rgba(255,140,142,${0.95 * pulse})`; l.beginPath(); l.arc(lx, ly, 3.2, 0, Math.PI * 2); l.fill();
          }
        }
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
    const boy = figures(tRef.current).find((f) => f.id === 'boy');
    if (boy) {
      const tx = boy.x + panRef.current + boy.h * 0.2, ty = boy.y - boy.h * 0.42;
      if (Math.hypot(p.x - tx, p.y - ty) < 14) { setPlaying(false); setSeen('torch'); setTorch(true); audio.play('heartbeat', 0.7); audio.tone(520, 1.2, 0.08); return; }
    }
    const hit = figures(tRef.current).find((f) => { const fx = f.x + panRef.current; return Math.abs(p.x - fx) < f.h * 0.3 && p.y > f.y - f.h && p.y < f.y + 10; });
    if (hit) { setPlaying(false); setSeen(hit.id); audio.play('heartbeat', 0.7); audio.play('glitch', 0.4); }
  };
  const scrub = (v: number) => { tRef.current = v; setT(v); };
  const stamp = (v: number) => { const s = Math.floor(2 * 3600 + 14 * 60 + v * 600); return `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
  return (
    <div className="relative grid w-full place-items-start justify-center px-6 pb-10">
      <div className="flex w-full max-w-[1480px] flex-col gap-5">
        <div className="relative mx-auto w-[min(100%,calc(62vh*1.7778))] overflow-hidden rounded-[calc(18*var(--u))] border-[calc(10*var(--u))] border-[#1a1314] shadow-[0_0_0_2px_#3d2c31,0_30px_80px_rgba(0,0,0,.7)]">
          <canvas ref={canvas} width={W} height={H} onPointerMove={(e) => setPt(toCanvas(e))} onPointerLeave={() => setPt(null)} onPointerDown={click} className="block aspect-video w-full touch-none pointer-fine:cursor-none" aria-label="Security footage of corridor B. Scrub the tape and look closely." />
          <div className="pointer-events-none absolute left-5 top-4 text-[length:calc(20*var(--u))] tracking-[0.15em] text-lettering"><span className="blink-rec text-ink">&#9679;</span> REC &middot; CAM 4 &middot; CORRIDOR B</div>
          <div className="pointer-events-none absolute right-5 top-4 text-[length:calc(20*var(--u))] tracking-[0.15em] text-amber">30.11.1975 &middot; {stamp(t)}</div>
          {torch && !hasKnob && (
            <HiddenItem id="knob" className="hint-pulse absolute left-[62%] top-[84%] h-[9%] w-[6%] rounded-full" label="Something metal glints on the floor where the boy stood. Pick it up." />
          )}
          {pt && <canvas ref={lens} width={220} height={220} className="pointer-events-none absolute aspect-square w-[min(220px,32vw)] rounded-full border-2 border-lettering/70 shadow-[0_0_30px_rgba(0,0,0,.8)]" style={{ left: (pt.x / W) * 100 + '%', top: (pt.y / H) * 100 + '%', transform: 'translate(-50%,-50%)' }} />}
        </div>
        <div className="flex items-center gap-5">
          <button onClick={() => setPlaying((p) => !p)} className="key key-sm w-40">{playing ? 'Pause' : 'Play'}</button>
          <div className="relative flex-1">
            <input type="range" min={0} max={1000} value={Math.round(t * 1000)} onChange={(e) => { setPlaying(false); scrub(Number(e.target.value) / 1000); audio.play('click', 0.1, 1.6); }} aria-label="Scrub the tape. Movement is marked on the bar." className="relative z-10 h-2 w-full accent-[#ff5c61]" />
            {([[0.28, 0.56], [0.84, 0.92]] as const).map(([a, b]) => <span key={a} aria-hidden className="absolute -top-3 h-2 border-x border-t border-ink/70" style={{ left: `${a * 100}%`, width: `${(b - a) * 100}%` }} />)}
          </div>
          <span className="w-40 text-right text-[length:calc(20*var(--u))] text-amber">{stamp(t)}</span>
        </div>
        <div aria-live="polite" className="min-h-[calc(90*var(--u))] text-[length:calc(24*var(--u))] leading-10">
          {seen === 'torch' && <p>A boy of about twelve, holding a red torch, looking straight into the camera. <span className="text-lettering-muted">{hasKnob ? 'You have the knob from the floor where he stood.' : 'Something small and metal glints on the floor where he stood.'}</span></p>}
          {seen === 'poster' && <p>A missing-person poster, taped to the wall and yellowed with age.</p>}
          {seen === 'boy' && <p>A small figure stands in the corridor, too far away and too dark to make out. <span className="text-lettering-muted">Look closer with the lens.</span></p>}
          {seen === 'op' && <p className="text-ink">The night operator, at the end of the corridor. He is walking toward the boy.</p>}
          {!seen && <p className="text-lettering-muted">The tape runs ten minutes. The marks above the bar show where something moves. Pause there and move the lens over anything that does not belong.</p>}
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
/* ---------- 2026: the wall. Decades of lost requests, pasted over each other, and one poster you have seen before ---------- */
type Head = 'plain' | 'hood' | 'hair' | 'specs' | 'cap-r' | 'cap-l';
type Tear = 'tr' | 'tl' | 'bl' | 'br' | null;
type WP = { id: number; x: number; y: number; rot: number; layer: number; paper: string; head: Head; tear: Tear; line: boolean; name: string; req: string; date: string; fate: string; twin?: boolean; you?: boolean };
const W_NAMES = ['M. HOLLIS', 'J. PARRY', 'E. VANCE', 'T. OKORO', 'R. WELLS', 'A. DUNNE', 'S. KAPUR', 'L. BRANT', 'D. ROSSI', 'K. ABARA', 'P. MARSH', 'H. LINDQVIST', 'C. REYES', 'F. OAKLEY', 'B. TANAKA', 'N. CROSS'];
const W_REQS = ['/grandma/recipe', '/missing/cat', '/exam-results', '/y2k/survived', '/my-first-blog', '/old/photographs', '/last/train', '/summer/1983', '/dads/number', '/the/blue/door', '/school/reunion', '/forgotten/password', '/where/is/mum', '/lost/keys'];
const W_FATES = ['never found', 'found a week later', 'still waiting', 'came home in the spring', 'nobody ever asked', 'found, then lost again'];
const PAPERS = ['#d8cbb8', '#cfc2a9', '#e0d5c0', '#c9bba2'];
const TEAR_BASE = [[0, 0], [76, 0], [90, 9], [82, 18], [102, 26], [96, 38], [120, 44], [120, 160], [0, 160]];
const tearPts = (t: Exclude<Tear, null>) => TEAR_BASE.map(([x, y]) => `${t === 'tl' || t === 'bl' ? 120 - x : x},${t === 'bl' || t === 'br' ? 160 - y : y}`).join(' ');
const HEAD_WORD: Record<Head, string> = { plain: 'a bare head', hood: 'a hood', hair: 'long hair', specs: 'glasses', 'cap-r': 'a flat cap, brim to the right', 'cap-l': 'a flat cap, brim to the left' };
const describe = (p: WP) => `${p.you ? 'a poster with your name' : `${p.name}, in ${HEAD_WORD[p.head]}`}${p.tear ? `, ${{ tr: 'top-right', tl: 'top-left', bl: 'bottom-left', br: 'bottom-right' }[p.tear]} corner torn` : ''}${p.line ? ', a red line under the name' : ''}`;

function buildWall(path: string): WP[] {
  const rnd = (a: number, b: number) => a + Math.random() * (b - a);
  const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
  let id = 0;
  const mk = (o: Partial<WP>): WP => ({ id: id++, x: 0, y: 0, rot: rnd(-3, 3), layer: 0, paper: pick(PAPERS), head: 'plain', tear: null, line: false, name: pick(W_NAMES), req: pick(W_REQS), date: `${String(1 + Math.floor(Math.random() * 28)).padStart(2, '0')}.${String(1 + Math.floor(Math.random() * 12)).padStart(2, '0')}.${1953 + Math.floor(Math.random() * 72)}`, fate: pick(W_FATES), ...o });
  const feat = () => {
    const head = pick<Head>(['plain', 'plain', 'hood', 'hood', 'hair', 'hair', 'specs', 'cap-l', 'cap-r']);
    const tear = pick<Tear>([null, null, null, 'tl', 'bl', 'br', 'tr']);
    let line = Math.random() < 0.28;
    if (head === 'cap-r' && tear === 'tr') line = false; // only the real one has all three
    return { head, tear, line };
  };
  const out: WP[] = [];
  const cols = 8, rows = 3;
  const cells: [number, number][] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) cells.push([c, r]);
  const twinCell = pick<[number, number]>([[2, 1], [3, 1], [4, 1], [5, 1], [3, 0], [4, 2]]);
  // the near-twins: each one differs from the real poster in exactly one detail
  const decoys: Partial<WP>[] = [
    { head: 'cap-r', tear: 'tr', line: false }, { head: 'cap-r', tear: 'tl', line: true }, { head: 'cap-l', tear: 'tr', line: true },
    { head: 'hood', tear: 'tr', line: true }, { head: 'cap-r', tear: null, line: true },
  ];
  const free = cells.filter(([c, r]) => !(c === twinCell[0] && r === twinCell[1])).sort(() => Math.random() - 0.5);
  const cellXY = (c: number, r: number) => ({ x: -1 + c * 12.6 + rnd(-1.2, 1.2), y: 1 + r * 31 + rnd(-2, 2) });
  let d = 0;
  cells.forEach(([c, r]) => {
    if (c === twinCell[0] && r === twinCell[1]) return;
    const i = free.findIndex(([fc, fr]) => fc === c && fr === r);
    out.push(mk({ ...cellXY(c, r), ...(i >= 0 && i < decoys.length ? decoys[d++] : feat()) }));
  });
  const tp = cellXY(twinCell[0], twinCell[1]);
  const twin = mk({ ...tp, head: 'cap-r', tear: 'tr', line: true, twin: true, rot: -1.5 });
  out.push(twin);
  // a few late posters pasted half over their neighbours, snapped to the grid so the wall stays readable
  free.slice(decoys.length, decoys.length + 6).forEach(([c, r]) => { const b = cellXY(c, r); out.push(mk({ x: b.x + rnd(4, 7), y: b.y + rnd(10, 15), layer: 1, ...feat() })); });
  // two posters pasted over the real one, one of them a late arrival with your name on it
  out.push(mk({ x: tp.x + 2.5, y: tp.y - 19, layer: 1, ...feat() }));
  out.push(mk({ x: tp.x - 3.5, y: tp.y + 21, layer: 1, ...feat() }));
  out.push(mk({ x: tp.x + 5, y: tp.y + 3, layer: 2, you: true, name: 'YOU', req: path.toUpperCase().slice(0, 18), fate: 'printed this morning', date: new Date().toLocaleDateString('en-GB') }));
  free.slice(decoys.length + 6, decoys.length + 8).forEach(([c, r]) => { const b = cellXY(c, r); out.push(mk({ x: b.x - rnd(3, 6), y: b.y + rnd(8, 12), layer: 2, ...feat() })); });
  return out;
}

function PosterArt({ p }: { p: WP }) {
  const cap = '#2b241f', dark = '#1c1614';
  return (
    <svg viewBox="0 0 120 160" className="h-full w-full" aria-hidden>
      {p.tear && <defs><clipPath id={`cp${p.id}`}><polygon points={tearPts(p.tear)} /></clipPath></defs>}
      <g clipPath={p.tear ? `url(#cp${p.id})` : undefined}>
        <rect width="120" height="160" fill={p.paper} />
        <text x="60" y="22" textAnchor="middle" fontFamily="monospace" fontWeight="700" fontSize="15" fill="#12090c">MISSING</text>
        {p.you ? <text x="60" y="68" textAnchor="middle" fontFamily="monospace" fontWeight="700" fontSize="34" fill="#b8323a">?</text> : (
          <g>
            {p.head === 'hood' && <path d="M36 62 Q36 34 60 32 Q84 34 84 62 L90 84 L30 84Z" fill={cap} />}
            {p.head === 'hair' && <path d="M38 52 Q40 30 60 30 Q80 30 82 52 L86 92 L72 92 L72 60 L48 60 L48 92 L34 92Z" fill={cap} />}
            <polygon points="36,80 84,80 96,105.6 24,105.6" fill={dark} />
            <circle cx="60" cy="57.6" r="19.2" fill={dark} />
            {p.head === 'specs' && <g fill="none" stroke={p.paper} strokeWidth="1.8"><circle cx="53" cy="57" r="5" /><circle cx="67" cy="57" r="5" /><path d="M58 57h4" /></g>}
            {p.head === 'cap-r' && <g fill={cap}><polygon points="40.8,32 79.2,32 84,46.4 36,46.4" /><polygon points="79.2,43.2 108,48 79.2,49.6" /></g>}
            {p.head === 'cap-l' && <g fill={cap}><polygon points="40.8,32 79.2,32 84,46.4 36,46.4" /><polygon points="40.8,43.2 12,48 40.8,49.6" /></g>}
          </g>
        )}
        <text x="60" y="119" textAnchor="middle" fontFamily="monospace" fontWeight="700" fontSize="10" fill="#12090c">{p.name}</text>
        {p.line && <rect x="18" y="126.4" width="84" height="5.5" fill="#c23a43" />}
        <text x="60" y="145" textAnchor="middle" fontFamily="monospace" fontSize="6" fill="#6e5c61">LAST REQUEST</text>
        <text x="60" y="153" textAnchor="middle" fontFamily="monospace" fontSize="7" fill="#9b2f37">{p.req}</text>
      </g>
    </svg>
  );
}

/** 2026: the station door is gone under paper. Search it by torchlight, peel poster after poster, and find the one you saw on the tape. */
function Missing() {
  const path = usePath() || '/';
  const reduced = useReducedMotion();
  const solved = useGame((s) => s.notice.includes('signal'));
  const posters = useMemo(() => buildWall(path), [path]);
  const twin = posters.find((p) => p.twin)!;
  const [gone, setGone] = useState<number[]>([]);
  const [msg, setMsg] = useState('');
  const box = useRef<HTMLDivElement>(null);
  const beam = useRef<HTMLDivElement>(null);
  const aim = (x: number, y: number) => { if (beam.current) beam.current.style.background = `radial-gradient(circle clamp(130px,15vw,210px) at ${x}px ${y}px, rgba(8,4,5,0) 0%, rgba(8,4,5,.5) 55%, rgba(8,4,5,.97) 100%)`; };
  useEffect(() => { const r = box.current?.getBoundingClientRect(); if (r) aim(r.width / 2, r.height / 2); }, []);
  useEffect(() => { audio.loop('drone', 'drone', 0); audio.loop('hum', 'hum', 0); return () => { audio.loop('drone', 'drone', game().openRoom ? 0.15 : 0.5); audio.loop('hum', 'hum', 0.25); }; }, []);
  // a nudge, but only after a long time with nothing found
  useEffect(() => {
    if (solved) return;
    const a = window.setTimeout(() => setMsg((m) => m || 'You have seen a poster like one of these before. On a wall, a long way from here.'), 80000);
    const b = window.setTimeout(() => setMsg((m) => (m && !m.startsWith('You have seen') ? m : 'Camera 4, 2009. The wall on the left, between the doors. Remember what was printed on it.')), 170000);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [solved]);

  const peel = (p: WP) => {
    if (gone.includes(p.id)) return;
    setGone((g) => [...g, p.id]);
    audio.play('tear', 0.45, 1.1 + Math.random() * 0.4);
    if (p.twin) { setMsg(''); findNotice('signal'); audio.tone(660, 1.6, 0.1); return; }
    audio.play('whisper2', 0.12, 0.6 + Math.random() * 0.3);
    setMsg(p.you ? 'Your own poster. It peels away easily. Another will be printed.' : `${p.date}, ${p.name}. Last request ${p.req}: ${p.fate}.`);
  };
  const sorted = [...posters].sort((a, b) => a.layer - b.layer || a.id - b.id);
  const W = 11.5; // poster width, % of the wall

  return (
    <div className="px-6 pb-4">
      <div
        ref={box}
        onPointerMove={(e) => { const r = box.current!.getBoundingClientRect(); aim(e.clientX - r.left, e.clientY - r.top); }}
        className="relative mx-auto h-[calc(100dvh-17rem)] min-h-[360px] w-full max-w-[1600px] overflow-hidden border border-hairline"
        style={{ background: 'linear-gradient(180deg,#1b1415,#120b0c)' }}
        role="group" aria-label="The station door, buried under missing-person posters"
      >
        {/* what was hidden behind the poster you saw on the tape */}
        <div aria-hidden className="absolute" style={{ left: `${twin.x + 1.5}%`, top: `${twin.y + 14}%`, width: `${W - 2}%`, transform: 'rotate(-3deg)' }}>
          <p className="bg-[#e6dcc4] p-2 text-center text-[length:calc(15*var(--u))] italic leading-6 text-[#2a1d21]" style={{ fontFamily: '"Segoe Script","Bradley Hand",cursive' }}>For whoever finishes this: tell him to knock three times at the door and wait under the light. &mdash; V.</p>
        </div>
        <AnimatePresence>
          {sorted.filter((p) => !gone.includes(p.id)).map((p) => (
            <motion.button
              key={p.id} onClick={() => peel(p)} onFocus={(e) => { const r = box.current!.getBoundingClientRect(), t = e.currentTarget.getBoundingClientRect(); aim(t.left - r.left + t.width / 2, t.top - r.top + t.height / 2); }}
              initial={false} exit={reduced ? { opacity: 0 } : { rotate: p.rot + 16, x: 50, y: -70, opacity: 0, transition: { duration: 0.55, ease: 'easeIn' } }}
              aria-label={`Poster: ${describe(p)}. Last request ${p.req}. Peel it off.`}
              className="absolute cursor-pointer shadow-[0_6px_16px_rgba(0,0,0,.55)] outline-none focus-visible:ring-2 focus-visible:ring-phosphor"
              style={{ left: `${p.x}%`, top: `${p.y}%`, width: `${W}%`, aspectRatio: '3/4', rotate: p.rot, transformOrigin: '0 0', zIndex: p.layer * 100 + p.id }}
            >
              <PosterArt p={p} />
            </motion.button>
          ))}
        </AnimatePresence>
        {/* the dark: only the circle around your light can be read */}
        <div ref={beam} aria-hidden className="pointer-events-none absolute inset-0 z-[1000]" style={{ background: 'radial-gradient(circle 170px at 50% 50%, rgba(8,4,5,0) 0%, rgba(8,4,5,.97) 100%)' }} />
      </div>
      <div className="mx-auto mt-4 flex min-h-[calc(110*var(--u))] max-w-[1600px] flex-col gap-2 text-[length:calc(22*var(--u))] leading-9" aria-live="polite">
        {solved && gone.includes(twin.id)
          ? <p className="text-phosphor">Behind it, in a careful hand: &ldquo;For whoever finishes this: tell him to knock three times at the door and wait under the light.&rdquo; It is in your notes now. It may come in useful at the very end.</p>
          : <p className="text-lettering-muted">{msg || 'Every request that never arrived ends up on this wall. The light only reaches so far. Peel a poster to see what is under it.'}</p>}
      </div>
    </div>
  );
}

/* ---------- 2043: only the patient see it ---------- */
const DECOYS = ['The floor creaks behind you.', 'Someone says your name.', 'Something taps on the glass.', 'The light flickers. Do not look.'];
function Still() {
  const reduced = useReducedMotion();
  const [still, setStill] = useState(0);
  const [caught, setCaught] = useState(false);
  const [decoy, setDecoy] = useState<string | null>(null);
  const has = useGame((s) => s.found.includes('crystal'));
  const need = 12;
  useEffect(() => {
    audio.loop('room', 'heartbeat', 0.4, 0.8);
    let t = Date.now(), done = false;
    const reset = () => {
      if (done) return;
      if (Date.now() - t > 1500) { setCaught(true); audio.play('glitch', 0.4); setTimeout(() => setCaught(false), 1100); }
      t = Date.now(); setStill(0);
    };
    addEventListener('pointermove', reset); addEventListener('keydown', reset); addEventListener('touchstart', reset);
    const id = setInterval(() => { const s = (Date.now() - t) / 1000; setStill(s); if (s >= need && !done) { done = true; audio.tone(440, 2.2, 0.1); } }, 100);
    // decoys try to make you move
    const lure = setInterval(() => {
      if (done) return;
      setDecoy(DECOYS[Math.floor(Math.random() * DECOYS.length)]);
      audio.play(Math.random() < 0.5 ? 'whispers' : 'flicker', 0.3, 0.9);
      setTimeout(() => setDecoy(null), 1600);
    }, 3400);
    return () => { audio.stopLoop('room'); clearInterval(id); clearInterval(lure); removeEventListener('pointermove', reset); removeEventListener('keydown', reset); removeEventListener('touchstart', reset); };
  }, []);
  const formed = still >= need;
  const p = Math.min(1, still / need);
  return (
    <div className={`relative grid h-full w-full place-items-center transition-colors duration-300 ${caught ? 'bg-[#3a0d10]' : 'bg-black'}`}>
      <div className="absolute inset-x-0 top-[12%] h-56">
        {formed && !reduced && <ParticleText text="STILL BROADCASTING" color="#f1e6d6" highlightColor="#ff5c61" fontFamily="Major Mono Display, monospace" fontSize="7vw" particleSize={1.8} intro="gather" gatherDuration={2.4} idleDrift={0.2} style={{ minHeight: 0 }} />}
        {formed && reduced && <p className="text-center text-5xl">STILL BROADCASTING</p>}
      </div>
      <div className="relative z-10 mt-40 flex flex-col items-center gap-6 px-6 text-center">
        {!formed && (
          <svg width="200" height="200" viewBox="0 0 100 100" aria-hidden>
            <circle cx="50" cy="50" r="44" fill="none" stroke="#3d2c31" strokeWidth="3" />
            <circle cx="50" cy="50" r="44" fill="none" stroke={caught ? '#ff5c61' : '#f1e6d6'} strokeWidth="3" strokeDasharray={`${p * 276} 276`} transform="rotate(-90 50 50)" />
          </svg>
        )}
        {formed && !has && <HiddenItem id="crystal" className="hint-pulse h-32 w-32 rounded-full" label="A quartz crystal formed in the dark. Pick it up." />}
        <p className={`min-h-[2.5em] max-w-xl text-[length:calc(24*var(--u))] leading-9 ${caught ? 'text-ink' : decoy ? 'text-lettering' : 'text-lettering-muted'}`} aria-live="polite">
          {caught ? 'It saw you move. Start again.' : formed ? (has ? 'It is still broadcasting. Ansel, if you can hear this: it will be on the air at seventeen seventeen.' : 'Something formed in the dark.') : decoy ?? 'Put your hands down. Do not touch the mouse or the keyboard for twelve seconds. Something forms only for those who are completely still.'}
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
    1992: () => <NightLog />,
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
              <span className="f-display text-5xl text-lettering">{open}</span>
              <span className="ml-5 text-[length:calc(24*var(--u))] tracking-[0.1em]">{ROOM_INFO[open].title}</span>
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

/** Chapter 3: five years of the search, laid along a timeline. Each photograph is a door. */
export function Archive() {
  const [ref, near] = useNear<HTMLElement>('10% 0px');
  const reduced = useReducedMotion();
  const visited = useGame((s) => s.rooms);
  const found = useGame((s) => s.found);
    const [size, setSize] = useState({ w: 248, h: 330 });
  const enter = (y: Room) => { audio.play('glitch', 0.5); audio.play('tvoff', 0.3, 0.6, true); history.replaceState(null, '', `#${y}`); visitRoom(y); };
  const glow: Partial<Record<Room, boolean>> = { 1975: found.includes('valve') && !found.includes('grille'), 2009: found.includes('grille') && !found.includes('knob'), 2043: found.includes('knob') && !found.includes('crystal') };
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const measure = () => { const c = list.current?.querySelector<HTMLElement>('[data-card]'); if (c) setSize({ w: Math.round(c.clientWidth), h: Math.round(c.clientHeight) }); };
    measure();
    addEventListener('resize', measure);
    return () => removeEventListener('resize', measure);
  }, []);
  return (
    <section ref={ref} id="archive" aria-labelledby="archive-title" className="relative py-28">
      <div className="wrap flex flex-col gap-14">
        <header className="flex flex-col gap-4">
          <p className="text-[length:calc(19*var(--u))] tracking-[0.14em] text-amber">Chapter 3 &middot; The search</p>
          <h2 id="archive-title" className="f-display text-[clamp(46px,6.6vw,108px)] leading-tight"><BlurIn text="five years of looking" /></h2>
          <Reveal delay={0.15}><p className="max-w-2xl text-[length:calc(22*var(--u))] leading-9 text-lettering-muted">Every photograph is a door into one place the station remembers. Each room has something that only shows to someone who looks properly. {visited.length} of 5 entered.</p></Reveal>
        </header>
        <div className="relative">
          <div aria-hidden className="absolute inset-x-0 top-[calc(100%-70px)] hidden h-px bg-hairline lg:block" />
          <ul ref={list} className="grid grid-cols-2 gap-x-6 gap-y-12 md:grid-cols-3 lg:grid-cols-5">
            {ROOMS.map((y, i) => (
              <Reveal as="li" key={y} delay={i * 0.12} className={i % 2 ? 'lg:translate-y-14' : ''}>
                <button
                  onClick={() => enter(y)}
                  className="group flex w-full flex-col items-center gap-4 text-center" aria-label={`Enter ${y}: ${ROOM_INFO[y].title}`}
                >
                  <div data-card className={`relative aspect-[3/4] w-full overflow-hidden ${glow[y] ? 'hint-pulse' : ''}`}>
                    {near && !reduced ? <DecayCard image={ROOM_INFO[y].cover} width={size.w} height={size.h} intensity={0.9} radius={0} /> : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={ROOM_INFO[y].cover} alt="" className="h-full w-full object-cover" />
                    )}
                    {visited.includes(y) && <span className="absolute left-2 top-2 text-[length:calc(15*var(--u))] tracking-[0.1em] text-phosphor">entered</span>}
                  </div>
                  <span className="f-display text-3xl text-lettering">{y}</span>
                  <span className="text-[length:calc(21*var(--u))] text-lettering-muted">{ROOM_INFO[y].title}</span>
                </button>
              </Reveal>
            ))}
          </ul>
        </div>
      </div>
      <RoomOverlay />
    </section>
  );
}
