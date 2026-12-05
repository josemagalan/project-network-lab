'use strict';
// F6i: en «¿Es crítica?» (4a de Moodle y de las series), cada no crítica marcada resta 100/(n − c), como mucho 1/10:
// marcar todas las casillas no puntúa; marcar justo las críticas da 100. Y los esquemas de las reglas con f1, f2… si hay F.
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../js/core/moodle.js');
const SR = require('../js/core/series.js');
const IM = require('../js/i18n-moodle.js');
require('../js/i18n-lab.js');
const I = require('../js/i18n.js');

const holesOf = (xml) => (xml.match(/\{1:MULTIRESPONSE_H:[^}]*\}/g) || []).map((h) => [...h.matchAll(/%(-?[\d.]+)%/g)].map((m) => Number(m[1])));
const score = (fr, pick) => Math.max(0, fr.filter((_, k) => pick(fr[k], k)).reduce((a, b) => a + b, 0));

test('F6i A1 · critWrong: 100/(n − c) con las fracciones de Moodle, como mucho 1/10', () => {
  assert.equal(M.critWrong(6, 3), '33.33333');
  assert.equal(M.critWrong(10, 8), '50');
  assert.equal(M.critWrong(11, 5), '16.66667');
  assert.equal(M.critWrong(14, 2), '10');
  assert.equal(M.critWrong(5, 5), '100', 'sin no críticas no se usa');
});

test('F6i A2 · en los tres niveles y en las series: marcar todo da ≤ 0, justo las críticas 100, y siete de ocho con una falsa, 37,5', () => {
  for (const lang of ['es', 'en']) {
    const bank = M.generate({ lang, nota: 'en', sf: false, labels: IM.labels('en'), stages: ['critAct'], levels: M.LEVELS.slice(), count: 8, seed: 31337 }, IM.tr(lang));
    const holes = holesOf(M.toXml(bank, IM.tr(lang)));
    assert.equal(holes.length, 24);
    for (const fr of holes) {
      assert.ok(Math.abs(score(fr, (x) => x > 0) - 100) < 0.01, fr.join());
      assert.equal(score(fr, () => true) <= 0.01, true, `marcar todo: ${fr.join()}`);
      const n = fr.length; const c = fr.filter((x) => x > 0).length;
      if (c < n) assert.ok(fr.filter((x) => x < 0).every((x) => Math.abs(-x - Math.min(100 / (n - c), 100) ) < 0.01 || (n - c > 10 && x === -10)), fr.join());
    }
    const series = holesOf(M.toXml(SR.generate({ lang, nota: 'en', sf: false, labels: IM.labels('en'), stages: ['early', 'critAct'], level: 'medium', count: 3, seed: 99 }, IM.tr(lang)), IM.tr(lang)));
    assert.equal(series.length, 3);
    for (const fr of series) assert.ok(score(fr, () => true) <= 0.01, fr.join());
  }
  // El caso de la prueba en Moodle: 8 críticas de 10.
  const fr = [...Array(8).fill(12.5), ...Array(2).fill(-Number(M.critWrong(10, 8)))];
  assert.equal(score(fr, (x, k) => k !== 0 && k !== 9), 37.5);
  assert.equal(score(fr, () => true), 0);
});

test('F6i B1 · los esquemas de «Aprende más» de las reglas nombran las ficticias como el laboratorio', () => {
  const text = (k) => [I.dict.es.learn.schemeAlt[k], I.dict.en.learn.schemeAlt[k]].join(' ');
  assert.match(text('ruleEqual'), /F1/, 'sin actividad F: F1');
  assert.doesNotMatch(text('ruleContained'), /F1/);
  assert.match(text('ruleContained'), /\bf1\b/);
  assert.match(text('ruleShared'), /\bf1\b[\s\S]*\bf2\b/);
  // El dibujo, con la misma regla que aoa.dummyPrefix: f1, f2… solo si alguna actividad del esquema se llama F.
  const L = require('../js/learn.js');
  for (const [k, sc] of Object.entries(L.schemes)) {
    const acts = sc.arcs.map((a) => a[0]);
    const prefix = acts.some((a) => /^F[0-9]*$/.test(a)) ? 'f' : 'F';
    assert.deepEqual(sc.dummies.map((d) => d[0]), sc.dummies.map((_, i) => `${prefix}${i + 1}`), k);
  }
});
