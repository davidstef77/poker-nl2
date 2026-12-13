import { useMemo, useState } from 'react';
import { loadHistory, saveHistory, HandRecord } from '../../store';
import { Cards, fmtBB, pctStr, PlayingCard } from '../common';
import { actionLabel } from './Table';
import { Review } from './Practice';

export interface Summary {
  hands: number; vpip: number; pfr: number; bb100: number; netBB: number;
  threeBet: number; wtsd: number; foldToCbet: number; limpRate: number;
  callMistakes: number; callDecisions: number; foldMistakes: number; byPos: Record<string, { n: number; net: number }>;
}

export function summarize(h: HandRecord[]): Summary {
  const n = h.length || 1;
  const cnt = (f: (r: HandRecord) => boolean) => h.filter(f).length;
  const net = h.reduce((a, r) => a + r.net, 0) / 2;
  const opp3 = cnt((r) => r.threeBetOpp);
  const saw = cnt((r) => r.sawFlop);
  const faced = cnt((r) => r.facedCbet);
  const calls = h.flatMap((r) => r.decisions.filter((d) => d.action === 'call' && d.equity != null));
  const folds = h.flatMap((r) => r.decisions.filter((d) => d.action === 'fold' && d.equity != null));
  const byPos: Summary['byPos'] = {};
  for (const r of h) { byPos[r.position] ??= { n: 0, net: 0 }; byPos[r.position].n++; byPos[r.position].net += r.net / 2; }
  return {
    hands: h.length,
    vpip: cnt((r) => r.vpip) / n,
    pfr: cnt((r) => r.pfr) / n,
    netBB: net,
    bb100: h.length ? (net / h.length) * 100 : 0,
    threeBet: opp3 ? cnt((r) => r.threeBet) / opp3 : 0,
    wtsd: saw ? cnt((r) => r.wentToShowdown && r.sawFlop) / saw : 0,
    foldToCbet: faced ? cnt((r) => r.foldedToCbet) / faced : 0,
    limpRate: cnt((r) => r.limped) / n,
    callMistakes: calls.filter((d) => d.equity! < d.required - 0.03).length,
    callDecisions: calls.length,
    foldMistakes: folds.filter((d) => d.equity! > d.required + 0.1 && d.toCall > 0).length,
    byPos,
  };
}

/** Detectează automat scurgeri (leaks) din statistici. */
export function detectLeaks(s: Summary): { titlu: string; detaliu: string; grav: number }[] {
  const L: { titlu: string; detaliu: string; grav: number }[] = [];
  if (s.hands < 30) return [{ titlu: 'Prea puține mâini', detaliu: 'Joacă cel puțin 30–50 de mâini pentru o analiză relevantă (ideal câteva sute).', grav: 0 }];
  if (s.vpip > 0.3) L.push({ titlu: 'Joci prea multe mâini', detaliu: `VPIP ${pctStr(s.vpip)} — ținta la NL2 6-max e ~20–26%. Respectă grilele RFI.`, grav: 3 });
  if (s.vpip < 0.15) L.push({ titlu: 'Prea strâns', detaliu: `VPIP ${pctStr(s.vpip)} — pierzi valoare, mai ales de pe CO/BTN.`, grav: 1 });
  if (s.vpip > 0 && s.pfr / s.vpip < 0.7) L.push({ titlu: 'Prea pasiv preflop', detaliu: `PFR/VPIP = ${pctStr(s.pfr / s.vpip)}. Intră în pot cu raise, nu cu call/limp. Ținta: PFR cu max 3–5 puncte sub VPIP.`, grav: 3 });
  if (s.limpRate > 0.03) L.push({ titlu: 'Faci limp', detaliu: `Limp în ${pctStr(s.limpRate)} din mâini. Regula: „raise sau fold” când ești primul în pot.`, grav: 2 });
  if (s.callDecisions >= 5 && s.callMistakes / s.callDecisions > 0.3) L.push({ titlu: 'Plătești prea mult (calling station)', detaliu: `${s.callMistakes} din ${s.callDecisions} call-uri postflop fără pot odds. La NL2 pariurile mari = mâini mari.`, grav: 3 });
  if (s.foldMistakes >= 3) L.push({ titlu: 'Fold cu equity suficient', detaliu: `${s.foldMistakes} fold-uri când aveai equity clar peste pot odds.`, grav: 1 });
  if (s.foldToCbet > 0.65) L.push({ titlu: 'Fold prea des la c-bet', detaliu: `Fold to c-bet ${pctStr(s.foldToCbet)} — apără-te mai des cu perechi și draw-uri (țintă ~45–55%).`, grav: 2 });
  if (s.wtsd > 0.38) L.push({ titlu: 'Mergi prea des la showdown', detaliu: `WTSD ${pctStr(s.wtsd)} — renunță mai des cu mâini marginale pe turn/river.`, grav: 2 });
  if (s.threeBet < 0.04 && s.hands > 100) L.push({ titlu: '3-bet prea rar', detaliu: `3-bet ${pctStr(s.threeBet)}. 3-betează pentru valoare QQ+/AK și cu câteva bluff-uri (A5s) în poziție.`, grav: 1 });
  const worst = Object.entries(s.byPos).sort((a, b) => a[1].net / a[1].n - b[1].net / b[1].n)[0];
  if (worst && worst[1].n > 10 && worst[1].net < 0 && worst[0] !== 'BB' && worst[0] !== 'SB') L.push({ titlu: `Pierzi din ${worst[0]}`, detaliu: `${fmtBB(worst[1].net * 2)} în ${worst[1].n} mâini. Verifică range-ul de deschidere de pe această poziție.`, grav: 1 });
  if (!L.length) L.push({ titlu: 'Nicio scurgere majoră detectată', detaliu: 'Continuă! Revizuiește mâinile marcate și cele cu pierderi mari.', grav: 0 });
  return L.sort((a, b) => b.grav - a.grav);
}

