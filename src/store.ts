import { useEffect, useState } from 'react';
import type { LoggedAction, PotResult } from './engine/game';

const PREFIX = 'pokernl2:';

export function load<T>(key: string, def: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw ? (JSON.parse(raw) as T) : def;
  } catch { return def; }
}
export function save<T>(key: string, v: T) {
  try { localStorage.setItem(PREFIX + key, JSON.stringify(v)); } catch { /* plin */ }
}

/** useState persistent în localStorage. */
export function usePersistent<T>(key: string, def: T): [T, (v: T | ((p: T) => T)) => void] {
  const [v, setV] = useState<T>(() => load(key, def));
  useEffect(() => save(key, v), [key, v]);
  return [v, setV];
}

export interface Decision {
  street: string;
  action: string;
  amount: number;
  recommended: string;
  recSize?: number;
  equity: number | null;
  required: number;
  potBefore: number;
  toCall: number;
  evTaken: number;
  evBest: number;
  explanation: string;
  situation?: string;
}

export interface HandRecord {
  id: number;
  date: number;
  heroSeat: number;
  button: number;
  position: string;
  names: string[];
  styles: string[];
  holes: number[][];
  board: number[];
  log: LoggedAction[];
  results: PotResult[];
  startStacks: number[];
  endStacks: number[];
  showdownSeats: number[];
  net: number; // în cipuri (bb = 2)
  decisions: Decision[];
  marked: boolean;
  vpip: boolean;
  pfr: boolean;
  sawFlop: boolean;
  wentToShowdown: boolean;
  facedCbet: boolean;
  foldedToCbet: boolean;
  threeBetOpp: boolean;
  threeBet: boolean;
  limped: boolean;
}

export const HISTORY_KEY = 'history';
export const MAX_HISTORY = 2000;

export function loadHistory(): HandRecord[] { return load<HandRecord[]>(HISTORY_KEY, []); }
export function saveHistory(h: HandRecord[]) { save(HISTORY_KEY, h.slice(-MAX_HISTORY)); }

// ——— progresul zilei (ecranul „Azi”) ———
export const todayKey = () => new Date().toISOString().slice(0, 10);
export interface Daily { date: string; lesson: boolean; drills: number; drillsOk: number }
export function loadDaily(): Daily {
  const d = load<Daily>('daily', { date: '', lesson: false, drills: 0, drillsOk: 0 });
  return d.date === todayKey() ? d : { date: todayKey(), lesson: false, drills: 0, drillsOk: 0 };
}
export function bumpDaily(p: Partial<{ lesson: boolean; drill: boolean; ok: boolean }>) {
  const d = loadDaily();
  if (p.lesson) d.lesson = true;
  if (p.drill) { d.drills++; if (p.ok) d.drillsOk++; }
  save('daily', d);
}
