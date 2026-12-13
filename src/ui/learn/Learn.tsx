import { useState, Fragment } from 'react';
import { LESSONS, Lesson, Block } from '../../data/lessons';
import { usePersistent, bumpDaily } from '../../store';
import { RangeViewer } from '../RangeViewer';
import { Cards, PlayingCard } from '../common';
import { HAND_RANKINGS, GLOSSARY } from '../../data/reference';
import { parseCards, ALL_HAND_CODES, combosOf, shuffle } from '../../engine/cards';
import { recommendedPreflop, Position, Opener, VS_RAISE_TEXT } from '../../data/ranges';
import { Glossary } from '../reference/Reference';

export default function Learn() {
  const [done, setDone] = usePersistent<Record<string, boolean>>('lessonsDone', {});
  const [sel, setSel] = usePersistent<string>('lessonSel', 'trainer');
  const lesson = LESSONS.find((l) => l.id === sel);
  const n = Object.values(done).filter(Boolean).length;
  return (
    <div className="page learn">
      <div className="lesson-list">
        <div className="small muted" style={{ marginBottom: 6 }}>Progres: {n}/{LESSONS.length} lecții</div>
        <div className="bar" style={{ marginBottom: 10 }}><i style={{ width: (n / LESSONS.length) * 100 + '%' }} /></div>
        <button className={sel === 'trainer' ? 'on' : ''} onClick={() => setSel('trainer')}>🎯 Antrenament range-uri</button>
        {LESSONS.map((l, i) => (
          <button key={l.id} className={sel === l.id ? 'on' : ''} onClick={() => setSel(l.id)}>
            <span>{done[l.id] ? '✅' : '⬜'}</span><span>{i + 1}. {l.titlu}</span>
          </button>
        ))}
      </div>
      <div className="panel">
        {sel === 'trainer' || !lesson ? <RangeTrainer /> : (
          <LessonView key={lesson.id} l={lesson} done={!!done[lesson.id]}
            onDone={() => { setDone({ ...done, [lesson.id]: true }); bumpDaily({ lesson: true }); }}
            onNext={() => { const i = LESSONS.indexOf(lesson); if (i < LESSONS.length - 1) setSel(LESSONS[i + 1].id); }} />
        )}
      </div>
    </div>
  );
}

