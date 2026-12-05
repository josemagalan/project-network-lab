'use strict';
// D3 · Pista y segundo intento (spec d3-pista-segundo-intento; plan P1, T001): qué pasos de la predicción admiten un
// segundo intento (predict.retries) y qué error típico explica el número escrito (predict.diagnose). Los valores
// esperados son los de Mecánicas del Sureste (Ejercicio 6) en el libro, cap. 5: ES/EF/LS/LF A 0 2 1 3, B 0 3 0 3,
// C 0 2 3 5, D 0 8 4 12, E 3 7 3 7, F 3 6 4 7, G 3 5 5 7, H 7 8 11 12, I 7 9 7 9, J 9 12 9 12, K 12 13 12 13; red PERT,
// TE 1:0 2:3 3:3 4:3 5:7 6:7 7:9 8:12 9:13 y TL igual salvo 4:5.
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../js/core/project.js');
const E = require('../js/core/examples.js');
const C = require('../js/core/cpm.js');
const A = require('../js/core/aoa.js');
const T = require('../js/core/topo.js');
const Pr = require('../js/predict.js');

const ej6 = E.get('ej6');
const p6 = P.parse(ej6.rows, ej6.mode).project;
const roy = C.solve(p6).trace;
const pert = A.build(p6).trace;

// Lo que ya se ha revelado antes del paso k (como revealedMap(tr, k, true) de app.js).
function prior(tr, k) {
  const m = new Map();
  for (let i = 0; i < k; i++) for (const rv of tr[i].reveals) m.set(Pr.key(rv), rv.value);
  return m;
}
const at = (tr, pred) => tr.findIndex(pred);
// Diagnóstico de un paso con unas respuestas: { casilla: código }.
function diag(tr, k, answers) {
  return Object.fromEntries(Pr.diagnose(tr[k], new Map(Object.entries(answers)), prior(tr, k)));
}
const fwd = (tr, act) => at(tr, (s) => s.kind === 'forward' && s.act === act);
const bwd = (tr, act) => at(tr, (s) => s.kind === 'backward' && s.act === act);
const evF = (n) => at(pert, (s) => s.kind === 'eventForward' && s.event === n);
const evB = (n) => at(pert, (s) => s.kind === 'eventBackward' && s.event === n);

test('D3 T001 · retries: solo las pasadas de la red ROY y de la PERT (y, desde la F6c, los pasos de nivel; desde la F6f, holguras y camino crítico)', () => {
  const kinds = (tr) => [...new Set(tr.filter((s) => Pr.retries(s)).map((s) => s.kind))].sort();
  assert.deepEqual(kinds(roy), ['backward', 'critical', 'float', 'forward', 'level']);
  assert.deepEqual(kinds(pert), ['critical', 'eventBackward', 'eventForward', 'floats']);
  for (const s of [...roy, ...pert]) if (!['forward', 'backward', 'eventForward', 'eventBackward', 'level', 'float', 'floats', 'critical'].includes(s.kind)) assert.equal(Pr.retries(s), false, s.kind);
  assert.equal(Pr.retries(null), false);
  assert.equal(Pr.retries({ kind: 'float', reveals: [{ act: 'A', field: 'TF', value: 1 }] }), true, 'F6f (B3)');
  // Un paso de otra pestaña con el mismo nombre de campo, sin traza de pasadas, tampoco.
  assert.equal(Pr.retries({ kind: 'gprForward', reveals: [{ act: 'A', field: 'ES', value: 0 }] }), false);
});

test('D3 T001 · sin diagnóstico en pasos sin reintento, en casillas bien o vacías', () => {
  const kf = at(roy, (s) => s.kind === 'float');
  assert.equal(Pr.diagnose(roy[kf], new Map([['A.TF', '9']]), prior(roy, kf)).size, 0);
  assert.deepEqual(diag(roy, fwd(roy, 'E'), { 'E.ES': '3', 'E.EF': '7' }), {});
  assert.deepEqual(diag(roy, fwd(roy, 'E'), {}), {});
  assert.deepEqual(diag(roy, fwd(roy, 'E'), { 'E.ES': '', 'E.EF': ' ' }), {});
  assert.deepEqual(diag(roy, fwd(roy, 'E'), { 'E.ES': 'tres' }), {});
});

