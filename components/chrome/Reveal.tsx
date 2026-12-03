'use client';
import { motion } from 'motion/react';
import { useReducedMotion } from '@/lib/hooks';

/** Fades and un-blurs its content as it scrolls into view, once. Plain content under reduced motion. */
export function Reveal({ children, delay = 0, className, as = 'div' }: { children: React.ReactNode; delay?: number; className?: string; as?: 'div' | 'li' }) {
  const reduced = useReducedMotion();
  const M = as === 'li' ? motion.li : motion.div;
  if (reduced) { const T = as; return <T className={className}>{children}</T>; }
  return (
    <M className={className} initial={{ opacity: 0, y: 32, filter: 'blur(10px)' }} whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }} viewport={{ once: true, margin: '-10% 0px' }} transition={{ duration: 1.1, delay, ease: [0.65, 0, 0.35, 1] }}>
      {children}
    </M>
  );
}
