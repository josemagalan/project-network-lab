'use strict';
// F5f · Intercambio con MS Project y ProjectLibre (spec f5f-intercambio; plan P6–P7, T005): los textos (i18n-xch y los
// comunes de los botones, aprobados en T003) y la acción xmlOpen del almacén, que pone lo leído en la tabla propia de la
// vista que toca.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const I = require('../js/i18n.js');
const IX = require('../js/i18n-xch.js');
const S = require('../js/store.js');
const U = require('../js/core/urlstate.js');
const M = require('../js/core/mspdi.js');

const keysDeep = (o, prefix = '') => Object.entries(o).flatMap(([k, v]) =>
  (v && typeof v === 'object' ? keysDeep(v, prefix + k + '.') : [prefix + k])).sort();
const params = (s) => (s.match(/\{\w+\}/g) || []).sort();
const at = (o, k) => k.split('.').reduce((a, p) => a[p], o);

test('F5f T005 · i18n-xch: las mismas claves y los mismos parámetros en ES y EN; se fusiona con los textos comunes', () => {
  assert.deepEqual(keysDeep(IX.es), keysDeep(IX.en));
  for (const k of keysDeep(IX.es)) {
    assert.deepEqual(params(at(IX.es, k)), params(at(IX.en, k)), k);
    assert.ok(String(at(IX.es, k)).trim() && String(at(IX.en, k)).trim(), k);
  }
  for (const lang of I.languages) {
    for (const k of ['export', 'open', 'disabled', 'disabledEmpty', 'disabledNoDur']) assert.ok(I.dict[lang].xch[k], `${lang} xch.${k}`);
    assert.equal(I.dict[lang].xch.confirmYes, IX[lang].confirmYes, 'fusionado');
  }
  assert.equal(I.t('es', 'xch.export'), 'Exportar a MS Project o ProjectLibre (.xml)');
  assert.equal(I.t('en', 'xch.export'), 'Export to MS Project or ProjectLibre (.xml)');
  assert.ok(I.SAME_IN_BOTH.includes('xch.msp') && I.SAME_IN_BOTH.includes('xch.pl'));
});

test('F5f T005 · cada aviso y cada error de core/mspdi.read tiene su texto; cada vista, su nombre y su archivo', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'core', 'mspdi.js'), 'utf8');
  const warns = [...new Set([...src.matchAll(/note\('(\w+)'/g)].map((m) => m[1]))].sort();
  assert.deepEqual(warns, ['constraint', 'inactive', 'lagElapsed', 'lagPct', 'linkDropped', 'material', 'nameCut', 'newIds', 'resDropped', 'rounded', 'summary', 'tooManyRes']);
  const errs = [...new Set([...src.matchAll(/error: ([^}]*)\}/g)].flatMap((m) => [...m[1].matchAll(/'(\w+)'/g)].map((x) => x[1])))].sort();
  assert.deepEqual(errs, ['badXml', 'noTasks', 'notMspdi', 'tooBig', 'tooLong', 'tooMany']);
  for (const lang of I.languages) {
    for (const w of warns) assert.ok(IX[lang].warn[w], `${lang} warn.${w}`);
    assert.ok(IX[lang].warn.roundedRs);
    for (const e of errs.concat(['readFail'])) assert.ok(IX[lang].err[e], `${lang} err.${e}`);
    for (const v of M.KINDS) { assert.ok(IX[lang].view[v]); assert.ok(IX[lang].why[v]); assert.ok(IX[lang].file[v]); }
  }
  assert.deepEqual([IX.es.file.work, IX.es.file.gpr, IX.es.file.rs, IX.es.file.own], ['taller', 'generalizadas', 'recursos', 'mi-proyecto']);
  assert.deepEqual([IX.en.file.work, IX.en.file.gpr, IX.en.file.rs, IX.en.file.own], ['workshop', 'generalized', 'resources', 'my-project']);
});

