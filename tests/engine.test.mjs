import test from 'node:test';
import assert from 'node:assert/strict';
import { DAYS, GROUPS } from '../js/program.js';
import { prescribe, plannedVolume, doneVolume, recommend, weekOf, mondayOf, nextSession, stalled, coach, phaseOf, sessionFor, vIndex } from '../js/engine.js';

const ex = (id) => DAYS.flatMap((d) => d.ex).find((e) => e.id === id);
const log = (date, week, day, id, sets) => ({ date, week, day, ex: { [id]: sets.map(([w, r, rir = 1]) => ({ w, r, rir, done: true })) } });

test('the base week matches the PDF volume table', () => {
  const v = plannedVolume(2);
  for (const [g, x] of Object.entries(GROUPS)) assert.equal(v[g], x.base, g);
});

test('block 3 reaches the PDF top volume for the V priorities and cuts legs by about 30%', () => {
  const v = plannedVolume(14);
  assert.equal(v.back, 21); assert.equal(v.ldelt, 15); assert.equal(v.chest, 17);
  assert.ok(v.quads <= Math.round(16 * 0.75) && v.quads >= 9, `quads ${v.quads}`);
});

test('phases change sets, RIR and the block 2 swaps', () => {
  assert.equal(prescribe(ex('latPd'), 1).sets, 3);
  assert.deepEqual(prescribe(ex('latPd'), 1).rir, [3, 3]);
  assert.equal(prescribe(ex('latPd'), 4).sets, 5);
  assert.equal(prescribe(ex('latCab1'), 4).failLast, true);
  assert.equal(prescribe(ex('latPd'), 6).sets, 2);
  assert.deepEqual(prescribe(ex('latPd'), 6).rir, [4, 4]);
  const hack = prescribe(ex('hack'), 8);
  assert.equal(hack.id, 'backSq'); assert.deepEqual(hack.reps, [6, 8]);
  assert.equal(prescribe(ex('incDb'), 9).name, 'Incline Barbell Bench');
  assert.equal(prescribe(ex('hack'), 13).id, 'hack');
  assert.equal(prescribe(ex('latPd'), 10).sets, 5);
  assert.equal(phaseOf(12).key, 'deload');
  assert.equal(sessionFor(4, 3).ex.find((e) => e.id === 'adduct').skippable, true);
});

test('double progression: up after the top of the range, hold inside, 5% down after two misses', () => {
  const rx = prescribe(ex('tbar'), 3);
  assert.equal(recommend(rx, []).tag, 'new');
  assert.deepEqual([recommend(rx, [log('2027-01-05', 2, 1, 'tbar', [[60, 12], [60, 12], [60, 12]])]).tag, recommend(rx, [log('2027-01-05', 2, 1, 'tbar', [[60, 12], [60, 12], [60, 12]])]).w], ['up', 62.5]);
  assert.equal(recommend(rx, [log('2027-01-05', 2, 1, 'tbar', [[60, 12], [60, 10], [60, 9]])]).tag, 'hold');
  const miss = [log('2027-01-05', 2, 1, 'tbar', [[60, 7], [60, 6]]), log('2027-01-12', 3, 1, 'tbar', [[60, 7], [60, 6]])];
  const r = recommend(rx, miss);
  assert.equal(r.tag, 'down'); assert.equal(r.w, 57.5);
  assert.equal(recommend(prescribe(ex('tbar'), 6), miss).tag, 'deload');
});

test('weeks start on the Monday of the start date', () => {
  assert.equal(mondayOf('2027-01-07'), '2027-01-04');
  assert.equal(weekOf('2027-01-04', '2027-01-10'), 1);
  assert.equal(weekOf('2027-01-04', '2027-01-11'), 2);
});

test('next session keeps the 1→5 order and flags two leg days in a row', () => {
  const logs = [log('2027-01-04', 1, 1, 'latPd', [[50, 10]]), log('2027-01-05', 1, 2, 'hack', [[100, 8]]), log('2027-01-07', 1, 3, 'sRow', [[50, 10]])];
  const nx = nextSession(logs, '2027-01-04', '2027-01-08');
  assert.equal(nx.n, 4); assert.equal(nx.backToBackLegs, false);
  const logs2 = [log('2027-01-04', 1, 1, 'latPd', [[50, 10]]), log('2027-01-05', 1, 3, 'sRow', [[50, 10]]), log('2027-01-06', 1, 2, 'hack', [[100, 8]])];
  const nx2 = nextSession(logs2, '2027-01-04', '2027-01-07');
  assert.equal(nx2.n, 4); assert.equal(nx2.backToBackLegs, true);
});

test('volume counts done sets per group, swaps included', () => {
  const logs = [log('2027-02-16', 7, 2, 'backSq', [[100, 8], [100, 8]]), log('2027-02-15', 7, 3, 'dips', [[0, 10]])];
  const v = doneVolume(logs, 7);
  assert.equal(v.quads, 2); assert.equal(v.chest, 1); assert.equal(v.triceps, 1);
});

test('plateau after three sessions without a better estimated 1RM', () => {
  const logs = ['2027-01-05', '2027-01-12', '2027-01-19', '2027-01-26'].map((d, i) => log(d, i + 2, 1, 'tbar', [[60, 10]]));
  assert.equal(stalled(logs, 'tbar'), true);
  logs.push(log('2027-02-02', 6, 1, 'tbar', [[65, 10]]));
  assert.equal(stalled(logs, 'tbar'), false);
});

test('the coach speaks about the phase, body trend and the V index', () => {
  const st = { profile: { start: '2027-01-04', goal: 'bulk' }, logs: [], body: [{ date: '2027-01-04', kg: 80 }, { date: '2027-01-18', kg: 82 }], meas: [{ date: '2027-01-04', shoulders: 120, waist: 82 }], photoWeeks: [] };
  const tips = coach(st, '2027-01-18');
  assert.match(tips[0].title, /Săptămâna 3/);
  assert.ok(tips.some((t) => t.title === 'Crești prea repede'));
  assert.ok(tips.some((t) => t.title.startsWith('Indicele V')));
  assert.equal(vIndex({ shoulders: 129.4, waist: 80 }).toFixed(3), '1.618');
});
