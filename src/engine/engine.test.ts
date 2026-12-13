import { describe as d, it, expect } from 'vitest';
import { parseCards, handCode, combosOf, seededRng, ALL_HAND_CODES, Card, fullDeck } from './cards';
import { evaluate, categoryOf, describe } from './evaluator';
import { potOddsRequired, ruleOf2And4, exactOutsProbability, bluffBreakEven } from './odds';
import { equityMonteCarlo, countOuts } from './equity';
import { parseRange, rangePercent, rangeCombos } from './range';
import { startHand, applyAction, buildPots, pot, positionName } from './game';
import { RFI } from '../data/ranges';

const ev = (s: string) => evaluate(parseCards(s));

d('evaluator', () => {
  it('recunoaște toate categoriile', () => {
    expect(categoryOf(ev('AsKdQh9c7d2s3h'))).toBe(0);
    expect(categoryOf(ev('AsAdQh9c7d2s3h'))).toBe(1);
    expect(categoryOf(ev('AsAdQhQc7d2s3h'))).toBe(2);
    expect(categoryOf(ev('AsAdAhQc7d2s3h'))).toBe(3);
    expect(categoryOf(ev('5s4d3h2cAd9sKh'))).toBe(4); // roata
    expect(categoryOf(ev('As9s7s4s2sKdQd'))).toBe(5);
    expect(categoryOf(ev('AsAdAhQcQd2s3h'))).toBe(6);
    expect(categoryOf(ev('AsAdAhAcQd2s3h'))).toBe(7);
    expect(categoryOf(ev('9s8s7s6s5sAdAh'))).toBe(8);
  });
  it('ordonează corect mâinile', () => {
    expect(ev('AsAd KcQh 9d5c2s'.replace(/ /g, ''))).toBeGreaterThan(ev('KsKdAcQh9d5c2s'));
    expect(ev('AhKh2c3d4s9s8s')).toBeLessThan(ev('2h2c3d4s9sKsAd'));
    // kicker
    expect(ev('AsKdAh7c5d3s2h')).toBeGreaterThan(ev('AsQdAh7c5d3s2h'));
    // chintă mai mare bate roata
    expect(ev('6s5d4h3c2dKsKh')).toBeGreaterThan(ev('5s4d3h2cAdKsKh'));
    // culoare bate chintă
    expect(ev('2s5s7s9sJsKdQh')).toBeGreaterThan(ev('TsJdQhKcAd2s3h'));
    // full house: trips mai mari câștigă
    expect(ev('3s3d3hAcAd')).toBeLessThan(ev('4s4d4h2c2d'));
    // două trips → full
    expect(categoryOf(ev('9s9d9h5c5d5sKh'))).toBe(6);
    // trei perechi → cea mai bună două perechi + kicker
    expect(ev('AsAdKhKc2d2sQh')).toBe(ev('AsAdKhKcQh3d4c'.slice(0, 10) + 'Qh2d'));
  });
  it('egalitate când board-ul joacă', () => {
    const board = 'AsKsQsJsTs';
    expect(evaluate(parseCards(board + '2c3d'))).toBe(evaluate(parseCards(board + '4h5h')));
  });
  it('descrie în română', () => {
    expect(describe(ev('AsAdQh9c7d2s3h'))).toBe('Pereche de ași');
    expect(describe(ev('AsKsQsJsTs2c3d'))).toBe('Chintă roială');
  });
  it('enumerare completă pe 5 cărți dă frecvențele corecte (eșantion)', () => {
    // 2.598.960 combinații ar dura prea mult — verificăm număr de chinte de culoare pe o culoare: 10 (incl. roială)
    let sf = 0;
    const spades = fullDeck().filter((c) => (c & 3) === 3);
    const n = spades.length;
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) for (let c = b + 1; c < n; c++)
      for (let e = c + 1; e < n; e++) for (let f = e + 1; f < n; f++)
        if (categoryOf(evaluate([spades[a], spades[b], spades[c], spades[e], spades[f]])) === 8) sf++;
    expect(sf).toBe(10);
  });
});

