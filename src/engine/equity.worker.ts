import { equityMonteCarlo } from './equity';
import { rangeCombos, parseRange } from './range';
import { parseCards, Card } from './cards';

export interface EquityRequest {
  id: number;
  hero: string; // ex. "AsKd"
  villains: { kind: 'hand' | 'range'; value: string }[];
  board: string;
  iterations: number;
}

self.onmessage = (e: MessageEvent<EquityRequest>) => {
  const { id, hero, villains, board, iterations } = e.data;
  try {
    const h = parseCards(hero) as [Card, Card];
    const b = parseCards(board);
    const dead = [...h, ...b];
    const opps = villains.map((v) => {
      if (v.kind === 'hand') return [parseCards(v.value) as [Card, Card]];
      return rangeCombos(parseRange(v.value), dead);
    });
    const res = equityMonteCarlo(h, opps, b, iterations);
    (self as any).postMessage({ id, ok: true, res });
  } catch (err: any) {
    (self as any).postMessage({ id, ok: false, error: String(err?.message ?? err) });
  }
};
