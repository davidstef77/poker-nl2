import { Card as C, cardLabel, suitOf, gridCode } from '../engine/cards';
import { ReactNode } from 'react';

export function PlayingCard({ card, hidden, small }: { card?: C; hidden?: boolean; small?: boolean }) {
  if (hidden || card === undefined) return <span className={'pc back' + (small ? ' sm' : '')} aria-label="carte ascunsă" />;
  const red = suitOf(card) === 1 || suitOf(card) === 2;
  const s = suitOf(card);
  return (
    <span className={'pc' + (small ? ' sm' : '') + (red ? ' red' : '') + ' s' + s} aria-label={cardLabel(card)}>
      {cardLabel(card)}
    </span>
  );
}

export function Cards({ cards, small }: { cards: C[]; small?: boolean }) {
  return <span className="cards">{cards.map((c) => <PlayingCard key={c} card={c} small={small} />)}</span>;
}

export type CellColor = (code: string) => { cls: string; title?: string };

/** Grilă 13x13 de mâini de start. */
export function RangeGrid({ color, onCell, highlight }: { color: CellColor; onCell?: (code: string) => void; highlight?: string }) {
  const rows = [];
  for (let i = 0; i < 13; i++) {
    const cells = [];
    for (let j = 0; j < 13; j++) {
      const code = gridCode(i, j);
      const c = color(code);
      cells.push(
        <div key={j} className={'rg-cell ' + c.cls + (highlight === code ? ' hl' : '')} title={c.title ?? code} onClick={() => onCell?.(code)}>
          {code}
        </div>,
      );
    }
    rows.push(<div key={i} className="rg-row">{cells}</div>);
  }
  return <div className="rg">{rows}</div>;
}

export function Legend({ items }: { items: [string, string][] }) {
  return (
    <div className="legend">
      {items.map(([cls, label]) => (
        <span key={cls}><i className={'sw ' + cls} />{label}</span>
      ))}
    </div>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: [T, ReactNode][]; value: T; onChange: (t: T) => void }) {
  return (
    <div className="tabs" role="tablist">
      {tabs.map(([k, label]) => (
        <button key={k} role="tab" aria-selected={value === k} className={value === k ? 'on' : ''} onClick={() => onChange(k)}>
          {label}
        </button>
      ))}
    </div>
  );
}

export const fmtBB = (chips: number, bb = 2) => {
  const v = chips / bb;
  return (Math.round(v * 10) / 10).toString().replace('.', ',') + ' bb';
};
export const pctStr = (x: number, d = 0) => (x * 100).toFixed(d).replace('.', ',') + '%';
