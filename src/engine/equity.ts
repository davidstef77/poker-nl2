import { Card, Rng } from './cards';
import { evaluate } from './evaluator';

export interface EquityResult {
  equity: number; // 0..1 (câștig + jumătate din egaluri)
  win: number;
  tie: number;
  iterations: number;
}

/**
 * Monte Carlo: mâna eroului contra unuia sau mai multor adversari.
 * Fiecare adversar e o listă de combinații posibile (o mână fixă = listă cu 1 element).
 */
export function equityMonteCarlo(
  hero: [Card, Card],
  opponents: [Card, Card][][],
  board: Card[] = [],
  iterations = 10000,
  rng: Rng = Math.random,
): EquityResult {
  const baseDead = new Set<Card>([...hero, ...board]);
  const opp = opponents.map((list) => list.filter((c) => !baseDead.has(c[0]) && !baseDead.has(c[1])));
  if (opp.some((l) => l.length === 0)) return { equity: 0, win: 0, tie: 0, iterations: 0 };

  let wins = 0, ties = 0, share = 0, done = 0;
  const used = new Uint8Array(52);
  const need = 5 - board.length;

  for (let it = 0; it < iterations; it++) {
    used.fill(0);
    for (const c of baseDead) used[c] = 1;
    const hands: [Card, Card][] = [];
    let ok = true;
    for (const list of opp) {
      let picked: [Card, Card] | null = null;
      for (let tries = 0; tries < 20; tries++) {
        const cb = list[Math.floor(rng() * list.length)];
        if (!used[cb[0]] && !used[cb[1]]) { picked = cb; break; }
      }
      if (!picked) { ok = false; break; }
      used[picked[0]] = 1; used[picked[1]] = 1;
      hands.push(picked);
    }
    if (!ok) continue;
    const full = board.slice();
    while (full.length < 5) {
      const c = Math.floor(rng() * 52);
      if (!used[c]) { used[c] = 1; full.push(c); }
    }
    void need;
    const hs = evaluate([...hero, ...full]);
    let best = hs, nBest = 1, heroBest = true;
    for (const h of hands) {
      const s = evaluate([...h, ...full]);
      if (s > best) { best = s; nBest = 1; heroBest = false; }
      else if (s === best) nBest++;
    }
    done++;
    if (heroBest) {
      if (nBest === 1) wins++;
      else { ties++; share += 1 / nBest; }
    }
  }
  if (!done) return { equity: 0, win: 0, tie: 0, iterations: 0 };
  return { equity: (wins + share) / done, win: wins / done, tie: ties / done, iterations: done };
}

/** Numără outs-urile care îmbunătățesc mâna eroului la o categorie mai bună și care bat mâna "tipică" (simplificat). */
export function countOuts(hero: [Card, Card], board: Card[]): { outs: number; cards: Card[] } {
  if (board.length < 3 || board.length > 4) return { outs: 0, cards: [] };
  const dead = new Set([...hero, ...board]);
  const cur = evaluate([...hero, ...board]);
  const curCat = Math.floor(cur / 16 ** 5);
  const boardCat = Math.floor(evaluate(board.length >= 5 ? board : board) / 16 ** 5);
  const cards: Card[] = [];
  for (let c = 0; c < 52; c++) {
    if (dead.has(c)) continue;
    const s = evaluate([...hero, ...board, c]);
    const cat = Math.floor(s / 16 ** 5);
    const bcat = Math.floor(evaluate([...board, c]) / 16 ** 5);
    // out = carte care ne duce la cel puțin două perechi / mână făcută mai bună și nu îmbunătățește doar board-ul
    if (cat > curCat && cat >= 2 && cat > bcat && cat > boardCat) cards.push(c);
  }
  return { outs: cards.length, cards };
}