test('D3 T001 · spec AC6: A con ES = 1 y EF = 3 → instante 0 y suma bien sobre un comienzo mal', () => {
  const k = fwd(roy, 'A');
  assert.equal(k, 7, 'paso 8 de la ruta (step=7; paso 3 antes de los niveles de la F6c)');
  assert.deepEqual(diag(roy, k, { 'A.ES': '1', 'A.EF': '3' }), { 'A.ES': 'offByOne', 'A.EF': 'carriedSum' });
});

test('D3 T001 · spec AC7: E con ES = 2 → el mínimo (manda sobre el ± 1)', () => {
  const k = fwd(roy, 'E');
  assert.equal(k, 11, 'paso 12 de la ruta (step=11; paso 7 antes de la F6c)');
  assert.deepEqual(diag(roy, k, { 'E.ES': '2' }), { 'E.ES': 'min' });
  assert.deepEqual(diag(roy, k, { 'E.ES': '2', 'E.EF': '6' }), { 'E.ES': 'min', 'E.EF': 'carriedSum' });
});

test('D3 T001 · hacia delante: los ES de las predecesoras, ± 1 y la suma', () => {
  assert.deepEqual(diag(roy, fwd(roy, 'E'), { 'E.ES': '0' }), { 'E.ES': 'esOfPreds' }, 'A y B empiezan en 0');
  assert.deepEqual(diag(roy, fwd(roy, 'I'), { 'I.ES': '5' }), { 'I.ES': 'min' }, 'E, F y G terminan en 7, 6 y 5');
  assert.deepEqual(diag(roy, fwd(roy, 'I'), { 'I.ES': '3' }), { 'I.ES': 'esOfPreds' }, 'E, F y G empiezan en 3');
  assert.deepEqual(diag(roy, fwd(roy, 'I'), { 'I.ES': '8' }), { 'I.ES': 'offByOne' });
  assert.deepEqual(diag(roy, fwd(roy, 'I'), { 'I.ES': '6,0' }), { 'I.ES': 'offByOne' }, 'coma decimal; 6 es el −1 y no el mínimo (5)');
  assert.deepEqual(diag(roy, fwd(roy, 'E'), { 'E.ES': '5' }), {}, 'nada encaja: solo «revisar»');
  // K: predecesoras D (ES 0, EF 8), H (7, 8) y J (9, 12): el mayor ES, no el menor.
  assert.deepEqual(diag(roy, fwd(roy, 'K'), { 'K.ES': '9' }), { 'K.ES': 'esOfPreds' });
  assert.deepEqual(diag(roy, fwd(roy, 'K'), { 'K.ES': '8' }), { 'K.ES': 'min' });
  assert.deepEqual(diag(roy, fwd(roy, 'K'), { 'K.ES': '0' }), {});
  assert.deepEqual(diag(roy, fwd(roy, 'E'), { 'E.ES': '3', 'E.EF': '8' }), { 'E.EF': 'offByOne' });
  assert.deepEqual(diag(roy, fwd(roy, 'E'), { 'E.ES': '3', 'E.EF': '6' }), { 'E.EF': 'offByOne' }, 'EF = ES + d − 1');
  assert.deepEqual(diag(roy, fwd(roy, 'E'), { 'E.ES': '3', 'E.EF': '10' }), { 'E.EF': 'sum' });
  assert.deepEqual(diag(roy, fwd(roy, 'E'), { 'E.EF': '10' }), {}, 'sin ES no se sabe si es la suma');
  // Fin: la última que termina es K (13).
  assert.deepEqual(diag(roy, fwd(roy, T.END), { [`${T.END}.ES`]: '14', [`${T.END}.EF`]: '14' }),
    { [`${T.END}.ES`]: 'offByOne', [`${T.END}.EF`]: 'carriedSum' });
});

