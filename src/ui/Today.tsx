import { useNavigate } from 'react-router-dom';
import { loadDaily, loadHistory, load, save, todayKey } from '../store';
import { LESSONS } from '../data/lessons';

const DRILL_GOAL = 20;
const HANDS_GOAL = 30;

const agrees = (a: string, r: string) => a === r || ((a === 'bet' || a === 'raise') && (r === 'bet' || r === 'raise'));

/** Ecranul de start: un singur plan pe zi + metrica principală. */
export default function Today() {
  const nav = useNavigate();
  const daily = loadDaily();
  const history = loadHistory();
  const handsToday = history.filter((h) => new Date(h.date).toISOString().slice(0, 10) === todayKey()).length;
  const done = load<Record<string, boolean>>('lessonsDone', {});
  const nextLesson = LESSONS.find((l) => !done[l.id]) ?? LESSONS[LESSONS.length - 1];

  const decisions = history.flatMap((h) => h.decisions).slice(-200);
  const accuracy = decisions.length ? decisions.filter((d) => agrees(d.action, d.recommended)).length / decisions.length : null;

  const steps = [
    {
      title: daily.lesson ? 'Lecția de azi e bifată' : `Citește lecția „${nextLesson.titlu}”`,
      detail: daily.lesson ? 'Poți reciti oricând din Învață.' : 'Câteva minute de citit și un quiz scurt.',
      progress: daily.lesson ? 1 : 0,
      label: daily.lesson ? 'Gata' : 'Deschide lecția',
      go: () => { save('lessonSel', nextLesson.id); nav('/invata'); },
    },
    {
      title: `Exersează ${DRILL_GOAL} mâini în antrenamentul de range-uri`,
      detail: daily.drills ? `${Math.min(daily.drills, DRILL_GOAL)} din ${DRILL_GOAL}, ${Math.round((daily.drillsOk / daily.drills) * 100)}% corecte` : 'Poziție și mână; alegi acțiunea.',
      progress: Math.min(1, daily.drills / DRILL_GOAL),
      label: daily.drills >= DRILL_GOAL ? 'Mai exersează' : 'Începe antrenamentul',
      go: () => { save('lessonSel', 'trainer'); nav('/invata'); },
    },
    {
      title: `Joacă ${HANDS_GOAL} de mâini cu antrenorul pornit`,
      detail: handsToday ? `${Math.min(handsToday, HANDS_GOAL)} din ${HANDS_GOAL} mâini azi` : 'La masa de practică, contra boților.',
      progress: Math.min(1, handsToday / HANDS_GOAL),
      label: handsToday >= HANDS_GOAL ? 'Mai joacă' : 'Mergi la masă',
      go: () => nav('/practica'),
    },
  ];
  const allDone = steps.every((s) => s.progress >= 1);

  return (
    <div className="page today">
      <h1>Planul de azi</h1>
      <p className="muted">Trei pași scurți. Învață o idee, repet-o până devine reflex, apoi folosește-o la masă.</p>

      <ol className="plan">
        {steps.map((s, i) => (
          <li key={i} className={s.progress >= 1 ? 'done' : ''}>
            <div className="plan-text">
              <div className="plan-title">{s.title}</div>
              <div className="small muted">{s.detail}</div>
              <div className="bar" style={{ marginTop: 8 }}><i style={{ width: s.progress * 100 + '%' }} /></div>
            </div>
            <button className={s.progress >= 1 ? '' : 'primary'} onClick={s.go}>{s.label}</button>
          </li>
        ))}
      </ol>
      {allDone && <p className="good">Ai terminat planul de azi. Oprește-te aici sau revizuiește mâinile marcate pentru studiu.</p>}

      <div className="today-grid">
        <section className="panel">
          <h2 style={{ marginTop: 0 }}>Deciziile tale corecte</h2>
          {accuracy == null ? (
            <p className="muted small" style={{ marginBottom: 0 }}>Apare după primele mâini jucate cu antrenorul. Compară fiecare decizie a ta cu recomandarea.</p>
          ) : (
            <>
              <div className="bignum">{Math.round(accuracy * 100)}%</div>
              <p className="muted small" style={{ marginBottom: 0 }}>din ultimele {decisions.length} decizii la masă au coincis cu recomandarea. Ținta: peste 85%.</p>
            </>
          )}
        </section>
        <section className="panel">
          <h2 style={{ marginTop: 0 }}>Înainte de bani reali</h2>
          <ul className="small" style={{ margin: 0, paddingLeft: 18 }}>
            <li>Joacă NL2 doar cu minim 30 de buy-in-uri (60 $) puse deoparte.</li>
            <li>Oprește sesiunea după 3 buy-in-uri pierdute.</li>
            <li>Banii de poker nu se amestecă niciodată cu banii de trai.</li>
          </ul>
        </section>
      </div>
    </div>
  );
}
