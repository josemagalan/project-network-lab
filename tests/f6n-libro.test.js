'use strict';
// F6n · Enlaces del portal a los capítulos del libro (spec f6n-enlaces-libro): un solo mapa (core/booklinks), una línea en
// cada «Aprende más», la portada y las páginas del profesorado. Que las anclas existan lo comprueba el libro.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const B = require('../js/core/booklinks.js');
const LR = require('../js/learn.js');
const LX = require('../js/learn-ex.js');
const { messages, bookHref } = require('../js/portal-content.js');

const ROOT = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const text = (ps) => ps.map((p) => p.text).join('');

test('F6n · el mapa: cada capítulo y cada sección con archivo, número, ancla y título; todo bajo la dirección del libro', () => {
  assert.equal(B.BASE, 'https://josemagalan.github.io/project-network-lab-book/');
  for (const [n, [file, title]] of Object.entries(B.CH)) {
    assert.match(file, new RegExp(`^${String(n).padStart(2, '0')}-[a-z-]+$`), n);
    assert.ok(title.length > 3, n);
  }
  for (const [k, [n, anchor, title]] of Object.entries(B.S)) {
    assert.ok(B.CH[n], k); assert.match(anchor, /^sec-[a-z-]+$/, k); assert.ok(title.length > 3, k);
  }
  for (const k of Object.keys(B.MAP)) assert.ok(B.url(k).startsWith(B.BASE), k);
  assert.equal(B.url('forward'), `${B.BASE}05-tiempos.html#sec-tiempos-delante`);
  assert.equal(B.url('ct'), `${B.BASE}12-coste-tiempo.html`);
  assert.equal(B.url('nada'), null); assert.equal(B.parts('nada', 'es'), null);
});

test('F6n · cada tema de la ruta y del taller, cada método del comparador y cada tipo de Ejercicios tiene su enlace', () => {
  for (const topic of Object.keys(LR.topics)) assert.ok(B.has(topic), topic);
  for (const m of Object.keys(LR.methods)) assert.ok(B.has(`cmp-${m}`), m);
  for (const k of LX.KINDS) assert.ok(B.has(`ex-${k}`), k);
  for (const k of ['m5', 'm6', 'm7', 'gpr', 'ct', 'rs', 'exam', 'moodle']) assert.ok(B.has(k), k);
});

test('F6n · los textos de la línea, en español y en inglés (aprobados el 7-12-2026; la edición inglesa, T6)', () => {
  assert.equal(text(B.parts('forward', 'es')), 'En el libro: «La pasada hacia delante», en el capítulo 5');
  assert.equal(text(B.parts('forward', 'en')), 'In the book: “The forward pass”, Chapter 5');
  assert.equal(text(B.parts('ct', 'es')), 'En el libro: capítulo 12, «Coste–tiempo»');
  assert.equal(text(B.parts('m7', 'en')), 'In the book: Chapter 9, “Monte Carlo and indices”');
  assert.equal(text(B.parts('ex-roy', 'es')), 'En el libro: la teoría, en el capítulo 3, y cómo corrige, en el 17');
  assert.equal(text(B.parts('ex-calc', 'es')), 'En el libro: la teoría, en los capítulos 5 y 6, y cómo corrige, en el 17');
  assert.equal(text(B.parts('ex-calc', 'en')), 'In the book: the theory in Chapters 5 and 6, and how it is graded in Chapter 17');
  // Detective siembra errores en las redes y en los cálculos: caps. 3 a 6, con comas y «y» antes del último.
  assert.equal(text(B.parts('ex-det', 'es')), 'En el libro: la teoría, en los capítulos 3, 4, 5 y 6, y cómo corrige, en el 17');
  assert.equal(text(B.parts('ex-det', 'en')), 'In the book: the theory in Chapters 3, 4, 5, and 6, and how it is graded in Chapter 17');
  assert.deepEqual(B.parts('ex-calc', 'es').filter((p) => p.href).map((p) => p.href),
    [`${B.BASE}05-tiempos.html`, `${B.BASE}06-holguras.html`, `${B.BASE}17-ejercicios.html#sec-ejercicios-corregir`]);
  assert.equal(text(B.parts('exam', 'es')), 'Cómo preparar y corregir un examen, en el capítulo 18 del libro');
  assert.equal(text(B.parts('moodle', 'en')), 'How to generate and import a bank, in Chapter 19 of the book');
  // La edición inglesa, en /en/, con los mismos archivos y anclas, y hreflang en.
  assert.deepEqual(B.parts('ex-calc', 'en').filter((p) => p.href).map((p) => p.href),
    [`${B.BASE}en/05-tiempos.html`, `${B.BASE}en/06-holguras.html`, `${B.BASE}en/17-ejercicios.html#sec-ejercicios-corregir`]);
  assert.equal(B.hreflang('en'), 'en');
  assert.equal(B.hreflang('es'), 'es');
});

