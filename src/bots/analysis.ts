import { HandState, LoggedAction, positionName, pot, legalActions } from '../engine/game';
import { Card, handCode } from '../engine/cards';
import { parseRange, rangeCombos } from '../engine/range';
import { RFI_TEXT, recommendedPreflop, Position, Opener } from '../data/ranges';
import { equityMonteCarlo, countOuts } from '../engine/equity';
import { potOddsRequired, ruleOf2And4 } from '../engine/odds';
import { evaluate, categoryOf } from '../engine/evaluator';

const ANY = '22+, A2s+, K2s+, Q2s+, J2s+, T2s+, 92s+, 82s+, 72s+, 62s+, 52s+, 42s+, 32s, A2o+, K2o+, Q2o+, J2o+, T2o+, 92o+, 82o+, 72o+, 62o+, 52o+, 42o+, 32o';
const LIMP_RANGE = '22+, A2s+, K5s+, Q7s+, J7s+, T7s+, 97s+, 86s+, 75s+, 65s, 54s, A2o+, K9o+, Q9o+, J9o+, T9o';
const CALL_RANGE = '22-JJ, A2s-AQs, K9s+, Q9s+, J9s+, T8s+, 98s, 87s, 76s, 65s, ATo-AQo, KJo+, QJo';
const THREEBET_RANGE = 'TT+, AQs+, AKo, A5s';
const FOURBET_RANGE = 'QQ+, AKs, AKo';
const PARSED = new Map<string, Set<string>>();
const pr = (t: string) => { if (!PARSED.has(t)) PARSED.set(t, parseRange(t)); return PARSED.get(t)!; };

/** Situația preflop pentru un loc: ce s-a întâmplat înainte de prima lui acțiune voluntară. */
export function preflopSituation(s: HandState, seat: number) {
  const pre = s.log.filter((a) => a.street === 'preflop' && a.type !== 'post');
  const raises = pre.filter((a) => a.type === 'raise' || a.type === 'bet');
  const myRaise = raises.find((a) => a.seat === seat);
  const raisesBeforeMe = myRaise ? raises.slice(0, raises.indexOf(myRaise)) : raises;
  const limps = pre.filter((a) => a.type === 'call' && raises.length === 0);
  const pos = positionName(s, seat) as Position;
  if (myRaise && raises.length >= 2 && raises[raises.length - 1].seat !== seat && raises.indexOf(myRaise) === 0) {
    return { type: 'vs3bet' as const, pos };
  }
  if (raisesBeforeMe.length === 0) {
    return limps.some((l) => l.seat !== seat) && !myRaise ? { type: 'limped' as const, pos } : { type: 'rfi' as const, pos };
  }
  if (raisesBeforeMe.length === 1) {
    const opener = positionName(s, raisesBeforeMe[0].seat) as Opener;
    return { type: 'vsRaise' as const, opener, pos };
  }
  return { type: 'vs3betCold' as const, pos };
}

/** Range estimat al unui adversar, din acțiunile lui preflop. */
export function estimateRange(s: HandState, seat: number): Set<string> {
  const pre = s.log.filter((a) => a.street === 'preflop' && a.seat === seat && a.type !== 'post');
  const raises = s.log.filter((a) => a.street === 'preflop' && (a.type === 'raise' || a.type === 'bet'));
  const myRaises = pre.filter((a) => a.type === 'raise');
  const pos = positionName(s, seat) as Position;
  if (myRaises.length >= 2) return pr(FOURBET_RANGE);
  if (myRaises.length === 1) {
    const idx = raises.findIndex((r) => r.seat === seat);
    if (idx === 0) return pr(pos === 'BB' ? 'TT+, AJs+, KQs, AQo+' : RFI_TEXT[pos as Opener] ?? ANY);
    return pr(THREEBET_RANGE);
  }
  if (pre.some((a) => a.type === 'call')) return pr(raises.length === 0 ? LIMP_RANGE : CALL_RANGE);
  return pr(ANY); // BB care a dat check
}

export interface Advice {
  street: string;
  position: string;
  equity: number | null;
  required: number; // pot odds necesare (0..1)
  outs: number;
  outsPct: number;
  toCall: number;
  pot: number;
  action: 'fold' | 'check' | 'call' | 'bet' | 'raise';
  sizeTo?: number;
  sizeLabel?: string;
  explanation: string;
  handName?: string;
}

