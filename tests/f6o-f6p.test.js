'use strict';
// F6o · nombres de los ejemplos sin nombre (2, 3 y 7) y F6p · escala del examen (10, 20 o 100). Aprobados por el autor
// el 7-12-2026: los nombres dicen si traen duraciones, no cuántas ficticias hacen falta.
const test = require('node:test');
const assert = require('node:assert/strict');
const X = require('../js/core/examples.js');
const S = require('../js/core/statements.js');
const SI = require('../js/core/statements-index.js');
const I = require('../js/i18n.js');
require('../js/i18n-exam.js');
const E = require('../js/core/exam.js');
const A = require('../js/exam-app.js');

const NAMES = {
  ej2: ['Trece actividades sin duraciones (Ejercicio 2)', 'Thirteen activities, no durations (Exercise 2)'],
  ej3: ['Catorce actividades sin duraciones (Ejercicio 3)', 'Fourteen activities, no durations (Exercise 3)'],
  ej7: ['Nueve actividades con duraciones (Ejercicio 7)', 'Nine activities with durations (Exercise 7)'],
};

test('F6o · los tres ejemplos con su nombre nuevo, igual en ejemplos, enunciados, su índice y el examen', () => {
  for (const [id, [es, en]] of Object.entries(NAMES)) {
    assert.deepEqual(X.get(id).title, { es, en }, id);
    assert.deepEqual(S.get(id).title, { es, en }, id);
    assert.deepEqual(SI.list().find((x) => x.id === id).title, { es, en }, id);
    assert.equal(I.t('es', `exam.ex.${id}`), es); assert.equal(I.t('en', `exam.ex.${id}`), en);
    // Ni el nombre ni el título dicen cuántas ficticias hacen falta.
    assert.doesNotMatch(es + en, /ficticia|dumm/i);
  }
  assert.equal(X.get('ej7').rows.length, 9); assert.equal(X.get('ej2').rows.length, 13); assert.equal(X.get('ej3').rows.length, 14);
  assert.ok(X.get('ej2').structureOnly && X.get('ej3').structureOnly && !X.get('ej7').structureOnly);
});

test('F6p · la propuesta de puntos suma la escala, en cuartos (10), medios (20) o enteros (100)', () => {
  assert.deepEqual(E.SCALES, [10, 20, 100]);
  const base = { parts: ['times', 'floats', 'roy', 'tcl'], level: 'medium', seed: 1, models: 1 };
  assert.deepEqual(E.points(base), E.points(Object.assign({ scale: 10 }, base)));
  for (const [scale, u] of [[10, 4], [20, 2], [100, 1]]) {
    const p = E.points(Object.assign({ scale }, base));
    assert.equal(Object.values(p).reduce((a, b) => a + b, 0), scale, String(scale));
    assert.ok(Object.values(p).every((v) => Number.isInteger(v * u)), String(scale));
  }
  assert.deepEqual(E.points(Object.assign({ scale: 20 }, base)), { roy: 3.5, times: 3.5, floats: 5, tcl: 8 });
  assert.deepEqual(E.check(Object.assign({ scale: 30 }, base)).errors.map((e) => e.key), ['scale']);
  assert.deepEqual(E.check(Object.assign({ scale: 20, points: { times: 7.25 } }, base)).errors.map((e) => e.key), ['points']);
  assert.deepEqual(E.check(Object.assign({ scale: 100, points: { times: 30 } }, base)).warnings.find((w) => w.key === 'pointsSum').params, { sum: 113, scale: 100 });
});

test('F6p · los apartados y el documento usan los pasos de la escala', () => {
  assert.deepEqual(E.itemPoints('floats', 5, ['floats', 'sf', 'critical'], 2), { floats: 3, sf: 1, critical: 1 });
  assert.deepEqual(E.itemPoints('floats', 25, ['floats', 'sf', 'critical'], 1), { floats: 15, sf: 5, critical: 5 });
  assert.deepEqual(E.itemPoints('floats', 2.5, ['floats', 'sf', 'critical']), { floats: 1.5, sf: 0.5, critical: 0.5 });
});

test('F6p · el enlace: es=20 y es=100; sin es, 10; los puntos se leen con la escala, vaya donde vaya es', () => {
  const d = A.decode('#lang=es&es=20&pt=times:7.5');
  assert.equal(d.warning, undefined); assert.equal(d.state.es, 20); assert.deepEqual(d.state.pt, { times: 7.5 });
  assert.deepEqual(A.decode('#lang=es&pt=times:15&es=20').state.pt, { times: 15 });
  assert.equal(A.decode('#lang=es&pt=times:15').warning, true);   // sobre 10, 15 no vale
  assert.equal(A.decode('#lang=es&es=100&pt=times:7.5').warning, true);   // sobre 100, solo enteros
  assert.equal(A.decode('#lang=es&es=30').warning, true);
  assert.equal(A.decode('#lang=es').state.es, 10);
  const s = Object.assign(A.decode('#lang=es').state, { es: 100, pt: { times: 40 } });
  assert.match(A.encode(s), /&es=100&pt=times:40/);
  assert.doesNotMatch(A.encode(A.decode('#lang=es').state), /es=/);
});

test('F6p · los textos de la escala (ES y EN)', () => {
  assert.equal(I.t('es', 'exam.page.scale'), 'Escala'); assert.equal(I.t('en', 'exam.page.scale'), 'Scale');
  assert.equal(I.t('es', 'exam.page.scaleOf', { n: 20 }), 'Sobre 20'); assert.equal(I.t('en', 'exam.page.scaleOf', { n: 20 }), 'Out of 20');
  assert.equal(I.t('es', 'exam.page.sumWarn', { n: '96', scale: 100 }), 'Los puntos suman 96, no 100. Puedes imprimir igual.');
  assert.equal(I.t('es', 'exam.page.pointsBad', { max: 20, step: '0,5' }), 'Los puntos van de 0 a 20, en múltiplos de 0,5.');
});