test('D3 T001 · hacia atrás: el máximo, los LF de las sucesoras, ± 1, la resta y el consecuente', () => {
  // F: sucesoras H (LS 11, LF 12) e I (LS 7, LF 9); LF = 7, LS = 4.
  assert.deepEqual(diag(roy, bwd(roy, 'F'), { 'F.LF': '11' }), { 'F.LF': 'max' });
  assert.deepEqual(diag(roy, bwd(roy, 'F'), { 'F.LF': '9' }), { 'F.LF': 'lfOfSuccs' });
  assert.deepEqual(diag(roy, bwd(roy, 'F'), { 'F.LF': '8', 'F.LS': '5' }), { 'F.LF': 'offByOne', 'F.LS': 'carriedSub' });
  assert.deepEqual(diag(roy, bwd(roy, 'F'), { 'F.LF': '11', 'F.LS': '8' }), { 'F.LF': 'max', 'F.LS': 'carriedSub' });
  assert.deepEqual(diag(roy, bwd(roy, 'F'), { 'F.LF': '7', 'F.LS': '3' }), { 'F.LS': 'offByOne' });
  assert.deepEqual(diag(roy, bwd(roy, 'F'), { 'F.LF': '7', 'F.LS': '10' }), { 'F.LS': 'sub' }, 'sumar en vez de restar');
  // B: sucesoras E, F y G (LS 3, 4 y 5); el máximo (5) antes que los LF (7, 7, 7).
  assert.deepEqual(diag(roy, bwd(roy, 'B'), { 'B.LF': '5' }), { 'B.LF': 'max' });
  assert.deepEqual(diag(roy, bwd(roy, 'B'), { 'B.LF': '7' }), { 'B.LF': 'lfOfSuccs' });
  // A: solo la sigue E (LS 3, LF 7); su propio EF (2) es el −1, no «actividad final».
  assert.deepEqual(diag(roy, bwd(roy, 'A'), { 'A.LF': '2' }), { 'A.LF': 'offByOne' });
  // H: la sigue K (LS 12, LF 13), LF 12; 13 es a la vez el +1 y el LF de la sucesora: manda lo segundo.
  assert.deepEqual(diag(roy, bwd(roy, 'H'), { 'H.LF': '13' }), { 'H.LF': 'lfOfSuccs' });
  assert.deepEqual(diag(roy, bwd(roy, T.END), { [`${T.END}.LF`]: '12', [`${T.END}.LS`]: '12' }),
    { [`${T.END}.LF`]: 'offByOne', [`${T.END}.LS`]: 'carriedSub' });
});

test('D3 T001 · una actividad final con su propio EF como LF', () => {
  // A 2 → B 3; C 1, sin predecesoras ni sucesoras: duración 5, C con EF 1 y LF 5.
  const p = P.parse([{ id: 'A', duration: '2', links: '' }, { id: 'B', duration: '3', links: 'A' }, { id: 'C', duration: '1', links: '' }], 'pred').project;
  const tr = C.solve(p).trace;
  assert.deepEqual(diag(tr, bwd(tr, 'C'), { 'C.LF': '1', 'C.LS': '0' }), { 'C.LF': 'finalOwn', 'C.LS': 'carriedSub' });
  assert.deepEqual(diag(tr, bwd(tr, 'C'), { 'C.LF': '4' }), { 'C.LF': 'offByOne' });
  // Una final de 4 días (A 2, B 3 tras A, C 4): LF 5; escribir 4 es su propio EF y también el −1: manda la actividad final.
  const p4 = P.parse([{ id: 'A', duration: '2', links: '' }, { id: 'B', duration: '3', links: 'A' }, { id: 'C', duration: '4', links: '' }], 'pred').project;
  const t4 = C.solve(p4).trace;
  assert.deepEqual(diag(t4, bwd(t4, 'C'), { 'C.LF': '4' }), { 'C.LF': 'finalOwn' });
  // C de Mecánicas no es final (solo la sigue G): su propio EF (2) como LF (5) no es «actividad final» (revisión F9).
  assert.deepEqual(diag(roy, bwd(roy, 'C'), { 'C.LF': '2' }), {});
  // B también es final, pero su EF ya es la duración: escribir 5 está bien.
  assert.deepEqual(diag(tr, bwd(tr, 'B'), { 'B.LF': '5' }), {});
});

