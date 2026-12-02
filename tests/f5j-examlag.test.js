'use strict';
// F5j · desfases en el examen imprimible (spec f5j-examen-desfases; plan P1–P8 y notas A1–A7).
// T001 (P7, AC12): huellas tomadas con f602375, antes del cambio. Los exámenes sin la parte «Desfases» (tablas generadas,
// ejemplos citados y tabla propia; ES y EN; las dos notaciones; varios modelos), con sus redes, gráficos, enlaces y QR; los
// bancos de Moodle de las etapas 18–22 (los de 0–17 y las series, en F5i AC8); y las tablas y soluciones del ejercicio de
// «Desfases» de «Ejercicios». Si una huella cambia, algo de lo que ya existía ha cambiado de salida.
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');

const EA = require('../js/exam-app.js');
const E = require('../js/core/exam.js');
const QR = require('../js/core/qr.js');
const M = require('../js/core/moodle.js');
const T = require('../js/i18n-moodle.js');
const NS = require('../js/views/net-svg.js');
const CS = require('../js/views/chart-svg.js');
const GG = require('../js/core/gprgen.js');
const GR = require('../js/core/gprgrade.js');
require('../js/i18n-exam.js');
require('../js/i18n-det.js');

const docCtx = (lang, nota) => EA.docCtx(lang, nota, { netSvg: NS, chartSvg: CS });
const OWN = 'A,,,2,4,6;B,,,3,5,13;C,,A,1,2,3;D,,A,4,6,14;E,,B%2C%20C,2,3,4;F,,D%2C%20E,5,8,11;G,,C,1,3,5;H,,F%2C%20G,2,2,8';
// Los exámenes de la huella: el «#» de examen.html (sin idioma ni notación, que se recorren).
const EXAMS = [
  'ep=stmt-roy-pert-det-times-floats-minDummy-succ-tcl-read-disc-rep&lv=easy&sd=3&em=2',
  'ep=roy-det-times-floats-tcl-rep&lv=medium&sd=7&em=2',
  'ep=pert-det-times-floats-succ-tcl-read&lv=hard&sd=11&em=2',
  'ep=stmt-det-minDummy&lv=medium&sd=5',
  'ep=stmt-roy-pert-det-minDummy-succ&ee=ej1&lv=easy&sd=2&em=2',
  'ep=stmt-roy-pert-det-times-floats-minDummy-succ&ee=ej6&lv=medium&sd=4',
  'ep=roy-pert-det-times-floats-tcl-rep&ee=kl&lv=hard&sd=9&em=2',
  'ep=roy-pert-disc&ee=kd&lv=easy&sd=6',
  `ep=times-floats-tcl-rep-roy-pert-det&ee=own&et=${OWN}&lv=medium&sd=8&em=2`,
  `ep=stmt-times-floats&ee=own&et=${OWN}&lv=easy&sd=12`,
];

/** La huella de los tres documentos, las cifras, los puntos, el enlace y el QR de cada modelo de cada examen. */
function examPrint() {
  const h = crypto.createHash('sha256');
  for (const hash of EXAMS) {
    for (const [lang, nota] of [['es', 'es'], ['en', 'en'], ['es', 'en']]) {
      const o = EA.optsOf(EA.load(`#${hash}`, '', lang).state);
      const c = docCtx(lang, nota);
      for (const m of E.models(o, c)) {
        const d = E.document(m, o, c);
        h.update(JSON.stringify([hash, lang, nota, m.letter, d.ok, d.meta, d.student, d.solution, d.rubric, d.values, d.points, d.link]));
        if (d.link) h.update(JSON.stringify(QR.encode(d.link)));
      }
    }
  }
  return h.digest('hex');
}

test('F5j T001 · AC12: los exámenes sin la parte «Desfases» salen como antes (huella tomada con f602375)', () => {
  assert.equal(examPrint(), '73d3546fbfe0c6fc71c90d512b1fcb5dd0ed5545317b395b5f9bcc06a22e8e65');
});

test('F5j T001 · AC12: los bancos de Moodle de las etapas 18–22 y el ejercicio de «Desfases» salen como antes (huella tomada con f602375)', () => {
  const h = crypto.createHash('sha256');
  for (const [lang, nota] of [['es', 'es'], ['en', 'en']]) {
    const tr = T.tr(lang);
    const opts = { lang, nota, sf: lang === 'en', labels: T.labels(nota), stages: M.STAGES_LAG, levels: ['easy', 'medium', 'hard'], count: 2, seed: 20261202,
      svg: (m) => NS.render(m), chart: (m) => (m.kind === 'dist' ? CS.dist(m) : CS.indices(m)) };
    h.update(M.toXml(M.generate(opts, tr), tr));
  }
  for (const level of ['easy', 'medium', 'hard']) {
    for (let sd = 1; sd <= 60; sd++) {
      const g = GG.generate(level, sd);
      h.update(JSON.stringify([level, sd, g, g.ok ? GR.solve(g.rows).sol : null]));
    }
  }
  assert.equal(h.digest('hex'), '4c53be2c68f9401c90d9924bb72f935e01eda24bee46a18ed2332c7216802feb');
});