export function Stats() {
  const [ver, setVer] = useState(0);
  const history = useMemo(() => loadHistory(), [ver]);
  const [filter, setFilter] = useState<'toate' | 'marcate' | 'pierderi'>('toate');
  const [sel, setSel] = useState<HandRecord | null>(null);
  const s = summarize(history);
  const leaks = detectLeaks(s);
  const list = history.filter((r) => filter === 'toate' || (filter === 'marcate' ? r.marked : r.net < -20)).slice().reverse().slice(0, 300);

  // grafic simplu al câștigului cumulat
  const points = useMemo(() => {
    let acc = 0; return history.map((r) => (acc += r.net / 2));
  }, [history]);

  return (
    <div className="stack">
      <div className="grid2">
        <div className="panel">
          <h3 style={{ marginTop: 0 }}>Statistici</h3>
          <div className="kv">
            <span>Mâini jucate</span><span>{s.hands}</span>
            <span>Câștig net</span><span className={s.netBB >= 0 ? 'good' : 'bad'}>{s.netBB.toFixed(1).replace('.', ',')} bb</span>
            <span>Win-rate</span><span className={s.bb100 >= 0 ? 'good' : 'bad'}>{s.bb100.toFixed(1).replace('.', ',')} bb/100</span>
            <span>VPIP</span><span>{pctStr(s.vpip, 1)} <span className="muted small">(țintă 20–26%)</span></span>
            <span>PFR</span><span>{pctStr(s.pfr, 1)} <span className="muted small">(țintă 16–22%)</span></span>
            <span>3-bet</span><span>{pctStr(s.threeBet, 1)} <span className="muted small">(țintă 6–9%)</span></span>
            <span>Fold to c-bet</span><span>{pctStr(s.foldToCbet, 1)}</span>
            <span>WTSD</span><span>{pctStr(s.wtsd, 1)} <span className="muted small">(țintă 25–32%)</span></span>
            <span>Limp</span><span>{pctStr(s.limpRate, 1)} <span className="muted small">(țintă 0%)</span></span>
          </div>
        </div>
        <div className="panel">
          <h3 style={{ marginTop: 0 }}>Scurgeri detectate (leaks)</h3>
          {leaks.map((l, i) => (
            <div key={i} style={{ marginBottom: 8 }}>
              <b className={l.grav >= 3 ? 'bad' : l.grav >= 1 ? 'warn' : 'good'}>{l.titlu}</b>
              <div className="small muted">{l.detaliu}</div>
            </div>
          ))}
        </div>
      </div>

      {points.length > 1 && <Graph points={points} />}

      <div className="panel">
        <div className="row">
          <h3 className="grow" style={{ margin: 0 }}>Istoric mâini</h3>
          <select value={filter} onChange={(e) => setFilter(e.target.value as any)}>
            <option value="toate">Toate</option><option value="marcate">Marcate pentru studiu</option><option value="pierderi">Pierderi &gt; 10bb</option>
          </select>
          <button onClick={() => { if (confirm('Ștergi tot istoricul și statisticile?')) { saveHistory([]); setVer(ver + 1); setSel(null); } }}>Șterge istoric</button>
        </div>
        <div style={{ maxHeight: 360, overflow: 'auto', marginTop: 8 }}>
          <table>
            <thead><tr><th>#</th><th>Poz.</th><th>Mână</th><th>Board</th><th>Rezultat</th><th></th></tr></thead>
            <tbody>
              {list.map((r) => (
                <tr key={r.id + '-' + r.date} onClick={() => setSel(r)} style={{ cursor: 'pointer', background: sel === r ? 'var(--panel2)' : undefined }}>
                  <td>{r.marked ? '★ ' : ''}{r.id}</td><td>{r.position}</td>
                  <td><Cards cards={r.holes[r.heroSeat]} small /></td>
                  <td><Cards cards={r.board} small /></td>
                  <td className={r.net >= 0 ? 'good' : 'bad'}>{r.net >= 0 ? '+' : ''}{fmtBB(r.net)}</td>
                  <td><button className="small">Replay</button></td>
                </tr>
              ))}
              {!list.length && <tr><td colSpan={6} className="muted">Nicio mână încă.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
      {sel && <Replay rec={sel} onChange={() => setVer(ver + 1)} />}
    </div>
  );
}

function Graph({ points }: { points: number[] }) {
  const W = 800, H = 160;
  const min = Math.min(0, ...points), max = Math.max(0, ...points);
  const span = max - min || 1;
  const xy = points.map((p, i) => `${(i / (points.length - 1)) * W},${H - ((p - min) / span) * H}`).join(' ');
  const zero = H - ((0 - min) / span) * H;
  return (
    <div className="panel">
      <h3 style={{ marginTop: 0 }}>Câștig cumulat (bb)</h3>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 160 }} preserveAspectRatio="none">
        <line x1={0} x2={W} y1={zero} y2={zero} stroke="var(--line)" />
        <polyline points={xy} fill="none" stroke="var(--accent)" strokeWidth={2} vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="small muted">min {min.toFixed(1)} · max {max.toFixed(1)} bb</div>
    </div>
  );
}

