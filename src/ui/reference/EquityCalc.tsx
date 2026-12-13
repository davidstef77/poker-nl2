import { useEffect, useRef, useState } from 'react';
import { parseCards } from '../../engine/cards';
import { parseRange, rangePercent } from '../../engine/range';
import { pctStr, Cards } from '../common';
import type { EquityResult } from '../../engine/equity';

type Villain = { kind: 'hand' | 'range'; value: string };

export function EquityCalc() {
  const [hero, setHero] = useState('AsKs');
  const [board, setBoard] = useState('');
  const [villains, setVillains] = useState<Villain[]>([{ kind: 'range', value: 'TT+, AQs+, AKo' }]);
  const [iters, setIters] = useState(10000);
  const [res, setRes] = useState<EquityResult | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const worker = useRef<Worker>();
  const reqId = useRef(0);

  useEffect(() => {
    const w = new Worker(new URL('../../engine/equity.worker.ts', import.meta.url), { type: 'module' });
    w.onmessage = (e) => {
      if (e.data.id !== reqId.current) return;
      setBusy(false);
      if (e.data.ok) { setRes(e.data.res); setErr(''); } else setErr(e.data.error);
    };
    worker.current = w;
    return () => w.terminate();
  }, []);

  const validate = (): string => {
    try {
      const h = parseCards(hero);
      if (h.length !== 2) return 'Mâna ta trebuie să aibă exact 2 cărți (ex. AsKd).';
      const b = parseCards(board);
      if (b.length > 5 || b.length === 1 || b.length === 2) return 'Board-ul: 0, 3, 4 sau 5 cărți.';
      const all = [...h, ...b];
      for (const v of villains) {
        if (v.kind === 'hand') { const vh = parseCards(v.value); if (vh.length !== 2) return 'Mâna adversarului: 2 cărți.'; all.push(...vh); }
        else if (parseRange(v.value).size === 0) return 'Range gol.';
      }
      if (new Set(all).size !== all.length) return 'Aceeași carte apare de două ori.';
    } catch (e: any) { return e.message; }
    return '';
  };

  const run = () => {
    const e = validate();
    if (e) { setErr(e); return; }
    setBusy(true); setRes(null);
    reqId.current++;
    worker.current?.postMessage({ id: reqId.current, hero, villains, board, iterations: iters });
  };

  return (
    <div className="stack">
      <p className="small muted">Cărți: rang (2–9, T, J, Q, K, A) + culoare (s ♠, h ♥, d ♦, c ♣). Ex: <code>AsKd</code>. Range în notație standard: <code>22+, A2s+, KQo</code>. Simulare Monte Carlo într-un Web Worker.</p>
      <label className="row">Mâna ta <input value={hero} onChange={(e) => setHero(e.target.value)} style={{ width: 110 }} />
        {safe(() => <Cards cards={parseCards(hero)} small />)}
      </label>
      <label className="row">Board <input value={board} onChange={(e) => setBoard(e.target.value)} placeholder="ex. Ah7d2c" style={{ width: 160 }} />
        {safe(() => <Cards cards={parseCards(board)} small />)}
      </label>
      {villains.map((v, i) => (
        <div key={i} className="row">
          <span>Adversar {i + 1}</span>
          <select value={v.kind} onChange={(e) => setVillains(villains.map((x, j) => (j === i ? { ...x, kind: e.target.value as any } : x)))}>
            <option value="range">Range</option><option value="hand">Mână</option>
          </select>
          <input className="grow" value={v.value} onChange={(e) => setVillains(villains.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))} />
          {v.kind === 'range' && <span className="small muted">{safe(() => <>{rangePercent(parseRange(v.value)).toFixed(1)}%</>)}</span>}
          {villains.length > 1 && <button onClick={() => setVillains(villains.filter((_, j) => j !== i))}>✕</button>}
        </div>
      ))}
      <div className="row">
        {villains.length < 5 && <button onClick={() => setVillains([...villains, { kind: 'range', value: '22+, A2s+, K9s+, QTs+, JTs, ATo+, KJo+' }])}>+ adversar</button>}
        <select value={iters} onChange={(e) => setIters(+e.target.value)}>
          <option value={5000}>5k simulări</option><option value={10000}>10k simulări</option><option value={50000}>50k simulări</option>
        </select>
        <button className="primary" onClick={run} disabled={busy}>{busy ? 'Calculez…' : 'Calculează equity'}</button>
      </div>
      {err && <div className="bad small">{err}</div>}
      {res && (
        <div className="panel">
          <div className="bignum">{pctStr(res.equity, 1)}</div><div className="muted small">equity-ul mâinii tale</div>
          <div className="bar"><i style={{ width: pctStr(res.equity, 1) }} /></div>
          <div className="small muted">Câștig {pctStr(res.win, 1)} · egal {pctStr(res.tie, 1)} · {res.iterations} simulări</div>
        </div>
      )}
    </div>
  );
}

function safe(f: () => JSX.Element) { try { return f(); } catch { return null; } }