/** Text cu **bold** și `cod`, rânduri noi păstrate. */
function Rich({ t }: { t: string }) {
  return <>{t.split('\n').map((line, i) => (
    <Fragment key={i}>{i > 0 && <br />}{line.split(/(\*\*[^*]+\*\*|`[^`]+`)/).map((part, j) =>
      part.startsWith('**') ? <b key={j}>{part.slice(2, -2)}</b> : part.startsWith('`') ? <code key={j}>{part.slice(1, -1)}</code> : part)}</Fragment>
  ))}</>;
}

function BlockView({ b }: { b: Block }) {
  if ('p' in b) return <p><Rich t={b.p} /></p>;
  if ('ex' in b) return <div className="ex">💡 <Rich t={b.ex} /></div>;
  if ('range' in b) return <div className="ex"><RangeViewer fixedKind={b.range} /></div>;
  if ('ranking' in b) return (
    <table><tbody>{HAND_RANKINGS.map((h, i) => <tr key={h.nume}><td>{i + 1}</td><td><b>{h.nume}</b><div className="small muted">{h.desc}</div></td><td><Cards cards={parseCards(h.ex)} small /></td></tr>)}</tbody></table>
  );
  return <Glossary items={GLOSSARY} />;
}

function LessonView({ l, done, onDone, onNext }: { l: Lesson; done: boolean; onDone: () => void; onNext: () => void }) {
  const [ans, setAns] = useState<(number | null)[]>(l.quiz.map(() => null));
  const answered = ans.filter((a) => a !== null).length;
  const correct = ans.filter((a, i) => a === l.quiz[i].c).length;
  const finished = answered === l.quiz.length;
  if (finished && !done && correct >= Math.ceil(l.quiz.length * 0.6)) setTimeout(onDone, 0);
  return (
    <div className="lesson-body">
      <h1>{l.titlu}</h1>
      {l.blocuri.map((b, i) => <BlockView key={i} b={b} />)}
      <h2>Mini-quiz</h2>
      {l.quiz.map((q, qi) => (
        <div key={qi} style={{ marginBottom: 14 }}>
          <b>{qi + 1}. {q.q}</b>
          {q.opts.map((o, oi) => {
            const a = ans[qi];
            const cls = a === null ? '' : oi === q.c ? ' correct' : oi === a ? ' wrong' : '';
            return <button key={oi} className={'quiz-opt' + cls} disabled={a !== null} onClick={() => setAns(ans.map((x, k) => (k === qi ? oi : x)))}>{o}</button>;
          })}
          {ans[qi] !== null && <div className={'small ' + (ans[qi] === q.c ? 'good' : 'bad')}>{ans[qi] === q.c ? 'Corect! ' : 'Greșit. '}<span style={{ color: 'var(--text)' }}>{q.e}</span></div>}
        </div>
      ))}
      {finished && (
        <div className={'panel ' + (correct >= Math.ceil(l.quiz.length * 0.6) ? 'ok-box' : 'bad-box')}>
          Scor: {correct}/{l.quiz.length}. {correct >= Math.ceil(l.quiz.length * 0.6) ? 'Lecție bifată ✅' : 'Recitește lecția și încearcă din nou (minim 60%).'}
          <div className="row" style={{ marginTop: 8 }}>
            <button onClick={() => setAns(l.quiz.map(() => null))}>Reia quiz-ul</button>
            <button className="primary" onClick={onNext}>Lecția următoare →</button>
          </div>
        </div>
      )}
    </div>
  );
}

// ——— Antrenament range-uri ———
type Sit = { type: 'rfi' } | { type: 'vsRaise'; opener: Opener } | { type: 'vs3bet' };
interface Drill { pos: Position; code: string; cards: number[]; sit: Sit }

function newDrill(mode: string): Drill {
  const r = Math.random();
  const kind = mode === 'mix' ? (r < 0.55 ? 'rfi' : r < 0.85 ? 'vsRaise' : 'vs3bet') : mode;
  let pos: Position; let sit: Sit;
  if (kind === 'rfi') { pos = (['UTG', 'HJ', 'CO', 'BTN', 'SB'] as Position[])[Math.floor(Math.random() * 5)]; sit = { type: 'rfi' }; }
  else if (kind === 'vsRaise') {
    pos = (['HJ', 'CO', 'BTN', 'SB', 'BB'] as Position[])[Math.floor(Math.random() * 5)];
    const ops = Object.keys(VS_RAISE_TEXT[pos]!) as Opener[];
    sit = { type: 'vsRaise', opener: ops[Math.floor(Math.random() * ops.length)] };
  } else { pos = (['UTG', 'HJ', 'CO', 'BTN', 'SB'] as Position[])[Math.floor(Math.random() * 5)]; sit = { type: 'vs3bet' }; }
  // jumătate din mâini alese aproape de granița range-ului ar fi ideal; folosim aleator ponderat pe combinații
  const code = ALL_HAND_CODES[Math.floor(Math.random() * 169)];
  const combos = combosOf(code);
  const cards = shuffle(combos.slice())[0];
  return { pos, code, cards, sit };
}

const LABEL: Record<string, string> = { raise: 'Raise', fold: 'Fold', call: 'Call', '3bet': '3-bet', '4bet': '4-bet', check: 'Check' };

function RangeTrainer() {
  const [mode, setMode] = useState('mix');
  const [d, setD] = useState<Drill>(() => newDrill('mix'));
  const [pick, setPick] = useState<string | null>(null);
  const [score, setScore] = usePersistent<{ ok: number; n: number }>('trainerScore', { ok: 0, n: 0 });
  const correct = recommendedPreflop(d.pos, d.code, d.sit as any);
  const options = d.sit.type === 'rfi' ? ['fold', 'raise'] : d.sit.type === 'vsRaise' ? ['fold', 'call', '3bet'] : ['fold', 'call', '4bet'];
  const choose = (o: string) => { if (pick) return; setPick(o); setScore({ ok: score.ok + (o === correct ? 1 : 0), n: score.n + 1 }); bumpDaily({ drill: true, ok: o === correct }); };
  const next = () => { setD(newDrill(mode)); setPick(null); };
  const desc = d.sit.type === 'rfi' ? 'Toți dinaintea ta au dat fold.' : d.sit.type === 'vsRaise' ? `${d.sit.opener} a deschis cu raise. Restul fold.` : 'Ai deschis cu raise și un jucător ți-a dat 3-bet.';
  return (
    <div className="stack">
      <h1>🎯 Antrenament range-uri</h1>
      <p className="muted">Primești o poziție și o mână; alege acțiunea conform range-urilor NL2 6-max. Folosește tastele 1–3.</p>
      <div className="row">
        <select value={mode} onChange={(e) => { setMode(e.target.value); setD(newDrill(e.target.value)); setPick(null); }}>
          <option value="mix">Mix</option><option value="rfi">Doar RFI</option><option value="vsRaise">Doar vs raise</option><option value="vs3bet">Doar vs 3-bet</option>
        </select>
        <span className="grow" />
        <span>Scor: <b>{score.ok}/{score.n}</b> {score.n > 0 && `(${Math.round((score.ok / score.n) * 100)}%)`}</span>
        <button className="small" onClick={() => setScore({ ok: 0, n: 0 })}>Reset</button>
      </div>
      <div className="panel" style={{ textAlign: 'center' }}
        tabIndex={0} onKeyDown={(e) => { const i = +e.key - 1; if (options[i]) choose(options[i]); if (e.key === 'Enter' && pick) next(); }}>
        <div style={{ fontSize: '1.4rem', fontWeight: 700 }}>Poziția ta: <span className="warn">{d.pos}</span></div>
        <div className="muted">{desc}</div>
        <div style={{ margin: '14px 0' }}>{d.cards.map((c) => <PlayingCard key={c} card={c} />)} <span className="pill">{d.code}</span></div>
        <div className="row" style={{ justifyContent: 'center' }}>
          {options.map((o, i) => (
            <button key={o} className={pick ? (o === correct ? 'primary' : o === pick ? 'danger' : '') : ''} onClick={() => choose(o)} style={{ minWidth: 100 }}>{i + 1}. {LABEL[o]}</button>
          ))}
        </div>
        {pick && (
          <div style={{ marginTop: 12 }}>
            <div className={pick === correct ? 'good' : 'bad'}><b>{pick === correct ? 'Corect!' : `Greșit — corect: ${LABEL[correct]}`}</b></div>
            <button className="primary" style={{ marginTop: 8 }} onClick={next} autoFocus>Următoarea (Enter)</button>
          </div>
        )}
      </div>
      {pick && <div className="panel"><RangeViewerFor d={d} /></div>}
    </div>
  );
}

function RangeViewerFor({ d }: { d: Drill }) {
  return <div><div className="small muted">Grila pentru situația asta (alege poziția {d.pos}{d.sit.type === 'vsRaise' ? ` și deschizătorul ${d.sit.opener}` : ''}):</div>
    <RangeViewer key={d.sit.type} fixedKind={d.sit.type} /></div>;
}
