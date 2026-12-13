import { HandState, pot, positionName, LoggedAction } from '../../engine/game';
import { PlayingCard } from '../common';
import { fmtBB } from '../common';

// coordonate (%) pentru 6 locuri; locul 0 = erou, jos
const SEATS = [
  [50, 90], [9, 70], [12, 24], [50, 7], [88, 24], [91, 70],
];
const BET_OFFSET = [
  [-100, -30], [62, -10], [62, 30], [0, 62], [-62, 30], [-62, -10],
];

const ACT_RO: Record<string, string> = { fold: 'Fold', check: 'Check', call: 'Call', bet: 'Bet', raise: 'Raise', post: 'Blind' };

export function actionLabel(a: LoggedAction, bb = 2) {
  if (a.type === 'bet' || a.type === 'raise') return `${ACT_RO[a.type]} ${fmtBB(a.amount, bb)}`;
  if (a.type === 'call' || a.type === 'post') return `${ACT_RO[a.type]} ${fmtBB(a.amount, bb)}`;
  return ACT_RO[a.type];
}

export function TableView({ s, hero, reveal, styles, showStyles }: { s: HandState; hero: number; reveal: boolean; styles: string[]; showStyles: boolean }) {
  const winners = new Set(s.finished ? s.results.flatMap((r) => r.winners) : []);
  const lastBySeat = new Map<number, LoggedAction>();
  for (const a of s.log) if (a.street === s.street || s.finished) lastBySeat.set(a.seat, a);
  const committedPot = pot(s) - s.players.reduce((a, p) => a + (s.finished ? 0 : p.committed), 0);
  return (
    <div className="felt-wrap">
      <div className="felt" />
      <div className="board">
        <div className="potlbl">Pot: {fmtBB(pot(s), s.bb)}{!s.finished && committedPot !== pot(s) ? ` (în mijloc ${fmtBB(committedPot, s.bb)})` : ""}</div>
        <div className="cards">
          {[0, 1, 2, 3, 4].map((i) => (s.board[i] !== undefined ? <PlayingCard key={i} card={s.board[i]} /> : <span key={i} className="pc empty" />))}
        </div>
        {s.finished && (
          <div className="small" style={{ marginTop: 6, color: '#fff', textShadow: '0 1px 2px #000' }}>
            {s.results.map((r, i) => (
              <div key={i}>{r.winners.map((w) => s.players[w].name).join(' + ')} câștigă {fmtBB(r.amount, s.bb)}{r.handName ? ` — ${r.handName}` : ''}</div>
            ))}
          </div>
        )}
      </div>
      {s.players.map((p, i) => {
        const [x, y] = SEATS[i];
        const showCards = p.seat === hero || (reveal && s.showdownSeats.includes(p.seat) && s.finished);
        const last = lastBySeat.get(p.seat);
        return (
          <div key={i} className={'seat' + (p.folded ? ' folded' : '') + (s.toAct === i ? ' acting' : '') + (p.seat === hero ? ' hero' : '') + (winners.has(i) ? ' winner' : '')} style={{ left: x + '%', top: y + '%' }}>
            <div className="cards" style={{ marginBottom: 2 }}>
              {p.sittingOut ? null : p.hole.map((c, k) => <PlayingCard key={k} card={c} hidden={!showCards || (p.folded && p.seat !== hero)} small={p.seat !== hero} />)}
            </div>
            <div className="box">
              <div className="nm">{p.name}{s.button === i && <span className="dealer">D</span>}</div>
              <div className="st">{p.sittingOut ? 'afară' : p.allIn ? 'ALL-IN' : fmtBB(p.stack, s.bb)}</div>
              <div className="tag"><b>{positionName(s, i)}</b>{showStyles && p.seat !== hero ? <div>{styles[i]}</div> : null}</div>
              <div className="last">{last ? actionLabel(last, s.bb) : ''}</div>
            </div>
            {!s.finished && p.committed > 0 && (
              <div className="bet" style={{ left: `calc(50% + ${BET_OFFSET[i][0]}px)`, top: `calc(50% + ${BET_OFFSET[i][1]}px)`, transform: 'translate(-50%,-50%)' }}>
                {fmtBB(p.committed, s.bb)}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
