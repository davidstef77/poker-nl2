import { ALL_HAND_CODES, RANKS } from '../engine/cards';

/** Scor euristic preflop (tip Chen) pentru un cod de mână. */
export function chen(code: string): number {
  const v = (r: string) => {
    const i = RANKS.indexOf(r);
    return i === 12 ? 10 : i === 11 ? 8 : i === 10 ? 7 : i === 9 ? 6 : (i + 2) / 2;
  };
  const a = code[0], b = code[1];
  let s = v(a);
  if (a === b) return Math.max(5, s * 2);
  if (code[2] === 's') s += 2;
  const gap = RANKS.indexOf(a) - RANKS.indexOf(b) - 1;
  s -= gap === 0 ? 0 : gap === 1 ? 1 : gap === 2 ? 2 : gap === 3 ? 4 : 5;
  if (gap <= 1 && RANKS.indexOf(a) < 10) s += 1;
  return s;
}

/** Percentila mâinii (0 = cea mai bună, 1 = cea mai slabă), ponderată pe combinații. */
export const PERCENTILE: Record<string, number> = (() => {
  const sorted = [...ALL_HAND_CODES].sort((x, y) => chen(y) - chen(x));
  const w = (c: string) => (c.length === 2 ? 6 : c[2] === 's' ? 4 : 12);
  const out: Record<string, number> = {};
  let acc = 0;
  for (const c of sorted) { out[c] = (acc + w(c) / 2) / 1326; acc += w(c); }
  return out;
})();
