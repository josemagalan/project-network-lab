'use strict';
// F6l · Portada, coherencia con el libro y «del PERT» (spec f6l-portada-coherencia). Los valores esperados de Electrona con tres
// tiempos vienen del libro (cap. 10), no del núcleo.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const X = require('../js/core/stochex.js');
const URL = require('../js/core/urlstate.js');
const S = require('../js/core/sim.js');
const MC = require('../js/core/mc.js');
const T = require('../js/core/tcl.js');
const U = require('../js/unc.js');
const { messages, BOOK_COVER } = require('../js/portal-content.js');

const ROOT = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const split = (s) => String(s || '').split(',').map((x) => x.trim()).filter(Boolean);
// La tabla propia con la que el libro abría Electrona con tres tiempos (cap. 10, siete enlaces).
const UT = 'LYxFgiOByMpkEQsLZbERBhIiGUPGcPG0Ph5NMJ0MpyNJhNhlOYgMhlEBYEEkLIiLsKERCh4xl8Si0DKB1kB0MIgnJwOpuOhvlUsIcxgcRgY1mYijEajkekEikhaoMMIkUh43h45h5BFggl0DIxhMUcMZhOQglMrhhFh40h9IgY4h5CrtDsFislmEFStQiI1vq0DGNygdcr0PsNjNNls5YqYiI9EEUwwWIh5UORhNxzOBvOU4xuPJEPo0QmUDIldtkDIubMJtMRsvRZvksJOSymTh-jgeYzWcz2gtG1hhK0mnEVwyFd2-s12w2WN2mPJe4yXG5x2MJzs0qLpdgA';

test('F6l · elec: Electrona con los tres tiempos del libro, en M5, M6 y M7, detrás de Mecánicas', () => {
  const el = X.get('elec');
  assert.ok(el && !el.m6only && !el.m7only);
  assert.deepEqual(X.list().slice(0, 2).map((e) => e.id), ['mec', 'elec']);
  assert.deepEqual(el.rows.map((r) => [r.id, r.a, r.m, r.b]), [['A', 2, 3, 6], ['B', 1, 1, 3], ['C', 1, 2, 5], ['D', 6, 7, 9],
    ['E', 4, 5, 8], ['F', 5, 6, 18], ['G', 1, 1, 1], ['H', 2, 2, 3], ['I', 1, 1, 1], ['J', 2, 3, 5], ['K', 1, 1, 1]]);
  assert.deepEqual(el.expected, { path: ['A', 'D', 'H', 'I', 'J', 'K'], deadline: 19 });
  for (const um of ['m5', 'm6', 'm7']) {
    const r = URL.decode(`#v=unc&um=${um}&ue=elec`);
    assert.equal(r.warning, undefined, um); assert.equal(r.state.ue, 'elec', um);
  }
  assert.match(URL.encode(Object.assign(URL.defaults(), { v: 'unc', um: 'm6', ue: 'elec' })), /ue=elec/);
});

