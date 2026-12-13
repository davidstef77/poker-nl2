import { useEffect, useMemo, useRef, useState } from 'react';
import { HandState, startHand, applyAction, legalActions, pot, Action } from '../../engine/game';
import { botDecide, BotStyle, STYLES } from '../../bots/bot';
import { advise, approxEV, Advice } from '../../bots/analysis';
import { usePersistent, loadHistory, saveHistory, Decision, HandRecord } from '../../store';
import { buildRecord } from './record';
import { TableView, actionLabel } from './Table';
import { fmtBB, pctStr, Tabs } from '../common';
import { Stats } from './Stats';

const SB = 1, BB = 2, START = 200;
const HERO = 0;
const BOT_NAMES = ['Radu', 'Ioana', 'Mihai', 'Elena', 'Vlad'];
const BOT_STYLES: BotStyle[] = ['tight', 'loose', 'aggressive', 'station', 'loose'];

interface Settings { coach: boolean; speed: number; showStyles: boolean; autoNext: boolean; autoRebuy: boolean }
const DEFAULT_SETTINGS: Settings = { coach: true, speed: 700, showStyles: true, autoNext: false, autoRebuy: true };

const ACT_RO: Record<string, string> = { fold: 'Fold', check: 'Check', call: 'Call', bet: 'Bet', raise: 'Raise' };

export default function Practice() {
  const [tab, setTab] = useState<'joc' | 'stats'>('joc');
  return (
    <div className="page">
      <Tabs tabs={[['joc', 'Masa de joc'], ['stats', 'Statistici & istoric']]} value={tab} onChange={setTab} />
      {tab === 'joc' ? <Game /> : <Stats />}
    </div>
  );
}

