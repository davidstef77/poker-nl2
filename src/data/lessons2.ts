import type { Lesson } from './lessons';

export const LESSONS_2: Lesson[] = [
  {
    id: 'potodds',
    titlu: 'Pot odds, equity, outs, regula 2 și 4',
    blocuri: [
      { p: '**Equity** = cât din pot îți „aparține” statistic — probabilitatea de a câștiga la showdown.' },
      { p: '**Pot odds** = cât trebuie să plătești raportat la pot-ul final. Formula equity necesar: **call / (pot + pariu + call)**.' },
      { ex: 'Pot 10bb, adversarul pariază 5bb. Trebuie să plătești 5 pentru un pot final de 20 → 5/20 = **25%**. Dacă ai peste 25% equity, call-ul e profitabil pe termen lung.' },
      { p: 'Repere utile: pariu 1/3 pot → 20%; 1/2 pot → 25%; 2/3 pot → ~28,5%; pot → 33%.' },
      { p: '**Outs** = cărțile care îți fac mâna câștigătoare. Flush draw = 9 outs (13 cărți de culoare − 4 văzute). OESD = 8, gutshot = 4.' },
      { p: '**Regula 2 și 4**: pe flop, outs × 4 ≈ % să lovești până la river (dacă vezi ambele cărți); pe turn, outs × 2 ≈ % pentru river.' },
      { ex: 'Flush draw pe turn: 9 × 2 = 18% (exact 19,6%). Adversarul pariază pot → ai nevoie de 33%. Fold (dacă nu ai implied odds mari).' },
      { p: '**Implied odds**: când lovești, poți câștiga mai mult pe străzile următoare. Contează mai ales cu draw-uri ascunse și stack-uri adânci — dar nu te baza pe ele cu draw-uri evidente.' },
    ],
    quiz: [
      { q: 'Pot 20bb, adversarul pariază 10bb. Ce equity îți trebuie pentru call?', opts: ['25%', '33%', '50%'], c: 0, e: '10 / (20 + 10 + 10) = 10/40 = 25%.' },
      { q: 'Ai OESD pe flop (8 outs). Cât e aproximativ șansa până la river?', opts: ['16%', '32%', '8%'], c: 1, e: '8 × 4 = 32% (exact 31,5%).' },
      { q: 'Pe turn ai flush draw. Adversarul pariază jumătate de pot. Call?', opts: ['Da, ai ~18% > 25% necesar', 'La limită/nu fără implied odds: 18% < 25%', 'Da, mereu se plătește draw-ul'], c: 1, e: 'Necesar 25%, ai ~18–20%. Doar implied odds bune (adversar care plătește mult dacă lovești) pot justifica.' },
      { q: 'Pot 6bb, pariu 6bb (pot-sized). Equity necesar?', opts: ['50%', '33%', '25%'], c: 1, e: '6 / (6 + 6 + 6) = 33%.' },
      { q: 'Câte outs are un gutshot?', opts: ['4', '8', '9'], c: 0, e: 'O singură valoare completează chinta: 4 cărți.' },
    ],
  },
  {
    id: 'cbet',
    titlu: 'C-bet, textura board-ului, value vs bluff, sizing',
    blocuri: [
      { p: '**C-bet** (continuation bet): ai făcut raise preflop și pariezi pe flop. Funcționează pentru că range-ul tău e mai puternic decât al celui care a dat call.' },
      { p: '**Textura** decide frecvența și mărimea:' },
      { p: '• **Uscat** (K♠ 7♦ 2♣): puține draw-uri, favorizează agresorul → c-bet des, mic (25–33% pot).\n• **Ud/coordonat** (J♥ T♥ 8♣): multe draw-uri, lovește range-ul celui care a plătit → c-bet mai rar, dar mai mare (50–75%) cu mâini bune și draw-uri.\n• **Pereche pe board** (8♣ 8♦ 3♠): c-bet mic des.\n• **Monoton** (3 de aceeași culoare): atenție, c-bet mic, cu prudență.' },
      { p: '**Value bet**: pariezi când **mâini mai slabe** te plătesc. **Bluff**: pariezi când **mâini mai bune** dau fold. Dacă doar mâini mai bune te plătesc și doar mai slabe dau fold, pariul nu are sens → check.' },
      { p: '**Multiway** (3+ jucători): c-bet doar cu mâini bune / draw-uri puternice. Probabilitatea ca cineva să fi lovit crește mult.' },
      { ex: 'Ai deschis de pe BTN cu A♦ Q♣, BB plătește. Flop K♠ 7♦ 2♣. C-bet 1/3 pot: BB dă fold des cu mâini care au ratat; ai și overcards + backdoor-uri.' },
      { p: '**La NL2**: jucătorii plătesc prea mult și blufează prea puțin. Deci: **pariază mai mare pentru valoare, blufează mai puțin**, mai ales pe river.' },
    ],
    quiz: [
      { q: 'Ai deschis CO, BTN plătește. Flop Q♥ J♥ T♣. Ai A♣ A♠. Cum joci?', opts: ['C-bet mic 25%', 'Bet mai mare (60–75%) pentru valoare și protecție', 'Check-fold'], c: 1, e: 'Board foarte ud: multe draw-uri de taxat; perechea de ași e încă adesea în față.' },
      { q: 'Flop K♠ 7♦ 2♣ heads-up, ai fost agresorul preflop. Ce sizing de c-bet?', opts: ['25–33% pot', 'Pot', 'Overbet'], c: 0, e: 'Board uscat care favorizează range-ul tău: un pariu mic atinge același scop, riscând mai puțin.' },
      { q: 'Pe river ai o mână medie; crezi că adversarul plătește doar cu mâini mai bune. Ce faci?', opts: ['Value bet', 'Check', 'All-in'], c: 1, e: 'Dacă nu ești plătit de mâini mai slabe, pariul nu e pentru valoare și nici bluff eficient.' },
      { q: 'Vs un calling station, ce ajustare faci?', opts: ['Blufezi mai des', 'Pariezi mai mare pentru valoare, blufezi rar', 'Joci la fel'], c: 1, e: 'Nu dă fold, dar plătește — exploatezi cu valoare.' },
    ],
  },
  {
    id: 'bankroll',
    titlu: 'Bankroll, tilt, sesiuni, disciplină',
    blocuri: [
      { p: '**Bankroll** = banii dedicați pokerului, separat de banii de trai. Pentru NL2: minim **30 buy-in-uri (60 $)**, ideal 40–50.' },
      { p: '**Variația** e mare: chiar și un jucător profitabil are perioade de 10–20 buy-in-uri pierdute. Cu bankroll mic, o perioadă proastă te scoate din joc.' },
      { p: '**Urcare**: la NL5 când ai 30+ BI pentru NL5 și un win-rate dovedit pe un eșantion decent. **Coborâre**: sub ~20 BI pentru nivelul curent.' },
      { p: '**Tilt**: deciziile emoționale după bad beat-uri sau pierderi. Semne: joci mâini pe care nu le-ai juca, vrei să „recuperezi”, crești miza. Soluții: stop-loss de 3 BI pe sesiune, pauze, respirație, sesiuni planificate.' },
      { p: '**Sesiune bună**: obiectiv clar (ex. „mă concentrez pe c-bet”), 1–2 mese la început, durată fixă, review după (mâinile marcate pentru studiu).' },
      { ex: 'Judecă-te după **calitatea deciziilor**, nu după rezultatul unei sesiuni. O decizie bună poate pierde, una proastă poate câștiga — pe termen lung contează doar EV-ul.' },
    ],
    quiz: [
      { q: 'Câte buy-in-uri minim pentru NL2?', opts: ['5', '30', '100'], c: 1, e: '30 BI = 60 $ e minimul recomandat; mai mult e mai sigur.' },
      { q: 'Ai pierdut 3 BI în ultima oră și te simți frustrat. Ce faci?', opts: ['Urci la NL5 să recuperezi', 'Oprești sesiunea', 'Mai deschizi 2 mese'], c: 1, e: 'Stop-loss: oprește-te; deciziile pe tilt costă mult.' },
      { q: 'Ce măsoară progresul real pe termen scurt?', opts: ['Câștigul sesiunii', 'Calitatea deciziilor (review)', 'Numărul de mâini câștigate'], c: 1, e: 'Rezultatele pe termen scurt sunt dominate de noroc.' },
    ],
  },
  {
    id: 'greseli',
    titlu: 'Greșeli tipice la NL2 și cum îi exploatezi pe alții',
    blocuri: [
      { p: '**Greșelile tale de evitat:**' },
      { p: '• **Call prea mult** — „poate blufează”. La NL2, un raise pe turn/river de la un jucător pasiv = aproape mereu mână mare.\n• **Limp** — intră cu raise sau dă fold.\n• **Prea multe mâini** — K8o, Q9o din poziții timpurii sunt pierzătoare.\n• **Fit-or-fold prost** — să dai mereu fold când ratezi flop-ul, dar și să nu dai niciodată fold cu top pair. Echilibru: c-bet pe board-uri bune, renunță când întâmpini rezistență.\n• **Bluff-uri pe river vs calling stations.**\n• **Slowplay excesiv** — cu mâini mari, pariază! Ceilalți plătesc.\n• **Jocul pe tilt și peste bankroll.**' },
      { p: '**Cum exploatezi micro-stakes-ul:**' },
      { p: '• **Value bet gros**: mărimi mari cu mâini bune; vei fi plătit de top pair-uri slabe.\n• **Izolează limperii** cu raise în poziție.\n• **Respectă agresivitatea**: când un jucător pasiv devine agresiv, dă fold cu one-pair.\n• **Fură blind-urile** de pe CO/BTN — mulți dau fold prea des în blinds.\n• **Folosește notele/stilurile**: nit → fold la raise-urile lui; fish → value; LAG → prinde-l cu mâini bune.' },
      { ex: 'Ai TPTK, river: jucătorul care doar a plătit până acum face brusc raise mare. Statistic, la NL2, el are aproape mereu două perechi, set sau mai bine. Fold-ul „dureros” e de obicei corect.' },
    ],
    quiz: [
      { q: 'Un jucător pasiv face check-raise pe river. Ai top pair. Ce faci de obicei la NL2?', opts: ['Call — poate blufează', 'Fold', 'Re-raise all-in'], c: 1, e: 'Agresivitatea târzie de la jucători pasivi la NL2 e foarte puternică.' },
      { q: 'Doi jucători fac limp, tu ești pe BTN cu A♠ J♦. Ce faci?', opts: ['Limp și tu', 'Raise de izolare (~6bb)', 'Fold'], c: 1, e: '4bb + 1bb/limper: izolezi jucători slabi, în poziție, cu o mână bună.' },
      { q: 'Ai flopat un set vs un calling station. Cum joci?', opts: ['Slowplay, check', 'Pariezi mare pe fiecare stradă', 'Bet mic ca să nu se sperie'], c: 1, e: 'Calling station-ul plătește — extrage maximum.' },
    ],
  },
  {
    id: 'glosar',
    titlu: 'Glosar și statistici (HUD)',
    blocuri: [
      { p: 'Termenii de bază pe care îi vei întâlni pe forumuri, în video-uri și în statistici (HUD-uri):' },
      { glossary: true },
      { p: '**Ținte pentru un jucător solid la NL2 6-max**: VPIP 20–26%, PFR 16–22%, 3-bet 6–9%, WTSD 25–32%, W$SD > 50%. Le vezi și în tab-ul Statistici din Practică, calculate din mâinile tale.' },
    ],
    quiz: [
      { q: 'Ce înseamnă VPIP 45% și PFR 8%?', opts: ['Jucător strâns-agresiv', 'Jucător foarte larg și pasiv (fish/calling station)', 'Jucător profesionist'], c: 1, e: 'Intră în aproape jumătate din pot-uri, dar rar cu raise.' },
      { q: 'Ce e un c-bet?', opts: ['Pariu pe flop al agresorului preflop', 'Un call pe river', 'Un raise preflop'], c: 0, e: 'Continuation bet: continui agresivitatea de preflop.' },
      { q: 'WTSD măsoară…', opts: ['Câte pot-uri câștigi', 'Cât de des ajungi la showdown după ce ai văzut flop-ul', 'Câte 3-bet-uri faci'], c: 1, e: 'Went To ShowDown — un WTSD foarte mare indică plătit prea mult.' },
    ],
  },
];
