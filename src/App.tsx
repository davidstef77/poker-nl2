import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import Practice from './ui/practice/Practice';
import Reference from './ui/reference/Reference';
import Learn from './ui/learn/Learn';
import Today from './ui/Today';
import { usePersistent } from './store';

export default function App() {
  const [light, setLight] = usePersistent<boolean>('light', false);
  const loc = useLocation();
  const popup = new URLSearchParams(loc.search).has('popup');
  useEffect(() => { document.documentElement.classList.toggle('light', light); }, [light]);

  const openRef = () => window.open(location.pathname + '#/referinta?popup=1', 'referinta', 'width=520,height=860');

  return (
    <>
      {!popup && (
        <nav className="topnav">
          <span className="brand">♠ Poker <b>NL2</b></span>
          <NavLink className="nav" to="/azi">Azi</NavLink>
          <NavLink className="nav" to="/invata">Învață</NavLink>
          <NavLink className="nav" to="/practica">Practică</NavLink>
          <NavLink className="nav" to="/referinta">Referință</NavLink>
          <span className="grow" />
          <button className="small ref-btn" onClick={openRef} title="Deschide Referința într-o fereastră separată (al doilea monitor)">Referința în fereastră nouă</button>
          <button className="small" onClick={() => setLight(!light)} aria-label="Schimbă tema">{light ? '🌙' : '☀️'}</button>
        </nav>
      )}
      <Routes>
        <Route path="/" element={<Navigate to="/azi" replace />} />
        <Route path="/azi" element={<Today />} />
        <Route path="/invata/*" element={<Learn />} />
        <Route path="/practica" element={<Practice />} />
        <Route path="/referinta" element={<Reference compact={popup} />} />
        <Route path="*" element={<Navigate to="/azi" replace />} />
      </Routes>
    </>
  );
}