function Game() {
  const [settings, setSettings] = usePersistent<Settings>('settings', DEFAULT_SETTINGS);
  const set = (p: Partial<Settings>) => setSettings({ ...settings, ...p });
  const [stacks, setStacks] = usePersistent<number[]>('stacks', [START, START, START, START, START, START]);
  const [button, setButton] = usePersistent<number>('button', 0);
  const [handId, setHandId] = usePersistent<number>('handId', 1);
  const [heroBuyins, setHeroBuyins] = usePersistent<number>('buyins', 1);
  const stylesRef = useRef<string[]>(['Tu', ...BOT_STYLES.map((s) => STYLES[s].label)]);
  const [hand, setHand] = useState<HandState | null>(null);
  const [ver, setVer] = useState(0);
  const decisions = useRef<Decision[]>([]);
  const [lastRecord, setLastRecord] = useState<HandRecord | null>(null);
  const [betTo, setBetTo] = useState(0);
  const bump = () => setVer((v) => v + 1);

  const deal = () => {
    const st = stacks.slice();
    // boții: rebuy automat sub 40bb
    for (let i = 1; i < 6; i++) if (st[i] < 40 * BB) st[i] = START;
    if (st[HERO] <= 0) {
      if (!settings.autoRebuy) return;
      st[HERO] = START; setHeroBuyins(heroBuyins + 1);
    }
    const players = st.map((stack, i) => ({ name: i === HERO ? 'Tu' : BOT_NAMES[i - 1], isHero: i === HERO, stack }));
    const nextBtn = (button + 1) % 6;
    const s = startHand(players, nextBtn, { sb: SB, bb: BB, handId });
    decisions.current = [];
    setButton(nextBtn);
    setHandId(handId + 1);
    setLastRecord(null);
    setHand(s);
    bump();
  };

  const rebuy = () => {
    const st = stacks.slice(); st[HERO] = START; setStacks(st); setHeroBuyins(heroBuyins + 1);
  };

  // finalul mâinii → salvează
  const onFinish = (s: HandState) => {
    const rec = buildRecord(s, HERO, stylesRef.current, decisions.current);
    const h = loadHistory(); h.push(rec); saveHistory(h);
    setLastRecord(rec);
    setStacks(s.players.map((p) => p.stack));
  };

  // boții joacă
  useEffect(() => {
    if (!hand || hand.finished) return;
    if (hand.toAct === HERO) return;
    const t = setTimeout(() => {
      const style = BOT_STYLES[hand.toAct - 1];
      applyAction(hand, botDecide(hand, style));
      if (hand.finished) onFinish(hand);
      bump();
    }, settings.speed);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hand, ver, settings.speed]);

  // mână nouă automată
  useEffect(() => {
    if (!hand?.finished || !settings.autoNext) return;
    const t = setTimeout(deal, Math.max(1500, settings.speed * 3));
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hand?.finished, ver, settings.autoNext]);

  const heroTurn = !!hand && !hand.finished && hand.toAct === HERO;
  const advice: Advice | null = useMemo(() => (heroTurn && hand ? advise(hand, HERO) : null), [heroTurn, ver]); // eslint-disable-line
  const legal = heroTurn && hand ? legalActions(hand) : null;
  const betOk = legal ? Math.min(legal.maxRaiseTo, Math.max(legal.minRaiseTo, betTo || 0)) : betTo;

  useEffect(() => {
    if (legal) setBetTo(advice?.sizeTo && (advice.action === 'bet' || advice.action === 'raise') ? advice.sizeTo : legal.minRaiseTo);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [heroTurn, ver]);

  const act = (a: Action) => {
    if (!hand || !legal) return;
    const adv = advice ?? advise(hand, HERO);
    const potBefore = pot(hand);
    const type = a.type === 'raise' ? (legal.isBet ? 'bet' : 'raise') : a.type;
    const to = a.to ?? 0;
    const rec = adv.action;
    const evTaken = approxEV(type, adv.equity, potBefore, legal.toCall, to);
    const evBest = approxEV(rec, adv.equity, potBefore, legal.toCall, adv.sizeTo ?? 0);
    decisions.current.push({
      street: hand.street, action: type, amount: to, recommended: rec, recSize: adv.sizeTo, equity: adv.equity,
      required: adv.required, potBefore, toCall: legal.toCall, evTaken, evBest, explanation: adv.explanation,
    });
    applyAction(hand, a);
    if (hand.finished) onFinish(hand);
    bump();
  };

  // tastatură: F fold, C check/call, R raise
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (!legal || (e.target as HTMLElement)?.tagName === 'INPUT') return;
      const k = e.key.toLowerCase();
      if (k === 'f') act({ type: legal.canCheck ? 'check' : 'fold' });
      else if (k === 'c') act({ type: legal.canCheck ? 'check' : 'call' });
      else if (k === 'r' && legal.canRaise) act({ type: 'raise', to: betOk });
      else if (k === ' ' && hand?.finished) deal();
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  });

  const quick = (frac: number) => {
    if (!hand || !legal) return;
    const p = pot(hand);
    const to = hand.currentBet + frac * (p + legal.toCall);
    setBetTo(Math.round(Math.min(legal.maxRaiseTo, Math.max(legal.minRaiseTo, to))));
  };
  const preQuick = (bbs: number) => legal && setBetTo(Math.min(legal.maxRaiseTo, Math.max(legal.minRaiseTo, bbs * BB)));

  return (
    <div className="practice">
      <div className="stack">
        {hand ? (
          <TableView s={hand} hero={HERO} reveal styles={stylesRef.current} showStyles={settings.showStyles} />
        ) : (
          <div className="panel start-hero">
            <h2>Masă de 6, NL2</h2>
            <p className="muted">Tu și 5 boți cu stiluri diferite. Blinds 1/2, stack de 100bb, bani virtuali și rebuy nelimitat.</p>
            <button className="primary" onClick={deal}>Așază-te la masă</button>
          </div>
        )}

        {heroTurn && legal && hand && (
          <div className="panel actions">
            <div className="row main">
              <button className="danger" onClick={() => act({ type: 'fold' })}>Fold <span className="muted small">(F)</span></button>
              {legal.canCheck
                ? <button onClick={() => act({ type: 'check' })}>Check <span className="muted small">(C)</span></button>
                : <button onClick={() => act({ type: 'call' })}>Call {fmtBB(legal.toCall)} <span className="muted small">(C)</span></button>}
              {legal.canRaise && (
                <button className="primary" onClick={() => act({ type: 'raise', to: betOk })}>
                  {betOk >= legal.maxRaiseTo ? 'All-in' : legal.isBet ? 'Bet' : 'Raise la'} {fmtBB(betOk)} <span className="small">(R)</span>
                </button>
              )}
            </div>
            {legal.canRaise && (
              <>
                <div className="row">
                  {hand.street === 'preflop' ? (
                    <>
                      {legal.isBet || hand.currentBet <= BB ? (
                        <><button onClick={() => preQuick(2.5)}>2,5bb</button><button onClick={() => preQuick(3)}>3bb</button><button onClick={() => preQuick(4)}>4bb</button></>
                      ) : (
                        <><button onClick={() => preQuick((hand.currentBet / BB) * 3)}>3x</button><button onClick={() => preQuick((hand.currentBet / BB) * 4)}>4x</button></>
                      )}
                    </>
                  ) : (
                    <><button onClick={() => quick(0.33)}>33%</button><button onClick={() => quick(0.5)}>50%</button><button onClick={() => quick(0.75)}>75%</button><button onClick={() => quick(1)}>Pot</button></>
                  )}
                  <button onClick={() => setBetTo(legal.maxRaiseTo)}>All-in</button>
                </div>
                <div className="row">
                  <input className="grow" type="range" min={legal.minRaiseTo} max={legal.maxRaiseTo} step={1} value={betTo} onChange={(e) => setBetTo(+e.target.value)} aria-label="Suma pariului" />
                  <input type="number" style={{ width: 90 }} min={legal.minRaiseTo / BB} max={legal.maxRaiseTo / BB} step={0.5} value={betTo / BB}
                    onChange={(e) => setBetTo(Math.round(+e.target.value * BB))} onBlur={() => setBetTo(betOk)} aria-label="Suma în bb" /> bb
                </div>
              </>
            )}
          </div>
        )}

        {hand?.finished && (
          <div className="panel row">
            <span className="grow">
              Rezultat: <b className={(lastRecord?.net ?? 0) >= 0 ? 'good' : 'bad'}>{(lastRecord?.net ?? 0) >= 0 ? '+' : ''}{fmtBB(lastRecord?.net ?? 0)}</b>
            </span>
            {stacks[HERO] <= 0 && !settings.autoRebuy && <button onClick={rebuy}>Rebuy 100bb</button>}
            <button className="primary" onClick={deal}>Mâna următoare <span className="small">(Space)</span></button>
          </div>
        )}

        {lastRecord && <Review rec={lastRecord} />}
      </div>

      <div className="stack">
        {settings.coach && hand && !hand.finished && (
          <div className="panel coach">
            {advice ? <CoachBox a={advice} /> : <p className="muted small" style={{ margin: 0 }}>Antrenorul îți dă sfatul când vine rândul tău.</p>}
          </div>
        )}
        <details className="fold">
          <summary>Setări</summary>
          <div className="stack">
            <label className="row"><input type="checkbox" checked={settings.coach} onChange={(e) => set({ coach: e.target.checked })} /> Antrenor (oprit = joc pe bune)</label>
            <label className="row"><input type="checkbox" checked={settings.showStyles} onChange={(e) => set({ showStyles: e.target.checked })} /> Arată stilul boților</label>
            <label className="row"><input type="checkbox" checked={settings.autoNext} onChange={(e) => set({ autoNext: e.target.checked })} /> Împarte automat mâna următoare</label>
            <label className="row"><input type="checkbox" checked={settings.autoRebuy} onChange={(e) => set({ autoRebuy: e.target.checked })} /> Rebuy automat la 0</label>
            <label className="row">Viteza boților
              <input className="grow" type="range" min={100} max={2000} step={100} value={2100 - settings.speed} onChange={(e) => set({ speed: 2100 - +e.target.value })} />
            </label>
            <div className="small muted">Buy-in-uri folosite: {heroBuyins}</div>
            <button onClick={() => { if (confirm('Resetezi stack-urile la 100bb?')) { setStacks([START, START, START, START, START, START]); setHand(null); } }}>Resetează masa</button>
          </div>
        </details>
        {hand && (
          <details className="fold">
            <summary>Istoricul mâinii</summary>
            <div className="loglist">
              {hand.log.map((a, i) => (
                <div key={i}><span className="muted">{a.street}</span> {hand.players[a.seat].name}: {actionLabel(a)}</div>
              ))}
            </div>
          </details>
        )}
        <details className="fold small">
          <summary>Cine sunt adversarii</summary>
          {BOT_STYLES.map((st, i) => <p key={i} style={{ margin: '0 0 8px' }}><b>{BOT_NAMES[i]}</b>, {STYLES[st].label.toLowerCase()}. <span className="muted">{STYLES[st].descriere}</span></p>)}
        </details>
      </div>
    </div>
  );
}