const pct = (x: number) => Math.round(x * 100) + '%';

/** Sfatul antrenorului pentru locul care e la acțiune. */
export function advise(s: HandState, seat: number, iterations = 1500): Advice {
  const me = s.players[seat];
  const L = legalActions(s);
  const potNow = pot(s);
  const position = positionName(s, seat);
  const required = L.toCall > 0 ? potOddsRequired(potNow - L.toCall + 0, 0, L.toCall) : 0;
  // pot odds: suma de plătit / (pot total după call)
  const req = L.toCall > 0 ? L.toCall / (potNow + L.toCall) : 0;
  void required;
  const code = handCode(me.hole[0], me.hole[1]);
  const opps = s.players.filter((p) => p.seat !== seat && !p.folded && !p.sittingOut);

  if (s.street === 'preflop') {
    const sit = preflopSituation(s, seat);
    const pos = sit.pos;
    let rec: string;
    let why: string;
    if (sit.type === 'vs3betCold') {
      rec = pr('QQ+, AKs, AKo').has(code) ? '4bet' : pr('JJ, TT, AQs').has(code) ? 'call' : 'fold';
      why = 'Ai în față raise și 3-bet: joacă doar mâini premium (QQ+, AK).';
    } else {
      rec = recommendedPreflop(pos, code, sit as any);
      why = sit.type === 'rfi'
        ? (rec === 'raise' ? `${code} e în range-ul de deschidere din ${pos}. Deschide cu raise (nu limp).` : pos === 'BB' ? 'Toți au dat fold/limp: verifică (check) gratuit.' : `${code} nu e în range-ul RFI din ${pos}: fold.`)
        : sit.type === 'limped'
          ? (rec === 'raise' ? `Au intrat limperi: izolează cu raise (4bb + 1bb/limper) cu ${code}.` : 'Mână prea slabă pentru izolare; nu face over-limp cu mâini slabe.')
          : sit.type === 'vsRaise'
            ? `Raise din ${sit.opener}: ${rec === '3bet' ? 'mâna e suficient de puternică pentru 3-bet de valoare' : rec === 'call' ? 'mâna joacă bine postflop, e în range-ul de call' : 'în afara range-ului de continuare — fold'}.`
            : `Ai primit 3-bet: ${rec === '4bet' ? '4-bet de valoare' : rec === 'call' ? 'call (mână bună, dar nu de 4-bet)' : 'fold — la NL2 3-bet-urile sunt de obicei puternice'}.`;
    }
    let action: Advice['action'];
    let sizeTo: number | undefined; let sizeLabel: string | undefined;
    const limpers = s.log.filter((a) => a.street === 'preflop' && a.type === 'call').length;
    if (rec === 'raise' || rec === '3bet' || rec === '4bet') {
      action = 'raise';
      if (rec === 'raise') { sizeTo = s.bb * (position === 'SB' ? 3 : 2.5) + (sit.type === 'limped' ? s.bb * (1.5 + limpers) : 0); sizeLabel = sit.type === 'limped' ? 'izolare' : position === 'SB' ? '3bb' : '2,5bb'; }
      else if (rec === '3bet') { const ip = !['SB', 'BB'].includes(position); sizeTo = s.currentBet * (ip ? 3 : 4); sizeLabel = ip ? '3x în poziție' : '4x fără poziție'; }
      else { sizeTo = Math.round(s.currentBet * 2.3); sizeLabel = '~2,3x'; }
      sizeTo = Math.min(Math.max(sizeTo, L.minRaiseTo), L.maxRaiseTo);
    } else if (rec === 'call') action = 'call';
    else if (rec === 'check') action = 'check';
    else action = L.canCheck ? 'check' : 'fold';
    return { street: 'preflop', position, equity: null, required: req, outs: 0, outsPct: 0, toCall: L.toCall, pot: potNow, action, sizeTo, sizeLabel, explanation: why };
  }

  // ——— postflop ———
  const ranges = opps.map((o) => rangeCombos(estimateRange(s, o.seat), [...me.hole, ...s.board]));
  const eq = equityMonteCarlo(me.hole as [Card, Card], ranges, s.board, iterations).equity;
  const { outs } = s.street === 'river' ? { outs: 0 } : countOuts(me.hole as [Card, Card], s.board);
  const outsPct = s.street === 'river' ? 0 : ruleOf2And4(outs, s.street === 'flop' ? 2 : 1) / 100;
  const made = categoryOf(evaluate([...me.hole, ...s.board]));
  const handName = undefined;
  const wasAggressor = lastPreflopRaiser(s) === seat;
  const multi = opps.length > 1;
  let action: Advice['action'];
  let sizeTo: number | undefined; let sizeLabel: string | undefined;
  let why: string;

  if (L.toCall > 0) {
    const raiseThresh = multi ? 0.72 : 0.68;
    if (eq >= raiseThresh && L.canRaise) {
      action = 'raise';
      sizeTo = Math.min(L.maxRaiseTo, Math.max(L.minRaiseTo, Math.round(s.currentBet * 3)));
      sizeLabel = 'raise ~3x';
      why = `Equity ${pct(eq)} contra range-ului estimat — mult peste ${pct(req)} necesar. Raise pentru valoare: la NL2 jucătorii plătesc prea mult.`;
    } else if (eq >= req + 0.03) {
      action = 'call';
      why = `Ai nevoie de ${pct(req)} equity (pot odds) și ai ~${pct(eq)}. Call profitabil${outs ? `; ${outs} outs (~${pct(outsPct)} după regula 2/4)` : ''}.`;
    } else {
      action = 'fold';
      why = `Equity ~${pct(eq)} < ${pct(req)} necesar. La NL2 pariurile mari sunt rar bluff — fold disciplinat.`;
    }
  } else {
    const pfrCbet = wasAggressor && s.street === 'flop' && !multi;
    if (eq >= 0.62 || (made >= 2 && eq >= 0.55)) {
      action = 'bet';
      const f = s.street === 'river' ? 0.66 : 0.66;
      sizeTo = Math.max(s.bb, Math.round(potNow * f)); sizeLabel = '2/3 pot (valoare)';
      why = `Mână puternică (${pct(eq)} equity). Bet de valoare ~2/3 pot — adversarii de la NL2 plătesc cu mâini mai slabe.`;
    } else if (pfrCbet && eq >= 0.35) {
      action = 'bet';
      sizeTo = Math.max(s.bb, Math.round(potNow * 0.33)); sizeLabel = 'c-bet 1/3 pot';
      why = `Ai fost agresorul preflop, heads-up: c-bet mic (1/3 pot) cu equity decent (${pct(eq)}) / draw-uri.`;
    } else if (outs >= 8 && s.street !== 'river' && !multi) {
      action = 'bet';
      sizeTo = Math.max(s.bb, Math.round(potNow * 0.5)); sizeLabel = 'semi-bluff 1/2 pot';
      why = `Draw cu ${outs} outs: semi-bluff — poți câștiga acum sau lovi mâna.`;
    } else {
      action = 'check';
      why = multi ? `Pot multiway, equity ${pct(eq)}: check; nu blufa mai mulți jucători la NL2.` : `Equity ${pct(eq)}: check, controlezi pot-ul / renunți ieftin.`;
    }
    if (sizeTo !== undefined) sizeTo = Math.min(L.maxRaiseTo, Math.max(L.minRaiseTo, sizeTo));
  }
  return { street: s.street, position, equity: eq, required: req, outs, outsPct, toCall: L.toCall, pot: potNow, action, sizeTo, sizeLabel, explanation: why, handName };
}

export function lastPreflopRaiser(s: HandState): number {
  const r = s.log.filter((a: LoggedAction) => a.street === 'preflop' && (a.type === 'raise' || a.type === 'bet'));
  return r.length ? r[r.length - 1].seat : -1;
}

/** EV aproximativ al unei acțiuni (în cipuri), pentru review. */
export function approxEV(action: string, eq: number | null, potBefore: number, toCall: number, betTo = 0): number {
  if (eq == null) return 0;
  if (action === 'fold') return 0;
  if (action === 'call') return eq * (potBefore + toCall) - toCall;
  if (action === 'check') return eq * potBefore * 0.85; // realizare incompletă de equity
  // bet/raise: fold equity aproximativ 30%
  const risk = Math.max(betTo, toCall);
  const fe = 0.3;
  return fe * potBefore + (1 - fe) * (eq * (potBefore + 2 * risk) - risk);
}
