'use client';
import { motion, useInView } from 'motion/react';
import { useMemo, useRef } from 'react';
import { useReducedMotion } from '@/lib/hooks';

/** Letters materialise one by one, out of order, as if transmitted across years. */
export function BlurIn({ text, className, as: Tag = 'span', slip = false }: { text: string; className?: string; as?: 'span' | 'p' | 'h2' | 'h3'; slip?: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once: true, margin: '-10% 0px' });
  const reduced = useReducedMotion();
  const words = useMemo(() => text.split(/(\s+)/), [text]);
  const total = text.length;
  // deterministic "random" order so server and browser agree
  const delayOf = (i: number) => (((i * 7919) % 97) / 97) * 0.9;
  // one letter has slipped in from another year
  const slipAt = slip ? Math.floor(total / 2) - (text[Math.floor(total / 2)] === ' ' ? 1 : 0) : -1;
  const T = Tag as React.ElementType;
  let idx = 0;
  return (
    <T ref={ref} className={className} aria-label={text}>
      {words.map((w, wi) => {
        if (/^\s+$/.test(w)) { idx += w.length; return <span key={wi} aria-hidden>{w}</span>; }
        return (
          <span key={wi} aria-hidden style={{ display: 'inline-block', whiteSpace: 'nowrap' }}>
            {Array.from(w).map((c) => {
              const i = idx++;
              return (
                <motion.span
                  key={i}
                  className={i === slipAt ? 'font-[family-name:var(--font-slip)] text-ink' : undefined}
                  style={{ display: 'inline-block' }}
                  initial={reduced ? false : { opacity: 0, filter: 'blur(8px)' }}
                  animate={inView || reduced ? { opacity: 1, filter: 'blur(0px)' } : undefined}
                  transition={{ duration: 0.6, delay: delayOf(i), ease: [0.455, 0.03, 0.515, 0.955] }}
                >
                  {c}
                </motion.span>
              );
            })}
          </span>
        );
      })}
    </T>
  );
}
