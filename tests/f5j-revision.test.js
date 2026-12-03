'use strict';
// F5j · revisión de nivel 2 (T012): las pruebas que faltaban (F1, F2, F4–F6) y los arreglos F3 y F7. Cada comprobación
// es contra una fuente independiente del documento: las filas de core/gprgen, la solución de core/gpr, el SVG impreso o
// i18n.js cargado como en el navegador.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const EA = require('../js/exam-app.js');
const E = require('../js/core/exam.js');
const NS = require('../js/views/net-svg.js');
const CS = require('../js/views/chart-svg.js');
const G = require('../js/core/gpr.js');
const GG = require('../js/core/gprgen.js');
const I = require('../js/i18n.js');
require('../js/i18n-exam.js');
require('../js/i18n-det.js');
require('../js/i18n-examlag.js');

const ALL = ['lagTimes', 'lagFloats', 'lagCrit', 'lagCls'];
const eqOf = (items) => ALL.filter((x) => !items.includes(x)).map((x) => `lag.${x}`).join('-');
const docsOf = (hash, lang, nota) => {
  const o = EA.optsOf(EA.load(`#${hash}`, '', lang).state);
  const c = EA.docCtx(lang, nota, { netSvg: NS, chartSvg: CS });
  return { o, c, docs: E.models(o, c).map((m) => E.document(m, o, c)) };
};
const CODE = { es: { FS: 'FC', SS: 'CC', FF: 'FF', SF: 'CF' }, en: { FS: 'FS', SS: 'SS', FF: 'FF', SF: 'SF' } };
/** La marca de una relación, escrita aquí a mano (no con views/gpr-net): tipo en la notación y desfase con signo. */
const tagOf = (r, nota, lang) => `${CODE[nota][r.type]}${r.lag ? (r.lag < 0 ? '-' : '+') + String(Math.abs(r.lag)).replace('.', lang === 'es' ? ',' : '.') : ''}`;
/** Las cajas del SVG: las etiquetas de relación (rx 3) y las de actividad (rx 4). */
const hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
function geom(svg) {
  const all = [...svg.matchAll(/<rect x="([-\d.]+)" y="([-\d.]+)" width="([\d.]+)" height="([\d.]+)" rx="(\d)"/g)]
    .map((x) => ({ rx: x[5], b: [+x[1], +x[2], +x[1] + +x[3], +x[2] + +x[4]] }));
  const L = all.filter((x) => x.rx === '3').map((x) => x.b); const N = all.filter((x) => x.rx === '4').map((x) => x.b);
  let touch = 0;
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) if (hit(L[i], L[j])) touch++;
  return { labels: L.length, touch, onBox: L.filter((b) => N.some((n) => hit(b, n))).length };
}
const lagBlocks = (blocks) => { const i = blocks.findIndex((b) => b.part === 'lag'); const j = blocks.findIndex((b, k) => k > i && b.part && b.part !== 'lag'); return blocks.slice(i, j < 0 ? undefined : j); };
/** ¿Sirve la tabla para los apartados (criterio 14), juzgado con core/gpr? */
const meets = (rows, items) => {
  const S = G.solve(G.parse(rows).project);
  if (items.includes('lagCrit') && !S.critRels.length) return false;
  if (items.includes('lagCls') && !S.critical.some((a) => S.classes[a] && S.classes[a].cls && S.classes[a].cls !== 'normal')) return false;
  return true;
};

// ---------- F1 y F2: el enunciado y la solución impresos, contra gprgen y core/gpr ----------