test('D3 T001 · red PERT: el mínimo, el máximo, sin la duración y ± 1', () => {
  // Suceso 5: llegan E (3 → 5, 7) y F (2 → 5, 6); TE(3) = TE(2) = 3.
  assert.deepEqual(diag(pert, evF(5), { '5.TE': '6' }), { '5.TE': 'min' });
  assert.deepEqual(diag(pert, evF(5), { '5.TE': '3' }), { '5.TE': 'noDurTE' });
  assert.deepEqual(diag(pert, evF(5), { '5.TE': '8' }), { '5.TE': 'offByOne' });
  assert.deepEqual(diag(pert, evF(5), { '5.TE': '4' }), {});
  assert.deepEqual(diag(pert, evF(1), { '1.TE': '1' }), { '1.TE': 'offByOne' }, 'el suceso inicial');
  // Suceso 9: solo llega K (1 día) desde el 8 (12). 12 es «sin la duración» y también el −1: manda lo primero.
  assert.deepEqual(diag(pert, evF(9), { '9.TE': '12' }), { '9.TE': 'noDurTE' });
  // Suceso 2 hacia atrás: salen F (→ 5, 4), F1 (→ 3, 3) y F2 (→ 4, 5).
  assert.deepEqual(diag(pert, evB(2), { '2.TL': '5' }), { '2.TL': 'max' });
  assert.deepEqual(diag(pert, evB(2), { '2.TL': '2' }), { '2.TL': 'offByOne' });
  // Suceso 1: salen A (→ 3), B (→ 2), C (→ 4) y D (→ 8); el menor TL de sus destinos es 3.
  assert.deepEqual(diag(pert, evB(1), { '1.TL': '3' }), { '1.TL': 'noDurTL' });
  assert.deepEqual(diag(pert, evB(1), { '1.TL': '4' }), { '1.TL': 'max' });
  assert.deepEqual(diag(pert, evB(7), { '7.TL': '12' }), { '7.TL': 'noDurTL' });
  assert.deepEqual(diag(pert, evB(9), { '9.TL': '14' }), { '9.TL': 'offByOne' });
  // Hacia atrás cuenta el TL del suceso de destino, no su TE: A 2, B 5, C 1 (tras A) y D 1 (tras C); suceso 3 con TE 3 y
  // TL 4. Del suceso 2 sale C hacia el 3: TL(2) = 4 − 1 = 3; escribir 4 es olvidar la duración (y también el +1).
  const p = P.parse([{ id: 'A', duration: '2', links: '' }, { id: 'B', duration: '5', links: '' }, { id: 'C', duration: '1', links: 'A' },
    { id: 'D', duration: '1', links: 'C' }], 'pred').project;
  const tr = A.build(p).trace;
  const k = tr.findIndex((s) => s.kind === 'eventBackward' && s.event === 2);
  assert.equal(tr[k].reveals[0].value, 3);
  assert.deepEqual(diag(tr, k, { '2.TL': '4' }), { '2.TL': 'noDurTL' });
});

test('D3 T001 · con decimales, el mismo redondeo que la corrección', () => {
  const p = P.parse([{ id: 'A', duration: '2.5', links: '' }, { id: 'B', duration: '1.25', links: '' }, { id: 'C', duration: '2', links: 'A, B' }], 'pred').project;
  const tr = C.solve(p).trace;
  assert.deepEqual(diag(tr, fwd(tr, 'C'), { 'C.ES': '1,25' }), { 'C.ES': 'min' });
  assert.deepEqual(diag(tr, fwd(tr, 'C'), { 'C.ES': '3.5' }), { 'C.ES': 'offByOne' });
  assert.deepEqual(diag(tr, fwd(tr, 'C'), { 'C.ES': '2,5', 'C.EF': '4.5' }), {}, 'los dos bien');
  assert.deepEqual(diag(tr, fwd(tr, 'C'), { 'C.ES': '2,5', 'C.EF': '5' }), { 'C.EF': 'sum' });
  assert.deepEqual(diag(tr, fwd(tr, 'C'), { 'C.ES': '1.25', 'C.EF': '3,25' }), { 'C.ES': 'min', 'C.EF': 'carriedSum' });
});

