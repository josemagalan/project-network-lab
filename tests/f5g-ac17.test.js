'use strict';
// F5g · AC17 (revisión de nivel 2, F1): los exámenes de hoy no cambian. Huella (sha-256 de los documentos) de los nueve
// ejemplos con todas sus partes y de dos tablas generadas (determinista y probabilidad), en ES y EN, fácil y difícil, con
// todos los extras: tests/fixtures/f5g-ac17-huella.json se sacó con el código de cb4980e, antes de la F5g. F6a: renovada
// con el QR marcado (ea=ingq; desde la F6a va desmarcado por defecto); comparada por partes con b842290, solo cambian
// las hojas para dibujar de los exámenes sin partes que dibujen (spec f6a, D5), el orden de las partes con TCL y
// tiempos u holguras (las medias delante, D3; 12 claves) y la rúbrica con números y reparto. Renovada otra vez en la
// revisión de la F6a: comparada por partes con 3ca2143, solo cambia la rúbrica (las reglas ROY y PERT y las líneas de
// la red del alumno).
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const path = require('node:path');

require('../js/i18n.js'); require('../js/i18n-moodle.js'); require('../js/i18n-exam.js'); require('../js/i18n-det.js'); require('../js/i18n-prob.js'); require('../js/i18n-mc.js');
const E = require('../js/core/exam.js');
const EA = require('../js/exam-app.js');
const NS = require('../js/views/net-svg.js');
const CS = require('../js/views/chart-svg.js');
// F6c: el archivo, renovado; sin los pasos de nivel de la traza ROY sale el de antes (comprobado).
// F6d (revisión, 1): renovado; cambian las 22 huellas en español (el enlace del alumno lleva nota=en). Con el enlace de
// antes (exam, examlag y examown de b69a682) salen las 44 de antes (comprobado).
  // F6f: renovado el archivo; cambian solo los datos internos de la traza y de la solución que van dentro de los documentos (colocar en
  // dos pasos, ejemplos, preguntas y errores típicos de las holguras, rawIF y traps); sin ellos sale la de antes (comprobado).
// F6g: renovado; cambian los nombres de las ficticias con una actividad F (f1, f2…); con ellos en minúscula, el de antes (comprobado).
// F6o: renovado; cambian las 12 claves de los ejemplos 2, 3 y 7 (sus nombres nuevos); con los nombres de antes, las de antes (comprobado).
// F6q: renovado; cambian 4 claves (la pregunta del plazo del 90 %, «de probabilidad»); con el texto de antes, las de antes (comprobado).
// F6s: renovado; cambian las 22 claves en inglés (inglés americano, comillas “ ”, replication, error carried forward, Form A);
// comparados documento a documento con eb8a332, solo cambian esos textos (comprobado).
// R4a: renovado; cambian las 24 claves de los seis ejemplos con número (los títulos, sin «(Ejercicio N)» ni «(Exercise N)»);
// comparados documento a documento con c1bde11, solo cambian los títulos (comprobado).
// T6 (traducción): renovado; cambian 14 claves en inglés (the other path, Backward, Generalized, 95%, los enunciados
// generados); comparados documento a documento con 1a449c9, solo cambian esos textos (comprobado).
// T6, 2.ª tanda: renovado; cambian las 22 claves en inglés (coma de serie; «points» y «full credit» por «marks»);
// comparados documento a documento con 71b6813, solo cambian esos textos (comprobado).
const WANT = require(path.join(__dirname, 'fixtures', 'f5g-ac17-huella.json'));

test('F5g AC17 · los documentos de los ejemplos y de las tablas generadas son los de antes de la F5g (huella de cb4980e)', () => {
  const keys = Object.keys(WANT);
  assert.equal(keys.length, 44);
  for (const k of keys) {
    const [lang, h] = k.split('|');
    const o = EA.optsOf(EA.load(`#lang=${lang}&${h}&ea=ingq`, '', lang).state);
    const ctx = EA.docCtx(lang, 'en', { netSvg: NS, chartSvg: CS });
    const docs = E.models(o, ctx).map((m) => (m.ok === false ? m : E.document(Object.assign({ letter: m.letter }, m), o, ctx)));
    assert.equal(crypto.createHash('sha256').update(JSON.stringify(docs)).digest('hex').slice(0, 16), WANT[k], k);
  }
});
