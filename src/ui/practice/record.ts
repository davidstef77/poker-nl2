import { HandState, positionName } from '../../engine/game';
import { Decision, HandRecord } from '../../store';
import { lastPreflopRaiser } from '../../bots/analysis';

/** Transformă o mână terminată într-o înregistrare de istoric + indicatori pentru statistici. */
export function buildRecord(s: HandState, hero: number, styles: string[], decisions: Decision[]): HandRecord {
  const pre = s.log.filter((a) => a.street === 'preflop' && a.type !== 'post');
  const heroPre = pre.filter((a) => a.seat === hero);
  const firstHero = pre.findIndex((a) => a.seat === hero);
  const raisesBefore = firstHero < 0 ? [] : pre.slice(0, firstHero).filter((a) => a.type === 'raise');
  const vpip = heroPre.some((a) => a.type === 'call' || a.type === 'raise');
  const pfr = heroPre.some((a) => a.type === 'raise');
  const threeBetOpp = raisesBefore.length === 1;
  const threeBet = threeBetOpp && heroPre[0]?.type === 'raise';
  const pos = positionName(s, hero);
  const limped = raisesBefore.length === 0 && heroPre[0]?.type === 'call' && pos !== 'BB';
  const heroFoldedPre = heroPre.some((a) => a.type === 'fold');
  const sawFlop = !heroFoldedPre && s.log.some((a) => a.street === 'flop') || (!heroFoldedPre && s.board.length >= 3 && s.showdownSeats.includes(hero));
  // c-bet înfruntat
  const pfrSeat = lastPreflopRaiser(s);
  const flop = s.log.filter((a) => a.street === 'flop');
  const firstBet = flop.find((a) => a.type === 'bet');
  const facedCbet = !!firstBet && pfrSeat !== hero && pfrSeat >= 0 && firstBet.seat === pfrSeat
    && flop.slice(flop.indexOf(firstBet) + 1).some((a) => a.seat === hero);
  const heroAfter = firstBet ? flop.slice(flop.indexOf(firstBet) + 1).find((a) => a.seat === hero) : undefined;
  const foldedToCbet = facedCbet && heroAfter?.type === 'fold';

  return {
    id: s.handId,
    date: Date.now(),
    heroSeat: hero,
    button: s.button,
    position: pos,
    names: s.players.map((p) => p.name),
    styles,
    holes: s.players.map((p) => p.hole.slice()),
    board: s.board.slice(),
    log: s.log.map((a) => ({ ...a })),
    results: s.results,
    startStacks: s.startStacks,
    endStacks: s.players.map((p) => p.stack),
    showdownSeats: s.showdownSeats,
    net: s.players[hero].stack - s.startStacks[hero],
    decisions,
    marked: false,
    vpip, pfr, sawFlop, wentToShowdown: s.showdownSeats.includes(hero),
    facedCbet, foldedToCbet, threeBetOpp, threeBet, limped,
  };
}