d('cards & range', () => {
  it('coduri de mână', () => {
    expect(handCode(...(parseCards('AsKs') as [Card, Card]))).toBe('AKs');
    expect(handCode(...(parseCards('2dAh') as [Card, Card]))).toBe('A2o');
    expect(combosOf('AA').length).toBe(6);
    expect(combosOf('AKs').length).toBe(4);
    expect(combosOf('AKo').length).toBe(12);
    expect(ALL_HAND_CODES.length).toBe(169);
  });
  it('parsează notația de range', () => {
    expect([...parseRange('22+')].length).toBe(13);
    expect([...parseRange('A2s+')].length).toBe(12);
    expect(parseRange('77-JJ').has('TT')).toBe(true);
    expect(parseRange('AJo-AQo').has('AKo')).toBe(false);
    expect(Math.round(rangePercent(parseRange('22+, A2s+, K2s+, Q2s+, J2s+, T2s+, 92s+, 82s+, 72s+, 62s+, 52s+, 42s+, 32s, A2o+, K2o+, Q2o+, J2o+, T2o+, 92o+, 82o+, 72o+, 62o+, 52o+, 42o+, 32o')))).toBe(100);
  });
  it('range-urile RFI au mărimi rezonabile și cresc spre buton', () => {
    const u = rangePercent(RFI.UTG), b = rangePercent(RFI.BTN);
    expect(u).toBeGreaterThan(12); expect(u).toBeLessThan(20);
    expect(b).toBeGreaterThan(38); expect(b).toBeLessThan(55);
    expect(rangePercent(RFI.HJ)).toBeGreaterThan(u);
    expect(rangePercent(RFI.CO)).toBeGreaterThan(rangePercent(RFI.HJ));
  });
});

d('pot odds & outs', () => {
  it('pot odds', () => {
    expect(potOddsRequired(100, 50)).toBeCloseTo(0.25);
    expect(potOddsRequired(100, 100)).toBeCloseTo(1 / 3);
    expect(potOddsRequired(10, 5)).toBeCloseTo(0.25);
    expect(bluffBreakEven(100, 50)).toBeCloseTo(1 / 3);
  });
  it('regula 2 și 4', () => {
    expect(ruleOf2And4(9, 1)).toBe(18);
    expect(ruleOf2And4(8, 2)).toBe(32);
    expect(ruleOf2And4(9, 2)).toBe(35);
    expect(exactOutsProbability(9, 47, 2)).toBeCloseTo(0.35, 2);
    expect(exactOutsProbability(9, 46, 1)).toBeCloseTo(0.1957, 3);
  });
  it('numără outs pentru flush draw', () => {
    const hero = parseCards('AhKh') as [Card, Card];
    const board = parseCards('2h7h9c');
    const { outs } = countOuts(hero, board);
    // 9 cupe; nicio carte nu face doar pereche (A,K = pereche, nu sunt outs în definiția noastră)
    expect(outs).toBe(9);
  });
});

d('equity Monte Carlo', () => {
  const rng = seededRng(42);
  it('AA vs KK preflop ≈ 82%', () => {
    const r = equityMonteCarlo(parseCards('AsAh') as [Card, Card], [[parseCards('KsKh') as [Card, Card]]], [], 20000, rng);
    expect(r.equity).toBeGreaterThan(0.80);
    expect(r.equity).toBeLessThan(0.84);
  });
  it('AKs vs 22 ≈ 50%', () => {
    const r = equityMonteCarlo(parseCards('AsKs') as [Card, Card], [[parseCards('2c2d') as [Card, Card]]], [], 20000, rng);
    expect(r.equity).toBeGreaterThan(0.47);
    expect(r.equity).toBeLessThan(0.53);
  });
  it('mână vs range: AA vs orice ≈ 85%', () => {
    const any = rangeCombos(parseRange('22+, A2s+, K2s+, Q2s+, J2s+, T2s+, 92s+, 82s+, 72s+, 62s+, 52s+, 42s+, 32s, A2o+, K2o+, Q2o+, J2o+, T2o+, 92o+, 82o+, 72o+, 62o+, 52o+, 42o+, 32o'));
    const r = equityMonteCarlo(parseCards('AsAh') as [Card, Card], [any], [], 20000, rng);
    expect(r.equity).toBeGreaterThan(0.83);
    expect(r.equity).toBeLessThan(0.87);
  });
  it('pe river rezultatul e determinist', () => {
    const r = equityMonteCarlo(parseCards('AsAh') as [Card, Card], [[parseCards('KsKh') as [Card, Card]]], parseCards('2c7d9hJc3s'), 100, rng);
    expect(r.equity).toBe(1);
  });
});

