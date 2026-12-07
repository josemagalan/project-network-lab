'use strict';
// Intervalo de una proporción en M7 (revisión del libro, cap. 9): Wald con 10 casos de cada clase; si no, Wilson.
const test = require('node:test');
const assert = require('node:assert/strict');
const MC = require('../js/core/mc.js');

test('propCI: lejos de 0 y de 1, el de Wald (Mecánicas, 0,813 con 10 000 réplicas)', () => {
  const ci = MC.propCI(0.813, 10000);
  assert.equal(ci.method, 'wald');
  assert.ok(Math.abs(ci.half - 1.96 * Math.sqrt(0.813 * 0.187 / 10000)) < 1e-12);
  assert.equal(ci.lo.toFixed(3), '0.805');
  assert.equal(ci.hi.toFixed(3), '0.821');
});

test('propCI: sin ningún caso, el de Wilson, que no se queda en ± 0', () => {
  const a = MC.propCI(0, 1000);
  assert.equal(a.method, 'wilson');
  assert.equal(a.lo, 0);
  assert.equal(a.hi.toFixed(4), '0.0038');
  const b = MC.propCI(1, 1000);
  assert.equal(b.hi, 1);
  assert.equal(b.lo.toFixed(4), '0.9962');
  assert.equal(MC.propCI(0, 10000).hi.toFixed(5), '0.00038');
});

test('propCI: con pocos casos de una clase, Wilson y dentro de [0, 1]', () => {
  const ci = MC.propCI(2 / 1000, 1000);
  assert.equal(ci.method, 'wilson');
  assert.ok(ci.lo > 0 && ci.hi < 1 && ci.lo < 0.002 && ci.hi > 0.002);
  assert.equal(MC.propCI(0.5, 0).method, 'none');
});
