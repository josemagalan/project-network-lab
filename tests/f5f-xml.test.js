'use strict';
// F5f · Intercambio con MS Project y ProjectLibre (spec f5f-intercambio; plan P1, T001): core/xml, el lector propio (sin
// DOM, sin DOCTYPE ni entidades, con topes) y el escritor (esc, el).
const test = require('node:test');
const assert = require('node:assert/strict');
const X = require('../js/core/xml.js');

const ok = (s, o) => { const r = X.parse(s, o); assert.equal(r.ok, true, `${s.slice(0, 60)} → ${r.error}`); return r.root; };
const err = (s, code, o) => assert.deepEqual(X.parse(s, o), { ok: false, error: code }, s.slice(0, 60));

test('F5f T001 · parse: elementos, texto propio, hijos en orden; atributos, comentarios e instrucciones fuera', () => {
  const r = ok('<?xml version="1.0" encoding="UTF-8"?>\n<!-- hola --><Project xmlns="http://schemas.microsoft.com/project">'
    + '<Name a="x>y" b=\'1\'>Demo</Name><Tasks><Task><UID>1</UID></Task><Task><UID>2</UID><?pi algo?></Task></Tasks><Vacío/></Project>\n');
  assert.equal(r.name, 'Project');
  assert.deepEqual(r.kids.map((k) => k.name), ['Name', 'Tasks', 'Vacío']);
  assert.equal(X.text(r, 'Name'), 'Demo');
  assert.deepEqual(X.kids(X.child(r, 'Tasks'), 'Task').map((t) => X.text(t, 'UID')), ['1', '2']);
  assert.equal(X.text(r, 'Vacío'), '');
  assert.equal(X.child(r, 'Nada'), null);
  assert.equal(X.text(r, 'Nada'), null);
  assert.deepEqual(X.kids(null, 'Task'), []);
  assert.equal(X.child(null, 'Task'), null);
});

test('F5f T001 · parse: entidades predefinidas y numéricas, CDATA como texto, BOM, prefijos y finales de línea', () => {
  const r = ok('﻿<p:R><A>a &lt;b&gt; &amp; &quot;c&quot; &apos;d&apos;</A><B>&#233;&#xE9;&#x1F600;</B>'
    + '<C><![CDATA[<x> & y]]></C><D>  uno\r\ndos\rtres  </D><p:E>e</p:E></p:R>');
  assert.equal(r.name, 'R');
  assert.equal(X.text(r, 'A'), 'a <b> & "c" \'d\'');
  assert.equal(X.text(r, 'B'), 'éé😀');
  assert.equal(X.text(r, 'C'), '<x> & y');
  assert.equal(X.child(r, 'D').text, '  uno\ndos\ntres  ');
  assert.equal(X.text(r, 'E'), 'e');
  assert.equal(ok('<R>a > b</R>').text, 'a > b', '«>» suelto vale en el texto');
});

test('F5f T001 · parse: DOCTYPE y ENTITY rechazados (nada de entidades externas)', () => {
  err('<?xml version="1.0"?><!DOCTYPE p [<!ENTITY x SYSTEM "file:///etc/passwd">]><p>&x;</p>', 'doctype');
  err('<!doctype html><p/>', 'doctype');
  err('<p><!ENTITY a "b"></p>', 'doctype');
  err('<p><!ELEMENT p ANY></p>', 'doctype');
});

test('F5f T001 · parse: topes de tamaño y de profundidad', () => {
  err(`<p>${'x'.repeat(X.MAX_SIZE)}</p>`, 'tooBig');
  err('<p>12345</p>', 'tooBig', { maxSize: 10 });
  err('<a><b><c/></b></a>', 'tooDeep', { maxDepth: 2 });
  ok('<a><b><c/></b></a>', { maxDepth: 3 });
  err(`${'<a>'.repeat(X.MAX_DEPTH + 1)}${'</a>'.repeat(X.MAX_DEPTH + 1)}`, 'tooDeep');
});

test('F5f T001 · parse: XML mal formado', () => {
  for (const s of ['', '   ', 'texto', '<a>', '<a></b>', '<a><b></a></b>', '</a>', '<a/><b/>', '<a></a>x', 'x<a/>',
    '<a>&foo;</a>', '<a>& b</a>', '<a>&amp</a>', '<a>&#0;</a>', '<a>&#xD800;</a>', '<a>&#x110000;</a>', '<a>x]]>y</a>',
    '<a><!-- sin cerrar</a>', '<a><![CDATA[sin cerrar</a>', '<?pi sin cerrar', '<a', '<a <b>', '<1a/>', '< a/>', '<a>\u0001</a>',
    '<a>\uD800</a>', '<![CDATA[x]]><a/>']) err(s, 'badXml');
  assert.deepEqual(X.parse(null), { ok: false, error: 'badXml' });
});

test('F5f T001 · esc y el: escapan &, < y >, y quitan lo que XML 1.0 no admite', () => {
  assert.equal(X.esc('A & B <c> "d"'), 'A &amp; B &lt;c&gt; "d"');
  assert.equal(X.esc('a\u0000b\u0007c\td\ne￾f\uD800g😀'), 'abc\td\nefg😀');
  assert.equal(X.esc(null), '');
  assert.equal(X.esc(2.5), '2.5');
  assert.equal(X.el('Name', 'A & B'), '<Name>A &amp; B</Name>');
  // Ida y vuelta: lo que escribe esc lo lee parse igual.
  const s = 'Pruebas <final> & «arranque» 😀';
  assert.equal(X.text(ok(`<R>${X.el('N', s)}</R>`), 'N'), s);
});

test('F5f revisión F12 · las entidades del prototipo (&toString;, &__proto__;, &valueOf;) no valen', () => {
  for (const e of ['toString', '__proto__', 'valueOf', 'constructor']) err(`<a>x&${e};y</a>`, 'badXml');
});
