import { DAYS, GROUPS, WEEKS, WEEK_MAP } from './program.js';
import {
  iso, parse, weekOf, clampWeek, phaseOf, sessionFor, plannedVolume, doneVolume, recommend, historyOf,
  e1rm, fmtKg, fmtNum, nextSession, restDay, coach, vIndex, trend, mondayOf,
} from './engine.js';
import { load, save, blank, putPhoto, delPhoto, allPhotos, shrink } from './store.js';
import { figure } from './figure.js';

let st = load();
let tab = 'azi';
let progWeek = null;
let openDay = null;
let activeGroup = null;
let openLift = null;
let photos = [];
let confirmReset = false;
let tick = null;

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const today = () => iso(new Date());
const persist = () => save(st);
const rirTxt = ([a, b]) => (a === b ? `RIR ${a}` : `RIR ${a}–${b}`);
const repTxt = ([a, b]) => `${a}–${b}`;
const restTxt = (s) => (s >= 120 ? `${fmtNum(s / 60)} min` : `${s} s`);
const dateTxt = (s) => parse(s).toLocaleDateString('ro-RO', { day: 'numeric', month: 'short' });
const curWeek = () => weekOf(st.profile.start, today());
const img = (n) => `url("${new URL(`assets/img/${n}.jpg`, location.href).href}")`;
const PH_COLOR = { intro: 'p-intro', acc: 'p-acc', accPlus: 'p-accp', deload: 'p-del', int: 'p-int', spec: 'p-spec' };

/* ───────── shell ───────── */

const TABS = [
  ['azi', 'Azi', '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>'],
  ['program', 'Program', '<path d="M4 5h16M4 12h16M4 19h10"/>'],
  ['progres', 'Progres', '<path d="M4 19l5-6 4 3 7-9"/><path d="M15 7h5v5"/>'],
  ['profil', 'Profil', '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>'],
];

function nav() {
  $('#nav').innerHTML = TABS.map(([k, label, ico]) => `<button class="tb${tab === k ? ' on' : ''}" data-tab="${k}" aria-label="${label}"><svg viewBox="0 0 24 24">${ico}</svg><span>${label}</span></button>`).join('');
}

function render() {
  nav();
  const v = { azi: viewAzi, program: viewProgram, progres: viewProgres, profil: viewProfil }[tab]();
  $('#main').innerHTML = v;
  $('#main').dataset.tab = tab;
  if (tab === 'progres') hydratePhotos();
  renderLive();
}

function head(title, sub = '') {
  const w = curWeek();
  const chip = w >= 1 && w <= WEEKS ? `<span class="chip ${PH_COLOR[phaseOf(w).key]}">S${w} · ${esc(phaseOf(w).name)}</span>` : '';
  return `<header class="hd"><div><p class="brand">FORMA&nbsp;V</p><h1>${title}</h1>${sub ? `<p class="hsub">${sub}</p>` : ''}</div>${chip}</header>`;
}

/* ───────── Azi ───────── */

function weekStrip(w) {
  return `<div class="wk16" aria-label="Săptămâna ${w} din 16">${Array.from({ length: WEEKS }, (_, i) => {
    const n = i + 1; const p = phaseOf(n).key;
    return `<i class="${PH_COLOR[p]}${n < w ? ' past' : ''}${n === w ? ' now' : ''}"></i>`;
  }).join('')}</div>`;
}

function sessionCard(n, week, label) {
  const s = sessionFor(n, week);
  const sets = s.ex.reduce((a, e) => a + e.sets, 0);
  return `<article class="sess" style='--img:${img(s.img)}'>
    <div class="sess-in">
      <p class="eyebrow">${label}</p>
      <h2><span class="dn">Ziua ${n}</span> ${esc(s.name)}</h2>
      <p class="ssub">${esc(s.sub)}</p>
      <ul class="facts"><li><b>${s.ex.length}</b> exerciții</li><li><b>${sets}</b> seturi</li><li><b>${s.min}</b> min</li></ul>
      <button class="btn pri" data-act="start" data-n="${n}">Începe antrenamentul</button>
    </div>
  </article>`;
}

