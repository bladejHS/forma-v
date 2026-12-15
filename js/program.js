// The 16-week hypertrophy and aesthetics program ("Program hipertrofie & estetică"), as written in Madalin's PDF.

export const GROUPS = {
  back: { name: 'Spate', base: 17, top: 21, pri: true },
  ldelt: { name: 'Deltoid lateral', base: 11, top: 15, pri: true },
  rdelt: { name: 'Deltoid posterior', base: 5, top: 5 },
  chest: { name: 'Piept', base: 16, top: 17 },
  biceps: { name: 'Biceps', base: 11, top: 11 },
  triceps: { name: 'Triceps', base: 9, top: 9 },
  quads: { name: 'Cvadriceps', base: 16, top: 16, leg: true },
  hams: { name: 'Ischiogambieri', base: 10, top: 10, leg: true },
  glutes: { name: 'Fesieri', base: 6, top: 6, leg: true },
  calves: { name: 'Gambe', base: 8, top: 8, leg: true },
  abs: { name: 'Abdomen', base: 6, top: 6 },
  adductors: { name: 'Adductori', base: 3, top: 3, leg: true },
};

const X = (id, name, sets, reps, rir, rest, groups, extra = {}) => ({ id, name, sets, reps, rir, rest, groups, kind: 'iso', inc: 2.5, ...extra });