test('D3 T001 · stepDuration: la d del paso, de sus valores', () => {
  assert.equal(Pr.stepDuration(roy[fwd(roy, 'E')]), 4);
  assert.equal(Pr.stepDuration(roy[bwd(roy, 'F')]), 3);
  assert.equal(Pr.stepDuration(roy[fwd(roy, T.END)]), 0);
});

// ---------- Revisión de nivel 2, ronda 1 (F3, F5, F6, F7, F8, F9 y F11) ----------

const I = require('../js/i18n.js');

test('D3 revisión F3 y F5 · sin ES escrita no hay consecuente; NaN no casa con NaN; decimales binarios', () => {
  const k = fwd(roy, 'E');
  assert.deepEqual(diag(roy, k, { 'E.ES': '', 'E.EF': '4' }), {}, 'EF = d con ES vacía: no es «la suma está bien»');
  assert.deepEqual(diag(roy, k, { 'E.ES': '', 'E.EF': 'abc' }), {});
  assert.deepEqual(diag(roy, k, { 'E.ES': 'x', 'E.EF': 'y' }), {});
  // A 0,1; B 0,2 tras A; C 0,7 tras B. B: ES 0,1, d 0,2. ES −2,9 y EF −2,7 (−2,9 + 0,2 = −2,6999… en binario).
  const p = P.parse([{ id: 'A', duration: '0.1', links: '' }, { id: 'B', duration: '0.2', links: 'A' }, { id: 'C', duration: '0.7', links: 'B' }], 'pred').project;
  const tr = C.solve(p).trace;
  assert.deepEqual(diag(tr, fwd(tr, 'B'), { 'B.ES': '-2,9', 'B.EF': '-2.7' }), { 'B.EF': 'carriedSum' });
  // C: ES 0,3 (= 0,1 + 0,2 en binario: 0,30000000000000004), EF 1. ES escrita 0,3 está bien; EF 1,1 → la suma.
  assert.deepEqual(diag(tr, fwd(tr, 'C'), { 'C.ES': '0,3', 'C.EF': '1.1' }), { 'C.EF': 'sum' });
});

test('D3 revisión F7 · diagnose no diagnostica pasos sin reintento, aunque el número encaje con ± 1', () => {
  const kf = roy.findIndex((s) => s.kind === 'float' && s.float === 'TF');
  assert.equal(roy[kf].reveals.find((r) => r.act === 'A').value, 1);
  assert.equal(Pr.diagnose(roy[kf], new Map([['A.TF', '2']]), prior(roy, kf)).size, 0);
  const ks = pert.findIndex((s) => s.kind === 'eventSlack');
  assert.equal(Pr.diagnose(pert[ks], new Map([['4.slack', '3']]), prior(pert, ks)).size, 0);
});

test('D3 revisión F8 y F9 · el orden: ES de las predecesoras antes que ± 1; el máximo antes que los LF de las sucesoras', () => {
  // Fin de Mecánicas: ES 13; K empieza en 12, que es también el −1.
  assert.deepEqual(diag(roy, fwd(roy, T.END), { [`${T.END}.ES`]: '12' }), { [`${T.END}.ES`]: 'esOfPreds' });
  // Hillier y Lieberman, C: LF 16; sucesoras D (LS 20), E (16) e I (18). 20 es el máximo (y no el menor LF de las sucesoras).
  const ex = E.get('hillier');
  const tr = C.solve(P.parse(ex.rows, ex.mode).project).trace;
  const k = bwd(tr, 'C');
  assert.deepEqual(tr[k].formula.terms.map((t) => t.value), [20, 16, 18]);
  assert.deepEqual(diag(tr, k, { 'C.LF': '20' }), { 'C.LF': 'max' });
});

