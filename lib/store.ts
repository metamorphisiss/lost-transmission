'use client';
import { useSyncExternalStore } from 'react';

type State = { sound: boolean; loop: number; secret: boolean; scene: string };
let state: State = { sound: false, loop: 0, secret: false, scene: 'gate' };
const subs = new Set<() => void>();

export function setStore(patch: Partial<State>) {
  state = { ...state, ...patch };
  subs.forEach((f) => f());
}
export function getStore() { return state; }
export function useStore<T>(pick: (s: State) => T): T {
  return useSyncExternalStore(
    (cb) => { subs.add(cb); return () => subs.delete(cb); },
    () => pick(state),
    () => pick({ sound: false, loop: 0, secret: false, scene: 'gate' }),
  );
}

export const YEARS = [2026, 1975, 1992, 2009, 2043];
