/**
 * RANGE-URI PREFLOP NL2 6-max (100bb) — editează liber acest fișier.
 * Notație: "22+" = toate perechile; "A2s+" = A2s..AKs; "77-JJ" = 77,88,99,TT,JJ; "s" = suited, "o" = offsuit.
 * Sunt range-uri simplificate, ușor mai strânse decât GTO, potrivite pentru jucători de micro-stakes
 * (adversari care plătesc prea mult și 3-betează rar).
 */
import { parseRange } from '../engine/range';

export type Position = 'UTG' | 'HJ' | 'CO' | 'BTN' | 'SB' | 'BB';
export const POSITIONS: Position[] = ['UTG', 'HJ', 'CO', 'BTN', 'SB', 'BB'];

export const POSITION_INFO: Record<Position, string> = {
  UTG: 'Under the Gun — primul care vorbește preflop. 5 jucători după tine: joacă strâns.',
  HJ: 'Hijack — a doua poziție. Încă 4 jucători după tine.',
  CO: 'Cutoff — înaintea butonului. Poți lărgi bine range-ul.',
  BTN: 'Butonul (dealer) — cea mai bună poziție: acționezi ultimul postflop.',
  SB: 'Small blind — ai pus deja 0,5bb, dar vei fi fără poziție toată mâna.',
  BB: 'Big blind — ai pus 1bb; închizi acțiunea preflop, primești preț bun la call.',
};

/** Raise First In: deschizi cu raise când toți dinainte au dat fold. */
export const RFI_TEXT: Record<Exclude<Position, 'BB'>, string> = {
  UTG: '22+, A2s+, KTs+, QTs+, JTs, T9s, 98s, AJo+, KQo',
  HJ: '22+, A2s+, K9s+, Q9s+, J9s+, T9s, 98s, 87s, ATo+, KJo+, QJo',
  CO: '22+, A2s+, K6s+, Q8s+, J8s+, T8s+, 97s+, 87s, 76s, 65s, A8o+, KTo+, QTo+, JTo',
  BTN: '22+, A2s+, K2s+, Q5s+, J7s+, T7s+, 96s+, 86s+, 75s+, 64s+, 54s, A2o+, K8o+, Q9o+, J9o+, T9o, 98o',
  SB: '22+, A2s+, K5s+, Q8s+, J8s+, T8s+, 97s+, 87s, 76s, 65s, A7o+, A5o, KTo+, QTo+, JTo',
};

export interface Response {
  threeBet: string;
  call: string;
}

/** Răspuns la un raise (cine a deschis = cheia a doua). Ce nu e aici = fold. */
const IP_VS_EARLY: Response = {
  threeBet: 'QQ+, AKs, AKo',
  call: '22-JJ, AJs-AQs, KJs+, QJs, JTs, T9s, AQo',
};
const IP_VS_LATE: Response = {
  threeBet: 'TT+, AQs+, AKo, A5s, A4s',
  call: '22-99, A9s-AJs, KTs+, QTs+, JTs, T9s, 98s, 87s, AJo-AQo, KQo',
};
const SB_VS_EARLY: Response = { threeBet: 'QQ+, AQs+, AKo', call: '' };
const SB_VS_LATE: Response = { threeBet: '99+, AJs+, KQs, AQo+, A5s, A4s, KJs, QJs', call: '' };
const BB_VS_EARLY: Response = {
  threeBet: 'QQ+, AKs, AKo',
  call: '22-JJ, A2s-AQs, K9s+, Q9s+, J9s+, T8s+, 97s+, 86s+, 76s, 65s, 54s, AJo-AQo, KJo+',
};
const BB_VS_LATE: Response = {
  threeBet: 'TT+, AJs+, KQs, AQo+, A5s, A4s',
  call: '22-99, A2s-ATs, K2s-KJs, Q6s+, J7s+, T7s+, 96s+, 85s+, 75s+, 64s+, 54s, A2o-AJo, K9o+, Q9o+, J9o+, T9o, 98o',
};

export type Opener = Exclude<Position, 'BB'>;

export const VS_RAISE_TEXT: Partial<Record<Position, Partial<Record<Opener, Response>>>> = {
  HJ: { UTG: IP_VS_EARLY },
  CO: { UTG: IP_VS_EARLY, HJ: IP_VS_EARLY },
  BTN: { UTG: IP_VS_EARLY, HJ: IP_VS_EARLY, CO: IP_VS_LATE },
  SB: { UTG: SB_VS_EARLY, HJ: SB_VS_EARLY, CO: SB_VS_LATE, BTN: SB_VS_LATE },
  BB: { UTG: BB_VS_EARLY, HJ: BB_VS_EARLY, CO: BB_VS_LATE, BTN: BB_VS_LATE, SB: BB_VS_LATE },
};

/** Ai deschis și ai primit 3-bet. */
export const VS_3BET_TEXT: Record<Opener, Response> = {
  UTG: { threeBet: 'KK+, AKs', call: 'TT-QQ, AKo, AQs, KQs' },
  HJ: { threeBet: 'KK+, AKs', call: 'TT-QQ, AKo, AQs, KQs' },
  CO: { threeBet: 'QQ+, AKs, AKo', call: '77-JJ, AJs-AQs, KQs, KJs, QJs, JTs, AQo' },
  BTN: { threeBet: 'QQ+, AKs, AKo', call: '66-JJ, ATs-AQs, KJs+, QJs, JTs, T9s, 98s, AQo' },
  SB: { threeBet: 'QQ+, AKs, AKo', call: '88-JJ, AQs, AJs, KQs' },
};

// ——— Forme parsate (folosite de aplicație) ———
export const RFI: Record<string, Set<string>> = Object.fromEntries(
  Object.entries(RFI_TEXT).map(([k, v]) => [k, parseRange(v)]),
);

export function vsRaise(hero: Position, opener: Opener): { threeBet: Set<string>; call: Set<string> } | null {
  const r = VS_RAISE_TEXT[hero]?.[opener];
  if (!r) return null;
  return { threeBet: parseRange(r.threeBet), call: parseRange(r.call) };
}

export function vs3Bet(opener: Opener) {
  const r = VS_3BET_TEXT[opener];
  return { fourBet: parseRange(r.threeBet), call: parseRange(r.call) };
}

export type PreflopAction = 'raise' | 'call' | 'fold' | '3bet' | '4bet' | 'check';

/** Acțiunea recomandată preflop pentru o situație. */
export function recommendedPreflop(
  hero: Position,
  code: string,
  situation: { type: 'rfi' } | { type: 'vsRaise'; opener: Opener } | { type: 'vs3bet' } | { type: 'limped' },
): PreflopAction {
  if (situation.type === 'rfi') {
    if (hero === 'BB') return 'check';
    return RFI[hero].has(code) ? 'raise' : 'fold';
  }
  if (situation.type === 'limped') {
    // izolare: folosește range-ul de deschidere de pe poziție, puțin mai strâns
    const pos = hero === 'BB' ? 'CO' : hero;
    return RFI[pos === 'SB' ? 'CO' : pos].has(code) ? 'raise' : hero === 'BB' ? 'check' : 'fold';
  }
  if (situation.type === 'vsRaise') {
    const r = vsRaise(hero, situation.opener);
    if (!r) return 'fold';
    if (r.threeBet.has(code)) return '3bet';
    if (r.call.has(code)) return 'call';
    return 'fold';
  }
  const opener = (hero === 'BB' ? 'SB' : hero) as Opener;
  const r = vs3Bet(opener);
  if (r.fourBet.has(code)) return '4bet';
  if (r.call.has(code)) return 'call';
  return 'fold';
}