export const DAYS = [
  {
    n: 1, key: 'upperA', name: 'Upper A', sub: 'Spate lățime + piept', focus: 'Lățimea spatelui, piept superior, deltoid lateral', min: '65–75', img: 'upper',
    tip: 'Încălzire: 5 min bicicletă + 2 seturi ușoare (50% și 75%) la primele două exerciții.',
    ex: [
      X('latPd', 'Lat Pulldown', 4, [8, 12], [1, 2], 150, ['back'], { kind: 'heavy', grip: 'priză neutră sau medie', bonus: [1, 1, 2], cue: 'Pornește din stretch complet sus, umerii ridicați. Trage coatele spre buzunare. Fără balans.' }),
      X('incDb', 'Incline Dumbbell Press (30°)', 4, [6, 10], [1, 2], 150, ['chest'], { kind: 'heavy', inc: 2, upper: true, bonus: [1, 1, 1], swap: { id: 'incBb', name: 'Incline Barbell Bench', inc: 2.5 }, cue: 'Coboară adânc, ganterele la nivelul pieptului superior. Scapulele strânse, picioarele ferm.' }),
      X('tbar', 'Chest-Supported T-Bar Row', 3, [8, 12], [1, 2], 120, ['back'], { kind: 'heavy', cue: 'Pieptul lipit de pernă tot setul. Trage spre șold, pauză 1 s sus.' }),
      X('flyLH', 'Cable Fly (de jos în sus)', 3, [12, 15], [1, 1], 90, ['chest'], { inc: 1.25, cue: 'Pentru pieptul superior. Stretch maxim jos, mâinile se întâlnesc la nivelul bărbiei.' }),
      X('latCab1', 'Cable Lateral Raise (unilateral)', 4, [12, 20], [0, 1], 75, ['ldelt'], { inc: 1.25, bonus: [1, 1, 2], cue: 'Cablul trece prin spatele corpului = tensiune în stretch. Ridică până la umăr, nu mai sus.' }),
      X('ohTri', 'Overhead Cable Triceps Extension', 3, [10, 15], [1, 1], 90, ['triceps'], { inc: 1.25, cue: 'Capul lung al tricepsului lucrează în stretch. Coatele fixe, coboară adânc.' }),
      X('bayes', 'Bayesian Cable Curl', 3, [10, 15], [0, 1], 90, ['biceps'], { inc: 1.25, cue: 'Cu spatele la cablu, brațul în spate. Ultimul set: parțiale lungi după eșec.' }),
    ],
  },
  {
    n: 2, key: 'lowerA', name: 'Lower A', sub: 'Cvadriceps', focus: 'Cvadriceps, ischiogambieri, gambe, abdomen', min: '60–70', img: 'lower', cardio: '10 min bicicletă după',
    tip: 'Leg press: coboară până unde bazinul începe să se ridice de pe scaun, nu mai jos.',
    ex: [
      X('hack', 'Hack Squat (mașină)', 4, [6, 10], [1, 2], 180, ['quads'], { kind: 'heavy', inc: 5, swap: { id: 'backSq', name: 'Back Squat', inc: 2.5 }, cue: 'Coboară adânc, controlat. Genunchii merg peste vârfuri.' }),
      X('sLegCurl', 'Seated Leg Curl', 4, [8, 12], [1, 1], 90, ['hams'], { cue: 'Aplecat ușor în față = ischiogambierii mai întinși = stimul mai mare. Excentrică 3 s.' }),
      X('lpLow', 'Leg Press (picioare mijloc-jos)', 3, [10, 15], [1, 2], 120, ['quads'], { kind: 'compound', inc: 5, cue: 'Fesierii nu se ridică de pe scaun. Nu bloca genunchii sus.' }),
      X('legExt1', 'Leg Extension', 3, [12, 20], [0, 0], 90, ['quads'], { cue: 'Pauză 1 s sus. Ultimul set: drop set −30%.' }),
      X('sCalf', 'Seated Calf Raise', 4, [10, 15], [0, 1], 60, ['calves'], { cue: 'Pauză 2 s jos în stretch. Fără sărituri.' }),
      X('cCrunch', 'Cable Crunch', 3, [10, 15], [1, 1], 60, ['abs'], { cue: 'Rotunjești toracele, nu tragi din șold. Șoldurile rămân fixe.' }),
    ],
  },
  {
    n: 3, key: 'upperB', name: 'Upper B', sub: 'Umeri + spate grosime', focus: 'Deltoizi, grosimea spatelui, piept, brațe', min: '65–75', img: 'pull',
    tip: 'Încălzire: 5 min bicicletă + 2 seturi ușoare la presa pentru umeri.',
    ex: [
      X('mPress', 'Machine Shoulder Press (spătar)', 3, [8, 12], [1, 2], 120, [], { kind: 'heavy', cue: 'Spatele lipit, fără arcuire lombară. Coboară sub nivelul urechilor.' }),
      X('sRow', 'Seated Cable Row (priză largă, coate la 45°)', 4, [8, 12], [1, 2], 120, ['back'], { kind: 'heavy', cue: 'Pentru trapez mijlociu și romboizi. Pieptul sus, trunchiul fix — nu te legăna.' }),
      X('cPress', 'Machine Chest Press / Flat DB Press', 3, [8, 12], [1, 2], 120, ['chest'], { kind: 'heavy', cue: 'Stretch controlat jos, scapulele retrase.' }),
      X('latCab2', 'Cable Lateral Raise', 4, [12, 20], [0, 1], 75, ['ldelt'], { inc: 1.25, bonus: [1, 1, 1], cue: 'Ca în Ziua 1. Ultimele 2 seturi: parțiale în jumătatea de jos.' }),
      X('rPec1', 'Reverse Pec Deck', 2, [15, 20], [0, 0], 60, ['rdelt'], { cue: 'Brațele largi: împinge mâinile spre pereți, nu înapoi.' }),
      X('dips', 'Dips (asistate sau cu greutate)', 3, [8, 12], [1, 2], 120, ['chest', 'triceps'], { kind: 'heavy', bw: true, cue: 'Trunchiul ușor înclinat. Coboară până la stretch în piept, fără durere în umăr.' }),
      X('incCurl', 'Incline Dumbbell Curl', 3, [10, 12], [1, 1], 90, ['biceps'], { inc: 1, cue: 'Bancă la 45–60°, brațele atârnă în spate = stretch maxim pe biceps.' }),
    ],
  },
  {
    n: 4, key: 'lowerB', name: 'Lower B', sub: 'Ischiogambieri + fesieri', focus: 'Ischiogambieri, fesieri, cvadriceps, adductori', min: '60–70', img: 'lower', cardio: '10 min bicicletă după',
    tip: 'Dacă sesiunea trece de 75 min, scoate Hip Adduction în săptămânile 1–5.',
    ex: [
      X('rdl', 'Romanian Deadlift', 3, [6, 10], [2, 2], 150, ['hams'], { kind: 'heavy', cue: 'Șoldurile împing înapoi, bara aproape de picioare, spatele neutru. Coboară până simți stretch puternic.' }),
      X('lLegCurl', 'Lying Leg Curl', 3, [8, 12], [1, 1], 90, ['hams'], { cue: 'Șoldurile apăsate în pernă. Excentrică 3 s.' }),
      X('hipT', 'Barbell / Machine Hip Thrust', 3, [8, 12], [1, 2], 120, ['glutes'], { kind: 'heavy', inc: 5, cue: 'Bărbia în piept, coastele jos, extensia vine din șold. Pauză 1 s sus.' }),
      X('lpHigh', 'Leg Press (picioare sus, larg)', 3, [10, 15], [1, 2], 120, ['quads', 'glutes'], { kind: 'compound', inc: 5, cue: 'Accent pe fesieri și adductori.' }),
      X('legExt2', 'Leg Extension', 3, [12, 20], [0, 1], 90, ['quads'], { cue: 'Lean back ușor pentru stretch pe rectus femoris.' }),
      X('adduct', 'Hip Adduction (mașină)', 3, [12, 20], [1, 1], 60, ['adductors'], { optional: 5, cue: 'Adductorii dau grosime coapsei văzută din față.' }),
      X('lpCalf', 'Calf Raise pe Leg Press', 4, [12, 20], [0, 1], 60, ['calves'], { inc: 5, cue: 'Fără încărcare pe coloană. Stretch 2 s jos.' }),
      X('hKnee', 'Hanging Knee Raise', 3, [10, 15], [1, 1], 60, ['abs'], { bw: true, cue: 'Ridică bazinul, nu doar genunchii. Fără balans.' }),
    ],
  },
  {
    n: 5, key: 'pullV', name: 'Pull + Delts + Brațe', sub: 'Specializare V', focus: 'Specializarea pentru forma în V', min: '65–75', img: 'hero',
    tip: 'Superset-urile între antagoniști scurtează sesiunea la ~60 min fără să piardă stimul.',
    ex: [
      X('pullup', 'Pull-up (asistat dacă e nevoie)', 3, [6, 10], [1, 2], 150, ['back'], { kind: 'heavy', bw: true, bonus: [1, 1, 1], cue: 'Atârnare completă jos. Peste 10 curate, adaugă greutate cu centura.' }),
      X('saRow', 'Single-Arm Cable Row (cablu jos)', 3, [10, 12], [1, 1], 90, ['back'], { kind: 'compound', bonus: [0, 0, 1], cue: 'Lasă umărul să fie tras înainte în stretch, apoi trage cotul spre șold.' }),
      X('mLat', 'Machine Lateral Raise', 3, [12, 20], [0, 0], 60, ['ldelt'], { bonus: [0, 0, 1], ss: 'A', cue: 'Ultimul set: drop set.' }),
      X('pecDeck', 'Pec Deck Fly', 3, [12, 15], [1, 1], 90, ['chest'], { cue: 'Stretch maxim în spate, fără durere în umăr.' }),
      X('rPec2', 'Reverse Pec Deck', 3, [15, 20], [0, 0], 60, ['rdelt'], { ss: 'A', cue: 'Superset posibil cu Machine Lateral Raise.' }),
      X('ezCurl', 'EZ Bar Curl / Cable Curl', 3, [8, 12], [1, 1], 90, ['biceps'], { ss: 'B', cue: 'Coatele fixe lângă corp.' }),
      X('pushdown', 'Triceps Pushdown (frânghie)', 3, [10, 15], [0, 1], 75, ['triceps'], { ss: 'B', cue: 'Desfaci frânghia jos. Superset posibil cu curl-ul.' }),
      X('preacher', 'Preacher Curl (mașină)', 2, [12, 15], [0, 0], 60, ['biceps'], { cue: 'Excentrică lentă, parțiale lungi la final.' }),
    ],
  },
];

