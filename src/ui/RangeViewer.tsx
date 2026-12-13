import { useState } from 'react';
import { RFI, RFI_TEXT, vsRaise, vs3Bet, VS_RAISE_TEXT, Opener, Position, POSITION_INFO } from '../data/ranges';
import { rangePercent } from '../engine/range';
import { RangeGrid, Legend } from './common';

type Kind = 'rfi' | 'vsRaise' | 'vs3bet';
const OPENERS: Opener[] = ['UTG', 'HJ', 'CO', 'BTN', 'SB'];

export function RangeViewer({ initialKind = 'rfi' as Kind, fixedKind }: { initialKind?: Kind; fixedKind?: Kind }) {
  const [kind, setKind] = useState<Kind>(fixedKind ?? initialKind);
  const [pos, setPos] = useState<Position>('BTN');
  const [opener, setOpener] = useState<Opener>('CO');
  const [hl, setHl] = useState<string>();

  let color: (c: string) => { cls: string };
  let info = '';
  let legend: [string, string][] = [];
  if (kind === 'rfi') {
    const p = (pos === 'BB' ? 'SB' : pos) as Opener;
    const r = RFI[p];
    color = (c) => ({ cls: r.has(c) ? 'c-raise' : 'c-fold' });
    info = `${p}: deschizi cu ${rangePercent(r).toFixed(1).replace('.', ',')}% din mâini. ${RFI_TEXT[p]}`;
    legend = [['c-raise', 'Raise (deschidere)'], ['c-fold', 'Fold']];
  } else if (kind === 'vsRaise') {
    const validOpeners = OPENERS.filter((o) => VS_RAISE_TEXT[pos]?.[o]);
    const op = validOpeners.includes(opener) ? opener : validOpeners[0];
    const r = op ? vsRaise(pos, op) : null;
    color = (c) => ({ cls: r?.threeBet.has(c) ? 'c-3bet' : r?.call.has(c) ? 'c-call' : 'c-fold' });
    info = r ? `${pos} vs raise din ${op}: 3-bet ${rangePercent(r.threeBet).toFixed(1)}%, call ${rangePercent(r.call).toFixed(1)}%.` : 'Din UTG nu poți înfrunta un raise de dinainte (ești primul).';
    legend = [['c-3bet', '3-bet'], ['c-call', 'Call'], ['c-fold', 'Fold']];
  } else {
    const p = (pos === 'BB' ? 'SB' : pos) as Opener;
    const r = vs3Bet(p);
    color = (c) => ({ cls: r.fourBet.has(c) ? 'c-3bet' : r.call.has(c) ? 'c-call' : RFI[p].has(c) ? 'c-fold' : '' });
    info = `Ai deschis din ${p} și ai primit 3-bet. La NL2 3-bet-urile sunt rar bluff — fold-uiește mult.`;
    legend = [['c-3bet', '4-bet'], ['c-call', 'Call'], ['c-fold', 'Fold (era în range-ul de deschidere)']];
  }

  const positions: Position[] = kind === 'rfi' || kind === 'vs3bet' ? ['UTG', 'HJ', 'CO', 'BTN', 'SB'] : ['HJ', 'CO', 'BTN', 'SB', 'BB'];
  return (
    <div className="stack">
      <div className="row">
        {!fixedKind && (
          <select value={kind} onChange={(e) => { const k = e.target.value as Kind; setKind(k); if (k === 'vsRaise' && pos === 'UTG') setPos('BB'); }} aria-label="Tip grilă">
            <option value="rfi">RFI (deschidere)</option>
            <option value="vsRaise">Vs raise (call / 3-bet)</option>
            <option value="vs3bet">Vs 3-bet (4-bet / call)</option>
          </select>
        )}
        <div className="tabs" style={{ margin: 0 }}>
          {positions.map((p) => <button key={p} className={pos === p ? 'on' : ''} onClick={() => setPos(p)}>{p}</button>)}
        </div>
        {kind === 'vsRaise' && (
          <label className="row small">deschis din
            <select value={opener} onChange={(e) => setOpener(e.target.value as Opener)}>
              {OPENERS.filter((o) => VS_RAISE_TEXT[pos]?.[o]).map((o) => <option key={o}>{o}</option>)}
            </select>
          </label>
        )}
      </div>
      <RangeGrid color={color} highlight={hl} onCell={(c) => setHl(c === hl ? undefined : c)} />
      <Legend items={legend} />
      <div className="small muted">{info}</div>
      <div className="small muted">{POSITION_INFO[pos]}</div>
    </div>
  );
}