test('D3 revisión F6 · los textos de los diagnósticos y del aviso son los aprobados (reviews/d3-textos-t002.md)', () => {
  const APPROVED = {
    es: {
      min: 'Has tomado la que termina antes. ¿Puede empezar antes de que terminen todas?',
      max: 'Has tomado la que empieza más tarde. ¿Llegaría a tiempo a todas?',
      esOfPreds: 'Has comparado los comienzos (ES) de las predecesoras; hay que esperar a que terminen (EF).',
      lfOfSuccs: 'Has comparado los finales (LF) de las sucesoras; hay que terminar antes de que empiecen (LS).',
      finalOwn: 'Una actividad final puede terminar, como muy tarde, cuando termina el proyecto.',
      offByOne: 'Los instantes se cuentan desde 0: el instante 0 es el comienzo del día 1, y el fin de una actividad es el comienzo de la siguiente. No hay que sumar ni restar 1.',
      carriedSum: 'La suma está bien; revisa el comienzo.',
      carriedSub: 'La resta está bien; revisa el final.',
      sum: 'El comienzo está bien; revisa la suma: dura 4.',
      sub: 'El final está bien; revisa la resta: dura 4.',
      noDurTE: 'Falta sumar la duración de la actividad de la flecha.',
      noDurTL: 'Falta restar la duración de la actividad de la flecha.',
      retry: 'Te queda un intento. Corrige y vuelve a comprobar, o pulsa «Mostrar la solución».',
    },
    en: {
      min: 'You took the one that finishes first. Can it start before all of them have finished?',
      max: 'You took the one that starts last. Would it be in time for all of them?',
      esOfPreds: 'You compared the predecessors\' starts (ES); it has to wait until they finish (EF).',
      lfOfSuccs: 'You compared the successors\' finishes (LF); it has to finish before they start (LS).',
      finalOwn: 'A final activity can finish, at the latest, when the project finishes.',
      offByOne: 'Times are counted from 0: time 0 is the start of day 1, and the finish of one activity is the start of the next. There is no need to add or subtract 1.',
      carriedSum: 'The sum is right; check the start.',
      carriedSub: 'The subtraction is right; check the finish.',
      sum: 'The start is right; check the sum: it lasts 4.',
      sub: 'The finish is right; check the subtraction: it lasts 4.',
      noDurTE: 'You still need to add the duration of the arrow\'s activity.',
      noDurTL: 'You still need to subtract the duration of the arrow\'s activity.',
      retry: 'You have one more try. Correct and check again, or press “Show the answers”.',
    },
  };
  for (const lang of ['es', 'en']) {
    for (const [k, txt] of Object.entries(APPROVED[lang])) {
      const got = k === 'retry' ? I.t(lang, 'predict.retry') : I.t(lang, `predict.diag.${k}`, { d: 4 });
      assert.equal(got, txt, `${lang} · ${k}`);
    }
    // El aviso nombra el botón por su nombre real.
    assert.ok(APPROVED[lang].retry.includes(I.t(lang, 'predict.show')), `${lang}: el aviso nombra «${I.t(lang, 'predict.show')}»`);
  }
});

test('D3 revisión F11 · answersOf: las respuestas correctas de cada paso, que check da por buenas', () => {
  require('../js/core/aoamethods.js');   // registra el método «prog» en aoa.build, como en el navegador
  const prog = A.build(p6, { method: 'prog' }).trace;
  let n = 0;
  for (const tr of [roy, pert, prog]) {
    for (const s of tr) {
      if (!Pr.hasPrediction(s)) continue;
      const r = Pr.check(s, Pr.answersOf(s));
      assert.ok([...r.values()].every((v) => v === 'ok'), `${s.kind} ${s.act || s.event || ''}: ${JSON.stringify([...r])}`);
      n++;
    }
  }
  assert.ok(n > 40, `${n} pasos`);
  // Con el formato de la pantalla (coma decimal), también.
  const p = P.parse([{ id: 'A', duration: '2.5', links: '' }, { id: 'B', duration: '1.25', links: 'A' }], 'pred').project;
  const tr = C.solve(p).trace;
  const s = tr[fwd(tr, 'B')];
  const a = Pr.answersOf(s, (x) => String(x).replace('.', ','));
  assert.deepEqual([...a], [['B.ES', '2,5'], ['B.EF', '3,75']]);
  assert.ok([...Pr.check(s, a).values()].every((v) => v === 'ok'));
});
