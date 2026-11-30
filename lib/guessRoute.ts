const ROUTES: { path: string; words: string[] }[] = [
  { path: '/', words: ['home', 'index', 'main', 'start', 'radio', 'station', 'klst'] },
  { path: '/credits', words: ['credit', 'credits', 'about', 'thanks', 'team', 'info', 'ai', 'license', 'licence'] },
];

function lev(a: string, b: string) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

/** Guess the real page a visitor meant from a broken path. */
export function guessRoute(pathname: string): string {
  const parts = pathname.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  let best = { path: '/', score: Infinity };
  for (const r of ROUTES)
    for (const w of r.words)
      for (const p of parts) {
        const s = lev(p, w) / Math.max(w.length, 1);
        if (s < best.score) best = { path: r.path, score: s };
      }
  return best.score <= 0.4 ? best.path : '/';
}