export const WEEKS = 16;

export const PHASES = [
  { from: 1, to: 1, key: 'intro', name: 'Intrare', what: 'Seturile din tabel minus 1 la fiecare exercițiu. RIR 3. Înveți greutățile.' },
  { from: 2, to: 3, key: 'acc', name: 'Acumulare', what: 'Seturile complete. RIR 2 pe compuse, 1 pe izolări.' },
  { from: 4, to: 5, key: 'accPlus', name: 'Acumulare+', what: '+1 set la dorsali, deltoid lateral și piept superior. RIR 1; ultimul set de izolare la eșec.' },
  { from: 6, to: 6, key: 'deload', name: 'Deload', what: 'Jumătate din seturi, aceleași greutăți, RIR 4. Fără eșec.' },
  { from: 7, to: 11, key: 'int', name: 'Bloc 2 · Intensificare', what: 'Back Squat în loc de Hack Squat, Incline Barbell Bench în loc de Incline DB Press. Compusele în 6–8 rep. Săpt. 10–11: +1 set la priorități.' },
  { from: 12, to: 12, key: 'deload', name: 'Deload', what: 'Ca în săptămâna 6. Poze de progres + măsurători.' },
  { from: 13, to: 16, key: 'spec', name: 'Bloc 3 · Specializare V', what: 'Dorsali și deltoid lateral +2 seturi/săpt., piept superior +1. Picioare la volum de menținere (−30%). Săpt. 16: poze finale.' },
];

/** Monday to Sunday: which session (1–5) or rest day the PDF puts on each weekday. */
export const WEEK_MAP = [1, 2, 'z2', 3, 4, 5, 'rest'];
export const REST_DAYS = {
  z2: { name: 'Odihnă / cardio ușor', sub: '30–45 min Zona 2', img: 'cardio' },
  rest: { name: 'Odihnă completă', sub: 'Plimbare', img: 'cardio' },
};
