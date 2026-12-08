'use strict';
// R4c · Referencias de «Aprende más» en APA 7 en los dos idiomas (decisión del autor del 8-12-2026: un estilo neutro).
// Cambian solo los conectores: «y» / «&», «cap.» / «ch.», «10.ª ed.» / «10th ed.», «En» / «In», [Tesis de máster] /
// [Master’s thesis]; en inglés, el título traducido entre corchetes si la obra no está en inglés.
const test = require('node:test');
const assert = require('node:assert/strict');
const LR = require('../js/learn.js');
const LX = require('../js/learn-ex.js');
const lists = {
  learn: LR.refs, ex: LX.REFS,
  rs: require('../js/learn-rs.js').refs, gpr: require('../js/learn-gpr.js').refs, ct: require('../js/learn-ct.js').refs,
  m7: require('../js/learn-m7.js').refs, unc: require('../js/learn-unc.js').refs,
};
for (const [m, M] of Object.entries(LR.methods)) lists[`cmp-${m}`] = M.refs;

const head = (r) => r.replace(/ \(\d{4}\)\..*$/, '').replace(/ \(Ed\.\)\.$/, '');

test('R4c · cada lista, en español y en inglés, con las mismas obras en el mismo orden', () => {
  for (const [k, L] of Object.entries(lists)) {
    assert.ok(Array.isArray(L.es) && Array.isArray(L.en) && L.es.length > 0, k);
    assert.equal(L.es.length, L.en.length, k);
    L.es.forEach((r, i) => {
      const y = (s) => (s.match(/\((\d{4})\)/) || [])[1];
      assert.equal(y(r), y(L.en[i]), `${k} ${i}`);
      assert.equal(head(r).replace(/,? & | y /g, ', '), head(L.en[i]).replace(/,? & | y /g, ', '), `${k} ${i}`);
    });
  }
});

test('R4c · conectores de cada idioma y formato APA: año entre paréntesis, DOI como dirección', () => {
  for (const [k, L] of Object.entries(lists)) {
    for (const r of L.es) {
      assert.doesNotMatch(r, / & |\bch\.|\b\d+(st|nd|rd|th) ed\.|\. In |Master’s|\[(?!Tesis)[A-Z][a-z]+ [a-z]/, `${k}: ${r}`);
      assert.doesNotMatch(r, /et al\./, `${k}: ${r}`);
    }
    for (const r of L.en) {
      assert.doesNotMatch(r, /[a-z.] y [A-ZÁÉ][a-zá-ú]+, [A-Z]\.|\bcaps?\.|\.ª ed\.|\. En |[Tt]esis|citado/, `${k}: ${r}`);
    }
    for (const r of [...L.es, ...L.en]) {
      if (/^NSW /.test(r)) continue;
      assert.match(r, /^[^()]+ \((?:Ed\.)\)\. \(\d{4}\)\. |^[^()]+ \(\d{4}\)\. /, `${k}: ${r}`);
      assert.doesNotMatch(r, /\bdoi:|dx\.doi/i, `${k}: ${r}`);
    }
  }
  assert.ok(lists.gpr.en.some((r) => r.includes('Dirección de operaciones: aspectos tácticos y operativos en la producción y los servicios [Operations management:')));
  assert.ok(lists.rs.es.some((r) => r.includes('[Tesis de máster, Naval Postgraduate School]')));
  assert.ok(lists.rs.en.some((r) => r.includes('[Master’s thesis, Naval Postgraduate School]')));
  assert.ok(lists.ct.es.some((r) => r.startsWith('Klastorin, T. (2004). Project management: Tools and trade-offs. Wiley (caps. 5 y 6). Traducción española: Gestión de proyectos, Profit Editorial, 2010.')));
  assert.ok(lists.ct.en.some((r) => r.startsWith('Klastorin, T. (2004). Project management: Tools and trade-offs. Wiley (chs. 5 and 6).')));
});
