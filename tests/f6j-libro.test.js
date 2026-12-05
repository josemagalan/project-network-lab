'use strict';
// F6j: el libro, a la vista arriba de la portada: botón junto a la ruta guiada y enlace directo en la barra superior.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { messages } = require('../js/portal-content.js');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const BOOK = 'https://josemagalan.github.io/project-network-lab-book/';

test('F6j L1 · arriba, dos botones (ruta guiada y libro) y, debajo, los enlaces de texto', () => {
  const hero = html.match(/<section class="hero"[\s\S]*?<\/section>/)[0];
  const buttons = hero.match(/<div class="hero-buttons">([\s\S]*?)<\/div>/)[1];
  assert.deepEqual([...buttons.matchAll(/<a class="([^"]+)"/g)].map((m) => m[1]), ['button', 'button secondary']);
  assert.ok(buttons.includes(`href="${BOOK}" hreflang="es"><span data-i18n="heroBook">${messages.es.heroBook}</span><span aria-hidden="true">↗</span></a>`));
  const links = hero.match(/<div class="hero-links">([\s\S]*?)<\/div>/)[1];
  assert.deepEqual([...links.matchAll(/data-i18n="([^"]+)"/g)].map((m) => m[1]), ['chooseModule', 'openWorkshop']);
  assert.ok(hero.indexOf('hero-buttons') < hero.indexOf('hero-links'));
});

test('F6j L2 · el enlace «Libro» de la barra abre el libro; la sección del libro sigue más abajo', () => {
  const bar = html.match(/<div class="header-right">[\s\S]*?<\/div>/)[0];
  assert.ok(bar.includes(`<a class="header-link" href="${BOOK}" hreflang="es"><span data-i18n="manualNav">Libro</span><span aria-hidden="true"> ↗</span></a>`));
  assert.ok(html.includes('<section id="manual"'));
});

test('F6j L3 · textos en los dos idiomas; en inglés se avisa de que el libro está en español', () => {
  assert.equal(messages.es.heroBook, 'Leer el libro');
  assert.equal(messages.en.heroBook, 'Read the book (in Spanish)');
  assert.match(messages.es.heroNote, /El libro lo explica con más calma, con ejemplos resueltos y actividades\.$/);
  assert.match(messages.en.heroNote, /The book \(in Spanish\) explains it at a slower pace, with worked examples and activities\.$/);
  assert.ok(html.includes(`<p class="hero-note" data-i18n="heroNote">${messages.es.heroNote}</p>`));
});
