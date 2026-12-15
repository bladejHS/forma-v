import { DAYS, GROUPS, PHASES, WEEKS, WEEK_MAP, REST_DAYS } from './program.js';

export const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
export const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
export const mondayOf = (s) => { const d = parse(s); const wd = (d.getDay() + 6) % 7; d.setDate(d.getDate() - wd); return iso(d); };
export const weekdayIdx = (s) => (parse(s).getDay() + 6) % 7;

export const weekOf = (start, date) => Math.floor(daysBetween(mondayOf(start), date) / 7) + 1;
export const clampWeek = (w) => Math.min(WEEKS, Math.max(1, w));
export const phaseOf = (week) => PHASES.find((p) => week >= p.from && week <= p.to) ?? PHASES[PHASES.length - 1];

const isCompound = (ex) => ex.kind === 'heavy' || ex.kind === 'compound';
const legOnly = (ex) => ex.groups.length > 0 && ex.groups.every((g) => GROUPS[g].leg);

export function setsFor(ex, week) {
  const p = phaseOf(week).key; const s = ex.sets; const b = ex.bonus ?? [0, 0, 0];
  if (p === 'intro') return Math.max(1, s - 1);
  if (p === 'accPlus') return s + b[0];
  if (p === 'deload') return Math.max(1, Math.ceil(s / 2));
  if (p === 'int') return s + (week >= 10 ? b[1] : 0);
  if (p === 'spec') return legOnly(ex) ? Math.max(2, Math.round(s * 0.7)) : s + b[2];
  return s;
}

export function rirFor(ex, week) {
  const p = phaseOf(week).key;
  if (p === 'intro') return [3, 3];
  if (p === 'deload') return [4, 4];
  if (p === 'acc') return isCompound(ex) ? [2, 2] : [1, 1];
  if (p === 'accPlus') return isCompound(ex) ? [1, 1] : [0, 1];
  return ex.rir;
}

/** What to do for one exercise in a given week: sets, reps, RIR and the block 2 swaps. */
export function prescribe(ex, week) {
  const p = phaseOf(week).key;
  const swapped = ex.swap && week >= 7 && week <= 12;
  const reps = p === 'int' && ex.kind === 'heavy' ? [6, 8] : ex.reps;
  return {
    ...ex,
    id: swapped ? ex.swap.id : ex.id,
    name: swapped ? ex.swap.name : ex.name,
    inc: swapped ? ex.swap.inc : ex.inc,
    base: ex.id,
    sets: setsFor(ex, week),
    reps,
    rir: rirFor(ex, week),
    failLast: p === 'accPlus' && !isCompound(ex),
    deload: p === 'deload',
    skippable: ex.optional != null && week <= ex.optional,
  };
}

export const sessionFor = (n, week) => { const d = DAYS.find((x) => x.n === n); return { ...d, ex: d.ex.map((e) => prescribe(e, week)) }; };

export function plannedVolume(week) {
  const out = Object.fromEntries(Object.keys(GROUPS).map((g) => [g, 0]));
  for (const d of DAYS) for (const e of d.ex) for (const g of e.groups) out[g] += setsFor(e, week);
  return out;
}

const doneSets = (sets) => (sets ?? []).filter((s) => s.done && s.r > 0);

export function doneVolume(logs, week) {
  const out = Object.fromEntries(Object.keys(GROUPS).map((g) => [g, 0]));
  for (const l of logs.filter((x) => x.week === week)) {
    for (const d of DAYS) for (const e of d.ex) {
      const n = doneSets(l.ex[e.id] ?? (e.swap ? l.ex[e.swap.id] : undefined)).length;
      for (const g of e.groups) out[g] += n;
    }
  }
  return out;
}

export const e1rm = (w, r) => (w > 0 && r > 0 ? w * (1 + Math.min(r, 15) / 30) : 0);
export const round = (w, inc) => Math.round(w / inc) * inc;

export function historyOf(logs, id) {
  return logs.filter((l) => doneSets(l.ex[id]).length > 0)
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : (a.start ?? 0) - (b.start ?? 0)))
    .map((l) => { const sets = doneSets(l.ex[id]); return { date: l.date, week: l.week, sets, best: Math.max(...sets.map((s) => e1rm(s.w, s.r))), top: Math.max(...sets.map((s) => s.w)) }; });
}

/**
 * Double progression: the weight goes up only after every working set reached the top of the rep range;
 * a session under the range keeps the weight, two in a row take 5% off to rebuild.
 */