test('F5j revisión F1 y F2 · AC5 y AC6: la tabla de datos, la red del enunciado y la solución impresa, contra gprgen y core/gpr', () => {
  const COMBOS = [ALL, ['lagTimes', 'lagCrit'], ['lagCrit', 'lagCls'], ['lagFloats', 'lagCrit'], ['lagTimes'], ['lagCls']];
  const LN = [['es', 'es'], ['en', 'en'], ['es', 'en'], ['en', 'es']];
  let n = 0;
  for (const lv of ['easy', 'medium', 'hard']) {
    for (let sd = 1; sd <= 8; sd++) {
      const items = COMBOS[(sd + lv.length) % COMBOS.length];
      const [lang, nota] = LN[sd % 4];
      const eq = eqOf(items);
      const hash = `ep=lag${eq ? `&eq=${eq}` : ''}&lv=${lv}&sd=${sd}&em=2`;
      const { c, docs } = docsOf(hash, lang, nota);
      for (const d of docs) {
        n++;
        const at = `${hash} ${lang}/${nota} ${d.meta.letter}`;
        const rows = GG.generate(lv, d.meta.lag.seed).rows;
        const P = G.parse(rows).project; const S = G.solve(P);
        const tag = (r) => tagOf(r, nota, lang);
        // El enunciado: cada fila, con todas sus precedencias (también las FC sin desfase) en la notación.
        const st = lagBlocks(d.student);
        const data = st.find((b) => b.table && b.table.head.length === 3);
        assert.deepEqual(data.table.rows.map((r) => [r[0], String(r[1]), r[2]]), rows.map((row) => {
          const into = P.rels.filter((r) => r.to === row.id).map((r) => (r.type === 'FS' && !r.lag ? r.from : `${r.from} ${tag(r)}`));
          return [row.id, String(row.duration), into.length ? into.join(', ') : c.tr('none')];
        }), `${at}: tabla de datos`);
        // La red del enunciado: las etiquetas en la notación del examen y ninguna flecha gruesa (sería la respuesta).
        const net = st.find((b) => b.svg && b.model);
        assert.doesNotMatch(net.svg, /stroke-width="3\.6"/, `${at}: red del enunciado con flechas críticas`);
        const labs = [...net.svg.matchAll(/font-size="13" font-weight="700"[^>]*>([^<]+)</g)].map((x) => x[1]).sort();
        assert.deepEqual(labs, P.rels.filter((r) => !(r.type === 'FS' && !r.lag)).map(tag).sort(), `${at}: etiquetas de la red`);
        // La solución impresa: la tabla llena, «Crítica» y «Clase», la duración y la frase de las relaciones críticas.
        const so = lagBlocks(d.solution);
        const full = so.find((b) => b.table);
        const head = full.table.head; const col = (name) => head.indexOf(name);
        const L = c.labels;
        const want = [];
        if (items.includes('lagTimes')) want.push('ES', 'EF', 'LS', 'LF');
        if (items.includes('lagFloats')) want.push('TF', 'FF');
        assert.deepEqual(full.table.rows.map((r) => r[0]), P.activities.map((a) => a.id), `${at}: filas de la solución`);
        for (const row of full.table.rows) {
          const a = row[0];
          for (const f of want) {
            const v = f in S.times[a] ? S.times[a][f] : S.floats[a][f];
            assert.equal(row[col(L[f])], v, `${at}: ${a}.${f}`);
          }
          if (items.includes('lagCrit')) assert.equal(row[col(c.tr('exam.lag.colCrit'))], S.critical.includes(a) ? c.tr('yes') : c.tr('no'), `${at}: ${a} crítica`);
          if (items.includes('lagCls')) {
            const cl = S.critical.includes(a) && S.classes[a] && S.classes[a].cls;
            assert.equal(row[col(c.tr('col.lagCls'))], cl ? c.tr(`lag.cls.${cl}`) : c.tr('none'), `${at}: ${a} clase`);
          }
        }
        if (items.includes('lagTimes')) assert.ok(so.some((b) => b.p === `${c.tr('projectDur')} ${S.duration}`), `${at}: duración`);
        if (items.includes('lagCrit')) {
          const rels = S.critRels.map((k) => P.rels[k]).map((r) => `${r.from} → ${r.to} ${tag(r)}`).join('; ');
          assert.ok(so.some((b) => b.p === c.tr('lag.given', { acts: S.critical.join(', ') || c.tr('none'), rels: rels || c.tr('none') })), `${at}: frase de las críticas`);
          const sv = so.find((b) => b.svg && b.model);
          assert.equal((sv.svg.match(/stroke-width="3\.6"/g) || []).length, S.critRels.length + S.critical.filter((a) => P.rels.every((r) => r.to !== a)).length + S.critical.filter((a) => P.rels.every((r) => r.from !== a)).length, `${at}: flechas gruesas de la solución`);
        }
      }
    }
  }
  assert.ok(n >= 48);
});

