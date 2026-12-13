import { useState } from 'react';
import { RangeViewer } from '../RangeViewer';
import { EquityCalc } from './EquityCalc';
import { Tabs, Cards, pctStr } from '../common';
import { parseCards } from '../../engine/cards';
import { potOddsRequired, potOddsRatio, ruleOf2And4, exactOutsProbability, bluffBreakEven } from '../../engine/odds';
import { GLOSSARY, SIZING, WHAT_TO_DO, CHECKLIST, BANKROLL_RULES, HAND_RANKINGS, OUTS_TABLE } from '../../data/reference';

type T = 'range' | 'potodds' | 'outs' | 'equity' | 'maini' | 'sizing' | 'cefac' | 'checklist' | 'bankroll' | 'glosar';
const TABS: [T, string][] = [
  ['range', 'Range-uri'], ['potodds', 'Pot odds'], ['outs', 'Outs'], ['equity', 'Equity'], ['maini', 'Mâini'],
  ['sizing', 'Sizing'], ['cefac', 'Ce fac cu…'], ['checklist', 'Checklist'], ['bankroll', 'Bankroll'], ['glosar', 'Glosar'],
];

export default function Reference({ compact }: { compact?: boolean }) {
  const [tab, setTab] = useState<T>('range');
  const [q, setQ] = useState('');
  return (
    <div className={'page ref' + (compact ? ' compact' : '')}>
      <input className="searchbox" placeholder="Caută (ex. c-bet, flush draw, VPIP, tilt)…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Căutare" />
      <div style={{ height: 10 }} />
      {q.trim() ? <SearchResults q={q.trim().toLowerCase()} /> : (
        <>
          <Tabs tabs={TABS} value={tab} onChange={setTab} />
          <div className="panel">
            {tab === 'range' && <RangeViewer />}
            {tab === 'potodds' && <PotOddsCalc />}
            {tab === 'outs' && <OutsTab />}
            {tab === 'equity' && <EquityCalc />}
            {tab === 'maini' && <HandRanks />}
            {tab === 'sizing' && <SizingTab />}
            {tab === 'cefac' && <WhatToDo items={WHAT_TO_DO} />}
            {tab === 'checklist' && <Checklist />}
            {tab === 'bankroll' && <ul>{BANKROLL_RULES.map((r, i) => <li key={i}>{r}</li>)}</ul>}
            {tab === 'glosar' && <Glossary items={GLOSSARY} />}
          </div>
        </>
      )}
    </div>
  );
}

function SearchResults({ q }: { q: string }) {
  const has = (...s: string[]) => s.some((x) => x.toLowerCase().includes(q));
  const g = GLOSSARY.filter(([a, b]) => has(a, b));
  const w = WHAT_TO_DO.filter((x) => has(x.titlu, x.text, x.tags));
  const sz = SIZING.filter((x) => has(...x));
  const c = CHECKLIST.flatMap((x) => x.puncte.filter((p) => has(p)).map((p) => `${x.strada}: ${p}`));
  const b = BANKROLL_RULES.filter((x) => has(x));
  const total = g.length + w.length + sz.length + c.length + b.length;
  return (
    <div className="panel stack">
      {total === 0 && <div className="muted">Niciun rezultat pentru „{q}”.</div>}
      {g.length > 0 && <div><h3>Glosar</h3><Glossary items={g} /></div>}
      {w.length > 0 && <div><h3>Ce fac cu…</h3><WhatToDo items={w} /></div>}
      {sz.length > 0 && <div><h3>Sizing</h3>{sz.map((x, i) => <div key={i}><b>{x[0]}</b>: {x[1]} <span className="muted small">{x[2]}</span></div>)}</div>}
      {c.length > 0 && <div><h3>Checklist</h3><ul>{c.map((x, i) => <li key={i}>{x}</li>)}</ul></div>}
      {b.length > 0 && <div><h3>Bankroll</h3><ul>{b.map((x, i) => <li key={i}>{x}</li>)}</ul></div>}
    </div>
  );
}