export function recommend(rx, logs) {
  const h = historyOf(logs, rx.id);
  const [lo, hi] = rx.reps;
  if (!h.length) {
    return { tag: 'new', w: null, msg: rx.bw ? `Prima sesiune: câte repetări curate poți, oprește-te la RIR ${rx.rir[0]}.` : `Prima sesiune: alege greutatea cu care ajungi la ${hi} rep cu RIR ${rx.rir[0]}. Încălzire la 50% și 75%.` };
  }
  const last = h[h.length - 1]; const w = last.top;
  const working = last.sets.filter((s) => s.w === w);
  const unit = rx.bw && w === 0 ? '' : ` cu ${fmtKg(w)}`;
  if (rx.deload) return { tag: 'deload', w, msg: `Deload: aceeași greutate${unit}, jumătate din seturi, RIR 4. Fără eșec.` };
  if (working.every((s) => s.r >= hi)) {
    if (rx.bw && w === 0 && hi >= 10) return { tag: 'up', w: rx.inc, msg: `Ai trecut de ${hi} la toate seturile. Adaugă ${fmtKg(rx.inc)} la centură.` };
    const nw = round(w + rx.inc, rx.inc);
    return { tag: 'up', w: nw, msg: `Toate seturile la ${hi}+ data trecută. Urcă la ${fmtKg(nw)} și pornește de la ${lo} rep.` };
  }
  if (working.some((s) => s.r < lo)) {
    const prev = h[h.length - 2];
    const twice = prev && prev.top === w && prev.sets.filter((s) => s.w === w).some((s) => s.r < lo);
    if (twice && w > 0) { const nw = round(w * 0.95, rx.inc); return { tag: 'down', w: nw, msg: `Două sesiuni sub ${lo} rep. Scade la ${fmtKg(nw)} și reconstruiește.` }; }
    return { tag: 'hold', w, msg: `Rămâi${unit}. Ținta: cel puțin ${lo} rep la fiecare set.` };
  }
  const goal = working.map((s) => Math.min(hi, s.r + 1)).join(' / ');
  return { tag: 'hold', w, msg: `Aceeași greutate${unit}, +1 rep pe set: ${goal}.` };
}

export const fmtNum = (w) => String(Math.round(w * 100) / 100).replace('.', ',');
export const fmtKg = (w) => `${fmtNum(w)} kg`;

/** Plateau: the best estimated 1RM of the last three sessions is no better than three sessions before. */
export function stalled(logs, id) {
  const h = historyOf(logs, id);
  if (h.length < 4) return false;
  const recent = Math.max(...h.slice(-3).map((x) => x.best));
  return recent <= h[h.length - 4].best * 1.005;
}

export function nextSession(logs, start, today) {
  const week = weekOf(start, today);
  const doneThisWeek = new Set(logs.filter((l) => l.week === week).map((l) => l.day));
  const yesterday = logs.find((l) => l.date === addDays(today, -1));
  const todayLog = logs.find((l) => l.date === today);
  const n = [1, 2, 3, 4, 5].find((d) => !doneThisWeek.has(d)) ?? null;
  const planned = WEEK_MAP[weekdayIdx(today)];
  const legs = (d) => d === 2 || d === 4;
  const backToBackLegs = n != null && yesterday && legs(yesterday.day) && legs(n);
  return { week, n, planned, todayLog, backToBackLegs, doneThisWeek };
}

export const restDay = (key) => REST_DAYS[key];

export function vIndex(m) { return m && m.shoulders > 0 && m.waist > 0 ? m.shoulders / m.waist : null; }

export function trend(points, days = 14) {
  if (points.length < 2) return null;
  const last = points[points.length - 1];
  const from = points.filter((p) => daysBetween(p.date, last.date) <= days);
  if (from.length < 2) return null;
  const a = from[0]; const span = daysBetween(a.date, last.date);
  if (span < 5) return null;
  return ((last.kg - a.kg) / a.kg) * 100 * (7 / span);
}

