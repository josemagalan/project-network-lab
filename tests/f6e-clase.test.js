'use strict';
// F6e · Clase y profesorado (spec f6e-clase-profesorado): lo que se comprueba sin navegador. La página del profesorado
// (diez tarjetas con su enlace, en los dos idiomas), su tarjeta en la portada y el enlace del pie del laboratorio; los
// textos nuevos de proyectar y de «Más opciones»; el CSS del modo proyección.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const I = require('../js/i18n.js');
require('../js/i18n-lab.js');
const P = require('../js/portal-content.js');
const U = require('../js/core/urlstate.js');

const ROOT = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const amp = (s) => s.replace(/&/g, '&amp;');
const teach = read('profesorado.html');

test('F6e B · profesorado.html: diez tarjetas con título y frase; nueve con su enlace (la 10, sin), en español sin JavaScript', () => {
  const cards = teach.split('<article class="module-card">').slice(1).map((c) => c.slice(0, c.indexOf('</article>')));
  assert.equal(cards.length, 10);
  const LABS = { 1: 'route', 2: 'tPred', 3: 'tPrep', 4: 'exam', 5: 'moodle', 6: 'ex', 7: 'tExport', 8: 'cmp', 9: 'work' };
  cards.forEach((c, i) => {
    const n = i + 1;
    assert.ok(c.includes(`<p class="eyebrow">${String(n).padStart(2, '0')}</p>`), `número ${n}`);
    assert.ok(c.includes(`data-i18n="t${n}Title">${P.messages.es[`t${n}Title`]}<`), `título ${n}`);
    assert.ok(c.includes(`data-i18n="t${n}Desc">${P.messages.es[`t${n}Desc`]}<`), `frase ${n}`);
    if (LABS[n]) assert.ok(c.includes(`href="${amp(P.labHref(LABS[n], 'es'))}" data-lab="${LABS[n]}"`), `enlace ${n}`);
    else assert.doesNotMatch(c, /<a /, 'la 10, sin enlace');
  });
  assert.match(teach, /<h1 id="teach-title" data-i18n="tTitle">Para el profesorado: 10 cosas que puedes hacer<\/h1>/);
  assert.match(teach, /<body data-title="tDocTitle" data-description="tDescription">/);
  assert.match(teach, /<script src="js\/portal-content\.js" defer><\/script>\s*<script src="js\/portal\.js" defer><\/script>/);
  assert.doesNotMatch(teach, /goatcounter|zgo\.at|innerHTML/, 'sin contador');
  // Los enlaces del laboratorio no llevan nota: abren la del idioma (F6d).
  for (const k of ['route', 'tPred', 'tPrep', 'tExport', 'cmp', 'work', 'ex']) assert.doesNotMatch(P.labHref(k, 'es'), /nota=/);
  // Abren lo que dicen.
  const st = (k) => U.decode(`#${P.labHref(k, 'es').split('#')[1]}`).state;
  assert.deepEqual([st('tPred').v, st('tPred').step, st('tPred').pred], ['route', 7, 1]);
  assert.deepEqual([st('tPrep').v, st('tPrep').mm], ['m0', 'prepare']);
  assert.deepEqual([st('tExport').v, st('tExport').step], ['route', 36]);
  assert.deepEqual([st('cmp').graph, st('cmp').view], ['aoa', 'cmp']);
});

test('F6e B · los textos de la página y de la tarjeta, en los dos idiomas (los aprobados en la spec)', () => {
  const keys = ['teachEyebrow', 'teachTitle', 'teachDesc', 'teachTopics', 'teachOpen', 'tDocTitle', 'tDescription', 'tSkip', 'tHome', 'tTitle', 'tNote'];
  for (let n = 1; n <= 10; n++) keys.push(`t${n}Title`, `t${n}Desc`);
  for (let n = 1; n <= 9; n++) keys.push(`t${n}Open`);
  for (const k of keys) for (const l of ['es', 'en']) assert.ok(P.messages[l][k], `${l}.${k}`);
  assert.equal(P.messages.es.t10Open, undefined);
  assert.equal(P.messages.en.tTitle, 'For teachers: 10 things you can do');
  assert.equal(P.messages.es.t1Desc, '«Proyectar» amplía la red a toda la pantalla y pone la explicación del paso debajo, en grande. Las flechas avanzan; Esc sale.');
  assert.equal(P.messages.en.t8Title, 'AON and AOA, and seven methods');
  // La tarjeta de la portada, la última de «Para todos los módulos», y el enlace del pie del laboratorio.
  const index = read('index.html');
  const sec = index.slice(index.indexOf('id="workshop"'), index.indexOf('</section>', index.indexOf('id="workshop"')));
  const card = sec.slice(sec.lastIndexOf('<article class="module-card">'));
  for (const k of ['teachEyebrow', 'teachTitle', 'teachDesc', 'teachTopics', 'teachOpen']) assert.ok(card.includes(`data-i18n="${k}">${P.messages.es[k]}<`), k);
  assert.ok(card.includes('href="profesorado.html?lang=es" data-lab="teach"'));
  assert.match(read('cpm.html'), /<a id="footTeach" href="profesorado\.html\?lang=es" data-i18n="app\.footerTeach">Para el profesorado<\/a>: <a id="footMoodle"/);
  assert.deepEqual(['es', 'en'].map((l) => I.t(l, 'app.footerTeach')), ['Para el profesorado', 'For teachers']);
});

test('F6e A y C · textos de proyectar y de «Más opciones» (spec), con paridad', () => {
  const want = {
    'proj.button': ['Proyectar', 'Present'], 'proj.label': ['Proyectar a pantalla completa', 'Present full screen'],
    'proj.exit': ['Salir (Esc)', 'Exit (Esc)'], 'proj.live': ['Modo proyección. Esc para salir.', 'Presentation mode. Esc to exit.'],
    'ex.more': ['Más opciones: semilla, Personalizar, qué se pide y enunciado', 'More options: seed, Customize, what to find, and statement'],
    'work.more': ['Más opciones: pegar, MS Project y ProjectLibre', 'More options: paste, MS Project, and ProjectLibre'],
  };
  for (const [k, [es, en]] of Object.entries(want)) assert.deepEqual([I.t('es', k), I.t('en', k)], [es, en], k);
  assert.deepEqual([I.t('es', 'cmp.more', { n: 4 }), I.t('en', 'cmp.more', { n: 4 })], ['Métodos de la literatura (4)', 'Methods from the literature (4)']);
  // El nombre accesible del botón contiene su texto visible (WCAG 2.5.3).
  for (const l of ['es', 'en']) assert.ok(I.t(l, 'proj.label').startsWith(I.t(l, 'proj.button')));
});

test('F6e A · el modo proyección: lo que oculta y lo que fija a la ventana, y sin estado en el enlace', () => {
  const css = read('css/styles.css');
  for (const sel of ['body.projecting .site-head', 'body.projecting .site-foot', 'body.projecting #panelMain > .panel-head', 'body.projecting .legend',
    'body.projecting .narration > .row-wrap', 'body.projecting .m0-barcard']) assert.ok(css.includes(sel), sel);
  assert.match(css, /body\.projecting #stage, body\.projecting \.m0-grid \{ position: fixed; inset: 0;/);
  assert.match(css, /body\.projecting #side \{[^}]*max-height: 34vh;/);
  // Proyectar no es una clave del enlace.
  assert.ok(!U.KEYS || !U.KEYS.includes('pj'));
  assert.doesNotMatch(read('js/core/urlstate.js'), /projecting|'pj'/);
});
