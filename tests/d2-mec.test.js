'use strict';
// D2 · Continuidad con Mecánicas (spec d2-continuidad-mecanicas; plan P1, P2 y P7): el ejemplo `mec` de «Duraciones
// inciertas» (Mecánicas del Sureste con los tres tiempos del libro, cap. 7), de partida en M5, M6 y M7. Los valores
// esperados vienen del libro, no del núcleo.
const test = require('node:test');
const assert = require('node:assert/strict');
const X = require('../js/core/stochex.js');
const E = require('../js/core/examples.js');
const P = require('../js/core/project.js');
const URL = require('../js/core/urlstate.js');
const S = require('../js/core/sim.js');
const MC = require('../js/core/mc.js');
const U = require('../js/unc.js');

// La tabla del cap. 7 del libro (a, m, b) y la tabla propia con que el libro la abre en el portal (07-capturas.cjs).
const BOOK = { A: [1, 2, 3], B: [2, 3, 8], C: [1, 2, 9], D: [6, 8, 16], E: [3, 4, 5], F: [2, 3, 9], G: [1, 2, 3], H: [1, 1, 1], I: [1, 2, 6], J: [2, 3, 4], K: [1, 1, 1] };
const UT = 'LYxFgiOByMpkEQsLZbERBhIiGMPGUPGcPixdhQiIUSikPHEWgYijEMIcPiMDicDHMgEUijJEh42j0mmUhkMjERFjsDGkPGsPIIsEEbm8ZI0cgcVlUPoktnBHk1IEVKjVCktFhhIqMDk8Qh5FoVHrAiJNbEUpEU1nNhoVQsZKqVUnsDstjJdmrtdIlCJFCuE3LpdgA';
const split = (s) => String(s || '').split(',').map((x) => x.trim()).filter(Boolean);

test('D2 T001 · mec: Mecánicas con los tres tiempos del libro, las predecesoras del Ejercicio 6, días y plazo 16', () => {
  const mec = X.get('mec');
  assert.ok(mec, 'existe');
  assert.equal(X.list()[0].id, 'mec', 'el primero de la lista');
  assert.ok(!mec.m6only && !mec.m7only);
  assert.deepEqual(mec.rows.map((r) => [r.id, r.a, r.m, r.b]), Object.entries(BOOK).map(([id, v]) => [id, ...v]));
  const ej6 = P.parse(E.get('ej6').rows, E.get('ej6').mode).project;
  for (const r of mec.rows) assert.deepEqual(split(r.links).sort(), (ej6.preds[r.id] || []).slice().sort(), r.id);
  assert.deepEqual(mec.unit, { es: 'días', en: 'days' });
  assert.deepEqual(mec.expected, { path: ['B', 'E', 'I', 'J', 'K'], deadline: 16 });
  assert.deepEqual(mec.title, { es: 'Mecánicas con tres tiempos (Ejercicio 6)', en: 'Mecánicas with three-point estimates (Exercise 6)' });
  assert.match(mec.source.es, /propone el libro/); assert.match(mec.source.en, /proposed in the book/);
});

test('D2 T001 · mec es la tabla propia del libro (misma orden y valores): el portal da las cifras del libro', () => {
  const ut = URL.decode(`#v=unc&ue=own&ut=${UT}`).state.ut;
  const mec = X.get('mec');
  assert.deepEqual(ut.rows.map((r) => [r.id, Number(r.a), Number(r.m), Number(r.b), split(r.links)]),
    mec.rows.map((r) => [r.id, r.a, r.m, r.b, split(r.links)]));
  // M7 con la beta-PERT, 10 000 réplicas y la semilla 2026 (libro, cap. 9: media 14,66, desviación 1,54, de 10,75 a 21,85,
  // P90 16,7, y P(≤ 16) 0,81 «simulando»).
  const idx = new Map(mec.rows.map((r, i) => [r.id, i]));
  const model = { acts: mec.rows.map((r) => ({ id: r.id, preds: split(r.links).map((p) => idx.get(p)), dist: { kind: 'pert', a: r.a, m: r.m, b: r.b } })) };
  const d = S.run({ kind: 'project', model, n: 10000, us: 2026 }).durations;
  const su = S.summary(d); const x = Float64Array.from(d).sort();
  assert.deepEqual([su.mean, su.sd, su.min, su.max].map((v) => v.toFixed(2)), ['14.66', '1.54', '10.75', '21.85']);
  assert.equal(MC.percentile(x, 0.9).toFixed(1), '16.7');
  assert.equal(su.pLE(16).toFixed(2), '0.81');
});

test('D2 T001 · sin ue en la dirección, M5, M6 y M7 abren Mecánicas; con ue=kl, Klastorin', () => {
  assert.equal(URL.defaults().ue, 'mec');
  for (const um of ['m5', 'm6', 'm7']) {
    assert.equal(URL.decode(`#v=unc&um=${um}`).state.ue, 'mec', um);
    assert.equal(URL.decode(`#v=unc&um=${um}&ue=kl`).state.ue, 'kl', um);
  }
  // Lo que no vale cae en Mecánicas (antes, en Klastorin).
  for (const h of ['#v=unc&ue=own', '#v=unc&ue=kd', '#v=unc&um=m6&ue=wa', '#v=unc&um=m7&ue=tr']) {
    const r = URL.decode(h); assert.equal(r.warning, 'malformed', h); assert.equal(r.state.ue, 'mec', h);
  }
  // Y mec no se escribe en la dirección (es el de partida).
  assert.doesNotMatch(URL.encode(Object.assign(URL.defaults(), { v: 'unc', um: 'm6' })), /ue=/);
});

test('D2 T001 · M6 con Mecánicas: crítico de las medias B–E–I–J–K (85/6, 69/36), plazo 16 y P ≈ 0,907 (libro, caps. 7 y 8)', () => {
  const st = Object.assign(URL.defaults(), { v: 'unc', um: 'm6' });
  const m = U.model(st, 'es');
  assert.equal(m.src.id, 'mec');
  assert.deepEqual(m.exam.path, ['B', 'E', 'I', 'J', 'K']);
  assert.ok(Math.abs(m.exam.mu - 85 / 6) < 1e-9); assert.ok(Math.abs(m.exam.var - 69 / 36) < 1e-9);
  // Con el plazo de partida (16), la normal da ≈ 0,907 (libro, cap. 8: 0,91).
  const T = require('../js/core/tcl.js');
  assert.equal(m.src.expected.deadline, 16);
  assert.equal(T.exam(m.model, { deadline: 16 }).exact.toFixed(3), '0.907');
});
