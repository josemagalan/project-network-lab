'use strict';
// Encargo «quitar las referencias a materiales de la UBU» (29-11-2026): ningún texto visible remite a materiales que solo
// tiene el alumnado de la UBU (temas, diapositivas, apuntes); las fuentes de los ejemplos (`source`) sí se quedan.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const JS = path.join(__dirname, '..', 'js');
const BAD = /Tema 6|Topic 6|Unit 6|diapositiva|\bslides? \d|Apuntes de la asignatura|Course notes|apuntes de clase|\bDNI\b/;
// Las cadenas de una línea de código, sin los comentarios.
const strings = (file) => fs.readFileSync(file, 'utf8').split('\n')
  .filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l))
  .flatMap((l) => l.match(/'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`/g) || []);

test('Referencias UBU: los textos de «Aprende más» y de la interfaz no remiten a temas, diapositivas ni apuntes', () => {
  const files = fs.readdirSync(JS).filter((f) => /^(learn|i18n)[\w-]*\.js$/.test(f));
  assert.ok(files.length >= 20);
  const bad = files.flatMap((f) => strings(path.join(JS, f)).filter((s) => BAD.test(s)).map((s) => `${f}: ${s.slice(0, 90)}`));
  assert.deepEqual(bad, []);
});

test('Referencias UBU: los títulos de los ejemplos de demoras no llevan el tema; la fuente sí', () => {
  const X = require('../js/core/gprex.js');
  const titles = X.list().flatMap((e) => [e.title.es, e.title.en]);
  assert.ok(titles.includes('Demora fin–comienzo') && titles.includes('Start-to-start lag'));
  for (const t of titles) assert.doesNotMatch(t, BAD, t);
  assert.ok(X.list().some((e) => /Tema 6b/.test(e.source.es)), 'la procedencia sigue en source');
});
