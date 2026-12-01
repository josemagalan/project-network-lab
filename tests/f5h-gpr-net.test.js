'use strict';
// F5h · T006 (plan P3): las piezas de la red ROY con relaciones (structure, labels, critEdges y la lista en texto) pasan
// de js/gpr.js a views/gpr-net, para que «Ejercicios» las use sin cargar la pestaña «Desfases». La pestaña tiene que dar
// exactamente lo mismo: huella de su salida en los seis ejemplos y en 60 tablas generadas, con las dos notaciones y los
// dos idiomas, tomada antes del cambio.
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const T = require('../js/gpr.js');
const N = require('../js/views/gpr-net.js');
const G = require('../js/core/gpr.js');
const X = require('../js/core/gprex.js');
const GG = require('../js/core/gprgen.js');

function projects() {
  const out = X.list().map((e) => ({ id: e.id, rows: e.rows.map((r) => ({ id: r.id, duration: r.duration, links: r.links })) }));
  for (const lv of ['easy', 'medium', 'hard']) for (let sd = 1; sd <= 20; sd++) out.push({ id: `${lv}${sd}`, rows: GG.generate(lv, sd).rows });
  return out;
}
const ser = (x) => JSON.stringify(x, (k, v) => (v instanceof Map ? [...v.entries()] : v instanceof Set ? [...v].sort() : v));
function footprint(M) {
  const h = crypto.createHash('sha256');
  for (const p of projects()) {
    const gp = G.parse(p.rows).project;
    const sol = G.solve(gp);
    const cp = M.structure(gp);
    h.update(ser([p.id, cp, [...M.critEdges(gp, sol, cp)].sort()]));
    for (const nota of ['en', 'es']) for (const lang of ['es', 'en']) {
      h.update(ser([M.labels(gp, nota, lang), M.relList(gp, nota, lang), gp.rels.map((r) => [M.relTag(r, nota, lang), M.relText(r, nota, lang)])]));
    }
  }
  return h.digest('hex');
}
// Tomada con js/gpr.js de 3647c73, antes de sacar las piezas.
const BEFORE = '56f4e434cebebbef15e42c894297f4ab268bbd7d9638cfe2c6824c41292f3033';

test('F5h gpr-net · la pestaña «Desfases» da lo mismo que antes de sacar las piezas (T006)', () => {
  assert.equal(footprint(T), BEFORE);
  assert.equal(footprint(N), BEFORE);
  for (const k of ['code', 'relTag', 'relText', 'labels', 'structure', 'critEdges']) assert.equal(T[k], N[k], k);
});