// ---------- F3: la rúbrica de «críticas» según los apartados ----------

test('F5j revisión F3 · la rúbrica de «críticas»: con «holguras», la HT escrita; con «tiempos» sin «holguras», la de sus tiempos; sin los dos, la solución; y el ejemplo solo si hay casillas donde sembrar el error', () => {
  const T = I.dict;
  const CASES = [
    [ALL, 'lagCrit', true],
    [['lagFloats', 'lagCrit'], 'lagCritF', true],
    [['lagFloats', 'lagCrit', 'lagCls'], 'lagCritF', true],
    [['lagTimes', 'lagFloats', 'lagCrit'], 'lagCrit', true],
    [['lagTimes', 'lagCrit'], 'lagCritT', true],
    [['lagTimes', 'lagCrit', 'lagCls'], 'lagCritT', true],
    [['lagCrit'], 'lagCritS', false],
    [['lagCrit', 'lagCls'], 'lagCritS', false],
    [['lagFloats', 'lagCls'], null, false],
  ];
  for (const lang of ['es', 'en']) {
    for (const [items, key, example] of CASES) {
      for (const lv of ['easy', 'hard']) {
        for (const sd of [1, 4]) {
          const eq = eqOf(items);
          const { docs } = docsOf(`ep=lag${eq ? `&eq=${eq}` : ''}&lv=${lv}&sd=${sd}`, lang, lang);
          const rub = lagBlocks(docs[0].rubric).filter((b) => b.p).map((b) => b.p);
          const at = `${items} ${lv} ${sd} ${lang}`;
          for (const k of ['lagCrit', 'lagCritT', 'lagCritS', 'lagCritF']) assert.equal(rub.includes(T[lang].exam.lag.rub[k]), k === key, `${at}: ${k}`);
          const ex = rub.find((p) => /^(Ejemplo de este modelo|Example from this version)/.test(p));
          assert.equal(!!ex, example, `${at}: ejemplo`);
          // «Holguras» sin «tiempos»: contra la solución (F5k, revisión M1).
          if (items.includes('lagFloats')) {
            assert.equal(rub.includes(T[lang].exam.lag.rub.lagFloatsS), !items.includes('lagTimes'), `${at}: lagFloatsS`);
            assert.equal(rub.includes(T[lang].exam.lag.rub.lagFloats), items.includes('lagTimes'), `${at}: lagFloats`);
          }
          // Sin «holguras», el ejemplo nunca siembra el error en una HT que el alumno no escribe.
          if (ex && !items.includes('lagFloats')) assert.doesNotMatch(ex, lang === 'es' ? / en HT de / : / in TF of /, at);
        }
      }
    }
  }
});

// ---------- F4: P-A, los grupos que se quedan en i18n.js ----------

test('F5j revisión F4 · P-A: i18n.js, cargado como en el navegador (sin i18n-lab.js), tiene enteros los grupos app, ctl, view, issue y xch', () => {
  const keys = (o, p = '') => Object.entries(o || {}).flatMap(([k, v]) => (v && typeof v === 'object' && !Array.isArray(v) ? keys(v, `${p}${k}.`) : [`${p}${k}`])).sort();
  const ctx = {}; ctx.globalThis = ctx; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/i18n.js'), 'utf8'), ctx);
  const page = ctx.PNL.i18n.dict;
  const KEEP = ['app', 'ctl', 'issue', 'view', 'xch'];
  for (const l of ['es', 'en']) {
    assert.deepEqual(Object.keys(page[l]).sort(), KEEP, `${l}: grupos de i18n.js`);
    for (const g of KEEP) assert.deepEqual(keys(page[l][g]), keys(I.dict[l][g]), `${l}.${g}: claves sin i18n-lab.js`);
  }
});

