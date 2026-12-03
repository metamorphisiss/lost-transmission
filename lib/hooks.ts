'use client';
import { useEffect, useRef, useState } from 'react';

export function useReducedMotion() {
  const [r, setR] = useState(false);
  useEffect(() => {
    const m = window.matchMedia('(prefers-reduced-motion: reduce)');
    setR(m.matches);
    const f = () => setR(m.matches);
    m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, []);
  return r;
}

/** true while the element is within `margin` of the viewport */
export function useNear<T extends HTMLElement>(margin = '50% 0px') {
  const ref = useRef<T>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: margin });
    io.observe(el);
    return () => io.disconnect();
  }, [margin]);
  return [ref, near] as const;
}

/** The browser's path, empty until mounted (the 404 is prerendered without one). */
export function usePath() {
  const [p, setP] = useState('');
  useEffect(() => { setP(window.location.pathname); }, []);
  return p;
}

/** The 404's design unit in px, the same number as --u in klst.css. Use it for sizes that must be numbers (canvas text, SVG width). */
export function useUnit() {
  const [u, setU] = useState(0.8);
  useEffect(() => {
    const f = () => setU(innerWidth <= 700 ? 0.8 : Math.min(1.05, Math.max(0.72, Math.min(innerWidth * 0.00052, innerHeight * 0.00098))));
    f();
    addEventListener('resize', f);
    return () => removeEventListener('resize', f);
  }, []);
  return u;
}
