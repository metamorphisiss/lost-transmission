'use client';
import dynamic from 'next/dynamic';
export * from '@/components/journey/effects';
export const DitherVeil = dynamic(() => import('@/components/reactbits/DitherVeil'), { ssr: false });
export const FaultyTerminal = dynamic(() => import('@/components/reactbits/FaultyTerminal'), { ssr: false });
export const GridDistortion = dynamic(() => import('@/components/reactbits/GridDistortion'), { ssr: false });
export const MorphSlider = dynamic(() => import('@/components/reactbits/MorphSlider'), { ssr: false });