test('F6l · elec es la tabla propia del libro (mismo orden y valores): el portal da las cifras del cap. 10', () => {
  const r0 = URL.decode(`#v=unc&um=m7&ue=own&ut=${UT}`);
  assert.equal(r0.warning, undefined);
  const el = X.get('elec');
  assert.deepEqual(r0.state.ut.rows.map((r) => [r.id, Number(r.a), Number(r.m), Number(r.b), split(r.links)]),
    el.rows.map((r) => [r.id, r.a, r.m, r.b, split(r.links)]));
  // M6: crítico de las medias A–D–H–I–J–K, μ = 107/6, σ² = 35/36; P(T ≤ 19) = 0,882 sin redondear z (libro, 10.5).
  const m = U.model(Object.assign(URL.defaults(), { v: 'unc', um: 'm6', ue: 'elec' }), 'es');
  assert.equal(m.src.id, 'elec');
  assert.deepEqual(m.exam.path, ['A', 'D', 'H', 'I', 'J', 'K']);
  assert.ok(Math.abs(m.exam.mu - 107 / 6) < 1e-9); assert.ok(Math.abs(m.exam.var - 35 / 36) < 1e-9);
  assert.equal(T.exam(m.model, { deadline: 19 }).exact.toFixed(3), '0.882');
  // M7 con la beta-PERT, 10 000 réplicas y la semilla 2026: P(T ≤ 19) = 0,771 y P90 = 19,87 (libro, 10.6).
  const idx = new Map(el.rows.map((r, i) => [r.id, i]));
  const model = { acts: el.rows.map((r) => ({ id: r.id, preds: split(r.links).map((p) => idx.get(p)), dist: { kind: 'pert', a: r.a, m: r.m, b: r.b } })) };
  const d = S.run({ kind: 'project', model, n: 10000, us: 2026 }).durations;
  const x = Float64Array.from(d).sort();
  assert.equal(S.summary(d).pLE(19).toFixed(3), '0.771');
  assert.equal(MC.percentile(x, 0.9).toFixed(2), '19.87');
});

test('F6l · portada: notación del idioma en la red y en M4, las cuatro holguras, desfases y tabla propia, «Para el profesorado:»', () => {
  const html = read('index.html');
  assert.equal(messages.es.heroCardKey, 'tᵢ / d / tᵢ*'); assert.equal(messages.en.heroCardKey, 'ES / d / LS');
  assert.equal(messages.es.ilFloat, 'HT = 1'); assert.equal(messages.en.ilFloat, 'TF = 1');
  assert.match(html, /data-i18n="heroCardKey">tᵢ \/ d \/ tᵢ\*</);
  assert.match(html, /data-i18n="ilFloat">HT = 1</);
  assert.match(messages.es.m4Topics, /De seguridad/); assert.match(messages.en.m4Topics, /Safety/);
  for (const k of ['practiceDesc', 'moodleDesc', 'examDesc']) {
    assert.match(messages.es[k], /desfases/, k); assert.match(messages.en[k], /lags/, k);
  }
  assert.match(messages.es.examTopics, /Tabla propia/); assert.match(messages.en.examTopics, /Your own table/);
  for (const k of ['moodleOpen', 'examOpen', 'teachOpen']) assert.match(messages.es[k], /^Para el profesorado: /, k);
  assert.doesNotMatch(html, /Para profesorado:/);
});

test('F6l · el libro: versión 1.0, sin «por capítulos», título en inglés y la portada real (la inglesa, en inglés)', () => {
  const html = read('index.html');
  assert.match(messages.es.manualEyebrow, /1\.0/); assert.match(messages.en.manualEyebrow, /1\.0/);
  assert.match(messages.en.manualTitle, /^Projects Made Visible/);
  assert.doesNotMatch(messages.es.manualDesc, /por capítulos/); assert.doesNotMatch(messages.en.manualDesc, /chapter by chapter/);
  assert.match(html, /<div class="manual-cover"><img src="img\/libro-portada\.svg" data-book-cover alt="Portada del libro Proyectos a la vista" data-i18n-alt="bookCoverAlt" width="120" height="180" loading="lazy"><\/div>/);
  assert.doesNotMatch(html, /<span>PNL<\/span>/);
  const svg = read('img/libro-portada.svg');
  assert.match(svg, /viewBox="0 0 1200 1800"/);
  assert.ok(svg.length < 40000, 'la portada pesa poco');
  // T6: la portada de la edición inglesa (figuras/portada.py con PNL_LANG=en), para la portada en inglés.
  const en = read('img/libro-portada-en.svg');
  assert.match(en, /viewBox="0 0 1200 1800"/);
  assert.ok(en.includes('Projects Made Visible'), 'el título inglés');
  assert.deepEqual(BOOK_COVER, { es: 'img/libro-portada.svg', en: 'img/libro-portada-en.svg' });
});