function CoachBox({ a }: { a: Advice }) {
  const label = a.action === 'raise' || a.action === 'bet'
    ? `${ACT_RO[a.action]}${a.sizeTo ? ' la ' + fmtBB(a.sizeTo) : ''}${a.sizeLabel ? ` (${a.sizeLabel})` : ''}`
    : ACT_RO[a.action];
  const short = a.equity == null
    ? a.explanation
    : a.toCall > 0
      ? `Equity ${pctStr(a.equity)}, ai nevoie de ${pctStr(a.required)}.`
      : `Equity ${pctStr(a.equity)} contra range-ului estimat.`;
  return (
    <div>
      <div className="rec">{label}</div>
      <div className="muted" style={{ marginTop: 2 }}>{short}</div>
      <details className="coach-more">
        <summary>De ce</summary>
        {a.equity != null && <p style={{ margin: '6px 0 10px' }}>{a.explanation}</p>}
        <div className="kv">
          <span>Poziție</span><span>{a.position}</span>
          <span>Pot</span><span>{fmtBB(a.pot)}</span>
          {a.toCall > 0 && <><span>De plătit</span><span>{fmtBB(a.toCall)}</span></>}
          {a.toCall > 0 && <><span>Pot odds necesare</span><span>{pctStr(a.required)}</span></>}
          {a.equity != null && <><span>Equity</span><span>{pctStr(a.equity)}</span></>}
          {a.street !== 'preflop' && a.street !== 'river' && <><span>Outs</span><span>{a.outs}{a.outs ? ` (~${pctStr(a.outsPct)} după regula 2 și 4)` : ''}</span></>}
        </div>
      </details>
    </div>
  );
}

