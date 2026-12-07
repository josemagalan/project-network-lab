'use strict';
// Ecos en el portal de las correcciones del libro (mejoras docentes, `claude/mejoras-docentes-portal.md`, 29-11-2026).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const all = (L, key, lang) => L[lang][key].sections.map((s) => [s.head, ...s.paras].join(' ')).join(' ');

test('Ecos del libro: el desempate por varianza da la probabilidad más baja solo con el plazo por encima de la media (cap. 8)', () => {
  const U = require('../js/i18n-unc.js');
  const es = JSON.stringify(U.es || U); const en = JSON.stringify(U.en || U);
  assert.equal((es.match(/con el plazo por encima de la media, es el que da la probabilidad más baja/g) || []).length, 2);
  assert.equal((en.match(/with the deadline above the mean, it is the one that gives the lowest probability/g) || []).length, 2);
  assert.doesNotMatch(es, /mayor varianza, que da la probabilidad más baja/);
});

test('Ecos del libro: Burgess, según Lee (1975), con Lee en las referencias (cap. 13)', () => {
  const L = require('../js/learn-rs.js');
  for (const lang of ['es', 'en']) {
    const text = JSON.stringify(L[lang]);
    assert.match(text, /Lee, 1975, p\. 7/, lang); assert.match(text, /Lee \(1975, pp\. 28–29\)/, lang);
    assert.ok(L.refs[lang].some((r) => r.startsWith('Lee, C. (1975). A multi-resource leveling algorithm')), lang);
  }
});

test('Ecos del libro: c·δ en M7, con duraciones continuas y Williams (2002, p. 110) (cap. 9)', () => {
  const L7 = require('../js/learn-m7.js');
  assert.match(all(L7, 'm7', 'es'), /baja unas c·δ \(Williams, 2002, p\. 110\), siempre que las duraciones sean continuas/);
  assert.match(all(L7, 'm7', 'en'), /falls by about c·δ \(Williams, 2002, p\. 110\), as long as the durations are continuous/);
});

test('Ecos del libro: la «Red PERT con actividades partidas» (antes, «equivalente») lleva su nota bajo el título (cap. 11)', () => {
  const G = require('../js/i18n-gpr.js');
  const es = JSON.stringify(G.es || G); const en = JSON.stringify(G.en || G);
  assert.match(es, /Los trozos de una actividad pueden separarse en el tiempo/);
  assert.match(en, /The pieces of an activity can drift apart in time/);
  const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'gpr.js'), 'utf8');
  assert.match(src, /tg\('pert\.title'\)\]\),[^\n]*\n[^\n]*\n\s*h\('p', \{ class: 'muted small', id: 'gprPertCaveat' \}, \[tg\('pert\.note'\)\]\)/);
});
