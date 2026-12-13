import { RANKS, combosOf, Card } from './cards';

/**
 * Parsează notație standard de range: "22+, A2s+, KTs+, AJo+, 77-JJ, A2s-A5s, KQo".
 * Returnează un Set de coduri de mână ("AKs", "77", ...).
 */
export function parseRange(text: string): Set<string> {
  const out = new Set<string>();
  for (const raw of text.split(',')) {
    const t = raw.trim();
    if (!t) continue;
    if (t.includes('-')) {
      const [a, b] = t.split('-').map((x) => x.trim());
      expandDash(a, b).forEach((c) => out.add(c));
    } else if (t.endsWith('+')) {
      expandPlus(t.slice(0, -1)).forEach((c) => out.add(c));
    } else {
      out.add(normalize(t));
    }
  }
  return out;
}

function normalize(c: string): string {
  const r1 = RANKS.indexOf(c[0].toUpperCase()), r2 = RANKS.indexOf(c[1].toUpperCase());
  if (r1 < 0 || r2 < 0) throw new Error('Cod invalid: ' + c);
  const hi = Math.max(r1, r2), lo = Math.min(r1, r2);
  if (hi === lo) return RANKS[hi] + RANKS[lo];
  const s = (c[2] || 'o').toLowerCase();
  return RANKS[hi] + RANKS[lo] + s;
}

function expandPlus(c: string): string[] {
  const n = normalize(c);
  const r1 = RANKS.indexOf(n[0]), r2 = RANKS.indexOf(n[1]);
  const out: string[] = [];
  if (r1 === r2) {
    for (let r = r1; r <= 12; r++) out.push(RANKS[r] + RANKS[r]);
  } else {
    for (let r = r2; r < r1; r++) out.push(RANKS[r1] + RANKS[r] + n[2]);
  }
  return out;
}

function expandDash(a: string, b: string): string[] {
  const na = normalize(a), nb = normalize(b);
  const out: string[] = [];
  if (na[0] === na[1]) {
    const x = RANKS.indexOf(na[0]), y = RANKS.indexOf(nb[0]);
    for (let r = Math.min(x, y); r <= Math.max(x, y); r++) out.push(RANKS[r] + RANKS[r]);
  } else {
    const hi = RANKS.indexOf(na[0]);
    const x = RANKS.indexOf(na[1]), y = RANKS.indexOf(nb[1]);
    for (let r = Math.min(x, y); r <= Math.max(x, y); r++) out.push(RANKS[hi] + RANKS[r] + na[2]);
  }
  return out;
}

/** Combinații concrete dintr-un range, excluzând cărțile moarte. */
export function rangeCombos(range: Iterable<string>, dead: Card[] = []): [Card, Card][] {
  const deadSet = new Set(dead);
  const out: [Card, Card][] = [];
  for (const code of range) for (const cb of combosOf(code)) if (!deadSet.has(cb[0]) && !deadSet.has(cb[1])) out.push(cb);
  return out;
}

/** Procentul de mâini de start (din 1326 combinații). */
export function rangePercent(range: Iterable<string>): number {
  let n = 0;
  for (const code of range) n += code.length === 2 ? 6 : code[2] === 's' ? 4 : 12;
  return (n / 1326) * 100;
}
