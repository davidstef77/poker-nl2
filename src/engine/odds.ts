/** Procentul de equity necesar pentru un call: call / (pot + pariu + call). */
export function potOddsRequired(pot: number, bet: number, toCall = bet): number {
  // pot = pot-ul înainte de pariul adversarului
  const total = pot + bet + toCall;
  if (total <= 0) return 0;
  return toCall / total;
}

/** Raport de pot odds, ex. 3 → "3:1". */
export function potOddsRatio(pot: number, bet: number, toCall = bet): number {
  return toCall > 0 ? (pot + bet) / toCall : Infinity;
}

/** Regula 2 și 4: equity aproximativ în % din număr de outs. */
export function ruleOf2And4(outs: number, streetsToCome: 1 | 2): number {
  const pct = outs * (streetsToCome === 2 ? 4 : 2);
  // corecție pentru outs mari (regula 4 supraestimează peste ~8 outs)
  if (streetsToCome === 2 && outs > 8) return Math.min(100, pct - (outs - 8));
  return Math.min(100, pct);
}

/** Probabilitatea exactă de a lovi cel puțin un out. */
export function exactOutsProbability(outs: number, unseen: number, streetsToCome: 1 | 2): number {
  if (streetsToCome === 1) return outs / unseen;
  const miss = ((unseen - outs) / unseen) * ((unseen - 1 - outs) / (unseen - 1));
  return 1 - miss;
}

/** Bluff: cât de des trebuie să foldeze adversarul ca bluff-ul să fie profitabil. */
export function bluffBreakEven(pot: number, bet: number): number {
  return bet / (pot + bet);
}

/** EV simplu al unui call. */
export function callEV(equity: number, pot: number, toCall: number): number {
  return equity * (pot + toCall) - toCall;
}
