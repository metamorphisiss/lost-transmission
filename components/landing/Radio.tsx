'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Slider } from '@/components/ui/slider';
import { BlurIn } from '@/components/chrome/BlurIn';
import { useReducedMotion } from '@/lib/hooks';
import { sound } from '@/lib/sound';
import { useStore } from '@/lib/store';
import { Dither, HalftoneReveal, SplitFlapText } from '@/components/journey/effects';

const LOST = ['/weather/1992/tomorrow', '/deep/missing/route', '/night-operator', '/platform/17', '/the/last/song'];

const STATIONS = [
  { f: 88.1, name: 'Get lost', body: 'Tune here to walk into a page that does not exist.' },
  { f: 95.3, name: 'Credits', body: 'Who made this, what we used, and which AI tools helped.' },
  { f: 101.9, name: 'How it works', body: 'Any address that is not a real page is answered by Next.js with our receiver and a real HTTP 404 status. Real pages and files still answer 200.' },
];

/** The homepage: the station's home frequency. A radio-headed figure and a working dial. */
export function Radio({ arrived }: { arrived: boolean }) {
  const reduced = useReducedMotion();
  const secret = useStore((s) => s.secret);
  const [freq, setFreq] = useState(92.4);
  const station = STATIONS.find((s) => Math.abs(freq - s.f) < 0.5);
  const lost = useMemo(() => LOST[Math.floor(Math.random() * LOST.length)], []);

  useEffect(() => { sound.setStatic(station ? 0.05 : 0.6, station ? 0 : 500 + Math.random() * 900); }, [freq, station]);
  useEffect(() => { if (arrived) sound.interval(true); }, [arrived]);

  return (
    <main id="main" className="relative min-h-dvh overflow-hidden">
      <div aria-hidden className="absolute inset-0 opacity-35">
        {!reduced && <Dither waveColor={[0.45, 0.12, 0.14]} backgroundColor="#12090c" colorNum={3} pixelSize={3} waveSpeed={0.02} waveAmplitude={0.25} enableMouseInteraction mouseRadius={0.3} ditherMode="bayer" dpr={1} />}
      </div>

      <div className="relative z-10 mx-auto grid min-h-dvh max-w-7xl items-center gap-10 px-4 pb-24 pt-24 md:grid-cols-2 md:gap-16 md:px-10">
        <figure className="relative mx-auto aspect-square w-full max-w-[560px]">
          {!reduced ? (
            <HalftoneReveal src="/portrait.webp" fit="cover" mode="duotone" shape="dot" cellSize={6} inkColor="#f1e6d6" accentColor="#ff5c61" paperColor="#12090c" revealRadius={130} softness={0.5} linger={0.7} wander intro />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src="/portrait.webp" alt="" className="h-full w-full object-cover grayscale" />
          )}
          <figcaption className="sr-only">A figure in a dark jacket whose head is a vintage radio.</figcaption>
        </figure>

        <div className="flex flex-col gap-7">
          <p className="label readout text-amber">KLST &middot; Home frequency &middot; 17.17</p>
          <h1 className="text-[clamp(34px,6vw,72px)] font-light uppercase leading-[1.05] tracking-[0.2em]">
            <BlurIn text={arrived ? 'Welcome back' : 'You made it back'} slip />
          </h1>
          <div className="min-h-[44px]">
            <SplitFlapText
              words={arrived ? ['WELCOME BACK', 'SIGNAL CLEAR', 'ALMOST ALL'] : ['SIGNAL CLEAR', 'ALL LISTENERS HOME', 'ALMOST ALL']}
              cycleDelay={3200}
              charset="alpha"
              tileColor="#1f1317"
              textColor="#f1e6d6"
              fontSize={18}
              padTo={18}
              loop
              align="left"
            />
          </div>
          <p className="max-w-lg text-[17px] leading-[26px] text-lettering">
            This is the home of <em>The Last Transmission</em>, our entry for the haX.baby 404 Hackathon. Every page that doesn&rsquo;t exist on
            this site tunes into a radio station that went silent at 17:17.
          </p>
          <p className="label text-amber">Turn sound on (bottom left) for the full transmission.</p>

          <div className="mt-2 w-full max-w-lg">
            <div aria-hidden className="readout mb-3 flex justify-between text-[11px] text-lettering-muted">
              <span>87</span><span>90</span><span>95</span><span>100</span><span>104</span>
            </div>
            <Slider min={87} max={104} step={0.1} value={[freq]} onValueChange={(v) => { setFreq(v[0]); if (Math.random() < 0.3) sound.flap(); }} thumbLabel="Station dial" valueText={station ? `${freq.toFixed(1)}, ${station.name}` : `${freq.toFixed(1)}, static`} />
            <p className="readout mt-3 text-sm"><span className="text-ink">{freq.toFixed(1)}</span> <span className="text-lettering-muted">MHz</span></p>

            <div className="mt-5 min-h-[120px] border-l border-hairline pl-5" aria-live="polite">
              {station ? (
                <>
                  <p className="label text-lettering">{station.name}</p>
                  <p className="mt-2 text-[15px] leading-[24px] text-lettering-muted">{station.body}</p>
                  {station.f === 88.1 && <Link href={lost} className="label mt-4 inline-flex min-h-11 items-center border border-ink px-5 text-ink hover:bg-ink hover:text-cabinet">Get lost &rarr;</Link>}
                  {station.f === 95.3 && <Link href="/credits" className="label mt-4 inline-flex min-h-11 items-center border border-lettering/60 px-5 hover:bg-lettering hover:text-cabinet">Open credits</Link>}
                </>
              ) : (
                <p className="text-[15px] text-lettering-muted">Static. Turn the dial to find a station: 88.1, 95.3, 101.9.</p>
              )}
              {secret && <p className="label mt-4 text-phosphor">17.17 &middot; Thank you for listening. KLST, signing off.</p>}
            </div>
          </div>

          <nav aria-label="Quick links" className="flex flex-wrap gap-4">
            <Link href={lost} className="label inline-flex min-h-11 items-center text-lettering-muted underline underline-offset-4 hover:text-ink">Try a broken link</Link>
            <Link href="/credits" className="label inline-flex min-h-11 items-center text-lettering-muted underline underline-offset-4 hover:text-lettering">Credits</Link>
          </nav>
        </div>
      </div>
    </main>
  );
}
