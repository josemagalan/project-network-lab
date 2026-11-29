'use strict';
// views/prec-table: la tabla de precedencias de la ruta guiada ROY (spec d1-tabla-antes-de-la-red, AC1–AC4; plan §1, P4
// y P5; T001). Las predecesoras salen de core/project (project.preds); la tabla no calcula nada. Referencia: el
// Ejercicio 6, dado por posteriores, con la tabla de predecesoras de la spec.
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../js/core/project.js');
const E = require('../js/core/examples.js');
const T = require('../js/views/prec-table.js');

const parsed = (id) => { const e = E.get(id); return { e, project: P.parse(e.rows, e.mode).project }; };

test('D1 T001 · AC1: el Ejercicio 6 (dado por posteriores) da la tabla de predecesoras de la spec, en el orden de la tabla', () => {
  const { project } = parsed('ej6');
  assert.deepEqual(T.rows(project, 'es').map((r) => [r.id, r.d, r.preds.join(', ')]), [
    ['A', 2, ''], ['B', 3, ''], ['C', 2, ''], ['D', 8, ''], ['E', 4, 'A, B'], ['F', 3, 'B'], ['G', 2, 'B, C'],
    ['H', 1, 'E, F'], ['I', 2, 'E, F, G'], ['J', 3, 'I'], ['K', 1, 'D, H, J']]);
  assert.equal(T.rows(project, 'es').every((r) => r.name === ''), true, 'sin nombres');
});

test('D1 T001 · AC2: en todos los ejemplos con duraciones, las predecesoras de cada fila son las de project.preds (ordenadas), y los nombres, los del idioma', () => {
  let n = 0;
  for (const e of E.list()) {
    const { project } = P.parse(e.rows, e.mode);
    if (!project) continue;
    n++;
    const rs = T.rows(project, 'en');
    assert.deepEqual(rs.map((r) => r.id), project.activities.map((a) => a.id), e.id);
    for (const r of rs) assert.deepEqual(r.preds, (project.preds[r.id] || []).slice().sort((a, b) => a.localeCompare(b, 'en', { numeric: true })), `${e.id} ${r.id}`);
  }
  assert.ok(n >= 6, `${n} ejemplos`);
  const { project } = parsed('hillier');
  assert.equal(T.rows(project, 'es')[0].name, 'Excavar');
  assert.equal(T.rows(project, 'en')[0].name, 'Excavate');
  assert.equal(T.hasNames(project), true);
  assert.equal(T.hasNames(parsed('ej6').project), false);
});

test('D1 T001 · AC3: la fila de entrada del paso 2: la primera actividad con dos o más predecesoras (E en el Ejercicio 6); si no hay, la primera con alguna; si tampoco, ninguna', () => {
  assert.equal(T.defaultRow(parsed('ej6').project), 'E');
  assert.equal(T.defaultRow(parsed('hillier').project), 'H');
  const chain = P.parse([{ id: 'A', duration: '1', links: '' }, { id: 'B', duration: '1', links: 'A' }], 'pred').project;
  assert.equal(T.defaultRow(chain), 'B');
  const loose = P.parse([{ id: 'A', duration: '1', links: '' }, { id: 'B', duration: '1', links: '' }], 'pred').project;
  assert.equal(T.defaultRow(loose), null);
});

test('D1 T001 · AC2: el aviso de los ejemplos dados por posteriores lleva sus dos primeras filas, separadas por punto y coma («A < E; B < E, F, G»; T007); dados por predecesoras, sin aviso', () => {
  const ej6 = E.get('ej6');
  assert.equal(T.succSample(ej6.rows, ej6.mode), 'A < E; B < E, F, G');
  const ej4 = E.get('ej4');
  assert.equal(T.succSample(ej4.rows, ej4.mode), 'A < C, D, E; B < D, E');
  const h = E.get('hillier');
  assert.equal(T.succSample(h.rows, h.mode), null);
  assert.equal(T.succSample([{ id: 'K', duration: '1', links: '' }, { id: 'X', duration: '2', links: ' Y;Z ' }], 'succ'), 'X < Y, Z');
  assert.equal(T.succSample([{ id: 'K', duration: '1', links: '' }], 'succ'), null);
  // T008 (C-F5): con los identificadores como los escribe core/project (en mayúsculas), no como vienen en la tabla.
  assert.equal(T.succSample([{ id: 'a', duration: '1', links: 'c' }, { id: 'b', duration: '1', links: 'c' }, { id: 'c', duration: '1', links: '' }], 'succ'), 'A < C; B < C');
});