export function Review({ rec, onToggleMark }: { rec: HandRecord; onToggleMark?: () => void }) {
  const [marked, setMarked] = useState(rec.marked);
  const toggle = () => {
    const h = loadHistory();
    const r = h.find((x) => x.id === rec.id && x.date === rec.date);
    if (r) { r.marked = !r.marked; saveHistory(h); setMarked(r.marked); rec.marked = r.marked; }
    onToggleMark?.();
  };
  if (!rec.decisions.length) {
    return <div className="panel small muted">Nu ai luat nicio decizie în această mână (ai fost scos de blinds sau toți au dat fold). <button onClick={toggle}>{marked ? '★ Marcată' : '☆ Marchează pentru studiu'}</button></div>;
  }
  const totalLoss = rec.decisions.reduce((a, d) => a + Math.max(0, d.evBest - d.evTaken), 0);
  return (
    <div className="panel stack">
      <div className="row">
        <h3 style={{ margin: 0 }} className="grow">Review mână #{rec.id} ({rec.position})</h3>
        <button onClick={toggle}>{marked ? '★ Marcată pentru studiu' : '☆ Marchează pentru studiu'}</button>
      </div>
      <table>
        <thead><tr><th>Stradă</th><th>Ai făcut</th><th>Recomandat</th><th>Equity / necesar</th><th>EV aprox.</th></tr></thead>
        <tbody>
          {rec.decisions.map((d, i) => {
            const same = d.action === d.recommended || (d.action === 'bet' && d.recommended === 'raise') || (d.action === 'raise' && d.recommended === 'bet');
            return (
              <tr key={i}>
                <td>{d.street}</td>
                <td className={same ? 'good' : 'bad'}>{ACT_RO[d.action] ?? d.action}{d.amount ? ' ' + fmtBB(d.amount) : ''}</td>
                <td>{ACT_RO[d.recommended] ?? d.recommended}{d.recSize && (d.recommended === 'bet' || d.recommended === 'raise') ? ' ' + fmtBB(d.recSize) : ''}<div className="small muted">{d.explanation}</div></td>
                <td>{d.equity != null ? pctStr(d.equity) : '—'}{d.toCall > 0 ? ' / ' + pctStr(d.required) : ''}</td>
                <td>{d.equity != null ? <>{fmtBB(d.evTaken)}{!same && <div className="small muted">optim ≈ {fmtBB(d.evBest)}</div>}</> : <span className="muted small">preflop: după range</span>}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {totalLoss > 1 && <div className="small warn">Pierdere estimată față de jocul recomandat: ~{fmtBB(totalLoss)} (aproximare: fold equity 30%, realizare equity simplificată).</div>}
    </div>
  );
}