function viewAzi() {
  const t = today(); const w = curWeek();
  const name = esc(st.profile.name || 'Madalin');
  const hello = new Date().getHours() < 12 ? 'Bună dimineața' : new Date().getHours() < 18 ? 'Salut' : 'Bună seara';
  let hero;
  if (w < 1) hero = `<section class="hero" style='--img:${img("hero")}'><p class="eyebrow">${hello}, ${name}</p><p class="big">Start</p><p class="bsub">Programul pornește luni, ${dateTxt(mondayOf(st.profile.start))}.</p>${weekStrip(0)}</section>`;
  else if (w > WEEKS) hero = `<section class="hero" style='--img:${img("hero")}'><p class="eyebrow">${hello}, ${name}</p><p class="big">16/16</p><p class="bsub">Ciclul s-a încheiat.</p>${weekStrip(17)}</section>`;
  else hero = `<section class="hero" style='--img:${img("hero")}'><p class="eyebrow">${hello}, ${name}</p><p class="big"><span>Săpt.</span>${w}<small>/16</small></p><p class="bsub">${esc(phaseOf(w).name)}</p>${weekStrip(w)}</section>`;

  let today_ = '';
  const wk = clampWeek(w);
  if (w >= 1 && w <= WEEKS) {
    const nx = nextSession(st.logs, st.profile.start, t);
    if (nx.todayLog) {
      const l = nx.todayLog; const d = DAYS.find((x) => x.n === l.day);
      const sets = Object.values(l.ex).flat().filter((s) => s.done).length;
      today_ = `<article class="card done"><p class="eyebrow">Azi, terminat</p><h2>Ziua ${l.day} · ${esc(d.name)}</h2><p class="mut">${sets} seturi · ${l.min ?? '–'} min${l.prs?.length ? ` · ${l.prs.length} record${l.prs.length > 1 ? 'uri' : ''}` : ''}</p>${d.cardio ? `<p class="note">${esc(d.cardio)}.</p>` : ''}</article>`;
    } else if (nx.n == null) {
      today_ = `<article class="card done"><p class="eyebrow">Săptămâna e completă</p><h2>Toate cele 5 zile bifate</h2><p class="mut">Odihnă, plimbare sau 30–45 min Zona 2. Săptămâna viitoare: ${esc(phaseOf(clampWeek(w + 1)).name)}.</p></article>`;
    } else {
      const planned = nx.planned;
      const rest = typeof planned === 'string' || nx.backToBackLegs;
      if (rest) {
        const r = restDay(typeof planned === 'string' ? planned : 'z2');
        today_ = `<article class="card restc" style='--img:${img("cardio")}'><p class="eyebrow">Azi</p><h2>${esc(r.name)}</h2><p class="mut">${esc(r.sub)}${nx.backToBackLegs ? ' · ieri ai avut picioare' : ''}</p><button class="btn ghost" data-act="start" data-n="${nx.n}">Fac totuși Ziua ${nx.n}</button></article>`;
      } else {
        today_ = sessionCard(nx.n, wk, nx.n === planned ? 'Antrenamentul de azi' : `Următoarea în ordine · azi era Ziua ${planned}`);
      }
    }
  }

  const plan = plannedVolume(wk); const done = doneVolume(st.logs, wk);
  const totalP = Object.values(plan).reduce((a, b) => a + b, 0); const totalD = Object.values(done).reduce((a, b) => a + b, 0);
  const legend = Object.keys(GROUPS).map((g) => {
    const k = plan[g] ? Math.min(1, done[g] / plan[g]) : 0;
    return `<li class="${activeGroup === g ? 'on' : ''}${GROUPS[g].pri ? ' pri' : ''}" data-g="${g}"><span>${esc(GROUPS[g].name)}</span><i style="--k:${k}"></i><b>${done[g]}<small>/${plan[g]}</small></b></li>`;
  }).join('');
  const statue = `<section class="card statue"><div class="st-hd"><div><p class="eyebrow">Statuia săptămânii</p><h2>${totalD}<small> / ${totalP} seturi</small></h2></div><p class="mut sm">Fiecare set completat aprinde mușchiul lucrat. Prioritățile V sunt marcate.</p></div>
    <div class="st-body">${figure(done, plan, activeGroup)}<ul class="legend">${legend}</ul></div></section>`;

  const tips = coach(st, t).map((c) => `<li class="tip t-${c.tone}"><b>${esc(c.title)}</b><p>${esc(c.text)}</p></li>`).join('');
  return `${hero}${today_}${statue}<section class="card"><p class="eyebrow">Antrenorul</p><ul class="tips">${tips}</ul></section>`;
}

/* ───────── live session ───────── */

function startSession(n) {
  const w = clampWeek(curWeek());
  if (st.live && st.live.n !== n && Object.values(st.live.ex).flat().some((s) => s.done)) { st.live.min = true; persist(); renderLive(); return; }
  const s = sessionFor(n, w);
  const ex = {};
  for (const e of s.ex) {
    const rec = recommend(e, st.logs);
    const last = historyOf(st.logs, e.id).at(-1);
    ex[e.id] = Array.from({ length: e.sets }, (_, i) => ({ w: rec.w ?? last?.sets[i]?.w ?? (e.bw ? 0 : null), r: null, rir: null, done: false }));
  }
  st.live = { n, week: w, date: today(), start: Date.now(), ex, open: s.ex[0].id, rest: null, min: false };
  persist(); renderLive();
}

function liveSession() { return st.live ? sessionFor(st.live.n, st.live.week) : null; }

