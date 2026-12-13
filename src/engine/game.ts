import { Card, fullDeck, shuffle, Rng } from './cards';
import { evaluate, describe } from './evaluator';

export type Street = 'preflop' | 'flop' | 'turn' | 'river' | 'showdown';
export type ActionType = 'fold' | 'check' | 'call' | 'bet' | 'raise' | 'post';

export interface Player {
  seat: number;
  name: string;
  isHero: boolean;
  stack: number;
  hole: Card[];
  folded: boolean;
  allIn: boolean;
  committed: number; // pe strada curentă
  totalCommitted: number; // în toată mâna
  sittingOut?: boolean;
}

export interface LoggedAction {
  seat: number;
  street: Street;
  type: ActionType;
  amount: number; // pentru bet/raise: suma totală pe stradă ("raise to"); pt call: suma adăugată
  potBefore: number;
  toCallBefore: number;
}

export interface PotResult {
  amount: number;
  winners: number[];
  eligible: number[];
  handName?: string;
}

export interface HandState {
  handId: number;
  players: Player[];
  button: number;
  sbSeat: number;
  bbSeat: number;
  sb: number;
  bb: number;
  deck: Card[];
  board: Card[];
  street: Street;
  currentBet: number;
  lastRaiseSize: number;
  toAct: number; // -1 dacă nimeni
  needsAction: Set<number>;
  log: LoggedAction[];
  finished: boolean;
  results: PotResult[];
  showdownSeats: number[];
  startStacks: number[];
}

export interface Legal {
  canCheck: boolean;
  toCall: number; // cât trebuie adăugat
  canRaise: boolean;
  minRaiseTo: number; // sumă totală pe stradă
  maxRaiseTo: number;
  isBet: boolean; // true dacă nu există pariu pe stradă (bet, nu raise)
}

export const pot = (s: HandState) => s.players.reduce((a, p) => a + p.totalCommitted, 0);

function nextSeat(s: HandState, from: number, pred: (p: Player) => boolean): number {
  const n = s.players.length;
  for (let i = 1; i <= n; i++) {
    const idx = (from + i) % n;
    if (pred(s.players[idx])) return idx;
  }
  return -1;
}

const inHand = (p: Player) => !p.folded && !p.sittingOut;
const canAct = (p: Player) => inHand(p) && !p.allIn;

/** Pornește o mână nouă. `button` = locul dealerului. */
export function startHand(
  players: { name: string; isHero: boolean; stack: number }[],
  button: number,
  opts: { sb: number; bb: number; handId: number; rng?: Rng; deck?: Card[] },
): HandState {
  const ps: Player[] = players.map((p, i) => ({
    seat: i, name: p.name, isHero: p.isHero, stack: p.stack, hole: [], folded: false, allIn: false,
    committed: 0, totalCommitted: 0, sittingOut: p.stack <= 0,
  }));
  const s: HandState = {
    handId: opts.handId, players: ps, button, sbSeat: -1, bbSeat: -1, sb: opts.sb, bb: opts.bb,
    deck: opts.deck ? opts.deck.slice() : shuffle(fullDeck(), opts.rng), board: [], street: 'preflop',
    currentBet: 0, lastRaiseSize: opts.bb, toAct: -1, needsAction: new Set(), log: [], finished: false,
    results: [], showdownSeats: [], startStacks: ps.map((p) => p.stack),
  };
  const active = ps.filter((p) => !p.sittingOut).length;
  if (active < 2) throw new Error('Prea puțini jucători');
  // heads-up: butonul e small blind
  if (active === 2) {
    s.sbSeat = ps[button].sittingOut ? nextSeat(s, button, (p) => !p.sittingOut) : button;
  } else {
    s.sbSeat = nextSeat(s, button, (p) => !p.sittingOut);
  }
  s.bbSeat = nextSeat(s, s.sbSeat, (p) => !p.sittingOut);
  // împărțire: câte o carte pe rând, începând de la SB
  for (let r = 0; r < 2; r++) {
    let seat = s.sbSeat;
    for (let k = 0; k < active; k++) {
      ps[seat].hole.push(s.deck.pop()!);
      seat = nextSeat(s, seat, (p) => !p.sittingOut);
    }
  }
  post(s, s.sbSeat, opts.sb);
  post(s, s.bbSeat, opts.bb);
  s.currentBet = opts.bb;
  s.lastRaiseSize = opts.bb;
  for (const p of ps) if (canAct(p)) s.needsAction.add(p.seat);
  s.toAct = nextSeat(s, s.bbSeat, canAct);
  if (s.needsAction.size === 0 || everyoneAllInOrDone(s)) maybeAdvance(s);
  return s;
}

