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
      // F6a: con el enlace y el QR marcados (ea=ingq), como entonces eran por defecto.
      const o = EA.optsOf(EA.load(`#${hash}&ea=ingq`, '', lang).state);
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

// F6a: huella nueva. Con el código de antes (b842290), enunciado sin hojas para dibujar, solución, valores, puntos de
// cada parte y apartados, iguales en estos exámenes (comprobado); cambian, por la spec f6a, la rúbrica (números y reparto),
// los puntos de los apartados, las hojas para dibujar sin partes que dibujen y el orden con las medias delante.
// Renovada en la revisión de la F6a; frente a 3ca2143 cambian solo las reglas ROY y PERT de la rúbrica, las líneas de
// la red del alumno, las medias tras el enunciado y las hojas para dibujar «Sobre tu red PERT» (comprobado).
test('F5j T001 · AC12: los exámenes sin la parte «Desfases» salen como antes (huella tomada con f602375; renovada en la F6a)', () => {
  // F6b (E9): renovada; solo cambian dos explicaciones del detective en inglés («Activity G…», «Activities I and G…»), comprobado
  // F6c: renovada; sin los pasos de nivel de la traza ROY (y sin rl=1) sale la de antes (comprobado).
  // F6d (revisión, 1): renovada; el enlace del alumno con lang=es lleva siempre la notación (aquí, nota=en). Con el
  // enlace de antes (exam, examlag y examown de b69a682) sale la de antes (comprobado).
  // F6f: renovada; cambian solo los datos internos de la traza y de la solución que van dentro de los documentos (colocar en
  // dos pasos, ejemplos, preguntas y errores típicos de las holguras, rawIF y traps); sin ellos sale la de antes (comprobado).
  // F6g: renovada; cambian los nombres de las ficticias con una actividad F (f1, f2…) y la etapa 4a (una fila de casillas);
  // con los nombres en minúscula en las dos versiones y sin la 4a, sale la de antes (comprobado).
  // F6q: renovada; cambia la pregunta del plazo del 90 % de «Leer» («de probabilidad»); con el texto de antes, la de antes
  // (comprobado).
  // F6s: renovada; en inglés, solo cambian los textos de la terminología americana (comillas “ ”, replication, error carried forward, check, Form A; comprobado con eb8a332).
  // R4a: renovada; solo cambian los títulos de los ejemplos, sin «(Ejercicio N)» ni «(Exercise N)» (comprobado palabra a palabra con c1bde11).
  // T6 (traducción): renovada; en inglés solo cambian «the other path» (route), «Backward», «Generalized», «95%» y los enunciados generados (contractors, walk through, commercial, moving company); comparada documento a documento con 1a449c9 (comprobado).
  // T6 (traducción, 2.ª tanda): renovada; en inglés solo cambian la coma de serie y «points»/«full credit» por «marks»; comparada documento a documento con 71b6813 (comprobado).
  assert.equal(examPrint(), '663a3aa3a41dca7a499cdcc8f10904d6b7be49c9bc5573012c183cca92b9c63e');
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
  // T056 (12): los 60 enlaces a «Ejercicios» llevan ahora &lgv=1; sin él, la huella es la de f602375 (4c53be2c…, comprobado).
  // F6s: renovada; en inglés, solo cambian los textos de la terminología americana (comillas “ ”, replication, error carried forward, check, Form A; comprobado con eb8a332).
  assert.equal(h.digest('hex'), 'f61532baf1fd26bce45b3b928ad682c0337690fbfdac555e53e7e60040a88efb');
});

// ---------- T003 (P3): views/net-svg con labelPx y stats ----------