/** The coach's list for today: phase, next session, volume gaps, plateaus, body trend, photos. */
export function coach(st, today) {
  const out = [];
  const start = st.profile.start;
  const week = weekOf(start, today);
  if (week < 1) { out.push({ tone: 'info', title: 'Programul începe luni', text: `Prima săptămână pornește pe ${parse(mondayOf(start)).toLocaleDateString('ro-RO', { day: 'numeric', month: 'long' })}. Până atunci: notează greutatea și măsurătorile de start.` }); return out; }
  if (week > WEEKS) { out.push({ tone: 'win', title: 'Cele 16 săptămâni s-au încheiat', text: 'Fă pozele finale și măsurătorile, apoi alege o nouă dată de start din Profil pentru următorul ciclu.' }); return out; }
  const ph = phaseOf(week);
  out.push({ tone: ph.key === 'deload' ? 'calm' : 'info', title: `Săptămâna ${week} · ${ph.name}`, text: ph.what });

  const nx = nextSession(st.logs, start, today);
  if (nx.backToBackLegs) out.push({ tone: 'warn', title: 'Nu două zile de picioare la rând', text: `Ieri ai avut picioare, iar următoarea în ordine e Ziua ${nx.n}. Azi fă odihnă sau 30–45 min Zona 2, apoi reia mâine.` });

  const wd = weekdayIdx(today);
  if (wd >= 3) {
    const plan = plannedVolume(week); const done = doneVolume(st.logs, week);
    const behind = Object.keys(GROUPS).filter((g) => GROUPS[g].pri && done[g] < plan[g] * (wd / 7) - 2);
    if (behind.length) out.push({ tone: 'warn', title: 'Prioritățile V rămân în urmă', text: behind.map((g) => `${GROUPS[g].name}: ${done[g]} din ${plan[g]} seturi`).join(' · ') + '. Nu sări exercițiile pentru dorsali și deltoid lateral.' });
  }

  const ids = new Set(DAYS.flatMap((d) => d.ex.flatMap((e) => [e.id, ...(e.swap ? [e.swap.id] : [])])));
  const stuck = [...ids].filter((id) => stalled(st.logs, id));
  if (stuck.length) {
    const names = stuck.map((id) => DAYS.flatMap((d) => d.ex).find((e) => e.id === id || e.swap?.id === id)).map((e) => (e.swap?.id && stuck.includes(e.swap.id) ? e.swap.name : e.name));
    out.push({ tone: 'warn', title: 'Platou', text: `${names.slice(0, 3).join(', ')}: 3 sesiuni fără progres. Verifică somnul și mâncarea; dacă persistă, scade 10% și reconstruiește în 2–3 săptămâni.` });
  }

  const recent = st.logs.slice(-6).flatMap((l) => Object.values(l.ex)).flat().filter((s) => s.done && s.rir != null);
  if (recent.length >= 12 && week !== 6 && week !== 12) {
    const zero = recent.filter((s) => s.rir === 0).length / recent.length;
    if (zero > 0.45) out.push({ tone: 'warn', title: 'Prea multe seturi la eșec', text: `${Math.round(zero * 100)}% din seturile recente au fost la RIR 0. Programul cere eșec doar la izolări, pe ultimul set. Compusele rămân la 1–2 rep în rezervă.` });
  }

  const bw = [...st.body].sort((a, b) => (a.date < b.date ? -1 : 1));
  const t = trend(bw);
  const goal = st.profile.goal;
  if (t != null) {
    const r = fmtNum(Math.round(t * 100) / 100);
    if (goal === 'bulk' && t > 0.5) out.push({ tone: 'warn', title: 'Crești prea repede', text: `+${r}% pe săptămână. La masă musculară, 0,25–0,5% e suficient; peste asta se adună mai mult grăsime. Scade 150–200 kcal.` });
    else if (goal === 'bulk' && t < 0.1) out.push({ tone: 'warn', title: 'Greutatea stă pe loc', text: `${r}% pe săptămână. Pentru masă, adaugă 150–200 kcal pe zi, mai ales carbohidrați în jurul antrenamentului.` });
    else if (goal === 'cut' && t > -0.3) out.push({ tone: 'warn', title: 'Definirea merge încet', text: `${r}% pe săptămână. Ținta e −0,5 până la −1%. Scade 150–200 kcal sau adaugă o sesiune de Zona 2.` });
    else if (goal === 'cut' && t < -1) out.push({ tone: 'warn', title: 'Scazi prea repede', text: `${r}% pe săptămână. Peste −1% riști să pierzi masă musculară. Adaugă 150–200 kcal.` });
    else out.push({ tone: 'win', title: 'Greutatea e pe drum', text: `${t > 0 ? '+' : ''}${r}% pe săptămână, în ținta pentru ${goal === 'bulk' ? 'masă' : goal === 'cut' ? 'definire' : 'recompoziție'}.` });
  } else if (!bw.length) out.push({ tone: 'info', title: 'Cântărește-te dimineața', text: 'Cu 2 săptămâni de cântăriri, antrenorul îți spune dacă mănânci cât trebuie pentru obiectivul tău.' });

  const ms = [...st.meas].sort((a, b) => (a.date < b.date ? -1 : 1));
  const vi = vIndex(ms[ms.length - 1]);
  if (vi) {
    const first = vIndex(ms[0]);
    const delta = first && ms.length > 1 ? ` (${vi - first >= 0 ? '+' : ''}${fmtNum(Math.round((vi - first) * 1000) / 1000)} de la start)` : '';
    out.push({ tone: vi >= 1.55 ? 'win' : 'info', title: `Indicele V: ${fmtNum(Math.round(vi * 1000) / 1000)}`, text: `Umeri ÷ talie${delta}. Proporția clasică e 1,618; o atingi prin deltoid lateral și dorsali, plus o talie care nu crește.` });
  }

  if ([1, 6, 12, 16].includes(week)) {
    const has = st.photoWeeks?.includes(week);
    if (!has) out.push({ tone: 'info', title: week === 16 ? 'Pozele finale' : week === 1 ? 'Pozele de start' : 'Poze de progres', text: 'Față, profil, spate. Aceeași lumină, aceeași oră, dimineața. Plus măsurători: umeri, talie, braț, piept, coapsă.' });
  }
  return out;
}