function renderLive() {
  const el = $('#live');
  if (!st.live) { el.hidden = true; el.innerHTML = ''; document.body.classList.remove('locked'); clearInterval(tick); tick = null; return; }
  const s = liveSession();
  const L = st.live;
  if (L.min) {
    el.hidden = false; el.className = 'live mini'; document.body.classList.remove('locked');
    el.innerHTML = `<button class="resume" data-act="resume"><span class="dot"></span>Ziua ${L.n} · ${esc(s.name)} în desfășurare<b>Reia</b></button>`;
    return;
  }
  el.hidden = false; el.className = 'live'; document.body.classList.add('locked');
  const doneN = Object.values(L.ex).flat().filter((x) => x.done).length;
  const total = Object.values(L.ex).flat().length;
  const cards = s.ex.map((e, i) => {
    const sets = L.ex[e.id] ?? [];
    const rec = recommend(e, st.logs);
    const fin = sets.length && sets.every((x) => x.done);
    const open = L.open === e.id;
    const rows = sets.map((x, j) => `<div class="setrow${x.done ? ' ok' : ''}">
      <span class="sn">${j + 1}${e.failLast && j === sets.length - 1 ? '<em>eșec</em>' : ''}</span>
      <label class="num"><span>${e.bw ? '+kg' : 'kg'}</span><input inputmode="decimal" data-f="w" data-e="${e.id}" data-j="${j}" value="${x.w ?? ''}" placeholder="–"></label>
      <label class="num"><span>rep</span><input inputmode="numeric" data-f="r" data-e="${e.id}" data-j="${j}" value="${x.r ?? ''}" placeholder="${e.reps[1]}"></label>
      <div class="rir" role="group" aria-label="RIR">${[0, 1, 2, 3].map((k) => `<button class="${x.rir === k ? 'on' : ''}" data-act="rir" data-e="${e.id}" data-j="${j}" data-v="${k}">${k}</button>`).join('')}</div>
      <button class="ck" data-act="done" data-e="${e.id}" data-j="${j}" aria-label="Set terminat"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button>
    </div>`).join('');
    return `<article class="ex${open ? ' open' : ''}${fin ? ' fin' : ''}" id="ex-${e.id}">
      <button class="ex-hd" data-act="open" data-e="${e.id}">
        <span class="ix">${String(i + 1).padStart(2, '0')}</span>
        <span class="ex-t"><b>${esc(e.name)}</b><small>${e.sets} × ${repTxt(e.reps)} · ${rirTxt(e.rir)} · pauză ${restTxt(e.rest)}${e.ss ? ` · superset ${e.ss}` : ''}${e.skippable ? ' · opțional' : ''}</small></span>
        <span class="ex-n">${sets.filter((x) => x.done).length}/${sets.length}</span>
      </button>
      ${open ? `<div class="ex-b">
        <p class="rec r-${rec.tag}"><svg viewBox="0 0 24 24">${rec.tag === 'up' ? '<path d="M12 19V5M6 11l6-6 6 6"/>' : rec.tag === 'down' ? '<path d="M12 5v14M6 13l6 6 6-6"/>' : '<circle cx="12" cy="12" r="7"/>'}</svg>${esc(rec.msg)}</p>
        ${e.cue ? `<p class="cue">${esc(e.cue)}</p>` : ''}
        <div class="sets">${rows}</div>
        <div class="ex-ft"><button class="lnk" data-act="addset" data-e="${e.id}">+ set</button>${sets.length > 1 ? `<button class="lnk" data-act="rmset" data-e="${e.id}">− set</button>` : ''}</div>
      </div>` : ''}
    </article>`;
  }).join('');
  el.innerHTML = `<div class="lv-hd">
      <button class="ic" data-act="minimize" aria-label="Minimizează"><svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></button>
      <div class="lv-t"><p class="eyebrow">Ziua ${L.n} · Săpt. ${L.week}</p><h2>${esc(s.name)}</h2></div>
      <span class="clock" id="clock">0:00</span>
    </div>
    <div class="lv-bar"><i style="--k:${total ? doneN / total : 0}"></i></div>
    <div class="lv-body">
      ${s.tip ? `<p class="note">${esc(s.tip)}</p>` : ''}
      ${cards}
      <button class="btn pri wide" data-act="finish">Termină antrenamentul</button>
      <button class="lnk center danger" data-act="discard">Renunță la sesiune</button>
    </div>
    <div class="rest" id="rest" hidden></div>`;
  clearInterval(tick);
  tick = setInterval(liveTick, 500); liveTick();
}