test('F5f T005 · xmlOpen: el taller (predecesoras), generalizadas (qe=own) y recursos (we=own, wr y el modo); lo que no vale no cambia nada', () => {
  const s0 = Object.assign(U.defaults(), { v: 'work', ex: 'ej6', lang: 'es' });
  const rows = [{ id: 'A', name: 'Uno', duration: '2', links: '' }, { id: 'B', name: '', duration: '1.5', links: 'A' }];
  let s = S.reduce(Object.assign({}, s0, { mode: 'succ' }), { type: 'xmlOpen', view: 'work', rows }, 1);
  assert.equal(s.v, 'work'); assert.equal(s.ex, null); assert.equal(s.mode, 'pred'); assert.deepEqual(s.t, rows);
  s = S.reduce(s0, { type: 'xmlOpen', view: 'gpr', rows: [{ id: 'A', name: '', duration: '4', links: '' }, { id: 'B', name: '', duration: '3', links: 'A CF+6' }] }, 1);
  assert.equal(s.v, 'gpr'); assert.equal(s.qe, 'own'); assert.deepEqual(s.qt.map((r) => r.links), ['', 'A CF+6']); assert.equal(s.qr, null);
  const rsRows = [{ id: 'A', name: '', links: '', d: '2', r1: '1', r2: '', r3: '' }];
  s = S.reduce(Object.assign({}, s0, { v: 'rs', we: 'mec6', wb: 1 }), { type: 'xmlOpen', view: 'rs', rows: rsRows, res: [{ name: 'Operarios', cap: '6' }], mode: 'lim' }, 1);
  assert.equal(s.v, 'rs'); assert.equal(s.we, 'own'); assert.equal(s.wm, 'lim'); assert.equal(s.wb, 0, 'sin los colchones del ejemplo');
  assert.deepEqual(s.wr, [{ name: 'Operarios', cap: 6 }]);
  assert.equal(s.wt[0].r1, '1');
  s = S.reduce(s0, { type: 'xmlOpen', view: 'rs', rows: rsRows, res: [{ name: 'X', cap: '' }], mode: 'lev' }, 1);
  assert.equal(s.wm, 'lev');
  // Sin filas, con recursos que no valen o con una vista que no existe: nada cambia.
  for (const a of [{ view: 'work', rows: [] }, { view: 'gpr', rows: [] }, { view: 'rs', rows: rsRows, res: [{ name: 'X', cap: '0' }] }, { view: 'ct', rows }]) {
    assert.deepEqual(S.reduce(s0, Object.assign({ type: 'xmlOpen' }, a), 1), s0, JSON.stringify(a));
  }
});

test('F5f T006 · «Aprende más»: «Del laboratorio a MS Project y ProjectLibre» en el taller (con el Gantt), generalizadas y recursos, en ES y EN', () => {
  const LW = require('../js/learn.js');
  const LG = require('../js/learn-gpr.js');
  const LR = require('../js/learn-rs.js');
  const sec = (L, lang, head) => L[lang].sections.find((s) => s.head === head);
  const H = { es: 'Del laboratorio a MS Project y ProjectLibre', en: 'From the lab to MS Project and ProjectLibre' };
  for (const lang of ['es', 'en']) {
    assert.equal(LW.xch[lang].head, H[lang]);
    assert.equal(LW.xch[lang].paras.length, 3);
    const g = sec(LG, lang, H[lang]); const r = sec(LR, lang, H[lang]);
    assert.ok(g && r, lang);
    assert.equal(g.paras.length, 4, 'generalizadas: el párrafo de las dos relaciones y la criticidad');
    assert.equal(r.paras.length, 3);
    assert.deepEqual(r.paras.slice(0, 2), LW.xch[lang].paras.slice(0, 2), 'los comunes, iguales');
    assert.ok(r.paras[2].startsWith(LW.xch[lang].paras[2]), 'el tercero, con la frase de la disponibilidad (P-C)');
    assert.match(r.paras[2], lang === 'es' ? /se lee como «sin límite»/ : /is read as “no limit”/);
    assert.deepEqual(g.paras.slice(0, 3), LW.xch[lang].paras);
    assert.match(LW.xch[lang].paras[0], lang === 'es' ? /«Laboratorio \(7 días, 8 h\)»/ : /“Lab \(7 days, 8 h\)”/);
    assert.match(g.paras[3], lang === 'es' ? /«\[G FF L\]»/ : /“\[G FF L\]”/);
  }
  // En recursos, antes de «Lo que queda fuera», que sigue siendo la última.
  assert.equal(LR.es.sections[LR.es.sections.length - 1].head, 'Lo que queda fuera');
  assert.equal(LR.es.sections[LR.es.sections.length - 2].head, H.es);
  assert.equal(LG.es.sections[LG.es.sections.length - 1].head, H.es);
});
