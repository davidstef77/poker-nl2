# Poker NL2 — Școala (RO)

**Aplicația live: https://davidstef77.github.io/poker-nl2/** (merge și offline după prima vizită; se poate instala ca aplicație din browser).

Aplicație statică (Vite + React + TS) pentru învățat Texas Hold'em cash NL2 6-max. Fără backend, fără bani reali.

```
npm install
npm run dev      # http://localhost:5173
npm test         # Vitest: evaluator, equity, pot odds, motor de mână
npm run build    # dist/ — deploy pe Netlify / Vercel / GitHub Pages (base './', HashRouter)
```

## Arhitectură
- `src/engine/` — cărți, evaluator 7 cărți, range parser, equity Monte Carlo (+ Web Worker), pot odds, motor de mână (side pots, all-in, showdown).
- `src/bots/` — boți (tight / loose / agresiv / calling station), analiza situației și sfaturile Antrenorului, EV aproximativ.
- `src/data/` — **range-uri (`ranges.ts`, editabile)**, lecții (`lessons1.ts`, `lessons2.ts`), conținut de referință.
- `src/ui/` — Învață, Practică (masă, review, statistici, replay), Referință (rută `#/referinta`, deschisibilă în fereastră separată).
- Persistență: `localStorage` (prefix `pokernl2:`). PWA: `public/manifest.webmanifest` + `public/sw.js` (activ doar în build).
