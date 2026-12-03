'use client';

const TICKS = Array.from({ length: 92 }, (_, i) => 17 + i);

/**
 * "Carrier lock": a tuning scale draws itself, a red needle sweeps across and settles on the worn notch at 17.17.
 * Pure CSS, silent, and it hides itself even if JavaScript never runs. Plays on every visit to the homepage.
 */
export function Boot() {
  return (
    <>
      <div className="boot" aria-hidden>
        <svg viewBox="0 0 640 90" className="boot-scale">
          <g className="boot-ticks" stroke="#a99a8c" strokeWidth="1">
            {TICKS.map((t, i) => <line key={t} x1={24 + i * 6.7} x2={24 + i * 6.7} y1={t % 10 === 0 ? 26 : 38} y2="58" />)}
          </g>
          <g className="boot-needle"><line x1="24" x2="24" y1="14" y2="72" stroke="#ff5c61" strokeWidth="2" /></g>
          <circle className="boot-lock" cx="24" cy="80" r="3.5" fill="#9dff7a" />
        </svg>
        <p className="boot-text">KLST &middot; carrier found &middot; 17.17</p>
      </div>
    </>
  );
}