function post(s: HandState, seat: number, amt: number) {
  const p = s.players[seat];
  const a = Math.min(amt, p.stack);
  s.log.push({ seat, street: 'preflop', type: 'post', amount: a, potBefore: pot(s), toCallBefore: 0 });
  p.stack -= a; p.committed += a; p.totalCommitted += a;
  if (p.stack === 0) p.allIn = true;
}

export function legalActions(s: HandState): Legal {
  const p = s.players[s.toAct];
  const toCall = Math.min(s.currentBet - p.committed, p.stack);
  const maxRaiseTo = p.committed + p.stack;
  const minRaiseTo = Math.min(s.currentBet + Math.max(s.lastRaiseSize, s.bb), maxRaiseTo);
  const othersCanAct = s.players.some((o) => o.seat !== p.seat && canAct(o));
  return {
    canCheck: toCall <= 0,
    toCall: Math.max(0, toCall),
    canRaise: maxRaiseTo > s.currentBet && othersCanAct,
    minRaiseTo,
    maxRaiseTo,
    isBet: s.currentBet === 0,
  };
}

export interface Action { type: 'fold' | 'check' | 'call' | 'raise'; to?: number }

/** Aplică acțiunea jucătorului `s.toAct`. Mută starea. */
export function applyAction(s: HandState, a: Action): void {
  if (s.finished || s.toAct < 0) throw new Error('Nu e rândul nimănui');
  const p = s.players[s.toAct];
  const L = legalActions(s);
  const base = { seat: p.seat, street: s.street, potBefore: pot(s), toCallBefore: L.toCall };
  let type = a.type;
  if (type === 'check' && !L.canCheck) type = 'call';
  if (type === 'call' && L.toCall === 0) type = 'check';
  if (type === 'raise' && !L.canRaise) type = L.toCall > 0 ? 'call' : 'check';

  switch (type) {
    case 'fold':
      p.folded = true;
      s.log.push({ ...base, type: 'fold', amount: 0 });
      break;
    case 'check':
      s.log.push({ ...base, type: 'check', amount: 0 });
      break;
    case 'call': {
      const amt = L.toCall;
      p.stack -= amt; p.committed += amt; p.totalCommitted += amt;
      if (p.stack === 0) p.allIn = true;
      s.log.push({ ...base, type: 'call', amount: amt });
      break;
    }
    case 'raise': {
      let to = Math.round(a.to ?? L.minRaiseTo);
      to = Math.max(L.minRaiseTo, Math.min(L.maxRaiseTo, to));
      const add = to - p.committed;
      const raiseSize = to - s.currentBet;
      p.stack -= add; p.committed = to; p.totalCommitted += add;
      if (p.stack === 0) p.allIn = true;
      const fullRaise = raiseSize >= s.lastRaiseSize;
      s.log.push({ ...base, type: L.isBet ? 'bet' : 'raise', amount: to });
      if (fullRaise) {
        s.lastRaiseSize = raiseSize;
        s.needsAction = new Set(s.players.filter((o) => canAct(o) && o.seat !== p.seat).map((o) => o.seat));
      } else {
        // all-in incomplet: doar cine nu a egalat trebuie să răspundă
        for (const o of s.players) if (canAct(o) && o.seat !== p.seat && o.committed < to) s.needsAction.add(o.seat);
      }
      s.currentBet = Math.max(s.currentBet, to);
      break;
    }
  }
  s.needsAction.delete(p.seat);
  maybeAdvance(s);
}

function everyoneAllInOrDone(s: HandState) {
  const able = s.players.filter(canAct);
  return able.length === 0 || (able.length === 1 && able[0].committed >= s.currentBet);
}

function maybeAdvance(s: HandState) {
  const live = s.players.filter(inHand);
  if (live.length === 1) {
    awardUncontested(s, live[0]);
    return;
  }
  // mai e cineva de acționat pe stradă?
  const pending = [...s.needsAction].filter((seat) => canAct(s.players[seat]));
  if (pending.length > 0 && !(everyoneAllInOrDone(s) && pending.every((seat) => s.players[seat].committed >= s.currentBet))) {
    s.toAct = nextSeat(s, s.toAct, (p) => canAct(p) && s.needsAction.has(p.seat));
    return;
  }
  // stradă încheiată
  returnUncalled(s);
  if (s.street === 'river') return showdown(s);
  nextStreet(s);
  if (everyoneAllInOrDone(s)) {
    // rulează board-ul până la capăt
    while ((s.street as Street) !== 'river') nextStreet(s);
    returnUncalled(s);
    return showdown(s);
  }
}