// ---------- F5: AC3 y AC14 dentro de core/exam ----------

test('F5j revisión F5 · AC3 y AC14: la tabla de cada modelo, en el documento, es la primera que sirve desde modelSeed(sd, k), con el nivel del examen, las exigencias de los apartados y sin choques en su red', () => {
  const XL = require('../js/core/examlag.js');
  const GR = require('../js/core/gprgrade.js');
  const COMBOS = [ALL, ['lagCrit'], ['lagCls'], ['lagTimes', 'lagCrit'], ['lagTimes']];
  const check = (level, sd, items, em) => {
    const eq = eqOf(items);
    const hash = `ep=lag${eq ? `&eq=${eq}` : ''}&lv=${level}&sd=${sd}&em=${em}`;
    const { o, docs } = docsOf(hash, 'es', 'es');
    const seen = [];
    docs.forEach((d, k) => {
      const at = `${hash} ${d.meta.letter}`;
      assert.ok(d.ok, at);
      const s = d.meta.lag.seed;
      assert.equal(d.meta.lag.level, level, `${at}: nivel`);
      assert.ok(d.lagLink.includes(`lv=${level}&sd=${s}&`), `${at}: enlace`);
      const g = GG.generate(level, s);
      const data = lagBlocks(d.student).find((b) => b.table && b.table.head.length === 3);
      assert.deepEqual(data.table.rows.map((r) => [r[0], Number(r[1])]), g.rows.map((r) => [r.id, Number(r.duration)]), `${at}: filas`);
      assert.ok(meets(g.rows, items), `${at}: exigencias`);
      const gm = geom(lagBlocks(d.student).find((b) => b.svg && b.model).svg);
      assert.equal(gm.touch + gm.onBox, 0, `${at}: choques en la red impresa`);
      assert.ok(!seen.includes(JSON.stringify(g.rows)), `${at}: repetida`);
      // Ninguna semilla anterior servía (desde modelSeed(sd, k)).
      for (let x = E.modelSeed(o.seed, k); x !== s; x = GG.seedAt(x, 1)) {
        const gx = GG.generate(level, x);
        if (!gx.ok || !meets(gx.rows, items) || seen.includes(JSON.stringify(gx.rows))) continue;
        const S = GR.solve(gx.rows);
        const gg = geom(NS.render(XL.netModel(Object.assign({}, S, { rows: gx.rows }), { dx: E.PAPER_DX, maxW: E.PAPER_MAX })));
        assert.ok(gg.touch + gg.onBox > 0, `${at}: se salta la ${x}, que servía`);
      }
      seen.push(JSON.stringify(g.rows));
    });
  };
  // Las fáciles sin relación crítica (131, 162, 404, 611), con «críticas», como modelo A y como modelo B.
  for (const s of [131, 162, 404, 611]) {
    assert.equal(G.solve(G.parse(GG.generate('easy', s).rows).project).critRels.length, 0, `fácil ${s} sin relación crítica`);
    const sdB = 1 + ((((s - 1 - E.MODEL_STEP) % 999999) + 999999) % 999999);
    assert.equal(E.modelSeed(sdB, 1), s);
    for (const items of [['lagCrit'], ['lagTimes', 'lagCrit']]) { check('easy', s, items, 1); check('easy', sdB, items, 2); }
  }
  // Semillas que fuerzan la búsqueda por la red (difícil 79, una etiqueta sobre una caja; media 19, etiquetas que se
  // tocan) o por «clases» (fácil 5), y un barrido corto.
  for (const [lv, sd] of [['hard', 79], ['medium', 19], ['easy', 5]]) check(lv, sd, ALL, 1);
  for (const level of ['easy', 'medium', 'hard']) for (const items of COMBOS) for (let sd = 1; sd <= 4; sd++) check(level, sd, items, 3);
});

// ---------- F6: P-B y AC8 ----------