function liveTick() {
  const L = st.live; if (!L || L.min) return;
  const c = $('#clock'); if (c) { const s = Math.floor((Date.now() - L.start) / 1000); c.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
  const r = $('#rest'); if (!r) return;
  if (!L.rest) { r.hidden = true; return; }
  const left = Math.max(0, Math.ceil((L.rest.end - Date.now()) / 1000));
  const k = left / L.rest.total;
  r.hidden = false;
  r.innerHTML = `<svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="19" class="bg"/><circle cx="22" cy="22" r="19" class="fg" style="stroke-dashoffset:${(1 - k).toFixed(3)}" pathLength="1"/></svg>
    <div><p class="eyebrow">Pauză</p><b>${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}</b></div>
    <button class="lnk" data-act="rest+">+15 s</button><button class="lnk" data-act="restskip">Gata</button>`;
  if (left === 0) { L.rest = null; persist(); r.classList.add('ping'); setTimeout(() => r.classList.remove('ping'), 900); navigator.vibrate?.([200, 80, 200]); }
}

function finishSession() {
  const L = st.live; const s = liveSession();
  const ex = {};
  for (const [id, sets] of Object.entries(L.ex)) { const d = sets.filter((x) => x.done && x.r > 0); if (d.length) ex[id] = d.map(({ w, r, rir }) => ({ w: w ?? 0, r, rir, done: true })); }
  const prs = [];
  for (const e of s.ex) {
    if (!ex[e.id]) continue;
    const before = historyOf(st.logs, e.id);
    const prev = before.length ? Math.max(...before.map((h) => h.best)) : 0;
    const now = Math.max(...ex[e.id].map((x) => e1rm(x.w, x.r)));
    if (prev > 0 && now > prev * 1.001) prs.push({ id: e.id, name: e.name, gain: now - prev });
  }
  const min = Math.round((Date.now() - L.start) / 60000);
  const log = { date: L.date, week: L.week, day: L.n, ex, start: L.start, min, prs };
  if (Object.keys(ex).length) st.logs.push(log);
  st.live = null; persist();
  const sets = Object.values(ex).flat().length;
  const vol = Object.values(ex).flat().reduce((a, x) => a + x.w * x.r, 0);
  showSheet(`<div class="fin"><p class="eyebrow">Ziua ${L.n} · terminat</p><h2>${esc(s.name)}</h2>
    <div class="fin-k"><div><b>${sets}</b><span>seturi</span></div><div><b>${min}</b><span>minute</span></div><div><b>${Math.round(vol).toLocaleString('ro-RO')}</b><span>kg volum</span></div></div>
    ${prs.length ? `<p class="eyebrow">Recorduri (1RM estimat)</p><ul class="prs">${prs.map((p) => `<li><span>${esc(p.name)}</span><b>+${fmtKg(Math.round(p.gain * 10) / 10)}</b></li>`).join('')}</ul>` : '<p class="mut">Fără recorduri azi. Volumul de calitate construiește următorul.</p>'}
    ${s.cardio ? `<p class="note">Acum: ${esc(s.cardio)}.</p>` : ''}
    <button class="btn pri wide" data-act="closesheet">Gata</button></div>`);
  render();
}

/* ───────── Program ───────── */

function viewProgram() {
  const w = progWeek ?? clampWeek(Math.max(1, curWeek()));
  const ph = phaseOf(w);
  const tiles = Array.from({ length: WEEKS }, (_, i) => {
    const n = i + 1; const p = phaseOf(n);
    return `<button class="wt ${PH_COLOR[p.key]}${n === w ? ' on' : ''}${n === curWeek() ? ' now' : ''}" data-act="pweek" data-w="${n}"><b>${n}</b><span>${esc(p.key === 'deload' ? 'Deload' : p.name.replace(/^Bloc \d · /, ''))}</span></button>`;
  }).join('');
  const days = WEEK_MAP.map((k, i) => {
    const wd = ['Luni', 'Marți', 'Miercuri', 'Joi', 'Vineri', 'Sâmbătă', 'Duminică'][i];
    if (typeof k === 'string') { const r = restDay(k); return `<li class="pd off"><span class="wd">${wd}</span><div><b>${esc(r.name)}</b><small>${esc(r.sub)}</small></div></li>`; }
    const s = sessionFor(k, w); const open = openDay === k;
    const sets = s.ex.reduce((a, e) => a + e.sets, 0);
    return `<li class="pd${open ? ' open' : ''}"><button data-act="pday" data-n="${k}"><span class="wd">${wd}</span><div><b>Ziua ${k} · ${esc(s.name)}</b><small>${esc(s.sub)} · ${sets} seturi · ${s.min} min${s.cardio ? ' · ' + esc(s.cardio) : ''}</small></div><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button>
      ${open ? `<ol class="pex">${s.ex.map((e) => `<li><div><b>${esc(e.name)}</b>${e.base !== e.id ? '<em>bloc 2</em>' : ''}<small>${esc(e.cue)}</small></div><span>${e.sets}×${repTxt(e.reps)}<small>${rirTxt(e.rir)}${e.failLast ? ' · ultimul la eșec' : ''}</small></span></li>`).join('')}</ol><p class="note">${esc(s.tip)}</p>` : ''}</li>`;
  }).join('');
  const plan = plannedVolume(w);
  const max = Math.max(...Object.values(plan), 1);
  const vol = Object.keys(GROUPS).map((g) => `<li><span>${esc(GROUPS[g].name)}</span><i style="--k:${plan[g] / max}" class="${GROUPS[g].pri ? 'pri' : ''}"></i><b>${plan[g]}</b></li>`).join('');
  return `${head('Programul', '16 săptămâni · hipertrofie și estetică')}
    <div class="wtiles">${tiles}</div>
    <section class="card phase ${PH_COLOR[ph.key]}"><p class="eyebrow">Săptămâna ${w} · ${esc(ph.name)}</p><p>${esc(ph.what)}</p></section>
    <ul class="pdays">${days}</ul>
    <section class="card"><p class="eyebrow">Seturi directe pe săptămână</p><ul class="vbars">${vol}</ul></section>`;
}

/* ───────── Progres ───────── */

function lineChart(pts, { h = 120, unit = '' } = {}) {
  if (pts.length < 2) return `<div class="empty">Încă ${2 - pts.length} ${pts.length === 1 ? 'valoare' : 'valori'} și apare graficul.</div>`;
  const W = 320; const pad = 8;
  const ys = pts.map((p) => p.y); const lo = Math.min(...ys); const hi = Math.max(...ys); const span = hi - lo || 1;
  const xs = pts.map((_, i) => pad + (i * (W - 2 * pad)) / (pts.length - 1));
  const y = (v) => pad + (h - 2 * pad) * (1 - (v - lo) / span);
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${xs[i].toFixed(1)} ${y(p.y).toFixed(1)}`).join(' ');
  const area = `${d} L${xs.at(-1).toFixed(1)} ${h} L${xs[0].toFixed(1)} ${h} Z`;
  return `<svg class="chart" viewBox="0 0 ${W} ${h}" preserveAspectRatio="none"><defs><linearGradient id="ar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgba(226,168,106,.35)"/><stop offset="1" stop-color="rgba(226,168,106,0)"/></linearGradient></defs><path d="${area}" fill="url(#ar)"/><path d="${d}" class="ln" pathLength="1"/><circle cx="${xs.at(-1)}" cy="${y(pts.at(-1).y)}" r="3.5" class="dotc"/></svg>
    <div class="ch-ax"><span>${dateTxt(pts[0].x)}</span><span>${fmtNum(lo)}–${fmtNum(hi)}${unit}</span><span>${dateTxt(pts.at(-1).x)}</span></div>`;
}

function gauge(v) {
  const lo = 1.2; const hi = 1.8; const k = v == null ? 0 : Math.max(0, Math.min(1, (v - lo) / (hi - lo)));
  const gk = (1.618 - lo) / (hi - lo);
  const pt = (t, r) => { const a = Math.PI * (1 - t); return [100 + r * Math.cos(a), 100 - r * Math.sin(a)]; };
  const [gx1, gy1] = pt(gk, 70); const [gx2, gy2] = pt(gk, 92);
  const [nx, ny] = pt(k, 76);
  return `<svg class="gauge" viewBox="0 0 200 112"><path d="M18 100 A82 82 0 0 1 182 100" class="g-bg" pathLength="1"/><path d="M18 100 A82 82 0 0 1 182 100" class="g-fg" pathLength="1" style="--k:${k}"/>
    <line x1="${gx1}" y1="${gy1}" x2="${gx2}" y2="${gy2}" class="g-gold"/><text x="${gx2 + 4}" y="${gy2 - 2}" class="g-lbl">1,618</text>
    <line x1="100" y1="100" x2="${nx}" y2="${ny}" class="g-nd"/><circle cx="100" cy="100" r="5" class="g-hub"/></svg>`;
}

function viewProgres() {
  const bw = [...st.body].sort((a, b) => (a.date < b.date ? -1 : 1));
  const t = trend(bw);
  const ms = [...st.meas].sort((a, b) => (a.date < b.date ? -1 : 1));
  const lastM = ms.at(-1); const vi = vIndex(lastM);
  const lifts = DAYS.flatMap((d) => d.ex.flatMap((e) => [{ id: e.id, name: e.name, day: d.n }, ...(e.swap ? [{ id: e.swap.id, name: e.swap.name, day: d.n }] : [])]))
    .map((x) => ({ ...x, h: historyOf(st.logs, x.id) })).filter((x) => x.h.length);
  const liftRows = lifts.length ? lifts.map((x) => {
    const bwOnly = x.h.every((h) => h.top === 0);
    const reps = (h) => Math.max(...h.sets.map((s) => s.r));
    const best = bwOnly ? Math.max(...x.h.map(reps)) : Math.max(...x.h.map((h) => h.best)); const last = x.h.at(-1);
    const topSet = last.sets.reduce((a, s) => (e1rm(s.w, s.r) > e1rm(a.w, a.r) ? s : a), last.sets[0]);
    const open = openLift === x.id;
    return `<li class="lift${open ? ' open' : ''}"><button data-act="lift" data-id="${x.id}"><div><b>${esc(x.name)}</b><small>Ziua ${x.day} · ultima: ${bwOnly ? `${topSet.r} rep` : `${fmtNum(topSet.w)} kg × ${topSet.r}`}</small></div><span>${fmtNum(Math.round(best))}<small>${bwOnly ? 'rep max' : '1RM est.'}</small></span></button>
      ${open ? `<div class="lift-b">${lineChart(x.h.map((h) => ({ x: h.date, y: bwOnly ? reps(h) : Math.round(h.best * 10) / 10 })), { unit: bwOnly ? ' rep' : ' kg' })}<ul class="hist">${x.h.slice(-6).reverse().map((h) => `<li><span>${dateTxt(h.date)} · S${h.week}</span><span>${h.sets.map((s) => `${fmtNum(s.w)}×${s.r}`).join('  ')}</span></li>`).join('')}</ul></div>` : ''}</li>`;
  }).join('') : '<li class="empty">După primul antrenament apar aici recordurile și graficele pe fiecare exercițiu.</li>';

  const mFields = [['shoulders', 'Umeri'], ['waist', 'Talie'], ['chest', 'Piept'], ['arm', 'Braț'], ['thigh', 'Coapsă']];
  const poses = [['front', 'Față'], ['side', 'Profil'], ['back', 'Spate']];
  return `${head('Progres', 'Corp, forță, proporții')}
    <section class="card"><div class="row-hd"><p class="eyebrow">Greutate</p>${t != null ? `<span class="pill">${t > 0 ? '+' : ''}${fmtNum(Math.round(t * 100) / 100)}% / săpt.</span>` : ''}</div>
      <form class="inl" data-form="bw"><input name="kg" inputmode="decimal" placeholder="${bw.at(-1) ? fmtNum(bw.at(-1).kg) : 'kg azi'}" aria-label="Greutatea de azi"><button class="btn pri">Salvează</button></form>
      ${lineChart(bw.slice(-60).map((b) => ({ x: b.date, y: b.kg })), { unit: ' kg' })}</section>
    <section class="card vcard"><p class="eyebrow">Indicele V · umeri ÷ talie</p>
      <div class="vrow">${gauge(vi)}<div class="vnum"><b>${vi ? fmtNum(Math.round(vi * 1000) / 1000) : '–'}</b><small>${vi ? (vi >= 1.618 ? 'Proporția de aur' : `${fmtNum(Math.round((1.618 - vi) * 1000) / 1000)} până la 1,618`) : 'Adaugă umeri și talie'}</small></div></div>
      <form class="mgrid" data-form="meas">${mFields.map(([k, l]) => `<label><span>${l}</span><input name="${k}" inputmode="decimal" placeholder="${lastM?.[k] ? fmtNum(lastM[k]) : 'cm'}"></label>`).join('')}<button class="btn pri">Salvează măsurătorile</button></form>
      ${ms.length ? `<ul class="hist">${ms.slice(-5).reverse().map((m) => `<li><span>${dateTxt(m.date)}</span><span>${mFields.filter(([k]) => m[k]).map(([k, l]) => `${l} ${fmtNum(m[k])}`).join(' · ')}</span></li>`).join('')}</ul>` : ''}
    </section>
    <section class="card"><p class="eyebrow">Poze de progres</p><p class="mut sm">Rămân doar pe telefonul tău. Săpt. 1, 6, 12 și 16: față, profil, spate.</p>
      <div class="pose-up">${poses.map(([k, l]) => `<label class="btn ghost sm"><input type="file" accept="image/*" data-pose="${k}" hidden>+ ${l}</label>`).join('')}</div>
      <div id="photos" class="photos"></div></section>
    <section class="card"><p class="eyebrow">Forță pe exerciții</p><ul class="lifts">${liftRows}</ul></section>`;
}

async function hydratePhotos() {
  photos = (await allPhotos()).sort((a, b) => (a.date < b.date ? -1 : 1));
  const el = $('#photos'); if (!el) return;
  if (!photos.length) { el.innerHTML = '<p class="empty">Nicio poză încă.</p>'; return; }
  const urls = new Map(photos.map((p) => [p.id, URL.createObjectURL(p.blob)]));
  const poseName = { front: 'Față', side: 'Profil', back: 'Spate' };
  const pairs = ['front', 'side', 'back'].map((k) => photos.filter((p) => p.pose === k)).filter((a) => a.length >= 2);
  const cmp = pairs.length ? (() => { const a = pairs[0][0]; const b = pairs[0].at(-1); return `<div class="cmp" style="--x:50%"><img src="${urls.get(a.id)}" alt="Înainte"><div class="after"><img src="${urls.get(b.id)}" alt="Acum"></div><span class="tag l">S${a.week} · ${dateTxt(a.date)}</span><span class="tag r">S${b.week} · ${dateTxt(b.date)}</span><input type="range" min="0" max="100" value="50" data-cmp aria-label="Compară"></div>`; })() : '';
  el.innerHTML = `${cmp}<div class="pgrid">${photos.slice().reverse().map((p) => `<figure><img src="${urls.get(p.id)}" alt="${poseName[p.pose]}" loading="lazy"><figcaption>S${p.week} · ${poseName[p.pose]}<button class="x" data-act="delphoto" data-id="${p.id}" aria-label="Șterge">×</button></figcaption></figure>`).join('')}</div>`;
}

/* ───────── Profil ───────── */

function viewProfil() {
  const p = st.profile;
  const goals = [['bulk', 'Masă musculară', '+0,25–0,5% / săpt.'], ['recomp', 'Recompoziție', 'greutate stabilă'], ['cut', 'Definire', '−0,5–1% / săpt.']];
  return `${head('Profil')}
    <section class="card"><form class="pf" data-form="profile">
      <label><span>Nume</span><input name="name" value="${esc(p.name)}" autocomplete="off"></label>
      <label><span>Începutul programului (luni)</span><input type="date" name="start" value="${esc(p.start)}"></label>
      <fieldset><legend>Obiectiv</legend><div class="goals">${goals.map(([k, l, s]) => `<label class="goal${p.goal === k ? ' on' : ''}"><input type="radio" name="goal" value="${k}"${p.goal === k ? ' checked' : ''}><b>${l}</b><small>${s}</small></label>`).join('')}</div></fieldset>
      <button class="btn pri wide">Salvează</button></form></section>
    <section class="card"><p class="eyebrow">Cum decide antrenorul</p><ul class="rules">
      <li><b>Dublă progresie.</b> Greutatea crește doar când toate seturile ating capătul de sus al intervalului de repetări. Sub capătul de jos rămâi la aceeași greutate; de două ori la rând, scazi 5%.</li>
      <li><b>Fazele programului.</b> Seturile, RIR-ul și înlocuirile din blocul 2 se schimbă singure în fiecare săptămână, exact ca în PDF.</li>
      <li><b>Statuia.</b> Seturile completate se adună pe grupe și se compară cu volumul planificat al săptămânii.</li>
      <li><b>Platou.</b> Trei sesiuni fără creștere a 1RM-ului estimat aprind un semnal.</li></ul></section>
    <section class="card"><p class="eyebrow">Date</p><p class="mut sm">Totul stă pe acest telefon. Fă o copie din când în când.</p>
      <div class="btns"><button class="btn ghost" data-act="export">Exportă copia</button><label class="btn ghost"><input type="file" accept="application/json" data-import hidden>Importă copia</label></div>
      <button class="btn ${confirmReset ? 'danger' : 'ghost'} wide" data-act="reset">${confirmReset ? 'Apasă din nou: șterge tot istoricul' : 'Resetează programul'}</button></section>
    <p class="foot">FORMA V · programul lui ${esc(p.name || 'Madalin')}</p>`;
}

/* ───────── sheet ───────── */

function showSheet(html) { const o = $('#sheet'); o.innerHTML = `<div class="sh-bg" data-act="closesheet"></div><div class="sh">${html}</div>`; o.hidden = false; requestAnimationFrame(() => o.classList.add('in')); }
function closeSheet() { const o = $('#sheet'); o.classList.remove('in'); setTimeout(() => { o.hidden = true; o.innerHTML = ''; }, 250); }

/* ───────── events ───────── */

document.addEventListener('click', async (ev) => {
  const b = ev.target.closest('[data-tab],[data-act],[data-g]');
  if (!b) return;
  if (b.dataset.tab) { tab = b.dataset.tab; confirmReset = false; render(); window.scrollTo({ top: 0 }); return; }
  const a = b.dataset.act; const L = st.live;
  if (!a && b.dataset.g) { activeGroup = activeGroup === b.dataset.g ? null : b.dataset.g; render(); return; }
  if (a === 'start') { if (L) { L.min = false; persist(); renderLive(); } else startSession(Number(b.dataset.n)); return; }
  if (a === 'resume') { L.min = false; persist(); renderLive(); return; }
  if (a === 'minimize') { L.min = true; persist(); renderLive(); return; }
  if (a === 'open') { L.open = L.open === b.dataset.e ? null : b.dataset.e; persist(); renderLive(); document.getElementById(`ex-${b.dataset.e}`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return; }
  if (a === 'rir') { const s = L.ex[b.dataset.e][Number(b.dataset.j)]; const v = Number(b.dataset.v); s.rir = s.rir === v ? null : v; persist(); renderLive(); return; }
  if (a === 'done') {
    const id = b.dataset.e; const j = Number(b.dataset.j); const s = L.ex[id][j];
    if (!s.done && !(s.r > 0)) { const rx = liveSession().ex.find((e) => e.id === id); s.r = rx.reps[1]; }
    s.done = !s.done;
    if (s.done) {
      const rx = liveSession().ex.find((e) => e.id === id);
      for (let k = j + 1; k < L.ex[id].length; k++) if (L.ex[id][k].w == null) L.ex[id][k].w = s.w;
      L.rest = { end: Date.now() + rx.rest * 1000, total: rx.rest };
      if (L.ex[id].every((x) => x.done)) { const order = liveSession().ex.map((e) => e.id); const nxt = order.slice(order.indexOf(id) + 1).find((k) => !L.ex[k].every((x) => x.done)); if (nxt) L.open = nxt; }
    }
    persist(); renderLive(); return;
  }
  if (a === 'addset') { const arr = L.ex[b.dataset.e]; arr.push({ w: arr.at(-1)?.w ?? null, r: null, rir: null, done: false }); persist(); renderLive(); return; }
  if (a === 'rmset') { const arr = L.ex[b.dataset.e]; if (arr.length > 1 && !arr.at(-1).done) arr.pop(); persist(); renderLive(); return; }
  if (a === 'rest+') { if (L.rest) { L.rest.end += 15000; L.rest.total += 15; } persist(); liveTick(); return; }
  if (a === 'restskip') { L.rest = null; persist(); liveTick(); return; }
  if (a === 'finish') { finishSession(); return; }
  if (a === 'discard') { if (b.dataset.sure) { st.live = null; persist(); render(); } else { b.dataset.sure = '1'; b.textContent = 'Apasă din nou: sesiunea nu se salvează'; } return; }
  if (a === 'closesheet') { closeSheet(); return; }
  if (a === 'pweek') { progWeek = Number(b.dataset.w); render(); return; }
  if (a === 'pday') { const n = Number(b.dataset.n); openDay = openDay === n ? null : n; render(); return; }
  if (a === 'lift') { openLift = openLift === b.dataset.id ? null : b.dataset.id; render(); return; }
  if (a === 'delphoto') { const p = photos.find((x) => x.id === b.dataset.id); await delPhoto(b.dataset.id); if (p) st.photoWeeks = [...new Set((await allPhotos()).map((x) => x.week))]; persist(); render(); return; }
  if (a === 'export') {
    const blob = new Blob([JSON.stringify(st, null, 1)], { type: 'application/json' });
    const u = URL.createObjectURL(blob); const l = document.createElement('a'); l.href = u; l.download = `forma-v-${today()}.json`; l.click(); setTimeout(() => URL.revokeObjectURL(u), 2000); return;
  }
  if (a === 'reset') { if (!confirmReset) { confirmReset = true; render(); return; } st = { ...blank(), profile: st.profile }; confirmReset = false; persist(); render(); }
});

document.addEventListener('input', (ev) => {
  const i = ev.target;
  if (i.dataset.f && st.live) {
    const s = st.live.ex[i.dataset.e][Number(i.dataset.j)];
    const v = i.value.trim().replace(',', '.');
    s[i.dataset.f] = v === '' ? null : Number(v);
    if (Number.isNaN(s[i.dataset.f])) s[i.dataset.f] = null;
    persist();
  }
  if (i.matches('[data-cmp]')) i.closest('.cmp').style.setProperty('--x', `${i.value}%`);
});

document.addEventListener('change', async (ev) => {
  const i = ev.target;
  if (i.dataset.pose && i.files?.[0]) {
    try {
      const blob = await shrink(i.files[0]);
      const w = clampWeek(Math.max(1, curWeek()));
      await putPhoto({ id: `${Date.now()}`, date: today(), week: w, pose: i.dataset.pose, blob });
      st.photoWeeks = [...new Set([...(st.photoWeeks ?? []), w])]; persist(); render();
    } catch { showSheet('<div class="fin"><h2>Poza nu s-a putut salva</h2><p class="mut">Încearcă o poză JPEG sau PNG din galerie.</p><button class="btn pri wide" data-act="closesheet">Bine</button></div>'); }
  }
  if (i.matches('[data-import]') && i.files?.[0]) {
    try {
      const data = JSON.parse(await i.files[0].text());
      if (!data || !Array.isArray(data.logs) || typeof data.profile !== 'object') throw new Error('format');
      st = { ...blank(), ...data, live: null }; persist(); render();
      showSheet(`<div class="fin"><h2>Copia e încărcată</h2><p class="mut">${data.logs.length} antrenamente recuperate.</p><button class="btn pri wide" data-act="closesheet">Bine</button></div>`);
    } catch { showSheet('<div class="fin"><h2>Fișierul nu e o copie FORMA V</h2><p class="mut">Alege fișierul .json exportat din Profil.</p><button class="btn pri wide" data-act="closesheet">Bine</button></div>'); }
  }
  if (i.name === 'goal') { document.querySelectorAll('.goal').forEach((g) => g.classList.toggle('on', g.querySelector('input').checked)); }
});

document.addEventListener('submit', (ev) => {
  const f = ev.target; ev.preventDefault();
  const fd = new FormData(f);
  const num = (k) => { const v = String(fd.get(k) ?? '').trim().replace(',', '.'); const n = Number(v); return v && n > 0 ? n : null; };
  if (f.dataset.form === 'bw') {
    const kg = num('kg'); if (!kg || kg < 30 || kg > 300) return;
    st.body = st.body.filter((b) => b.date !== today()).concat({ date: today(), kg }); persist(); render(); return;
  }
  if (f.dataset.form === 'meas') {
    const m = { date: today() }; let any = false;
    for (const k of ['shoulders', 'waist', 'chest', 'arm', 'thigh']) { const v = num(k); if (v) { m[k] = v; any = true; } }
    if (!any) return;
    const prev = st.meas.find((x) => x.date === today());
    st.meas = st.meas.filter((x) => x.date !== today()).concat({ ...(prev ?? {}), ...m }); persist(); render(); return;
  }
  if (f.dataset.form === 'profile') {
    const start = String(fd.get('start') || st.profile.start);
    st.profile = { name: String(fd.get('name') || 'Madalin').slice(0, 40), start: mondayOf(start), goal: String(fd.get('goal') || st.profile.goal) };
    persist(); render();
    showSheet('<div class="fin"><h2>Salvat</h2><p class="mut">Programul se recalculează de la luni, ' + esc(dateTxt(st.profile.start)) + '.</p><button class="btn pri wide" data-act="closesheet">Bine</button></div>');
  }
});

/* ───────── boot ───────── */

function intro() {
  const sp = $('.splash'); if (!sp) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const w = curWeek(); sp.querySelector('.sp-wk').textContent = w >= 1 && w <= WEEKS ? `Săptămâna ${w} din 16 · ${phaseOf(w).name}` : '16 săptămâni';
  const end = () => { sp.classList.add('out'); setTimeout(() => sp.remove(), 700); };
  if (reduce) { sp.remove(); return; }
  sp.addEventListener('click', end, { once: true });
  setTimeout(end, 2600);
}

render();
intro();
document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