function returnUncalled(s: HandState) {
  // pariul ne-egalat se întoarce
  const sorted = s.players.filter((p) => p.committed > 0).sort((a, b) => b.committed - a.committed);
  if (sorted.length === 0) return;
  const top = sorted[0];
  const second = s.players.filter((p) => p.seat !== top.seat).reduce((m, p) => Math.max(m, p.committed), 0);
  if (top.committed > second) {
    const back = top.committed - second;
    top.committed -= back; top.totalCommitted -= back; top.stack += back;
    if (top.stack > 0) top.allIn = false;
  }
}

function nextStreet(s: HandState) {
  for (const p of s.players) p.committed = 0;
  s.currentBet = 0;
  s.lastRaiseSize = s.bb;
  s.deck.pop(); // burn
  if (s.street === 'preflop') { s.board.push(s.deck.pop()!, s.deck.pop()!, s.deck.pop()!); s.street = 'flop'; }
  else if (s.street === 'flop') { s.board.push(s.deck.pop()!); s.street = 'turn'; }
  else if (s.street === 'turn') { s.board.push(s.deck.pop()!); s.street = 'river'; }
  s.needsAction = new Set(s.players.filter(canAct).map((p) => p.seat));
  // postflop: primul activ după buton
  s.toAct = nextSeat(s, s.button, canAct);
}

function awardUncontested(s: HandState, w: Player) {
  returnUncalled(s);
  const amount = pot(s);
  w.stack += amount;
  s.results = [{ amount, winners: [w.seat], eligible: [w.seat] }];
  finish(s);
}

/** Calculează pot-urile (principal + side pots) din contribuții. */
export function buildPots(players: Player[]): { amount: number; eligible: number[] }[] {
  const levels = [...new Set(players.filter((p) => p.totalCommitted > 0 && inHand(p)).map((p) => p.totalCommitted))].sort((a, b) => a - b);
  const pots: { amount: number; eligible: number[] }[] = [];
  let prev = 0;
  for (const lvl of levels) {
    let amount = 0;
    for (const p of players) amount += Math.max(0, Math.min(p.totalCommitted, lvl) - prev);
    const eligible = players.filter((p) => inHand(p) && p.totalCommitted >= lvl).map((p) => p.seat);
    if (amount > 0) pots.push({ amount, eligible });
    prev = lvl;
  }
  // contribuții ale celor care au foldat peste ultimul nivel (rar) — adaugă la ultimul pot
  const rest = players.reduce((a, p) => a + Math.max(0, p.totalCommitted - prev), 0);
  if (rest > 0 && pots.length) pots[pots.length - 1].amount += rest;
  return pots;
}

function showdown(s: HandState) {
  s.street = 'showdown';
  s.toAct = -1;
  const scores = new Map<number, number>();
  for (const p of s.players) if (inHand(p)) scores.set(p.seat, evaluate([...p.hole, ...s.board]));
  s.showdownSeats = [...scores.keys()];
  const pots = buildPots(s.players);
  s.results = pots.map((pt) => {
    let best = -1;
    for (const seat of pt.eligible) best = Math.max(best, scores.get(seat)!);
    const winners = pt.eligible.filter((seat) => scores.get(seat) === best);
    const share = Math.floor(pt.amount / winners.length);
    let rem = pt.amount - share * winners.length;
    // restul (cipuri impare) merge primului câștigător după buton
    const ordered = [...winners].sort((a, b) => ((a - s.button + 6) % 6) - ((b - s.button + 6) % 6));
    for (const w of ordered) { s.players[w].stack += share + (rem > 0 ? 1 : 0); if (rem > 0) rem--; }
    return { amount: pt.amount, winners, eligible: pt.eligible, handName: describe(best) };
  });
  finish(s);
}

function finish(s: HandState) {
  s.finished = true;
  s.toAct = -1;
}

/** Numele pozițiilor relativ la buton pentru o masă de 6. */
export function positionName(s: { button: number; players: { sittingOut?: boolean }[] }, seat: number): string {
  const n = s.players.length;
  const order = ['BTN', 'SB', 'BB', 'UTG', 'HJ', 'CO'];
  const active: number[] = [];
  for (let i = 0; i < n; i++) {
    const idx = (s.button + i) % n;
    if (!s.players[idx].sittingOut) active.push(idx);
  }
  const k = active.indexOf(seat);
  if (k < 0) return '';
  if (active.length === 6) return order[k];
  // mese incomplete: BTN, SB, BB, apoi ultimele poziții (CO, HJ...)
  if (k <= 2) return order[k];
  const late = ['CO', 'HJ', 'UTG'];
  return late[active.length - 1 - k] ?? 'UTG';
}