test('F6n · portada y profesorado: un enlace por tarjeta, a su capítulo, con el texto en los dos idiomas', () => {
  const html = read('index.html');
  const links = [...html.matchAll(/<p class="book-ref"><a href="([^"]+)" hreflang="es" target="_blank" rel="noopener" data-book="([0-9to]+)"><span data-i18n="(bookCh[0-9to]+)">([^<]+)<\/span>/g)];
  assert.equal(links.length, 16);
  for (const [, href, n, key, es] of links) {
    const ch = n === '15to20' ? 15 : Number(n);
    assert.equal(href, B.chUrl(ch), n);
    assert.equal(key, `bookCh${n}`);
    assert.equal(es, messages.es[key], key);
    assert.ok(messages.en[key].startsWith('In the book: ch'), key);
    assert.equal(bookHref(href, 'en'), href.replace(B.BASE, `${B.BASE}en/`), n);
    assert.equal(bookHref(bookHref(href, 'en'), 'es'), href, n);
  }
  assert.deepEqual(links.map((l) => l[2]), ['2', '3', '4', '5', '6', '7', '8', '9', '11', '12', '13', '16', '17', '19', '18', '15to20']);
  const prof = read('profesorado.html');
  assert.ok(prof.includes(`href="${B.chUrl(15)}" hreflang="es" target="_blank" rel="noopener" data-book="15"><span data-i18n="tBook">${messages.es.tBook}</span>`));
  assert.ok(!/in Spanish/.test(messages.en.tBook));
});

test('F6n · el mapa se carga en el laboratorio, el examen y Moodle, y ningún enlace a una página del libro se escribe a mano', () => {
  for (const f of ['cpm.html', 'examen.html', 'moodle.html']) assert.ok(read(f).includes('<script src="js/core/booklinks.js"></script>'), f);
  for (const f of fs.readdirSync(path.join(ROOT, 'js')).filter((x) => x.endsWith('.js'))) {
    const src = read(path.join('js', f));
    assert.ok(!/project-network-lab-book\/\d\d-/.test(src), f);
  }
});

test('R4f · ediciones por idioma: con la inglesa, a /en/ con sus títulos; sin ella, al libro español con «(in Spanish)»', () => {
  assert.equal(B.edition('en'), B.EDITIONS.en);
  assert.equal(B.url('forward', 'en'), `${B.BASE}en/05-tiempos.html#sec-tiempos-delante`);
  assert.equal(B.url('forward', 'es'), `${B.BASE}05-tiempos.html#sec-tiempos-delante`);
  assert.equal(text(B.parts('ct', 'en')), 'In the book: Chapter 12, “Time–cost trade-off”');
  assert.equal(text(B.parts('exam', 'en')), 'How to prepare and grade an exam, in Chapter 18 of the book');
  assert.equal(text(B.parts('forward', 'es')), 'En el libro: «La pasada hacia delante», en el capítulo 5');
  // Todos los capítulos y secciones del mapa tienen título inglés (el libro comprueba que son los suyos).
  for (const n of Object.keys(B.CH)) assert.ok(B.EDITIONS.en.ch[n], `capítulo ${n}`);
  for (const k of Object.keys(B.S)) assert.ok(B.EDITIONS.en.s[k], `sección ${k}`);
  const en = B.EDITIONS.en;
  B.EDITIONS.en = null;
  try {
    assert.equal(B.edition('en'), B.EDITIONS.es);
    assert.equal(B.url('forward', 'en'), B.url('forward', 'es'));
    assert.equal(text(B.parts('m7', 'en')), 'In the book (in Spanish): Chapter 9, “Montecarlo e índices”');
    assert.equal(B.hreflang('en'), 'es');
  } finally { B.EDITIONS.en = en; }
});