d('motor de mână', () => {
  const six = (stacks = [200, 200, 200, 200, 200, 200]) => stacks.map((s, i) => ({ name: 'P' + i, isHero: i === 0, stack: s }));

  it('blinds și primul la acțiune', () => {
    const s = startHand(six(), 0, { sb: 1, bb: 2, handId: 1, rng: seededRng(1) });
    expect(s.sbSeat).toBe(1); expect(s.bbSeat).toBe(2); expect(s.toAct).toBe(3);
    expect(pot(s)).toBe(3);
    expect(positionName(s, 3)).toBe('UTG');
    expect(positionName(s, 0)).toBe('BTN');
    expect(positionName(s, 5)).toBe('CO');
  });

  it('toți fold → BB câștigă blinds', () => {
    const s = startHand(six(), 0, { sb: 1, bb: 2, handId: 1, rng: seededRng(1) });
    for (let i = 0; i < 5; i++) applyAction(s, { type: 'fold' });
    expect(s.finished).toBe(true);
    expect(s.players[2].stack).toBe(201);
    expect(s.players[1].stack).toBe(199);
    expect(s.players.reduce((a, p) => a + p.stack, 0)).toBe(1200);
  });

  it('BB are opțiunea după limp-uri', () => {
    const s = startHand(six(), 0, { sb: 1, bb: 2, handId: 1, rng: seededRng(1) });
    applyAction(s, { type: 'call' }); // UTG
    applyAction(s, { type: 'fold' });
    applyAction(s, { type: 'fold' });
    applyAction(s, { type: 'fold' }); // BTN
    applyAction(s, { type: 'call' }); // SB
    expect(s.toAct).toBe(2);
    expect(s.street).toBe('preflop');
    applyAction(s, { type: 'check' });
    expect(s.street).toBe('flop');
    expect(s.board.length).toBe(3);
    expect(s.toAct).toBe(1); // SB primul postflop
  });

  it('raise redeschide acțiunea, min-raise corect', () => {
    const s = startHand(six(), 0, { sb: 1, bb: 2, handId: 1, rng: seededRng(1) });
    applyAction(s, { type: 'raise', to: 6 }); // UTG
    applyAction(s, { type: 'raise', to: 10 }); // HJ min-raise = 6+4
    expect(s.currentBet).toBe(10);
    applyAction(s, { type: 'raise', to: 11 }); // CO încearcă sub minim → ajustat la 14
    expect(s.currentBet).toBe(14);
  });

  it('side pot cu trei all-in-uri diferite', () => {
    const players = [
      { name: 'A', isHero: true, stack: 50 },
      { name: 'B', isHero: false, stack: 100 },
      { name: 'C', isHero: false, stack: 200 },
    ];
    // deck controlat: A are AA, B are KK, C are QQ, board fără ajutor
    const s = startHand(players, 0, { sb: 1, bb: 2, handId: 1, deck: riggedDeck(['AsAh', 'KsKh', 'QsQh'], '2c7d9hJc3d', 0, 3) });
    // HU+1: buton=0, sb=1, bb=2; primul preflop = 0
    applyAction(s, { type: 'raise', to: 50 }); // A all-in
    applyAction(s, { type: 'raise', to: 100 }); // B all-in
    applyAction(s, { type: 'raise', to: 200 }); // C all-in (surplus returnat)
    expect(s.finished).toBe(true);
    const pots = s.results;
    expect(pots[0].amount).toBe(150); expect(pots[0].winners).toEqual([0]);
    expect(pots[1].amount).toBe(100); expect(pots[1].winners).toEqual([1]);
    expect(s.players[0].stack).toBe(150);
    expect(s.players[1].stack).toBe(100);
    expect(s.players[2].stack).toBe(100); // a primit înapoi 100 ne-egalați
    expect(s.players.reduce((a, p) => a + p.stack, 0)).toBe(350);
  });

  it('split pot', () => {
    const players = [
      { name: 'A', isHero: true, stack: 100 },
      { name: 'B', isHero: false, stack: 100 },
    ];
    const s = startHand(players, 0, { sb: 1, bb: 2, handId: 1, deck: riggedDeck(['2c3d', '2d3c'], 'AsKsQsJsTs', 0, 2) });
    applyAction(s, { type: 'call' });
    applyAction(s, { type: 'check' });
    for (let i = 0; i < 6; i++) if (!s.finished) applyAction(s, { type: 'check' });
    expect(s.finished).toBe(true);
    expect(s.players[0].stack).toBe(100);
    expect(s.players[1].stack).toBe(100);
  });

  it('buildPots ignoră jucătorii care au foldat ca eligibili', () => {
    const pots = buildPots([
      { seat: 0, totalCommitted: 10, folded: true } as any,
      { seat: 1, totalCommitted: 20, folded: false } as any,
      { seat: 2, totalCommitted: 20, folded: false } as any,
    ]);
    expect(pots.reduce((a, p) => a + p.amount, 0)).toBe(50);
    expect(pots.every((p) => !p.eligible.includes(0))).toBe(true);
  });

  it('conservarea cipurilor în 300 de mâini aleatoare', () => {
    const rng = seededRng(7);
    let stacks = [200, 200, 200, 200, 200, 200];
    for (let h = 0; h < 300; h++) {
      const s = startHand(six(stacks.map((x) => (x <= 0 ? 200 : x))), h % 6, { sb: 1, bb: 2, handId: h, rng });
      const total0 = s.players.reduce((a, p) => a + p.stack + p.totalCommitted, 0);
      let guard = 0;
      while (!s.finished && guard++ < 200) {
        const r = rng();
        if (r < 0.25) applyAction(s, { type: 'fold' });
        else if (r < 0.7) applyAction(s, { type: 'call' });
        else applyAction(s, { type: 'raise', to: s.currentBet * 2 + Math.floor(rng() * 40) });
      }
      expect(s.finished).toBe(true);
      expect(s.players.reduce((a, p) => a + p.stack, 0)).toBe(total0);
      stacks = s.players.map((p) => p.stack);
    }
  });
});

/** Construiește un pachet astfel încât jucătorul de pe locul i primește mâna i, iar board-ul e cel dat. */
function riggedDeck(holes: string[], board: string, button: number, n: number): Card[] {
  const hs = holes.map((h) => parseCards(h));
  const b = parseCards(board);
  const used = new Set([...hs.flat(), ...b]);
  const rest = fullDeck().filter((c) => !used.has(c));
  const sb = n === 2 ? button : (button + 1) % n;
  // ordinea de împărțire: de la SB, două runde; deck.pop() ia de la final
  const dealOrder: Card[] = [];
  for (let r = 0; r < 2; r++) for (let k = 0; k < n; k++) dealOrder.push(hs[(sb + k) % n][r]);
  const after: Card[] = [rest[0], b[0], b[1], b[2], rest[1], b[3], rest[2], b[4]];
  const seq = [...dealOrder, ...after];
  const remaining = rest.slice(3);
  return [...remaining, ...seq.reverse()];
}
