'use strict';
// F5h · T004 (spec f5h-ejercicios-desfases; textos aprobados por el autor en reviews/f5h-textos.md): los textos del tipo
// «Desfases» de «Ejercicios», en ES y EN con las mismas claves, sin vacíos y con los mismos marcadores.
const test = require('node:test');
const assert = require('node:assert/strict');
const I = require('../js/i18n.js');
const X = require('../js/i18n-xgp.js');
const GR = require('../js/core/gprgrade.js');

const flat = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? flat(v, `${p}${k}.`) : [[`${p}${k}`, v]]));

test('F5h i18n-xgp · ES y EN con las mismas claves, sin vacíos y con los mismos {marcadores}', () => {
  const es = new Map(flat(X.es)); const en = new Map(flat(X.en));
  assert.deepEqual([...es.keys()].sort(), [...en.keys()].sort());
  const marks = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
  for (const [k, v] of es) {
    assert.ok(String(v).trim() && String(en.get(k)).trim(), k);
    assert.equal(marks(v), marks(en.get(k)), k);
  }
  assert.equal(I.dict.es.xgp, X.es);
  assert.equal(I.t('es', 'ex.kind.lag'), 'Desfases');
  assert.equal(I.t('en', 'ex.kind.lag'), 'Lags');
  // Una clase por cada una de core/gprgrade, y su efecto al alargar y al acortar.
  for (const lang of ['es', 'en']) assert.deepEqual(Object.keys(X[lang].cls), GR.CLASSES);
  assert.equal(I.t('es', 'xgp.sum.medium', { fs: 'FC', ss: 'CC', sf: 'CF' }), '7–8 actividades · FC, CC, FF y CF · desfases de 0 a 5');
});