// F6a (D2): el reparto de los apartados pasa a ser según su trabajo (E.WORK); la parte sigue pesando como su número de
// apartados (P-B de la F5j).
test('F5j revisión F6 · P-B: la parte pesa como su número de apartados y los reparte según su trabajo (F6a), de cuarto en cuarto', () => {
  const N = { times: 2, floats: 3, lag: 4 };
  const WORK = { lagTimes: 4, lagFloats: 2, lagCrit: 2, lagCls: 1 };
  for (const [ep, eq] of [['times-lag', ''], ['times-floats-lag', ''], ['lag', ''], ['times-lag', 'lag.lagCls'], ['floats-lag', 'lag.lagTimes-lag.lagFloats']]) {
    const { docs } = docsOf(`ep=${ep}${eq ? `&eq=${eq}` : ''}&lv=easy&sd=3`, 'es', 'es');
    const pts = docs[0].points;
    const n = Object.fromEntries(Object.keys(pts).map((p) => [p, p === 'lag' ? Object.keys(pts.lag.items).length : N[p]]));
    const total = Object.values(n).reduce((x, y) => x + y, 0);
    assert.equal(Object.values(pts).reduce((x, p) => x + p.pts, 0), 10, ep);
    for (const p of Object.keys(pts)) assert.ok(Math.abs(pts[p].pts - (10 * n[p]) / total) <= 0.125 + 1e-9, `${ep} ${eq}: ${p} ${pts[p].pts}`);
    const its = Object.entries(pts.lag.items);
    assert.equal(its.reduce((x, [, y]) => x + y, 0), pts.lag.pts, `${ep} ${eq}: suma de los apartados`);
    const W = its.reduce((x, [k]) => x + WORK[k], 0);
    for (const [k, v] of its) {
      assert.equal(v * 4, Math.round(v * 4), `${ep} ${eq}: cuartos`);
      assert.ok(Math.abs(v - (pts.lag.pts * WORK[k]) / W) < 0.25, `${ep} ${eq}: ${k} según su trabajo ${v}`);
    }
  }
  // Los valores de hoy, escritos a mano.
  assert.deepEqual(docsOf('ep=times-lag&lv=easy&sd=3', 'es', 'es').docs[0].points.lag, { pts: 6.75, items: { lagTimes: 3, lagFloats: 1.5, lagCrit: 1.5, lagCls: 0.75 } });
  assert.deepEqual(docsOf('ep=lag&lv=easy&sd=3', 'es', 'es').docs[0].points.lag, { pts: 10, items: { lagTimes: 4.5, lagFloats: 2.25, lagCrit: 2.25, lagCls: 1 } });
});

test('F5j revisión F6 · AC8: con cualquier combinación de apartados, lo de un apartado desmarcado no sale en enunciado, tabla en blanco, solución ni rúbrica, y lo de uno marcado sí', () => {
  const combos = [];
  for (let mask = 1; mask < 16; mask++) combos.push(ALL.filter((_, i) => mask & (1 << i)));
  assert.equal(combos.length, 15);
  for (const lang of ['es', 'en']) {
    const T = I.dict[lang].exam.lag;
    const COLS = { lagTimes: ['ES', 'EF', 'LS', 'LF'], lagFloats: ['TF', 'FF'], lagCrit: [T.colCrit], lagCls: ['clsCol'] };
    for (const items of combos) {
      const eq = eqOf(items);
      const { c, docs } = docsOf(`ep=lag${eq ? `&eq=${eq}` : ''}&lv=medium&sd=6`, lang, lang);
      const d = docs[0]; const at = `${lang} ${items}`;
      const st = lagBlocks(d.student); const so = lagBlocks(d.solution); const ru = lagBlocks(d.rubric);
      const ps = st.filter((b) => b.p).map((b) => b.p);
      const blank = st.filter((b) => b.table).pop().table.head;
      const solHead = so.find((b) => b.table).table.head;
      const label = (f) => (f === 'clsCol' ? c.tr('col.lagCls') : c.labels[f] || f);
      for (const x of ALL) {
        const on = items.includes(x);
        assert.equal(ps.includes(T.ask[x]), on, `${at}: pregunta de ${x}`);
        assert.equal(ru.some((b) => b.item === x), on, `${at}: rúbrica de ${x}`);
        for (const f of COLS[x]) {
          assert.equal(blank.includes(label(f)), on, `${at}: columna ${f} de la tabla en blanco`);
          assert.equal(solHead.includes(label(f)), on, `${at}: columna ${f} de la solución`);
        }
      }
      // La lista de las seis clases, solo con «clases»; la duración, solo con «tiempos»; la frase de las críticas, solo con «críticas».
      const classes = ps.find((p) => p.startsWith(T.classes.split('{')[0]));
      assert.equal(!!classes, items.includes('lagCls'), `${at}: lista de clases`);
      if (classes) for (const k of ['normal', 'reverse', 'neutral', 'bicritical', 'incNormal', 'decReverse']) assert.ok(classes.includes(c.tr(`lag.cls.${k}`)), `${at}: clase ${k}`);
      assert.equal(so.some((b) => b.p && b.p.startsWith(c.tr('projectDur'))), items.includes('lagTimes'), `${at}: duración`);
      assert.equal(so.some((b) => b.p && b.p.startsWith(c.tr('lag.given').split('{')[0])), items.includes('lagCrit'), `${at}: frase de las críticas`);
    }
  }
});

