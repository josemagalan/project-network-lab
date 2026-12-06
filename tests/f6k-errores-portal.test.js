'use strict';
// Errores del portal hallados en las revisiones: «se retrasan 1 días» en los colchones, «tu tabla propia de el taller» al
// abrir un XML y los enlaces de «Ejercicios» sin la versión del generador.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const I = require('../js/i18n.js');
require('../js/i18n-lab.js');
require('../js/i18n-rs.js');
require('../js/i18n-xch.js');
const NR = require('../js/narrate.js');
const S = require('../js/store.js');
const U = require('../js/core/urlstate.js');
const G = require('../js/core/generator.js');

test('colchones · con 1 la unidad va en singular, también los periodos', () => {
  assert.equal(NR.unitFor('es', 1, 'días'), 'día');
  assert.equal(NR.unitFor('es', 1, 'periodos'), 'periodo');
  assert.equal(NR.unitFor('es', 2, 'periodos'), 'periodos');
  assert.equal(NR.unitFor('en', 1, 'periods'), 'period');
  const delay = (lang, by, unit) => I.t(lang, 'rs.bf.delay', { from: 'F', to: 'G', by, unit: NR.unitFor(lang, by, unit) });
  assert.match(delay('es', 1, 'días'), /se retrasan 1 día\.$/);
  assert.match(delay('es', 1, I.t('es', 'rs.bf.periodsUnit')), /se retrasan 1 periodo\.$/);
  assert.match(delay('en', 1, 'days'), /delayed 1 day\.$/);
});

test('colchones · rs.js no pone la unidad de los colchones junto a una cifra sin pasar por el singular', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'rs.js'), 'utf8');
  assert.ok(!/unit: bufUnit\(\)/.test(src), 'unit: bufUnit()');
  assert.ok(!/\$\{bufUnit\(\)\}/.test(src), '${bufUnit()}');
  assert.ok(!/const unit = bufUnit\(\)/.test(src), 'const unit = bufUnit()');
  assert.equal((src.match(/tr\('bf\.delay', \{[^}]*unit: bufUnitN\(/g) || []).length, 2);
});

test('XML · «tu tabla propia del taller», no «de el taller»', () => {
  const xs = fs.readFileSync(path.join(__dirname, '..', 'js', 'xch.js'), 'utf8');
  assert.ok(xs.includes("viewOf: T(lang, `viewOf.${r.view}`)"));
  const msg = (lang, v) => I.t(lang, 'xch.confirm', { file: 'p.xml', view: I.t(lang, `xch.view.${v}`), viewOf: I.t(lang, `xch.viewOf.${v}`) });
  assert.equal(msg('es', 'work'), 'Abrir p.xml reemplaza tu tabla propia del taller. ¿Seguir?');
  assert.equal(msg('es', 'gpr'), 'Abrir p.xml reemplaza tu tabla propia de precedencias generalizadas. ¿Seguir?');
  assert.equal(msg('es', 'rs'), 'Abrir p.xml reemplaza tu tabla propia de recursos. ¿Seguir?');
  assert.equal(msg('en', 'work'), 'Opening p.xml replaces your own table in the workshop. Continue?');
  for (const lang of ['es', 'en']) for (const v of ['work', 'gpr', 'rs']) assert.ok(!/\bde el\b/.test(msg(lang, v)), `${lang} ${v}`);
});

test('Ejercicios · el enlace de un ejercicio nuevo lleva la versión del generador', () => {
  assert.equal(U.GEN_VERSION, G.VERSION);
  const s0 = Object.assign(U.defaults(), { lang: 'es', nota: 'es' });
  for (const xk of ['calc', 'roy', 'pert', 'det', 'tcl', 'mc', 'lag']) {
    const s = S.reduce(s0, { type: 'ex', sd: 42, xk }, 1);
    assert.equal(s.gv, G.VERSION, xk);
    assert.match(U.encode(s), new RegExp(`[#&]gv=${G.VERSION}(&|$)`), xk);
  }
  // Un enlace con otra versión la conserva al abrirse (y «Ejercicios» avisa con ex.oldVersion).
  const old = U.decode('#v=ex&sd=42&lv=medium&gv=7&lang=es').state;
  assert.equal(old.gv, 7);
  assert.match(U.encode(old), /[#&]gv=7(&|$)/);
});
