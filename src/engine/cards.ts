// Carte = întreg 0..51. rang = c >> 2 (0 = 2, 12 = A), culoare = c & 3.
export type Card = number;

export const RANKS = '23456789TJQKA';
export const SUITS = 'cdhs'; // trefla, caro, cupa, pică
export const SUIT_SYMBOLS = ['♣', '♦', '♥', '♠'];

export const rankOf = (c: Card) => c >> 2;
export const suitOf = (c: Card) => c & 3;
export const makeCard = (rank: number, suit: number): Card => (rank << 2) | suit;

export function parseCard(s: string): Card {
  const r = RANKS.indexOf(s[0].toUpperCase());
  const su = SUITS.indexOf(s[1].toLowerCase());
  if (r < 0 || su < 0) throw new Error('Carte invalidă: ' + s);
  return makeCard(r, su);
}

export function parseCards(s: string): Card[] {
  const t = s.replace(/\s+/g, '');
  const out: Card[] = [];
  for (let i = 0; i + 1 < t.length; i += 2) out.push(parseCard(t.slice(i, i + 2)));
  return out;
}

export const cardToString = (c: Card) => RANKS[rankOf(c)] + SUITS[suitOf(c)];
export const cardLabel = (c: Card) => {
  const r = RANKS[rankOf(c)];
  return (r === 'T' ? '10' : r) + SUIT_SYMBOLS[suitOf(c)];
};

export function fullDeck(): Card[] {
  return Array.from({ length: 52 }, (_, i) => i);
}

export type Rng = () => number;

export function shuffle<T>(a: T[], rng: Rng = Math.random): T[] {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** RNG determinist (mulberry32) pentru teste. */
export function seededRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Cod de mână de start, ex. "AKs", "QJo", "77". */
export function handCode(c1: Card, c2: Card): string {
  let a = rankOf(c1), b = rankOf(c2);
  if (b > a) [a, b] = [b, a];
  if (a === b) return RANKS[a] + RANKS[b];
  return RANKS[a] + RANKS[b] + (suitOf(c1) === suitOf(c2) ? 's' : 'o');
}

/** Toate combinațiile concrete pentru un cod (AKs → 4, AKo → 12, AA → 6). */
export function combosOf(code: string): [Card, Card][] {
  const r1 = RANKS.indexOf(code[0]), r2 = RANKS.indexOf(code[1]);
  const out: [Card, Card][] = [];
  if (r1 === r2) {
    for (let s1 = 0; s1 < 4; s1++) for (let s2 = s1 + 1; s2 < 4; s2++) out.push([makeCard(r1, s1), makeCard(r2, s2)]);
  } else if (code[2] === 's') {
    for (let s = 0; s < 4; s++) out.push([makeCard(r1, s), makeCard(r2, s)]);
  } else {
    for (let s1 = 0; s1 < 4; s1++) for (let s2 = 0; s2 < 4; s2++) if (s1 !== s2) out.push([makeCard(r1, s1), makeCard(r2, s2)]);
  }
  return out;
}

/** Grila 13x13: rând i, coloană j (A primul). Deasupra diagonalei = suited. */
export function gridCode(i: number, j: number): string {
  const ri = 12 - i, rj = 12 - j;
  if (i === j) return RANKS[ri] + RANKS[ri];
  if (j > i) return RANKS[ri] + RANKS[rj] + 's';
  return RANKS[rj] + RANKS[ri] + 'o';
}

export const ALL_HAND_CODES: string[] = (() => {
  const out: string[] = [];
  for (let i = 0; i < 13; i++) for (let j = 0; j < 13; j++) out.push(gridCode(i, j));
  return out;
})();