const NET = require('../js/views/gpr-net.js');
const C = require('../js/core/cpm.js');
/** La red ROY de una tabla con desfases como la dibuja el examen (la de moodlelag, con los parámetros de papel). */
function lagNet(level, sd, extra) {
  const S = GR.solve(GG.generate(level, sd).rows);
  const cp = NET.structure(S.gp); const cs = C.solve(cp); const arcs = [];
  for (const a of cp.activities) {
    if (!cp.preds[a.id].length) arcs.push({ from: '_S', to: a.id });
    for (const p of cp.preds[a.id]) arcs.push({ from: p, to: a.id });
    if (!cp.succs[a.id].length) arcs.push({ from: a.id, to: '_E' });
  }
  return Object.assign({ graph: 'aon', project: cp, solution: cs, roy: { arcs, nodes: [{ id: '_S' }, ...cp.activities.map((a) => ({ id: a.id })), { id: '_E' }] },
    names: { start: 'Inicio', end: 'Fin' }, title: 't', desc: 'd', labels: NET.labels(S.gp, 'es', 'es', (x) => x), dx: E.PAPER_DX, maxW: E.PAPER_MAX }, extra);
}
/** Las cajas del SVG: las de las etiquetas (rx 3, con su texto) y las de las actividades (rx 4). */
function boxesOf(svg) {
  const all = [...svg.matchAll(/<rect x="([-\d.]+)" y="([-\d.]+)" width="([\d.]+)" height="([\d.]+)" rx="(\d)"/g)]
    .map((x) => ({ rx: x[5], b: [Number(x[1]), Number(x[2]), Number(x[1]) + Number(x[3]), Number(x[2]) + Number(x[4])] }));
  return { labels: all.filter((x) => x.rx === '3').map((x) => x.b), nodes: all.filter((x) => x.rx === '4').map((x) => x.b) };
}

test('F5j T003 · labelPx: sin él, el dibujo de siempre; con 13, la letra de las relaciones a 13 px y sus cajas a 13/11', () => {
  const m = lagNet('medium', 5);
  const base = NS.render(m);
  assert.equal(NS.render(Object.assign({}, m, { labelPx: 11 })), base, 'labelPx 11 = el de siempre');
  assert.match(base, /font-size="11" font-weight="700"/);
  const big = NS.render(Object.assign({}, m, { labelPx: 13 }));
  assert.doesNotMatch(big, /font-size="11"/);
  const n = (big.match(/font-size="13" font-weight="700"/g) || []).length;
  assert.equal(n, (base.match(/font-size="11" font-weight="700"/g) || []).length);
  assert.ok(n > 0);
  const hs = [...big.matchAll(/height="([\d.]+)" rx="3"/g)].map((x) => Number(x[1]));
  assert.ok(hs.every((h) => h === 16.5), String(hs));
  const t = /<rect [^>]*width="([\d.]+)" height="16.5" rx="3"[^>]*\/><text [^>]*>([^<]+)<\/text>/.exec(big);
  assert.ok(Math.abs(Number(t[1]) - (7 * t[2].replace(/&[a-z]+;/g, 'x').length + 6) * 13 / 11) <= 0.05, t[0]);
});

test('F5j T003 · stats: las etiquetas que se tocan y las que pisan una caja, contadas igual que en el SVG (300 difíciles y 300 medias, a 13 px)', () => {
  const hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
  let touched = 0; let onBox = 0;
  for (const level of ['medium', 'hard']) {
    for (let sd = 1; sd <= 300; sd++) {
      const stats = {};
      const m = lagNet(level, sd, { labelPx: 13, stats });
      const svg = NS.render(m);
      const { labels, nodes } = boxesOf(svg);
      // Las de una misma flecha van una debajo de otra con 1/11 de hueco: nunca se solapan, así que cuentan todas las parejas.
      let pairs = 0;
      for (let i = 0; i < labels.length; i++) for (let j = i + 1; j < labels.length; j++) if (hit(labels[i], labels[j])) pairs++;
      const over = labels.filter((b) => nodes.some((c) => hit(b, c))).length;
      assert.equal(stats.touch, pairs, `${level} ${sd}`);
      assert.equal(stats.onBox, over, `${level} ${sd}`);
      if (stats.touch) touched++;
      if (stats.onBox) onBox++;
    }
  }
  // Hay casos de las dos cosas: la comprobación no es trivial (prototipo: 46 y 8 de cada 1000 difíciles).
  assert.ok(touched > 0 && onBox > 0, `${touched} ${onBox}`);
  // El reparto tiene en cuenta el tamaño nuevo: a 13 px se tocan en pocas (hoy 31 de 600; con las cajas de 11 px al repartir, 95).
  assert.ok(touched <= 45, `${touched} de 600`);
  // Sin stats, el SVG es el mismo.
  const m = lagNet('hard', 7, { labelPx: 13 });
  assert.equal(NS.render(Object.assign({}, m, { stats: {} })), NS.render(m));
});

