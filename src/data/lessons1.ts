import type { Lesson } from './lessons';

export const LESSONS_1: Lesson[] = [
  {
    id: 'reguli',
    titlu: 'Regulile și ierarhia mâinilor',
    blocuri: [
      { p: 'În Texas Hold\'em fiecare jucător primește **2 cărți private** (hole cards). Pe masă apar până la **5 cărți comune** (board). La final, fiecare își face **cea mai bună mână de 5 cărți** din cele 7 disponibile — poți folosi 2, 1 sau chiar 0 cărți din mână.' },
      { p: 'Ierarhia, de la cea mai puternică la cea mai slabă:' },
      { ranking: true },
      { p: '**Kicker-ul** departajează: pe board K-9-5-3-2, mâna **A-K** (pereche de popi, kicker A) bate **K-Q** (pereche de popi, kicker Q).' },
      { ex: 'Board: A♠ K♠ 7♦ 7♣ 2♥. Tu: A♦ Q♣ → două perechi (ași și șeptari), kicker K. Adversar: K♦ K♥ → full house (popi cu șeptari). Adversarul câștigă.' },
      { p: 'Culorile **nu au ierarhie**: dacă două mâini sunt identice ca rang, pot-ul se împarte (split pot). Asul poate fi și carte mică doar în chinta A-2-3-4-5 („roata”).' },
    ],
    quiz: [
      { q: 'Ce bate: culoare (flush) sau chintă (straight)?', opts: ['Culoarea', 'Chinta', 'Sunt egale'], c: 0, e: 'Culoarea e mai rară decât chinta, deci e mai puternică.' },
      { q: 'Board: Q♠ Q♦ 8♣ 5♥ 2♠. Tu ai A♣ 8♦. Ce mână ai?', opts: ['Pereche de dame', 'Două perechi, dame și opturi', 'Full house'], c: 1, e: 'Perechea de dame de pe board + perechea de opturi = două perechi, cu A kicker.' },
      { q: 'Board: A♥ K♥ Q♥ J♥ T♥. Tu ai 2♣ 3♦, adversarul A♠ A♦. Cine câștigă?', opts: ['Adversarul', 'Tu', 'Split pot'], c: 2, e: 'Board-ul e chintă roială — cea mai bună mână posibilă; ambii o „joacă”, deci pot-ul se împarte.' },
      { q: 'Câte cărți formează mâna finală?', opts: ['7', '5', '2'], c: 1, e: 'Mereu cele mai bune 5 din cele 7 cărți disponibile.' },
    ],
  },
  {
    id: 'flux',
    titlu: 'Fluxul unei mâini',
    blocuri: [
      { p: '**Blinds**: înainte de împărțire, jucătorul din stânga butonului pune **small blind** (SB, 0,5bb), următorul **big blind** (BB, 1bb). La NL2 blind-urile sunt 0,01/0,02 $; un stack complet este 100bb = 2 $.' },
      { p: '**Preflop**: fiecare primește 2 cărți. Vorbește primul jucătorul din stânga BB (UTG). Opțiuni: fold, call (plătești BB-ul) sau raise. BB-ul vorbește ultimul și, dacă nimeni n-a ridicat, are „opțiunea” de check sau raise.' },
      { p: '**Flop**: 3 cărți comune. Runda de pariuri începe cu primul jucător activ din stânga butonului. Opțiuni fără pariu: check sau bet; cu pariu: fold, call, raise.' },
      { p: '**Turn**: a 4-a carte. **River**: a 5-a carte. Fiecare are o rundă de pariuri.' },
      { p: '**Showdown**: dacă după river rămân minim doi jucători, se arată cărțile; cea mai bună mână câștigă. Dacă toți ceilalți dau fold, ultimul rămas ia pot-ul fără să arate.' },
      { ex: 'No-Limit: poți paria oricât, până la tot stack-ul (all-in). Raise-ul minim = mărimea ultimului pariu/raise. Ex: pariu 4bb → raise-ul minim e la 8bb.' },
      { p: '**Side pot**: dacă cineva intră all-in cu mai puțini bani, poate câștiga doar cât a pus el de la fiecare jucător; restul se joacă într-un pot separat între ceilalți.' },
    ],
    quiz: [
      { q: 'Cine vorbește primul preflop la o masă de 6?', opts: ['Small blind', 'Jucătorul din stânga big blind-ului (UTG)', 'Butonul'], c: 1, e: 'Preflop, blind-urile au pus deja bani, deci acțiunea începe după BB — la UTG.' },
      { q: 'Cine vorbește primul pe flop?', opts: ['UTG', 'Primul jucător activ din stânga butonului', 'Cel care a făcut raise preflop'], c: 1, e: 'Postflop, ordinea începe din stânga butonului (SB, apoi BB...). Butonul vorbește ultimul.' },
      { q: 'Pariu de 6bb. Care e raise-ul minim?', opts: ['La 9bb', 'La 12bb', 'La 7bb'], c: 1, e: 'Raise-ul trebuie să crească cel puțin cu mărimea ultimului pariu: 6 + 6 = 12bb.' },
      { q: 'Tu ai 50bb all-in, doi adversari au câte 100bb și plătesc. Cât poți câștiga maxim?', opts: ['150bb', '250bb', '100bb'], c: 0, e: 'Main pot = 50bb × 3 = 150bb. Restul pariurilor dintre ceilalți doi formează side pot-ul.' },
    ],
  },
  {
    id: 'pozitii',
    titlu: 'Pozițiile la masa de 6',
    blocuri: [
      { p: 'În ordinea în care vorbesc preflop: **UTG** (Under the Gun), **HJ** (Hijack), **CO** (Cutoff), **BTN** (Butonul), **SB**, **BB**.' },
      { p: '**De ce contează poziția?** Postflop, jucătorul care vorbește ultimul vede ce fac ceilalți înainte să decidă. Are mai multă informație, controlează mărimea pot-ului, poate lua pot-uri cu bluff-uri ieftine și extrage mai multă valoare.' },
      { p: 'Consecința: **cu cât ești mai aproape de buton, cu atât poți juca mai multe mâini**. Din UTG mai sunt 5 jucători după tine care pot avea mâini mari; de pe BTN doar blind-urile.' },
      { ex: 'Butonul e cea mai profitabilă poziție la orice masă. Blind-urile sunt singurele poziții în care pierzi bani pe termen lung (chiar și jucătorii buni) — scopul e să pierzi cât mai puțin acolo.' },
      { p: '**IP** = in position (vorbești după adversar postflop); **OOP** = out of position. Din SB/BB vei fi aproape mereu OOP.' },
    ],
    quiz: [
      { q: 'Care e cea mai bună poziție postflop?', opts: ['UTG', 'BTN', 'BB'], c: 1, e: 'Butonul vorbește ultimul pe flop, turn și river.' },
      { q: 'De ce joci mai puține mâini din UTG?', opts: ['Pentru că plătești blind', 'Pentru că mai sunt 5 jucători după tine care pot avea mâini mari și vei fi des fără poziție', 'Regulile o cer'], c: 1, e: 'Mai mulți jucători după tine = șanse mai mari să întâlnești o mână puternică + dezavantaj pozițional.' },
      { q: 'Ce poziție e imediat înaintea butonului?', opts: ['HJ', 'CO', 'SB'], c: 1, e: 'Cutoff — „taie” butonul. A doua cea mai bună poziție.' },
    ],
  },
  {
    id: 'rfi',
    titlu: 'Range-uri preflop de deschidere (RFI)',
    blocuri: [
      { p: '**RFI (Raise First In)**: când toți dinaintea ta au dat fold, ai două opțiuni: **raise sau fold**. Nu face limp (call la BB) — pierzi inițiativa și lași blind-urile să vadă flop-ul ieftin.' },
      { p: 'Mărime: **2,5bb** din UTG/HJ/CO/BTN, **3bb** din SB. La NL2 merge și 3bb peste tot.' },
      { p: 'Grila 13×13: diagonala = perechile; **deasupra** = suited (s, aceeași culoare); **dedesubt** = offsuit (o). Auriu = deschizi cu raise.' },
      { range: 'rfi' },
      { p: 'Aproximativ: UTG ~15%, HJ ~19%, CO ~27%, BTN ~44%, SB ~30% din mâini. Observă cum range-ul se lărgește spre buton.' },
      { ex: 'Mâinile suited și conectate (ex. 87s, 65s) joacă mai bine decât cele offsuit: fac chinte și culori. K7o arată bine, dar e o capcană din poziții timpurii — face des „top pair cu kicker prost”.' },
      { p: 'Range-urile sunt în fișierul `src/data/ranges.ts` și pot fi editate.' },
    ],
    quiz: [
      { q: 'Ești UTG cu K♠ J♦ (KJo). Ce faci?', opts: ['Raise', 'Limp', 'Fold'], c: 2, e: 'KJo nu e în range-ul UTG (doar KQo dintre broadway-urile offsuit). Mulți jucători după tine au AK, KQ, AJ care o domină.' },
      { q: 'Ești BTN, toți au dat fold, ai 9♥ 7♥ (97s). Ce faci?', opts: ['Raise 2,5bb', 'Fold', 'Limp'], c: 0, e: '97s e în range-ul de buton: doar blind-urile rămân, iar tu vei avea poziție.' },
      { q: 'De ce nu facem limp când suntem primii în pot?', opts: ['E interzis', 'Pierdem inițiativa și nu putem câștiga pot-ul preflop; invităm mai mulți jucători', 'Costă prea mult'], c: 1, e: 'Raise-ul îți dă două moduri de a câștiga: toți dau fold sau câștigi postflop cu inițiativă.' },
      { q: 'Cât de mare e un deschidere standard de pe CO?', opts: ['1bb', '2,5bb', '6bb'], c: 1, e: '2–2,5bb e standard la 6-max; 3bb e OK la NL2.' },
      { q: 'Ești CO cu A♣ 5♣. Ce faci?', opts: ['Raise', 'Fold', 'Limp'], c: 0, e: 'Toți A2s+ sunt în range-ul CO: asul suited face culori de top și blocare.' },
    ],
  },
  {
    id: 'vsraise',
    titlu: 'Cum răspunzi la un raise; jocul din blinds',
    blocuri: [
      { p: 'Când cineva a deschis deja, ai trei opțiuni: **fold, call sau 3-bet**. Range-urile se strâng mult: nu mai concurezi cu „orice mână”, ci cu range-ul lui de deschidere.' },
      { p: '**3-bet pentru valoare**: QQ+, AK contra deschiderilor timpurii; TT+, AQs+, AQo+ contra celor târzii. **3-bet bluff** (în poziție, vs CO/BTN): A5s, A4s — blochează AA/AK și au equity când sunt plătite.' },
      { p: '**Call**: perechi (pentru set — ~12% să faci set pe flop), suited broadways și suited connectors, de preferat **în poziție**.' },
      { range: 'vsRaise' },
      { p: '**Mărime 3-bet**: 3× raise-ul în poziție, 4× fără poziție (din blinds).' },
      { p: '**Small blind**: joacă „3-bet sau fold” — call-ul din SB te lasă fără poziție și invită BB-ul ieftin.' },
      { p: '**Big blind**: ai deja 1bb în pot, deci primești preț bun (vs 2,5bb trebuie să plătești 1,5bb pentru un pot de 5,5bb → ~27% equity necesar). Apără larg vs butonul, mai strâns vs UTG.' },
      { ex: 'La NL2, când cineva face 3-bet, de cele mai multe ori are QQ+/AK. Dă fold mai des decât ți-ar spune teoria la 3-bet-uri (vezi grila „Vs 3-bet” din Referință).' },
    ],
    quiz: [
      { q: 'UTG deschide, tu ești pe BTN cu Q♠ Q♦. Ce faci?', opts: ['3-bet', 'Call', 'Fold'], c: 0, e: 'QQ e în range-ul de 3-bet pentru valoare chiar și vs UTG.' },
      { q: 'BTN deschide 2,5bb, ești SB cu K♣ J♣. Ce faci?', opts: ['Call', '3-bet', 'Fold'], c: 1, e: 'Din SB vs BTN joci 3-bet sau fold; KJs e în range-ul de 3-bet vs pozițiile târzii.' },
      { q: 'CO deschide 2,5bb, ești BB cu 7♠ 6♠. Ce faci?', opts: ['Call', 'Fold', '3-bet'], c: 0, e: 'Ai preț excelent și o mână care joacă bine — call (apărare BB).' },
      { q: 'Ce mărime de 3-bet folosești din BB vs un open de 2,5bb?', opts: ['~7,5bb', '~10bb', '~5bb'], c: 1, e: 'Fără poziție: 4× → 10bb.' },
    ],
  },
];
