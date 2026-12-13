import { HandState, Action, legalActions, pot, positionName } from '../engine/game';
import { Card, handCode } from '../engine/cards';
import { equityMonteCarlo } from '../engine/equity';
import { parseRange, rangeCombos } from '../engine/range';
import { PERCENTILE } from './strength';
import { preflopSituation, lastPreflopRaiser } from './analysis';

export type BotStyle = 'tight' | 'loose' | 'aggressive' | 'station';

export interface StyleParams {
  label: string;
  descriere: string;
  openWidth: Record<string, number>; // procent RFI pe poziție
  callWidth: number; // procent cu care plătește un raise
  threeBetWidth: number;
  limpFreq: number; // probabilitate de limp în loc de raise cu mâinile de deschidere slabe
  aggression: number; // 0..1 — cât de des pariază/ridică cu mâini bune
  bluff: number; // frecvență de bluff
  stickiness: number; // >1 = plătește prea mult
}

export const STYLES: Record<BotStyle, StyleParams> = {
  tight: {
    label: 'Strâns (nit)', descriere: 'Joacă puține mâini, pariază doar cu mâini bune. Respectă-i raise-urile.',
    openWidth: { UTG: 0.12, HJ: 0.15, CO: 0.2, BTN: 0.3, SB: 0.2, BB: 0.12 },
    callWidth: 0.08, threeBetWidth: 0.03, limpFreq: 0, aggression: 0.6, bluff: 0.05, stickiness: 0.85,
  },
  loose: {
    label: 'Larg (fish)', descriere: 'Intră în multe pot-uri, face limp, plătește prea des preflop.',
    openWidth: { UTG: 0.35, HJ: 0.38, CO: 0.45, BTN: 0.55, SB: 0.45, BB: 0.3 },
    callWidth: 0.35, threeBetWidth: 0.04, limpFreq: 0.6, aggression: 0.45, bluff: 0.12, stickiness: 1.15,
  },
  aggressive: {
    label: 'Agresiv (LAG)', descriere: 'Deschide larg, 3-betează des, pariază mult. Prinde-l cu mâini bune.',
    openWidth: { UTG: 0.2, HJ: 0.25, CO: 0.35, BTN: 0.55, SB: 0.4, BB: 0.25 },
    callWidth: 0.15, threeBetWidth: 0.1, limpFreq: 0, aggression: 0.85, bluff: 0.3, stickiness: 1.0,
  },
  station: {
    label: 'Calling station', descriere: 'Plătește aproape orice, rar ridică. Nu-l blufa; pariază pentru valoare.',
    openWidth: { UTG: 0.3, HJ: 0.35, CO: 0.4, BTN: 0.5, SB: 0.45, BB: 0.35 },
    callWidth: 0.45, threeBetWidth: 0.02, limpFreq: 0.8, aggression: 0.25, bluff: 0.03, stickiness: 1.6,
  },
};

const ANY = rangeCombos(parseRange('22+, A2s+, K2s+, Q2s+, J2s+, T2s+, 92s+, 82s+, 72s+, 62s+, 52s+, 42s+, 32s, A2o+, K2o+, Q2o+, J2o+, T2o+, 92o+, 82o+, 72o+, 62o+, 52o+, 42o+, 32o'));

export function botDecide(s: HandState, style: BotStyle, rng: () => number = Math.random): Action {
  const seat = s.toAct;
  const me = s.players[seat];
  const P = STYLES[style];
  const L = legalActions(s);
  const potNow = pot(s);
  const code = handCode(me.hole[0], me.hole[1]);
  const pctl = PERCENTILE[code];
  const raiseTo = (x: number): Action => ({ type: 'raise', to: Math.min(L.maxRaiseTo, Math.max(L.minRaiseTo, Math.round(x))) });
  const passive = (): Action => (L.canCheck ? { type: 'check' } : { type: 'fold' });

  if (s.street === 'preflop') {
    const sit = preflopSituation(s, seat);
    const pos = positionName(s, seat);
    if (sit.type === 'rfi' || sit.type === 'limped') {
      const w = P.openWidth[pos] ?? 0.2;
      if (pctl < w) {
        if (pctl > w * 0.4 && rng() < P.limpFreq) return L.canCheck ? { type: 'check' } : { type: 'call' };
        const limpers = s.log.filter((a) => a.street === 'preflop' && a.type === 'call').length;
        return raiseTo(s.bb * (2.5 + limpers) + (rng() < 0.3 ? s.bb : 0));
      }
      if (sit.type === 'limped' && pctl < w * 1.5 && L.toCall <= s.bb) return { type: 'call' };
      return passive();
    }
    // înfruntă raise / 3-bet
    const facing = s.currentBet / s.bb; // în bb
    const tighten = facing > 12 ? 0.25 : facing > 5 ? 0.5 : 1;
    if (pctl < P.threeBetWidth * tighten * (facing > 12 ? 0.6 : 1)) {
      if (facing > 20 || L.maxRaiseTo < s.currentBet * 3) return { type: 'raise', to: L.maxRaiseTo };
      return raiseTo(s.currentBet * (facing > 5 ? 2.3 : 3.2));
    }
    if (pctl < (P.callWidth + P.threeBetWidth) * tighten) return { type: 'call' };
    if (pos === 'BB' && L.toCall <= s.bb * 1.5 && pctl < 0.55 * P.stickiness) return { type: 'call' };
    return passive();
  }

  // ——— postflop ———
  const opps = s.players.filter((p) => p.seat !== seat && !p.folded && !p.sittingOut);
  const eq = equityMonteCarlo(me.hole as [Card, Card], opps.map(() => ANY), s.board, 250, rng).equity;
  // eq vs mâini aleatoare supraestimează; ajustăm față de pariuri
  const betPressure = L.toCall > 0 ? Math.min(0.25, (L.toCall / Math.max(1, potNow)) * 0.25) : 0;
  const adj = eq - betPressure - (opps.length - 1) * 0.02;
  const wasPfr = lastPreflopRaiser(s) === seat;

  if (L.toCall > 0) {
    const req = L.toCall / (potNow + L.toCall);
    if (adj > 0.75 && L.canRaise && rng() < P.aggression) return raiseTo(s.currentBet * 2.8);
    if (adj * P.stickiness > req + 0.02) return { type: 'call' };
    if (rng() < P.bluff * 0.3 && L.canRaise && opps.length === 1) return raiseTo(s.currentBet * 2.5);
    return { type: 'fold' };
  }
  if (adj > 0.65 && rng() < P.aggression) return raiseTo(potNow * (0.5 + rng() * 0.3));
  if (wasPfr && s.street === 'flop' && rng() < 0.4 + P.aggression * 0.4) return raiseTo(potNow * (0.33 + rng() * 0.25));
  if (opps.length === 1 && rng() < P.bluff) return raiseTo(potNow * 0.5);
  return { type: 'check' };
}
