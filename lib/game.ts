'use client';
import { useSyncExternalStore } from 'react';

/** The six parts of the night operator's radio, hidden across the station. */
export const ITEMS = {
  antenna: { name: 'Antenna', engraved: '1', where: 'The board', riddle: 'One line on the board is not a request.' },
  knob: { name: 'Tuning knob', engraved: '7', where: 'The receiver', riddle: 'Five voices are still out there. Find where the static breaks.' },
  valve: { name: 'Warm valve', engraved: '.', where: 'The call', riddle: 'The station is calling. It has been calling since 1975.' },
  grille: { name: 'Speaker grille', engraved: '1', where: 'The studio, 1975', riddle: 'The last record is still on the turntable. Play it the wrong way.' },
  crystal: { name: 'Quartz crystal', engraved: '7', where: 'The dark year, 2043', riddle: 'He waited, perfectly still. So should you.' },
  eye: { name: 'Magic eye', engraved: '', where: 'The corridor', riddle: 'Every eye in the wall blinks. Except one.' },
} as const;
export type ItemId = keyof typeof ITEMS;
export const ITEM_ORDER: ItemId[] = ['antenna', 'knob', 'valve', 'grille', 'crystal', 'eye'];

export const ROOMS = [1975, 1992, 2009, 2026, 2043] as const;
export type Room = (typeof ROOMS)[number];

type State = {
  power: boolean;
  found: ItemId[];
  installed: ItemId[];
  fragments: number[];
  rooms: Room[];
  openRoom: Room | null;
  discovery: ItemId | null;
  notes: boolean;
  loop: number;
  tuned: boolean;
  secret: boolean;
  calling: boolean;
  called: boolean;
};

const initial: State = {
  power: false, found: [], installed: [], fragments: [], rooms: [], openRoom: null,
  discovery: null, notes: false, loop: 0, tuned: false, secret: false, calling: false, called: false,
};
let state = initial;
const subs = new Set<() => void>();

export function game() { return state; }
export function setGame(patch: Partial<State> | ((s: State) => Partial<State>)) {
  state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) };
  subs.forEach((f) => f());
}
export function useGame<T>(pick: (s: State) => T): T {
  return useSyncExternalStore(
    (cb) => { subs.add(cb); return () => subs.delete(cb); },
    () => pick(state),
    () => pick(initial),
  );
}

export function findItem(id: ItemId) {
  if (state.found.includes(id)) return;
  setGame((s) => ({ found: [...s.found, id], discovery: id }));
}
export function hearFragment(i: number) {
  if (!state.fragments.includes(i)) setGame((s) => ({ fragments: [...s.fragments, i] }));
}
export function visitRoom(r: Room) {
  setGame((s) => ({ openRoom: r, rooms: s.rooms.includes(r) ? s.rooms : [...s.rooms, r] }));
}

/** Picture for each part. The magic eye is the pixel eyeball. */
export const itemSrc = (id: ItemId) => (id === 'eye' ? '/items/eye.png' : `/items/${id}.svg`);

/** What the visitor should do next, in the station's own words, and where it happens. */
export function objective(s: { found: ItemId[]; installed: ItemId[]; fragments: number[]; tuned: boolean }): { text: string; target: string } {
  if (!s.found.includes('antenna')) return { text: 'WATCH THE BOARD', target: 'gate' };
  if (!s.found.includes('knob')) return { text: `FIND THE VOICES ${s.fragments.length}/5`, target: 'receiver' };
  if (!s.found.includes('valve')) return { text: 'ANSWER THE STATION', target: 'call' };
  if (!s.found.includes('grille')) return { text: 'THE STUDIO 1975', target: 'archive' };
  if (!s.found.includes('crystal')) return { text: 'THE DARK YEAR 2043', target: 'archive' };
  if (!s.found.includes('eye')) return { text: 'THE CORRIDOR', target: 'corridor' };
  if (s.installed.length < 6) return { text: `REBUILD THE RADIO ${s.installed.length}/6`, target: 'workbench' };
  return { text: 'TUNE TO WHAT IS ENGRAVED', target: 'exit' };
}