function Replay({ rec, onChange }: { rec: HandRecord; onChange: () => void }) {
  const steps = rec.log;
  const [k, setK] = useState(steps.length);
  const shown = steps.slice(0, k);
  const lastStreet = shown.length ? shown[shown.length - 1].street : 'preflop';
  const boardN = k >= steps.length ? rec.board.length : lastStreet === 'flop' ? 3 : lastStreet === 'turn' ? 4 : lastStreet === 'river' || lastStreet === 'showdown' ? 5 : 0;
  return (
    <div className="stack">
      <div className="panel stack">
        <div className="row">
          <h3 className="grow" style={{ margin: 0 }}>Replay mână #{rec.id} — {rec.position}</h3>
          <button onClick={() => setK(0)}>⏮</button>
          <button onClick={() => setK(Math.max(0, k - 1))}>◀</button>
          <span className="small">{k}/{steps.length}</span>
          <button onClick={() => setK(Math.min(steps.length, k + 1))}>▶</button>
          <button onClick={() => setK(steps.length)}>⏭</button>
        </div>
        <div className="row">
          <span>Board:</span>
          {rec.board.slice(0, boardN).map((c) => <PlayingCard key={c} card={c} small />)}
        </div>
        <table>
          <thead><tr><th>Jucător</th><th>Poz.</th><th>Cărți</th><th>Stack inițial</th><th>Rezultat</th></tr></thead>
          <tbody>
            {rec.names.map((n, i) => {
              const showCards = i === rec.heroSeat || (k >= steps.length && rec.showdownSeats.includes(i));
              return (
                <tr key={i} style={{ fontWeight: i === rec.heroSeat ? 700 : 400 }}>
                  <td>{n}{rec.button === i ? ' (D)' : ''}</td>
                  <td className="small muted">{rec.styles[i]}</td>
                  <td>{showCards ? <Cards cards={rec.holes[i]} small /> : <span className="muted">—</span>}</td>
                  <td>{fmtBB(rec.startStacks[i])}</td>
                  <td className={rec.endStacks[i] - rec.startStacks[i] >= 0 ? 'good' : 'bad'}>{fmtBB(rec.endStacks[i] - rec.startStacks[i])}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="loglist">
          {shown.map((a, i) => <div key={i} style={{ fontWeight: a.seat === rec.heroSeat ? 700 : 400 }}><span className="muted">{a.street}</span> · {rec.names[a.seat]}: {actionLabel(a)}</div>)}
        </div>
        {k >= steps.length && rec.results.map((r, i) => <div key={i} className="good small">{r.winners.map((w) => rec.names[w]).join(' + ')} câștigă {fmtBB(r.amount)}{r.handName ? ' — ' + r.handName : ''}</div>)}
      </div>
      <Review rec={rec} onToggleMark={onChange} />
    </div>
  );
}