test('F6l · Goonies: nombre completo en alt y title, en los dos idiomas; portal.js los traduce', () => {
  const html = read('index.html');
  const img = html.match(/<img src="img\/logos\/goonies\.png"[^>]*>/)[0];
  assert.match(img, /data-i18n-alt="gooniesAlt"/); assert.match(img, /data-i18n-title="gooniesAlt"/);
  assert.ok(img.includes(`alt="${messages.es.gooniesAlt}"`) && img.includes(`title="${messages.es.gooniesAlt}"`));
  assert.match(messages.es.gooniesAlt, /^Los Goonies \(Group Of OrganizatioN and Industrial ENgineering and Simulation\), grupo de investigación/);
  assert.match(messages.en.gooniesAlt, /research group at the Universidad de Burgos$/);
  for (const m of html.matchAll(/data-i18n-(?:alt|title)="([^"]+)"/g)) {
    for (const lang of ['es', 'en']) assert.ok(messages[lang][m[1]], `${lang}: ${m[1]}`);
  }
  const js = read('js/portal.js');
  assert.match(js, /\[data-i18n-alt\]/); assert.match(js, /\[data-i18n-title\]/);
});

test('F6l · pies con las tres universidades; meta de cpm.html con todos los módulos; guion y profesorado en inglés', () => {
  const src = read('js/i18n.js');
  assert.match(src, /Universidad de Burgos, Universidad de Salamanca y Universidad Politécnica de Madrid/);
  assert.match(src, /Universidad de Burgos, Universidad de Salamanca, and Universidad Politécnica de Madrid/);
  for (const f of ['cpm.html', 'examen.html', 'moodle.html']) assert.match(read(f), /Universidad de Burgos, Universidad de Salamanca y Universidad Politécnica de Madrid<\//, f);
  const meta = read('cpm.html').match(/<meta name="description" content="([^"]+)"/)[1];
  for (const w of ['PERT', 'Montecarlo', 'desfases', 'coste–tiempo', 'recursos', 'Monte Carlo', 'lags']) assert.ok(meta.includes(w), w);
  assert.match(messages.es.sNote, /empieza con Electrona, para pasar/); assert.match(messages.en.sNote, /opens with Electrona, to go/);
  for (const k of ['t4Desc', 't6Desc']) assert.doesNotMatch(messages.en[k], /follow-through|rubric/, k);
});

test('F6l · ningún texto visible dice ya «de examen» ni «exam formula/calculation/mean» por las fórmulas del PERT', () => {
  const files = ['js/i18n-unc.js', 'js/i18n-m7.js', 'js/learn-unc.js', 'js/learn-m7.js', 'js/learn-ex-tcl.js', 'js/portal-content.js'];
  for (const f of files) {
    const s = read(f);
    assert.doesNotMatch(s, /(?:[Ff]órmulas?|[Cc]álculo|[Mm]edias?|[Vv]arianzas?|beta-PERT) del? examen/, f);
    assert.doesNotMatch(s, /\b[Ee]xam (?:formulas?|calculation|mean|beta)/, f);
  }
  const unc = read('js/i18n-unc.js');
  assert.match(unc, /title: 'Cálculo del PERT'/); assert.match(unc, /title: 'PERT calculation'/);
  // Los valores de la dirección no cambian: ux=exam sigue siendo el caso de partida.
  assert.equal(URL.decode('#v=unc&um=m6&ux=exam').state.ux, 'exam');
});

test('F6l · Moodle: la nota de las etapas 7 a 10 dice que solo la 7 lo pide expresamente', () => {
  const s = read('js/i18n-mqpage.js');
  assert.match(s, /labNote: 'La etapa 7 pide trabajar en el laboratorio \(enlaza «Construir el PERT»\), y las 8 a 10 se resuelven/);
  assert.match(s, /labNote: 'Stage 7 asks students to work in the lab \(it links to “Build the AOA”\), and stages 8 to 10 can be solved/);
});
