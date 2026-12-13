import { Card, rankOf, suitOf, RANKS } from './cards';

// Categorii (mai mare = mai bun)
export const HAND_CATEGORIES = [
  'Carte mare', 'Pereche', 'Două perechi', 'Trei de un fel (set/trips)', 'Chintă',
  'Culoare', 'Full house', 'Careu', 'Chintă de culoare',
] as const;

/**
 * Evaluează cea mai bună mână de 5 din 5–7 cărți.
 * Returnează un scor întreg: categorie * 16^5 + kickeri (în baza 16). Scor mai mare = mână mai bună.
 */
export function evaluate(cards: Card[]): number {
  const rankCount = new Array(13).fill(0);
  const suitCount = [0, 0, 0, 0];
  const suitMask = [0, 0, 0, 0];
  let rankMask = 0;
  for (const c of cards) {
    const r = rankOf(c), s = suitOf(c);
    rankCount[r]++;
    suitCount[s]++;
    suitMask[s] |= 1 << r;
    rankMask |= 1 << r;
  }

  // Chintă de culoare / culoare
  for (let s = 0; s < 4; s++) {
    if (suitCount[s] >= 5) {
      const sf = straightHigh(suitMask[s]);
      if (sf >= 0) return score(8, [sf]);
      const top: number[] = [];
      for (let r = 12; r >= 0 && top.length < 5; r--) if (suitMask[s] & (1 << r)) top.push(r);
      return score(5, top);
    }
  }

  const quads: number[] = [], trips: number[] = [], pairs: number[] = [], singles: number[] = [];
  for (let r = 12; r >= 0; r--) {
    const n = rankCount[r];
    if (n === 4) quads.push(r);
    else if (n === 3) trips.push(r);
    else if (n === 2) pairs.push(r);
    else if (n === 1) singles.push(r);
  }

  if (quads.length) {
    const kick = highestExcluding(rankCount, [quads[0]]);
    return score(7, [quads[0], kick]);
  }
  if (trips.length >= 2 || (trips.length && pairs.length)) {
    const t = trips[0];
    const p = Math.max(trips[1] ?? -1, pairs[0] ?? -1);
    return score(6, [t, p]);
  }
  const st = straightHigh(rankMask);
  if (st >= 0) return score(4, [st]);
  if (trips.length) {
    const k = topExcluding(rankCount, [trips[0]], 2);
    return score(3, [trips[0], ...k]);
  }
  if (pairs.length >= 2) {
    const k = topExcluding(rankCount, [pairs[0], pairs[1]], 1);
    return score(2, [pairs[0], pairs[1], ...k]);
  }
  if (pairs.length) {
    const k = topExcluding(rankCount, [pairs[0]], 3);
    return score(1, [pairs[0], ...k]);
  }
  return score(0, singles.slice(0, 5));
}

function score(cat: number, ks: number[]): number {
  let v = cat;
  for (let i = 0; i < 5; i++) v = v * 16 + (ks[i] ?? 0);
  return v;
}

function straightHigh(mask: number): number {
  for (let hi = 12; hi >= 4; hi--) {
    const m = 0b11111 << (hi - 4);
    if ((mask & m) === m) return hi;
  }
  // roata A-2-3-4-5
  const wheel = (1 << 12) | 0b1111;
  if ((mask & wheel) === wheel) return 3;
  return -1;
}

function highestExcluding(cnt: number[], ex: number[]): number {
  for (let r = 12; r >= 0; r--) if (cnt[r] > 0 && !ex.includes(r)) return r;
  return 0;
}
function topExcluding(cnt: number[], ex: number[], n: number): number[] {
  const out: number[] = [];
  for (let r = 12; r >= 0 && out.length < n; r--) if (cnt[r] > 0 && !ex.includes(r)) out.push(r);
  return out;
}

export const categoryOf = (score: number) => Math.floor(score / 16 ** 5);

const NAMES_PLURAL = ['doi', 'trei', 'patru', 'cinci', 'șase', 'șapte', 'opt', 'nouă', 'zece', 'valeți', 'dame', 'popi', 'ași'];

/** Descriere în română, ex. "Pereche de ași", "Culoare". */
export function describe(score: number): string {
  const cat = categoryOf(score);
  const k1 = Math.floor(score / 16 ** 4) % 16;
  const k2 = Math.floor(score / 16 ** 3) % 16;
  switch (cat) {
    case 1: return `Pereche de ${NAMES_PLURAL[k1]}`;
    case 2: return `Două perechi, ${NAMES_PLURAL[k1]} și ${NAMES_PLURAL[k2]}`;
    case 3: return `Trei ${NAMES_PLURAL[k1]}`;
    case 4: return `Chintă până la ${RANKS[k1] === 'T' ? '10' : RANKS[k1]}`;
    case 6: return `Full house, ${NAMES_PLURAL[k1]} cu ${NAMES_PLURAL[k2]}`;
    case 7: return `Careu de ${NAMES_PLURAL[k1]}`;
    case 8: return k1 === 12 ? 'Chintă roială' : 'Chintă de culoare';
    case 0: return `Carte mare ${RANKS[k1] === 'T' ? '10' : RANKS[k1]}`;
    default: return HAND_CATEGORIES[cat];
  }
}
