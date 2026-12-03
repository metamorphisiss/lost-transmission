'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { BlurIn } from '@/components/chrome/BlurIn';
import { useReducedMotion } from '@/lib/hooks';
import { sound } from '@/lib/sound';
import { BOY, NOTICE, OPERATOR, readNotice, readOnAir, type NoticeId } from '@/lib/story';
import { Dither, HalftoneReveal } from '@/components/journey/effects';

const LOST = ['/weather/1975/tomorrow', '/deep/missing/route', '/night-operator', '/platform/17', '/harrow/road/bus-shelter'];

/** How long the station has been silent, as years, days and a running clock. */
function silence(now: Date) {
  let y = now.getFullYear() - 1975;
  if (now < new Date(now.getFullYear(), 10, 30, 17, 17)) y--;
  const rem = now.getTime() - new Date(1975 + y, 10, 30, 17, 17).getTime();
  const p = (n: number) => String(n).padStart(2, '0');
  return { y, d: Math.floor(rem / 864e5), clock: `${p(Math.floor(rem / 36e5) % 24)}:${p(Math.floor(rem / 6e4) % 60)}:${p(Math.floor(rem / 1e3) % 60)}` };
}

/** The homepage: the station's front door. Off the air, until someone finishes the notice. */
export function Radio({ arrived }: { arrived: boolean }) {
  const reduced = useReducedMotion();
  // "Get lost" picks a missing address at the moment of the click, so the link never changes under the cursor
  const [going, setGoing] = useState(false);
  const getLost = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (going) return;
    setGoing(true);
    sound.interval(false);
    window.location.assign(LOST[Math.floor(Math.random() * LOST.length)]);
  };
  const [onAir, setOnAir] = useState(false);
  const [notice, setNotice] = useState<NoticeId[]>([]);
  const [t, setT] = useState<ReturnType<typeof silence> | null>(null);

  useEffect(() => { setOnAir(readOnAir()); setNotice(readNotice()); }, []);
  useEffect(() => {
    setT(silence(new Date()));
    const id = setInterval(() => setT(silence(new Date())), 1000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => { sound.setStatic(onAir ? 0.04 : 0.25, 0); }, [onAir]);
  useEffect(() => { if (arrived) sound.interval(true); }, [arrived]);

  const full = notice.length === NOTICE.length;

  return (
    <main id="main" className="relative min-h-dvh overflow-hidden">
      <div aria-hidden className="absolute inset-0 opacity-30">
        {!reduced && <Dither waveColor={[0.45, 0.12, 0.14]} backgroundColor="#12090c" colorNum={3} pixelSize={3} waveSpeed={0.02} waveAmplitude={0.25} enableMouseInteraction mouseRadius={0.3} ditherMode="bayer" dpr={1} />}
      </div>

      <div className="wrap relative z-10 grid min-h-dvh items-center gap-12 pb-36 pt-28 lg:grid-cols-[1.1fr_0.9fr] lg:gap-20">
        <div className="flex flex-col gap-6">
          <p className="readout text-[13px] tracking-[0.18em] text-lettering-muted">KLST &middot; 17.17 &middot; {onAir ? 'on the air' : 'off the air'}</p>

          {arrived ? (
            <>
              <h1 className="font-slip uppercase leading-[0.98] text-[clamp(52px,8.4vw,128px)]"><BlurIn text={full ? 'you made it home' : 'you are home'} slip /></h1>
              <section aria-label="The notice" className="flex max-w-2xl flex-col gap-3 border-l border-hairline pl-6">
                <p className="text-[15px] tracking-[0.08em] text-lettering-muted">The notice for {BOY}, as it went out</p>
                {NOTICE.map((n) => (
                  <p key={n.id} className="text-[17px] leading-7">{notice.includes(n.id) ? n.text : <span className="text-lettering-muted">[ static ]</span>}</p>
                ))}
                <p className="mt-2 text-[17px] leading-7 text-phosphor">{full ? `${BOY} got home too. KLST is back on the air.` : `The notice has gaps, so ${BOY} could not follow it. Go back and find the missing lines.`}</p>
              </section>
            </>
          ) : (
            <>
              <h1 className="font-slip uppercase leading-[0.9] text-[clamp(88px,min(15vw,24vh),240px)]">KLST</h1>
              <p className="max-w-xl text-[clamp(18px,1.6vw,24px)] leading-[1.45] text-lettering">Static, distance, and one signal that still remembers the way back.</p>
              <p className="readout text-[clamp(14px,1.2vw,18px)] text-lettering-muted" aria-live="off">
                {onAir ? <span className="text-phosphor">Back on the air. {BOY} got home.</span> : t ? <>Silent for <span className="text-ink">{t.y} years, {t.d} {t.d === 1 ? 'day' : 'days'}, {t.clock}</span></> : <>&nbsp;</>}
              </p>
            </>
          )}

          <nav aria-label="Start here" className="mt-2 flex max-w-2xl flex-col border-t border-hairline">
            <a href={LOST[0]} onClick={getLost} aria-busy={going} className={`group grid grid-cols-[3rem_1fr_auto] items-baseline gap-4 border-b border-hairline py-5 hover:bg-lettering/[0.04] ${going ? 'bg-lettering/[0.04]' : ''}`}>
              <span className="readout text-[13px] text-lettering-muted">01</span>
              <span><span className="block text-[clamp(20px,1.8vw,26px)]">{going ? 'Losing the signal…' : 'Get lost'}</span><span className="mt-1 block text-[15px] text-lettering-muted">{going ? 'Finding an address that does not exist.' : `Open a page that does not exist. ${arrived ? 'Try again.' : 'See where it goes.'}`}</span></span>
              <span aria-hidden className={`text-lettering-muted transition group-hover:translate-x-1 group-hover:text-ink ${going ? 'animate-pulse text-ink' : ''}`}>&rarr;</span>
            </a>
            <details className="group border-b border-hairline py-5">
              <summary className="grid cursor-pointer list-none grid-cols-[3rem_1fr_auto] items-baseline gap-4 [&::-webkit-details-marker]:hidden">
                <span className="readout text-[13px] text-lettering-muted">02</span>
                <span><span className="block text-[clamp(20px,1.8vw,26px)]">The unfinished notice</span><span className="mt-1 block text-[15px] text-lettering-muted">What happened on 30 November 1975.</span></span>
                <span aria-hidden className="text-lettering-muted transition group-open:rotate-90">&rarr;</span>
              </summary>
              <p className="mt-4 max-w-xl pl-[4rem] text-[16px] leading-7 text-lettering-muted">
                KLST read lost-person notices on the air. On the night of 30 November 1975 {OPERATOR} was reading one for a twelve-year-old boy called {BOY}, lost in the fog, when the transmitter died at 17:17. The notice was never finished. Every page that does not exist on this site ends up at his desk, waiting in the queue behind that one. Finish the notice and the line moves. <a href="/?intro=1" className="underline">Watch the story again.</a>
              </p>
            </details>
            <Link href="/credits" className="group grid grid-cols-[3rem_1fr_auto] items-baseline gap-4 border-b border-hairline py-5 hover:bg-lettering/[0.04]">
              <span className="readout text-[13px] text-lettering-muted">03</span>
              <span><span className="block text-[clamp(20px,1.8vw,26px)]">Credits and how it was made</span><span className="mt-1 block text-[15px] text-lettering-muted">Who made it, what we used, and which AI tools helped.</span></span>
              <span aria-hidden className="text-lettering-muted transition group-hover:translate-x-1 group-hover:text-lettering">&rarr;</span>
            </Link>
          </nav>
          <p className="text-[14px] text-lettering-muted">Try a few broken addresses yourself: <Link className="underline" href="/nope">/nope</Link>, <Link className="underline" href="/deep/missing/route">/deep/missing/route</Link>.</p>
        </div>

        <figure className="relative mx-auto hidden aspect-square w-full max-w-[min(560px,44vw)] lg:block">
          {!reduced ? (
            <HalftoneReveal src="/portrait.webp" fit="cover" mode="duotone" shape="dot" cellSize={6} inkColor="#f1e6d6" accentColor="#ff5c61" paperColor="#12090c" revealRadius={130} softness={0.5} linger={0.7} wander intro />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src="/portrait.webp" alt="" className="h-full w-full object-cover grayscale" />
          )}
          <figcaption className="sr-only">A figure in a dark jacket whose head is a vintage radio.</figcaption>
        </figure>
      </div>
    </main>
  );
}