// ---------- F7: con solo «Desfases» ----------

test('F5j revisión F7 · con solo «Desfases», la solución, el pie y la línea de estado dan la semilla de su tabla y no nombran el proyecto común', () => {
  const t = (lang) => (k, p) => I.t(lang, k, p);
  for (const [hash, em] of [['ep=lag&lv=easy&sd=1&em=2', 2], ['ep=lag&ee=ej6&lv=medium&sd=4', 1], ['ep=lag&ee=kl&lv=hard&sd=9&em=2', 2], ['ep=lag&ee=kl&lv=hard&sd=79', 1], ['ep=lag&lv=hard&sd=79', 1]]) {
    for (const lang of ['es', 'en']) {
      const { c, docs } = docsOf(hash, lang, lang);
      assert.equal(docs.length, em);
      for (const d of docs) {
        const s = d.meta.lag.seed;
        assert.equal(d.meta.sdUsed, s); assert.equal(d.meta.example, null); assert.equal(d.meta.lagOnly, true);
        assert.equal(d.solution[0].p, c.tr('exam.sol.intro', { letter: d.meta.letter, sd: s }), `${hash} ${lang}: cabecera de la solución`);
        const foot = EA.footOf(d.meta, 'o', t(lang));
        assert.ok(foot.includes(String(s)), `${hash} ${lang}: pie ${foot}`);
        for (const ex of ['ej6', 'kl']) assert.ok(!foot.includes(t(lang)(`exam.ex.${ex}`)), `${hash} ${lang}: pie sin el ejemplo`);
        // La línea de estado, como la compone la página (statusModel): la semilla pedida del modelo y la usada, la de la
        // tabla de desfases, sin el ejemplo (revisión, ronda 2, H1 y H2).
        const m = E.models(EA.optsOf(EA.load(`#${hash}`, '', lang).state), c).find((x) => x.letter === d.meta.letter);
        const asked = E.modelSeed(EA.optsOf(EA.load(`#${hash}`, '', lang).state).seed, ['A', 'B', 'C', 'D'].indexOf(d.meta.letter));
        const status = EA.statusOf(EA.statusModel(m, d), 3, 'a4', t(lang));
        assert.equal(status, I.t(lang, 'exam.page.status', { l: d.meta.letter, s: asked, u: asked !== s ? I.t(lang, 'exam.page.used', { u: s }) : '', pages: I.t(lang, 'exam.page.pages', { n: 3, paper: I.t(lang, 'exam.page.paperA4') }) }), `${hash} ${lang}: estado`);
      }
    }
  }
  // Con otra parte, como siempre: la semilla del proyecto común.
  const { docs } = docsOf('ep=times-lag&lv=easy&sd=1&em=2', 'es', 'es');
  assert.equal(docs[1].meta.sdUsed, 7920); assert.equal(docs[1].meta.lag.seed, 7921); assert.equal(docs[1].meta.lagOnly, undefined);
});