test('F5j T003 · bold: las flechas críticas de la solución, gruesas (un trazo ancho sin punta debajo de la flecha de siempre)', () => {
  const S = GR.solve(GG.generate('medium', 5).rows);
  const m = lagNet('medium', 5, { labelPx: 13 });
  const crit = NET.critEdges(S.gp, S.sol, NET.structure(S.gp));
  assert.ok(crit.size > 0);
  const plain = NS.render(m);
  const bold = NS.render(Object.assign({}, m, { bold: crit }));
  assert.equal((plain.match(/stroke-width="3.6"/g) || []).length, 0);
  assert.equal((bold.match(/stroke-width="3.6"/g) || []).length, crit.size, 'una por flecha crítica');
  assert.equal(bold.replace(/<polyline points="[^"]+" fill="none" stroke="#222" stroke-width="3.6"\/>/g, ''), plain, 'lo demás, igual');
  assert.equal(NS.render(Object.assign({}, m, { bold: new Set() })), plain);
});

// ---------- T004 (P1): core/examlag ----------

const XL = require('../js/core/examlag.js');
const G = require('../js/core/gpr.js');
const U = require('../js/core/urlstate.js');
require('../js/i18n-examlag.js');
const clash = (m) => { const st = {}; NS.render(Object.assign({}, m, { stats: st })); return st.touch > 0 || st.onBox > 0; };
const PAPER = { dx: E.PAPER_DX, maxW: E.PAPER_MAX, wide: (svg) => Number(/width="([\d.]+)"/.exec(svg)[1]) > E.WIDE };
const COMBOS_LAG = [XL.ITEMS, ['lagTimes'], ['lagFloats'], ['lagCrit'], ['lagCls'], ['lagTimes', 'lagCrit'], ['lagFloats', 'lagCls']];
const nonNormal = (sol) => sol.critical.some((a) => sol.classes[a] && sol.classes[a].cls && sol.classes[a].cls !== 'normal');

test('F5j T004 · AC3 y AC14: la tabla es la de gprgen para su semilla (la del enlace), cumple lo que piden los apartados y su red no tiene etiquetas que se tocan', () => {
  assert.throws(() => XL.table('easy', 1, { items: XL.ITEMS }), /clash/);
  for (const level of ['easy', 'medium', 'hard']) {
    for (const items of COMBOS_LAG) {
      for (let sd = 1; sd <= 40; sd++) {
        const t = XL.table(level, sd, { items, clash, dx: E.PAPER_DX, maxW: E.PAPER_MAX });
        assert.ok(t, `${level} ${sd} ${items}`);
        assert.ok(t.seed >= sd && t.seed < sd + XL.SEARCH, `${level} ${sd}`);
        assert.deepEqual(t.rows, GG.generate(level, t.seed).rows, 'la de la semilla del enlace');
        if (items.includes('lagCrit')) assert.ok(t.sol.critRels.length > 0);
        if (items.includes('lagCls')) assert.ok(nonNormal(t.sol));
        assert.equal(clash(XL.netModel(t, { dx: E.PAPER_DX, maxW: E.PAPER_MAX, nota: 'es', lang: 'es' })), false);
        // Las semillas que se saltan no servían.
        for (let s = sd; s < t.seed; s++) {
          const g = GG.generate(level, s);
          const S = g.ok ? GR.solve(g.rows) : null;
          assert.ok(!S || !XL.fits(S.sol, items) || clash(XL.netModel(Object.assign({}, S, { rows: g.rows }), { dx: E.PAPER_DX, maxW: E.PAPER_MAX })), `${level} ${s}`);
        }
      }
    }
  }
  // Sin «clases», una tabla con todas las críticas normales vale (fácil: el 65 %).
  let normalOnly = 0;
  for (let sd = 1; sd <= 30; sd++) if (!nonNormal(XL.table('easy', sd, { items: ['lagTimes'], clash, dx: 95, maxW: 1120 }).sol)) normalOnly++;
  assert.ok(normalOnly > 0);
  // avoid: no repite una tabla.
  const t1 = XL.table('medium', 7, { items: XL.ITEMS, clash, dx: 95, maxW: 1120 });
  const t2 = XL.table('medium', 7, { items: XL.ITEMS, clash, dx: 95, maxW: 1120, avoid: [t1.key] });
  assert.notEqual(t2.key, t1.key);
  assert.ok(t2.seed > t1.seed);
  // Ninguna sirve: null.
  assert.equal(XL.table('easy', 1, { items: XL.ITEMS, clash: () => true }), null);
});

test('F5j T004 · AC5: las cifras de la parte son las de core/gpr (las de la pestaña «Desfases») para la misma tabla', () => {
  const ctx = docCtx('es', 'es');
  for (const level of ['easy', 'medium', 'hard']) {
    for (let sd = 1; sd <= 25; sd++) {
      const t = XL.table(level, sd, { items: XL.ITEMS, clash, dx: 95, maxW: 1120 });
      const sol = G.solve(G.parse(t.rows).project);
      const v = XL.part(t, XL.ITEMS, ctx, PAPER).v;
      for (const a of t.gp.activities.map((x) => x.id)) {
        for (const f of ['ES', 'EF', 'LS', 'LF']) assert.equal(v[`${a}.${f}`], sol.times[a][f], `${level} ${sd} ${a}.${f}`);
        for (const f of ['TF', 'FF']) assert.equal(v[`${a}.${f}`], sol.floats[a][f], `${level} ${sd} ${a}.${f}`);
      }
      assert.equal(v.dur, sol.duration);
      assert.deepEqual(v.critical, sol.critical);
      assert.equal(v.critRels.length, sol.critRels.length);
      assert.deepEqual(v.classes, Object.fromEntries(sol.critical.filter((a) => sol.classes[a] && sol.classes[a].cls).map((a) => [a, sol.classes[a].cls])));
    }
  }
});

test('F5j T004 · AC6 y A7: el enunciado lleva la notación, la tabla, la red con su alternativa, lo que piden los apartados, las clases y la tabla en blanco con sus columnas', () => {
  for (const [lang, nota] of [['es', 'es'], ['en', 'en'], ['es', 'en']]) {
    const ctx = docCtx(lang, nota);
    const L = ctx.labels;
    const t = XL.table('hard', 12, { items: XL.ITEMS, clash, dx: 95, maxW: 1120 });
    for (const items of COMBOS_LAG) {
      const { s, o } = XL.part(t, items, ctx, PAPER);
      assert.equal(s[0].p, ctx.tr('exam.lag.data', { fs: nota === 'es' ? 'FC' : 'FS' }));
      // La tabla de datos, con las relaciones en la notación.
      const rows = s[1].table.rows;
      assert.deepEqual(rows.map((r) => r[0]), t.gp.activities.map((a) => a.id));
      for (const r of t.gp.rels) if (r.type !== 'FS' || r.lag) assert.ok(rows.find((x) => x[0] === r.to)[2].includes(`${r.from} ${NET.relTag(r, nota, lang)}`));
      // La red, con su alternativa y las relaciones a 13 px.
      assert.equal(s[2].alt, ctx.tr('alt.lagNet', { n: t.gp.activities.length, m: t.gp.rels.length }));
      assert.match(s[2].svg, /font-size="13" font-weight="700"/);
      assert.equal(s[2].model.labelPx, 13);
      // Las preguntas de los apartados marcados, y solo esas.
      for (const x of XL.ITEMS) assert.equal(s.some((b) => b.p === ctx.tr(`exam.lag.ask.${x}`)), items.includes(x), `${x} ${items}`);
      assert.equal(s.some((b) => b.p && b.p.startsWith(ctx.tr('exam.lag.classes', { list: '' }).slice(0, 6))), items.includes('lagCls'));
      // La tabla en blanco: columnas de los apartados, en la notación del examen (A7).
      const blank = s.filter((b) => b.table && b.fill).pop();
      const want = [ctx.tr('col.act'), ...(items.includes('lagTimes') ? [L.ES, L.EF, L.LS, L.LF] : []), ...(items.includes('lagFloats') ? [L.TF, L.FF] : []),
        ...(items.includes('lagCrit') ? [ctx.tr('exam.lag.colCrit')] : []), ...(items.includes('lagCls') ? [ctx.tr('col.lagCls')] : [])];
      assert.deepEqual(blank.table.head, want);
      assert.ok(blank.table.rows.every((r) => r.slice(1).every((x) => x === null)));
      assert.equal(s.some((b) => b.box === 1), items.includes('lagTimes'), 'casilla de la duración');
      // La solución: la tabla llena y, con «críticas», la red con las flechas críticas gruesas.
      const full = o.find((b) => b.table);
      assert.deepEqual(full.table.head, want);
      assert.ok(full.table.rows.every((r) => !r.includes(null)));
      assert.equal(o.some((b) => b.svg && /stroke-width="3.6"/.test(b.svg)), items.includes('lagCrit'));
    }
  }
});

test('F5j T004 · AC7: el ejemplo de error consecuente sale de la tabla del modelo y gprgrade lo corrige así', () => {
  const ctx = docCtx('es', 'es');
  let made = 0;
  for (const items of COMBOS_LAG) {
    for (let sd = 1; sd <= 12; sd++) {
      const t = XL.table('medium', sd, { items, clash, dx: 95, maxW: 1120 });
      const ex = XL.part(t, items, ctx, PAPER).ex;
      // Revisión F3: sin «tiempos», el error va en una HT que el alumno escriba (hacen falta «holguras» y «críticas»).
      const can = items.includes('lagTimes') || (items.includes('lagFloats') && items.includes('lagCrit'));
      assert.equal(!!ex, can, `${items} ${sd}`);
      if (!ex) continue;
      made++;
      const { answers, sown, carried } = ex.consequent;
      // Con «tiempos» y «críticas» sin «holguras», las marcas se juzgan con la HT de los tiempos del alumno (tᵢ* − tᵢ).
      if (items.includes('lagTimes') && items.includes('lagCrit') && !items.includes('lagFloats')) {
        for (const a of Object.keys(answers.act)) assert.equal(Number(answers.act[a].TF), Number(answers.act[a].LS) - Number(answers.act[a].ES), `${items} ${sd} ${a}`);
      }
      const cells = GR.grade({ gp: t.gp, sol: t.sol }, answers).cells;
      assert.equal(cells[sown].state, 'wrong');
      assert.ok(carried.length > 0);
      for (const k of carried) assert.equal(cells[k].state, 'carried', k);
      assert.match(ex.p, /^Ejemplo de este modelo/);
      assert.doesNotMatch(ex.p, /\{|undefined|NaN/);
    }
  }
  assert.ok(made > 0);
});

test('F5j T004 · AC9: el enlace abre en «Ejercicios» el ejercicio de «Desfases» con la misma tabla, el idioma y la notación', () => {
  const t = XL.table('hard', 30, { items: XL.ITEMS, clash, dx: 95, maxW: 1120 });
  for (const [lang, nota] of [['es', 'es'], ['en', 'en'], ['en', 'es']]) {
    const url = XL.link(t, { lang, nota }, E.APP);
    assert.ok(url.startsWith(`${E.APP}#`));
    const st = U.decode(url.slice(url.indexOf('#')));
    const s = st.state || st;
    assert.equal(s.v, 'ex'); assert.equal(s.xk, 'lag'); assert.equal(s.lv, 'hard'); assert.equal(s.sd, t.seed); assert.equal(s.lang, lang); assert.equal(s.nota, nota);
    assert.deepEqual(GG.generate(s.lv, s.sd).rows, t.rows);
    assert.ok(QR.encode(url), 'cabe en un QR');
  }
});

// ---------- T006 (P2): la parte en core/exam ----------

const docsOf = (hash, lang, nota, P) => {
  const o = EA.optsOf(EA.load(`#${hash}`, '', lang || 'es').state);
  const c = P ? EA.docCtx(lang || 'es', nota || 'es', P) : docCtx(lang || 'es', nota || 'es');
  return { o, c, docs: E.models(o, c).map((m) => E.document(m, o, c)) };
};
const lagTableOf = (d) => d.student.find((b) => b.table && b.table.head[2] && /relaci|relation/i.test(b.table.head[2]));

test('F5j T006 · AC1, AC2 y AC12: la parte es la última y sin marcar; con ella, las demás partes y los modelos no cambian', () => {
  assert.equal(E.PARTS[E.PARTS.length - 1], 'lag');
  assert.equal(EA.load('#', '', 'es').state.ep.includes('lag'), false, 'sin marcar al abrir');
  assert.deepEqual(E.check({ level: 'medium', seed: 1, models: 1, parts: ['lag'] }).items.lag, XL.ITEMS, 'los cuatro apartados, marcados');
  const without = docsOf('ep=times-floats-tcl&lv=medium&sd=7&em=2');
  const withLag = docsOf('ep=times-floats-tcl-lag&lv=medium&sd=7&em=2');
  for (let k = 0; k < 2; k++) {
    assert.deepEqual(withLag.docs[k].meta.sdUsed, without.docs[k].meta.sdUsed, 'el mismo proyecto común');
    assert.equal(withLag.docs[k].link, without.docs[k].link);
    assert.deepEqual(withLag.docs[k].values.times, without.docs[k].values.times);
    const marks = withLag.docs[k].student.filter((b) => b.part).map((b) => b.part);
    // F6a (D3, P-A1): con TCL y «Tiempos», las medias van delante, como una pieza aparte de la parte de probabilidad.
    assert.deepEqual(marks, ['tcl', 'times', 'floats', 'tcl', 'lag'], 'la última');
  }
});

test('F5j T006 · AC3 y AC4: cada modelo, su tabla (distintas); con un ejemplo o la tabla propia en el A, la de la semilla del examen', () => {
  const { o, docs } = docsOf('ep=lag&lv=hard&sd=20&em=4');
  const keys = docs.map((d) => JSON.stringify(lagTableOf(d).table.rows));
  assert.equal(new Set(keys).size, 4, 'tablas distintas');
  docs.forEach((d, k) => { assert.ok(d.meta.lag.seed >= E.modelSeed(o.seed, k)); assert.ok(d.lagLink.includes(`sd=${d.meta.lag.seed}`)); });
  for (const ee of ['ej1', 'ej6', 'kl', 'kd', `own&et=${OWN}`]) {
    const r = docsOf(`ep=roy-lag&ee=${ee}&lv=medium&sd=20&em=2`);
    assert.equal(r.docs[0].ok, true, ee);
    assert.equal(r.docs[0].meta.lag.seed, XL.table('medium', 20, { items: XL.ITEMS, clash, dx: 95, maxW: 1120 }).seed, ee);
    assert.notEqual(JSON.stringify(lagTableOf(r.docs[0]).table.rows), JSON.stringify(lagTableOf(r.docs[1]).table.rows), ee);
  }
});

test('F5j T006 · AC7 y P-B: puntos de la parte por sus apartados, a partes iguales; el ejemplo de error consecuente en la rúbrica', () => {
  const { docs } = docsOf('ep=times-lag&lv=easy&sd=3');
  const d = docs[0];
  // Pesa su número de apartados (4) frente a los 2 de «Tiempos».
  assert.equal(d.points.lag.pts + d.points.times.pts, 10);
  assert.ok(d.points.lag.pts > d.points.times.pts);
  assert.deepEqual(Object.keys(d.points.lag.items), XL.ITEMS);
  const items = d.rubric.filter((b) => b.item && b.part === 'lag').map((b) => b.item);
  assert.deepEqual(items, XL.ITEMS);
  assert.ok(d.rubric.some((b) => b.consequent && b.consequent.kind === 'lag'));
  // Con solo «Holguras» de la parte, sin ejemplo (no hay nada que arrastre).
  const f = docsOf('ep=lag&eq=lag.lagTimes-lag.lagCrit-lag.lagCls&lv=easy&sd=3').docs[0];
  assert.deepEqual(Object.keys(f.points.lag.items), ['lagFloats']);
  assert.equal(f.rubric.some((b) => b.consequent), false);
});

test('F5j T006 · AC8: un apartado desmarcado no sale en ningún documento', () => {
  const ctx = docCtx('es', 'es');
  const all = docsOf('ep=lag&lv=medium&sd=9').docs[0];
  const one = docsOf('ep=lag&eq=lag.lagFloats-lag.lagCls&lv=medium&sd=9').docs[0];
  const txt = (d) => JSON.stringify([d.student, d.solution, d.rubric], (k, v) => (k === 'svg' || k === 'model' ? undefined : v));
  for (const x of ['lagFloats', 'lagCls']) {
    assert.ok(txt(all).includes(ctx.tr(`exam.lag.ask.${x}`)));
    assert.ok(!txt(one).includes(ctx.tr(`exam.lag.ask.${x}`)), x);
    assert.ok(!txt(one).includes(ctx.tr(`exam.lag.rub.${x}`)), x);
  }
  assert.ok(!txt(one).includes(ctx.labels.TF));
  assert.ok(!txt(one).includes(ctx.tr('col.lagCls')));
});

test('F5j T006 · A1, A2 y A6: el enlace de desfases va aparte y en el enunciado; sin ctx.clash, no se genera; solo «Desfases», sin el proyecto común', () => {
  // F6a (D1): el enlace y el QR van desmarcados por defecto: aquí, marcados (ea=ingq).
  const both = docsOf('ep=times-lag&lv=medium&sd=4&ea=ingq').docs[0];
  const links = both.student.filter((b) => 'link' in b);
  assert.deepEqual(links.map((b) => [b.link, !!b.lag]), [[both.link, false], [both.lagLink, true]]);
  assert.equal(typeof both.link, 'string');
  // Con la tabla propia y el enunciado, el del proyecto va a la solución; el de desfases sigue en el enunciado.
  const own = docsOf(`ep=stmt-times-lag&ee=own&et=${OWN}&lv=easy&sd=12&ea=ingq`).docs[0];
  assert.ok(own.solution.some((b) => b.link === own.link && !b.lag));
  assert.ok(own.student.some((b) => b.link === own.lagLink && b.lag));
  // Sin el extra del QR, ninguno de los dos.
  const base = docsOf('ep=times-lag&lv=medium&sd=4&ea=ingq');
  const o = Object.assign({}, base.o, { extras: Object.assign({}, base.o.extras, { qr: false }) });
  assert.equal(E.document(E.models(o, base.c)[0], o, base.c).student.some((b) => 'link' in b), false);
  // Sin clash (A2).
  const bare = docsOf('ep=lag&lv=easy&sd=1', 'es', 'es', { netSvg: null });
  assert.equal(bare.docs[0].ok, false);
  assert.equal(bare.docs[0].reason, 'lagSvg');
  // Solo «Desfases»: ni los datos del proyecto común ni su enlace.
  const only = docsOf('ep=lag&lv=easy&sd=1&ea=ingq').docs[0];
  assert.equal(only.link, null);
  assert.equal(only.student.filter((b) => 'link' in b).length, 1);
  assert.equal(only.student.some((b) => b.p === EA.docCtx('es', 'es', {}).tr('exam.data')), false);
});

test('F5j T006 · AC10: la misma tabla en ES y en EN y con las dos notaciones; sin claves sueltas ni huecos', () => {
  const seeds = new Set();
  for (const [lang, nota] of [['es', 'es'], ['en', 'en'], ['es', 'en'], ['en', 'es']]) {
    const { docs } = docsOf('ep=times-floats-det-lag&lv=hard&sd=33&em=2', lang, nota);
    seeds.add(JSON.stringify(docs.map((d) => d.meta.lag)));
    for (const d of docs) {
      const s = JSON.stringify([d.student, d.solution, d.rubric], (k, v) => (k === 'svg' || k === 'model' ? undefined : v));
      assert.doesNotMatch(s, /"(exam|mq|det)\.[a-zA-Z]+\.[a-zA-Z.]+|"(exam|mq|det)\.[a-zA-Z]+"/, `${lang} ${nota}`);
      assert.doesNotMatch(s, /\{[a-zA-Z]+\}|undefined|NaN|\[object Object\]/, `${lang} ${nota}`);
    }
  }
  assert.equal(seeds.size, 1);
});