function PotOddsCalc() {
  const [potV, setPot] = useState(10);
  const [bet, setBet] = useState(5);
  const req = potOddsRequired(potV, bet);
  const ratio = potOddsRatio(potV, bet);
  return (
    <div className="stack">
      <div className="row">
        <label className="row">Pot (înainte de pariu) <input type="number" min={0} step={0.5} value={potV} onChange={(e) => setPot(+e.target.value)} style={{ width: 90 }} /></label>
        <label className="row">Pariul adversarului <input type="number" min={0} step={0.5} value={bet} onChange={(e) => setBet(+e.target.value)} style={{ width: 90 }} /></label>
      </div>
      <div className="panel">
        <div style={{ fontSize: '1.3rem' }}>Equity necesar pentru call: <b className="warn">{pctStr(req, 1)}</b></div>
        <div className="muted small">Raport: {ratio.toFixed(1).replace('.', ',')} : 1 · Formula: call / (pot + pariu + call) = {bet} / {potV + 2 * bet}</div>
        <div className="small" style={{ marginTop: 6 }}>Dacă TU pariezi {bet} în {potV}: bluff-ul e profitabil dacă adversarul dă fold mai des de <b>{pctStr(bluffBreakEven(potV, bet), 1)}</b>.</div>
      </div>
      <table>
        <thead><tr><th>Pariu (din pot)</th><th>Equity necesar</th><th>Fold necesar pt. bluff</th></tr></thead>
        <tbody>
          {[0.25, 0.33, 0.5, 0.66, 0.75, 1, 1.5, 2].map((f) => (
            <tr key={f}><td>{Math.round(f * 100)}%</td><td>{pctStr(potOddsRequired(1, f), 1)}</td><td>{pctStr(bluffBreakEven(1, f), 1)}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function OutsTab() {
  return (
    <div className="stack">
      <p><b>Regula 2 și 4:</b> pe flop (2 cărți de venit, dacă mergi all-in / vezi și turn-ul și river-ul) înmulțește outs × 4. Pe turn (o carte), outs × 2. Peste 8 outs, regula 4 supraestimează: scade (outs − 8).</p>
      <table>
        <thead><tr><th>Draw</th><th>Outs</th><th>Flop→Turn</th><th>Flop→River</th><th>Regula 2/4</th></tr></thead>
        <tbody>
          {OUTS_TABLE.map((o) => (
            <tr key={o.draw}><td>{o.draw}</td><td>{o.outs}</td>
              <td>{pctStr(exactOutsProbability(o.outs, 47, 1), 1)}</td>
              <td>{pctStr(exactOutsProbability(o.outs, 47, 2), 1)}</td>
              <td>~{ruleOf2And4(o.outs, 1)}% / ~{ruleOf2And4(o.outs, 2)}%</td></tr>
          ))}
        </tbody>
      </table>
      <p className="small muted">Atenție la outs „murdare”: o carte care îți dă culoare dar pune pereche pe board poate da full adversarului. Scade 1–2 outs în astfel de cazuri.</p>
    </div>
  );
}

function HandRanks() {
  return (
    <table>
      <tbody>
        {HAND_RANKINGS.map((h, i) => (
          <tr key={h.nume}><td>{i + 1}</td><td><b>{h.nume}</b><div className="small muted">{h.desc}</div></td><td><Cards cards={parseCards(h.ex)} small /></td></tr>
        ))}
      </tbody>
    </table>
  );
}

function SizingTab() {
  return (
    <table>
      <thead><tr><th>Situație</th><th>Sizing</th><th>Notă</th></tr></thead>
      <tbody>{SIZING.map((s) => <tr key={s[0]}><td>{s[0]}</td><td><b>{s[1]}</b></td><td className="small muted">{s[2]}</td></tr>)}</tbody>
    </table>
  );
}

function WhatToDo({ items }: { items: typeof WHAT_TO_DO }) {
  return <div>{items.map((x) => <div key={x.titlu} style={{ marginBottom: 10 }}><b>{x.titlu}</b><div className="small">{x.text}</div></div>)}</div>;
}

function Checklist() {
  return (
    <div className="grid2">
      {CHECKLIST.map((c) => (
        <div key={c.strada}><h3>{c.strada}</h3><ul>{c.puncte.map((p) => <li key={p}>{p}</li>)}</ul></div>
      ))}
    </div>
  );
}

export function Glossary({ items }: { items: [string, string][] }) {
  return <div>{items.map(([a, b]) => <div key={a} style={{ marginBottom: 6 }}><b>{a}</b> — <span className="small">{b}</span></div>)}</div>;
}
