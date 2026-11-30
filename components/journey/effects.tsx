'use client';
import dynamic from 'next/dynamic';

// Every React Bits effect is loaded only in the browser and only when its scene is near.
export const LetterGlitch = dynamic(() => import('@/components/reactbits/LetterGlitch'), { ssr: false });
export const SplitFlapText = dynamic(() => import('@/components/reactbits/SplitFlapText'), { ssr: false });
export const FuzzyText = dynamic(() => import('@/components/reactbits/FuzzyText'), { ssr: false });
export const ParticleText = dynamic(() => import('@/components/reactbits/ParticleText'), { ssr: false });
export const HalftoneReveal = dynamic(() => import('@/components/reactbits/HalftoneReveal'), { ssr: false });
export const SlideCommit = dynamic(() => import('@/components/reactbits/SlideCommit'), { ssr: false });
export const GridScan = dynamic(() => import('@/components/reactbits/GridScan'), { ssr: false });
export const DecayCard = dynamic(() => import('@/components/reactbits/DecayCard'), { ssr: false });
export const TearTicket = dynamic(() => import('@/components/reactbits/TearTicket'), { ssr: false });
export const Noise = dynamic(() => import('@/components/reactbits/Noise'), { ssr: false });
export const Dither = dynamic(() => import('@/components/reactbits/Dither'), { ssr: false });
