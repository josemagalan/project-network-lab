'use strict';
// F6a · examen y rúbrica (spec f6a-examen-rubrica): lo que no cambia (A9), el pie (A3), el reparto según el trabajo (A4),
// la rúbrica con números contra las casillas del enunciado y contra core/roycheck (A5), las medias delante (A6), las hojas
// para dibujar (A7) y la semilla en el enlace (A1, lo que se puede probar sin navegador).
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');

const EA = require('../js/exam-app.js');
const E = require('../js/core/exam.js');
const NS = require('../js/views/net-svg.js');
const CS = require('../js/views/chart-svg.js');
const RC = require('../js/core/roycheck.js');
const PR = require('../js/core/project.js');
const I = require('../js/i18n.js');
require('../js/i18n-exam.js');
require('../js/i18n-det.js');
require('../js/i18n-examlag.js');

const docsOf = (hash, lang = 'es', nota = lang) => {
  const o = EA.optsOf(EA.load(`#${hash}`, '', lang).state);
  const c = EA.docCtx(lang, nota, { netSvg: NS, chartSvg: CS });
  return { o, c, docs: E.models(o, c).map((m) => E.document(m, o, c)) };
};
const markIdx = (bl, part, piece) => bl.findIndex((b) => b.part === part && b.title && (piece == null || b.piece === piece));
/** Los bloques de un apartado de la rúbrica: de su marca a la siguiente marca de apartado o de parte. */
const itemBlocks = (rub, part, item) => {
  const i = rub.findIndex((b) => b.item === item && b.part === part);
  if (i < 0) return null;
  const j = rub.findIndex((b, k) => k > i && (b.item || (b.part && b.title)));
  return rub.slice(i + 1, j < 0 ? rub.length : j);
};
const numOf = (lang, x) => Number(String(x).replace('≈ ', '').replace(',', '.'));

// ---------- A9: lo que no cambia ----------

test('F6a A9 · con semilla y extras en el enlace, el enunciado (sin hojas para dibujar), la solución y las cifras salen como antes (huella de b842290)', () => {
  const H = crypto.createHash('sha256');
  const strip = (bl) => bl.filter((b) => !(b.annex === 'grid'));
  const hashes = ['ep=times-floats&sd=3&ea=inq', 'ep=stmt-roy-pert-det&lv=hard&sd=7&em=2&ea=ingq', 'ep=times-floats&ee=ej6&sd=2&ea=in', 'ep=roy-times&lv=medium&sd=11&ea=ingq',
    'ep=pert-succ-minDummy&lv=easy&sd=13&ea=q', 'ep=tcl-read&lv=medium&sd=17&ea=inq', 'ep=disc-rep&lv=easy&sd=19&ea=n', 'ep=lag&lv=hard&sd=23&ea=q', 'ep=times-floats&ee=own&et=A,4;B,6;C,3,A;D,5,A%2C%20B&sd=29&ea=iq'];
  for (const lang of ['es', 'en']) for (const h of hashes) for (const d of docsOf(h, lang).docs) H.update(JSON.stringify([strip(d.student), d.solution, d.values]));
  // F6c: renovada; sin los pasos de nivel de la traza ROY (y sin rl=1) sale la de antes (comprobado).
  // F6f: renovada; cambian solo los datos internos de la traza y de la solución que van dentro de los documentos (colocar en
  // dos pasos, ejemplos, preguntas y errores típicos de las holguras, rawIF y traps); sin ellos sale la de antes (comprobado).
  // F6g: renovada; cambian los nombres de las ficticias con una actividad F (f1, f2…) y la etapa 4a (una fila de casillas);
  // con los nombres en minúscula en las dos versiones y sin la 4a, sale la de antes (comprobado).
  // F6q: renovada; cambia la pregunta del plazo del 90 % de «Leer» («de probabilidad», no «de confianza»); con el texto de
  // antes, sale la de antes (comprobado).
  // F6s: renovada; en inglés, solo cambian los textos de la terminología americana (comillas “ ”, replication, error carried forward, check, Form A; comprobado con eb8a332).
  // R4a: renovada; solo cambian los títulos de los ejemplos, sin «(Ejercicio N)» ni «(Exercise N)» (comprobado palabra a palabra con c1bde11).
  // T6 (traducción): renovada; en inglés solo cambian «the other path» (route), «Backward», «Generalized», «95%» y los enunciados generados (contractors, walk through, commercial, moving company); comparada documento a documento con 1a449c9 (comprobado).
  // T6 (traducción, 2.ª tanda): renovada; en inglés solo cambian la coma de serie y «points»/«full credit» por «marks»; comparada documento a documento con 71b6813 (comprobado).
  assert.equal(H.digest('hex'), '88d98abcd70be3f67bf39e7a5de9585f3201e747316dccea6d41339ddea047a8');
});

// ---------- A1 y A3: la semilla en el enlace y el pie ----------

test('F6a A1 · la página escribe siempre la semilla en el enlace (encode con seed), también la 1; sin la opción, como antes', () => {
  const s = EA.load('#lang=es&nota=en', '', 'es').state;
  assert.equal(EA.encode(s), '#lang=es&nota=en');
  assert.equal(EA.encode(s, { seed: true }), '#lang=es&nota=en&sd=1');
  assert.equal(EA.encode(Object.assign({}, s, { sd: 4242 }), { seed: true }), '#lang=es&nota=en&sd=4242');
  // Un enlace con la semilla 1 se lee igual que antes.
  assert.equal(EA.load('#lang=es&nota=en&sd=1', '', 'es').state.sd, 1);
  // El QR, desmarcado por defecto; las demás casillas, como antes.
  assert.equal(EA.DEFAULTS.ea, 'ing');
  assert.deepEqual(EA.optsOf(s).extras, { id: true, normal: true, grid: true, qr: false });
});

test('F6a A3 · el pie del enunciado lleva solo el modelo; el de la solución y la rúbrica, la semilla o el ejemplo', () => {
  const t = (lang) => (k, p) => I.t(lang, k, p);
  for (const lang of ['es', 'en']) {
    for (const meta of [{ letter: 'B', sdUsed: 734 }, { letter: 'A', example: 'ej6', sdUsed: null }]) {
      const s = EA.footOf(meta, 's', t(lang));
      assert.equal(s, `${I.t(lang, 'exam.head.footStudent', { l: meta.letter })} · ${I.t(lang, 'exam.page.docs.s')}`);
      assert.ok(!/734|Mecánicas|Mechanical|semilla|seed/.test(s), s);
      for (const dv of ['o', 'r']) assert.ok(EA.footOf(meta, dv, t(lang)).includes(meta.example ? I.t(lang, `exam.ex.${meta.example}`) : '734'), `${lang} ${dv}`);
    }
  }
});

// ---------- A4: el reparto según el trabajo ----------

test('F6a A4 · los puntos de cada apartado siguen su trabajo (E.WORK) en todas las combinaciones de apartados; las partes, como siempre', () => {
  const WORK = { times: { times: 4, events: 3 }, floats: { floats: 3, sf: 1, critical: 1 }, tcl: { moments: 2, path: 1, project: 2, prob: 2, deadline: 2, route: 4 }, lag: { lagTimes: 4, lagFloats: 2, lagCrit: 2, lagCls: 1 } };
  assert.deepEqual(E.WORK, WORK);
  const subsets = (xs) => { const out = []; for (let m = 1; m < 1 << xs.length; m++) out.push(xs.filter((_, i) => m & (1 << i))); return out; };
  for (const part of Object.keys(WORK)) {
    for (const items of subsets(Object.keys(WORK[part]))) {
      for (const pts of [0.25, 1, 1.75, 2.5, 3.25, 6.75, 10]) {
        const r = E.itemPoints(part, pts, items);
        const W = items.reduce((t, x) => t + WORK[part][x], 0);
        assert.deepEqual(Object.keys(r), items);
        assert.ok(Math.abs(Object.values(r).reduce((t, x) => t + x, 0) - pts) < 1e-9, `${part} ${items} ${pts}`);
        for (const x of items) {
          assert.ok(Number.isInteger(r[x] * 4) && r[x] >= 0, `${part}.${x}`);
          assert.ok(Math.abs(r[x] - (pts * WORK[part][x]) / W) < 0.25, `${part} ${items} ${pts}: ${x} = ${r[x]}`);
        }
        // Un apartado con más trabajo nunca recibe menos que otro con menos.
        for (const x of items) for (const y of items) if (WORK[part][x] > WORK[part][y]) assert.ok(r[x] >= r[y], `${part} ${pts}: ${x} < ${y}`);
      }
    }
  }
  // Valores de hoy, escritos a mano.
  assert.deepEqual(E.itemPoints('floats', 2, ['floats', 'sf', 'critical']), { floats: 1.25, sf: 0.5, critical: 0.25 });
  assert.deepEqual(E.itemPoints('times', 2.25, ['times', 'events']), { times: 1.25, events: 1 });
  assert.deepEqual(E.itemPoints('read', 2, ['pct', 'pT', 'crit', 'questions']), { pct: 0.5, pT: 0.5, crit: 0.5, questions: 0.5 });
  // Los puntos de las partes no cambian: los de siempre (la propuesta de 10 según los apartados).
  assert.deepEqual(Object.fromEntries(Object.entries(docsOf('ep=roy-pert-det-times-floats-tcl&sd=4').docs[0].points).map(([k, v]) => [k, v.pts])),
    { roy: 1.25, pert: 1.25, det: 1.25, times: 1.25, floats: 2, tcl: 3 });
});

// ---------- A5: los números de la rúbrica ----------

test('F6a A5 · cada criterio lleva sus números, y salen de las casillas del enunciado: lo que vale cada una son los puntos del apartado entre ellas', () => {
  let lines = 0;
  for (const lang of ['es', 'en']) {
    const R = I.dict[lang].exam.rub.num;
    const pat = (k) => new RegExp(`^${R[k].replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{(\w+)\}/g, '(?<$1>.+?)')}$`);
    for (const [hash, checks] of [
      ['ep=stmt-times-floats&lv=medium&sd=6', [['times', 'times'], ['floats', 'floats'], ['floats', 'sf'], ['stmt', 'stmt']]],
      ['ep=times-floats&eq=times.times&lv=easy&sd=8', [['times', 'events']]],
      ['ep=lag&lv=medium&sd=5', [['lag', 'lagTimes'], ['lag', 'lagFloats'], ['lag', 'lagCls']]],
    ]) {
      const { c, docs } = docsOf(hash, lang);
      const d = docs[0];
      for (const [part, item] of checks) {
        const pts = d.points[part].items[item];
        const k = item === 'stmt' || item === 'lagCls' ? 'acts' : 'cells';
        const ps = itemBlocks(d.rubric, part, item).filter((b) => b.p).map((b) => b.p);
        const p = ps.find((x) => pat(k).test(x)) || ps.join(' | ');
        const m = pat(k).exec(p);
        assert.ok(m, `${lang} ${hash} ${part}.${item}: ${p}`);
        // Las casillas en blanco del enunciado para ese apartado, contadas aquí.
        const blanks = (cols) => d.student.filter((b) => b.table && cols.some((x) => b.table.head.includes(x)))
          .reduce((t, b) => t + b.table.rows.reduce((u, r) => u + r.filter((x, i) => x === null && cols.includes(b.table.head[i])).length, 0), 0);
        const L = c.labels;
        const want = {
          'times.times': () => blanks([L.ES, L.EF, L.LS, L.LF]) + 1,   // y la duración del proyecto
          'times.events': () => blanks([L.TE, L.TL, c.tr('col.slack')]),
          'floats.floats': () => blanks([L.TF, L.FF, L.IF]),
          'floats.sf': () => blanks([L.SF]),
          'stmt.stmt': () => Object.keys(d.values.stmt).length,
          'lag.lagTimes': () => blanks([L.ES, L.EF, L.LS, L.LF]) + 1,
          'lag.lagFloats': () => blanks([L.TF, L.FF]),
          'lag.lagCls': () => Object.keys(d.values.lag.classes).length,
        }[`${part}.${item}`]();
        assert.equal(Number(m.groups.n), want, `${lang} ${hash} ${part}.${item}: casillas`);
        assert.ok(Math.abs(numOf(lang, m.groups.v) - pts / want) < 0.0006, `${lang} ${part}.${item}: ${m.groups.v} frente a ${pts}/${want}`);
        assert.equal(/≈/.test(m.groups.v), Math.abs(Math.round((pts / want) * 1000) / 1000 - pts / want) > 1e-9, `${lang} ${part}.${item}: «≈»`);
        lines++;
      }
    }
  }
  assert.ok(lines >= 16);
});

test('F6a A5 · ROY y PERT: los números impresos dan la misma nota que core/roycheck con redes de alumno simuladas', () => {
  let nets = 0;
  for (const sd of [3, 9, 15, 21]) {
    const { docs } = docsOf(`ep=roy-pert&lv=medium&sd=${sd}`, 'es');
    const d = docs[0];
    const roy = d.points.roy.items.roy;
    const line = itemBlocks(d.rubric, 'roy', 'roy').filter((b) => b.p).pop().p;
    const n = Number(/\/ (\d+)\. /.exec(line)[1]);
    assert.equal(n, d.values.roy.arcs.length);
    // La red de referencia y redes con arcos quitados y falsos: la nota de roycheck × puntos / 100 = la regla impresa.
    const ref = d.values.roy.arcs.map((k) => { const [from, to] = k.split('>'); return { from, to }; });
    const preds = {};
    for (const a of ref) for (const x of [a.from, a.to]) if (!x.startsWith('_') && !preds[x]) preds[x] = [];
    for (const a of ref) if (!a.from.startsWith('_') && !a.to.startsWith('_')) preds[a.to].push(a.from);
    const proj = PR.parse(Object.keys(preds).map((id) => ({ id, name: '', duration: '1', links: preds[id].join(', ') })), 'pred').project;
    // Y un arco al revés: cuenta solo como la precedencia que falta (revisión F8; la regla impresa lo dice).
    assert.match(line, /Un arco al revés cuenta solo como la precedencia que falta/);
    for (const [drop, extra, flip] of [[0, 0, 0], [1, 0, 0], [2, 1, 0], [3, 2, 0], [0, 0, 1]]) {
      const arcs = ref.slice(drop).map((a) => ({ ...a }));
      if (flip) { const k = arcs.findIndex((a) => !a.from.startsWith('_') && !a.to.startsWith('_')); arcs[k] = { from: arcs[k].to, to: arcs[k].from }; }
      const ids = proj.activities.map((a) => a.id);
      for (let k = 0; k < extra; k++) arcs.push({ from: ids[ids.length - 1 - k], to: ids[k] });
      const net = { nodes: [{ id: '_S' }, ...ids.map((id) => ({ id })), { id: '_E' }], arcs };
      const r = RC.diagnose(proj, net);
      const rule = r.counts.cycle ? Math.min(roy / 2, (roy * Math.max(0, r.counts.hits - r.counts.falseArcs)) / n) : (roy * Math.max(0, r.counts.hits - r.counts.falseArcs)) / n;
      assert.ok(Math.abs((RC.score(r) * roy) / 100 - rule) < 1e-9, `sd ${sd}: ${drop} quitados, ${extra} falsos`);
      assert.equal(r.counts.total, n);
      // Contada a mano: el arco al revés no es un arco falso, y la nota es la de la red sin ese arco.
      if (flip) { assert.equal(r.counts.falseArcs, 0); assert.equal(r.counts.hits, n - 1); }
      nets++;
    }
    // Ronda 2, N2: una unión con Inicio o Fin cuenta solo con su propia flecha (no por un camino).
    assert.match(line, /o una unión dibujada con su propia flecha/);
    // PERT: el 5 % por ficticia de más, hasta el 20 %, y el tope del 60 %.
    const pert = d.points.pert.items.pert;
    const pl = itemBlocks(d.rubric, 'pert', 'pert').filter((b) => b.p).pop().p;
    assert.match(pl, new RegExp(`con ${d.values.pert.dummies} ficticias como mucho`));
    const dd = numOf('es', /resta (≈ )?([\d,]+)/.exec(pl)[2]);
    assert.ok(Math.abs(dd - pert * (100 - RC.pertExtraPct(1)) / 100) < 0.0006);
    const dmax = numOf('es', /hasta (≈ )?([\d,]+)/.exec(pl)[2]);
    assert.ok(Math.abs(dmax - pert * (100 - Math.max(80, RC.pertExtraPct(9))) / 100) < 0.0006);
    const max = numOf('es', /tope de (≈ )?([\d,]+)/.exec(pl)[2]);
    assert.ok(Math.abs(max - pert * RC.pertWrongPct({ hits: 1, total: 1 }) / 100) < 0.0006);
  }
  assert.equal(nets, 20);
});

test('F6a A5 · PERT (revisión F1): {m} son las precedencias inmediatas, sin las redundantes de la tabla, como core/roycheck.pertHits', () => {
  // C: A, B con A redundante (A → B → C): inmediatas 2 (B de A, C de B); la tabla escribe 3.
  for (const [et, want] of [['A,2;B,3,A;C,4,A%2C%20B', 2], ['A,2;B,3,A;C,4,A%2C%20B;D,2,B%2C%20C;E,1,A%2C%20D', 4]]) {
    const { docs } = docsOf(`ep=roy-pert&ee=own&et=${et}&sd=1`, 'es');
    const d = docs[0];
    const pl = itemBlocks(d.rubric, 'pert', 'pert').filter((b) => b.p).pop().p;
    assert.match(pl, new RegExp(`que representa / ${want}, con`), et);
    // La ROY del mismo examen: las inmediatas más las uniones con Inicio y Fin.
    const rl = itemBlocks(d.rubric, 'roy', 'roy').filter((b) => b.p).pop().p;
    assert.equal(Number(/\/ (\d+)\. /.exec(rl)[1]), d.values.roy.arcs.length);
  }
});

test('F6a A5 · sucesos con la red PERT del alumno (revisión F2): la línea es la de su red, con la de la solución como referencia', () => {
  const own = docsOf('ep=pert-times-succ&sd=1', 'es').docs[0];
  const ev = itemBlocks(own.rubric, 'times', 'events').find((b) => b.p && /^Cada casilla/.test(b.p)).p;
  const n = Object.keys(own.values.times).filter((k) => /^e\d+\.(TE|TL|slack)$/.test(k)).length;
  const m = /^Cada casilla de la red del alumno vale lo mismo: (≈ )?([\d,]+) entre sus casillas, tres por suceso\. Con la red de referencia de la solución, (\d+) casillas: (≈ )?([\d,]+) cada una\.$/.exec(ev);
  assert.ok(m, ev);
  const pts = own.points.times.items.events;
  assert.ok(Math.abs(numOf('es', m[2]) - pts) < 1e-9);
  assert.equal(Number(m[3]), n);
  assert.ok(Math.abs(numOf('es', m[5]) - pts / n) < 0.0006);
  assert.match(itemBlocks(own.rubric, 'succ', 'succ').filter((b) => b.p).pop().p, /^Cada suceso de la red del alumno del que sale algo/);
  // Sin red del alumno (la red PERT dada), la línea de siempre, con sus casillas.
  const given = docsOf('ep=times-succ&sd=1', 'es').docs[0];
  assert.match(itemBlocks(given.rubric, 'times', 'events').find((b) => b.p && /^Cada casilla/.test(b.p)).p, new RegExp(`^Cada casilla vale .* entre ${Object.keys(given.values.times).filter((k) => /^e\d+\.(TE|TL|slack)$/.test(k)).length} casillas\\)`));
  assert.match(itemBlocks(given.rubric, 'succ', 'succ').filter((b) => b.p).pop().p, new RegExp(`entre ${Object.keys(given.values.succ).length} sucesos\\)`));
});

test('F6a A5 · críticas, desfases, detective, sucesos y valores: las mitades y los recuentos', () => {
  const { docs } = docsOf('ep=det-pert-times-floats-succ-tcl&lv=hard&sd=12', 'es');
  const d = docs[0];
  const last = (part, item) => itemBlocks(d.rubric, part, item).filter((b) => b.p).pop().p;
  const crit = last('floats', 'critical');
  const half = d.points.floats.items.critical / 2;
  assert.match(crit, new RegExp(`\\(${Object.keys(d.values.times).filter((k) => /\.ES$/.test(k)).length} actividades\\)`));
  assert.ok(Math.abs(numOf('es', /Caminos: (≈ )?([\d,]+)/.exec(crit)[2]) - half) < 0.0006);
  assert.ok(Math.abs(numOf('es', /resta (≈ )?([\d,]+)/.exec(crit)[2]) - half / d.values.floats.paths.length) < 0.0006);
  const det = last('det', 'det');
  assert.match(det, new RegExp(`entre ${d.values.det.errors.length} errores`));
  assert.match(last('succ', 'succ'), new RegExp(`Con la red de referencia de la solución, ${Object.keys(d.values.succ).length} sucesos`));
  assert.match(last('tcl', 'moments'), new RegExp(`entre ${2 * Object.keys(d.values.tcl).filter((k) => /^[^r].*\.te$/.test(k)).length} valores`));
  assert.match(last('tcl', 'path'), /^Vale /);
  const lag = docsOf('ep=lag&lv=medium&sd=5', 'es').docs[0];
  const lc = itemBlocks(lag.rubric, 'lag', 'lagCrit').filter((b) => b.p).pop().p;
  const lh = lag.points.lag.items.lagCrit / 2;
  assert.ok(Math.abs(numOf('es', /vale (≈ )?([\d,]+) y cada relación falsa/.exec(lc)[2]) - lh / lag.values.lag.critRels.length) < 0.0006);
});

test('F6a A5 (revisión F9) · cada número, contado aparte de numLine: críticas, desfases, detective, mínimo de ficticias, valores y la ROY de una tabla contada a mano', () => {
  const lastNum = (d, part, item) => itemBlocks(d.rubric, part, item).filter((b) => b.p && /^(Cada|Vale|Todo|Nota|Correcta|Actividades)/.test(b.p)).pop().p;
  const near = (txt, re, want, msg) => { const m = re.exec(txt); assert.ok(m, `${msg}: ${txt}`); assert.ok(Math.abs(numOf('es', m[m.length - 1]) - want) < 0.0006, `${msg}: ${txt} (${want})`); };
  // Críticas: {v} = mitad / actividades.
  const f = docsOf('ep=times-floats&lv=medium&sd=7', 'es').docs[0];
  const acts = Object.keys(f.values.times).filter((k) => /\.ES$/.test(k)).length;
  const ch = f.points.floats.items.critical / 2;
  near(lastNum(f, 'floats', 'critical'), /^Actividades: (≈ )?(\d+(?:,\d+)?)/, ch, 'crit half');
  near(lastNum(f, 'floats', 'critical'), /, (≈ )?(\d+(?:,\d+)?) por cada marca bien/, ch / acts, 'crit v');
  // Desfases: actividades y relaciones críticas.
  const g = docsOf('ep=lag&lv=medium&sd=5', 'es').docs[0];
  const la = Object.keys(g.values.lag).filter((k) => /\.ES$/.test(k)).length;
  const lh = g.points.lag.items.lagCrit / 2;
  const lc = lastNum(g, 'lag', 'lagCrit');
  assert.match(lc, new RegExp(`\\(${la} actividades\\)`));
  near(lc, /^Actividades: (≈ )?(\d+(?:,\d+)?)/, lh, 'lagCrit half');
  near(lc, /, (≈ )?(\d+(?:,\d+)?) por cada marca bien/, lh / la, 'lagCrit v');
  near(lc, /Relaciones: (≈ )?(\d+(?:,\d+)?)/, lh, 'lagCrit half 2');
  // Detective, mínimo de ficticias, leer, discreta y réplicas.
  const d = docsOf('ep=det-minDummy-read-disc-rep&sd=4', 'es').docs[0];
  const P = d.points;
  const ne = d.values.det.errors.length;
  const dl = lastNum(d, 'det', 'det');
  assert.match(dl, new RegExp(`entre ${ne} errores`));
  near(dl, /^Cada error vale (≈ )?(\d+(?:,\d+)?)/, P.det.pts / ne, 'det v');
  near(dl, /la mitad \((≈ )?(\d+(?:,\d+)?)\)/, P.det.pts / ne / 2, 'det h');
  near(dl, /falsa alarma resta (≈ )?(\d+(?:,\d+)?)/, P.det.pts / ne / 2, 'det h2');
  near(lastNum(d, 'minDummy', 'minDummy'), /^Todo o nada: (≈ )?(\d+(?:,\d+)?)/, P.minDummy.pts, 'minDummy');
  const keys = (part, re) => Object.keys(d.values[part]).filter((k) => re.test(k)).length;
  for (const [part, item, re] of [['read', 'questions', /^q\./], ['disc', 'combos', /^c\d+\./], ['disc', 'crit', /^[^c][^.]*\.crit$/], ['rep', 'reps', /^r\d+\.T$/], ['rep', 'marks', /^r\d+\.crit$/], ['rep', 'crit', /^(?!r\d+\.)[^.]+\.crit$/]]) {
    const n = keys(part, re);
    const line = lastNum(d, part, item);
    assert.match(line, new RegExp(`entre ${n} valores`), `${part}.${item}`);
    near(line, /^Cada valor pedido vale (≈ )?(\d+(?:,\d+)?)/, P[part].items[item] / n, `${part}.${item}`);
  }
  for (const [part, item] of [['read', 'pT'], ['read', 'crit'], ['disc', 'mean'], ['disc', 'pT'], ['rep', 'pT']]) near(lastNum(d, part, item), /^Vale (≈ )?(\d+(?:,\d+)?)/, P[part].items[item], `${part}.${item}`);
  // ROY de una tabla contada a mano: A; B: A; C: A, B (A redundante); D: B → inmediatas B←A, C←B, D←B (3), Inicio → A (1),
  // C y D → Fin (2): 6.
  const r = docsOf('ep=roy&ee=own&et=A,2;B,3,A;C,4,A%2C%20B;D,2,B&sd=1', 'es').docs[0];
  const rl = lastNum(r, 'roy', 'roy');
  assert.match(rl, /\/ 6\. /);
  // Una red sin la flecha Inicio → B (B tiene predecesora A, pero se llega a ella desde Inicio por A): roycheck no da
  // por buena la unión que falta. Sin predecesoras: A y B; Inicio → A → B → C, D: le falta una unión, no es un acierto.
  const proj = PR.parse([{ id: 'A', name: '', duration: '2', links: '' }, { id: 'B', name: '', duration: '3', links: '' }, { id: 'C', name: '', duration: '4', links: 'A, B' }], 'pred').project;
  const rc = RC.diagnose(proj, { nodes: ['_S', 'A', 'B', 'C', '_E'].map((id) => ({ id })), arcs: [{ from: '_S', to: 'A' }, { from: 'A', to: 'B' }, { from: 'B', to: 'C' }, { from: 'A', to: 'C' }, { from: 'C', to: '_E' }] });
  assert.ok(rc.issues.some((x) => x.code === 'startMissing' || x.code === 'falsePrecedence'), JSON.stringify(rc.issues));
  near(rl, /^Nota: (≈ )?(\d+(?:,\d+)?) ×/, r.points.roy.pts, 'roy pts');
  near(rl, /como mucho/.test(rl) ? /Con un ciclo, (≈ )?(\d+(?:,\d+)?) como mucho/ : /x^/, r.points.roy.pts / 2, 'roy half');
});

// ---------- A6 y A7 ----------

test('F6a A6 · con «Probabilidad» (con sus medias) y «Tiempos» u «Holguras», las medias van delante y el resto de la parte en su sitio; los puntos suman lo de siempre', () => {
  for (const lang of ['es', 'en']) {
    for (const [hash, order] of [
      ['ep=times-floats-tcl&sd=4', [['tcl', 1], ['times'], ['floats'], ['tcl', 2]]],
      ['ep=floats-tcl&sd=4', [['tcl', 1], ['floats'], ['tcl', 2]]],
      // Con el enunciado, las medias van tras él: a, m y b están en su parte (revisión F5).
      ['ep=stmt-times-tcl&sd=4', [['stmt'], ['tcl', 1], ['times'], ['tcl', 2]]],
      ['ep=times-tcl&eq=tcl.path-tcl.project-tcl.prob-tcl.deadline&sd=4', [['tcl'], ['times']]],
      ['ep=tcl-read&sd=4', [['tcl'], ['read']]],
      ['ep=times-floats-tcl&eq=tcl.moments&sd=4', [['times'], ['floats'], ['tcl']]],
    ]) {
      const d = docsOf(hash, lang).docs[0];
      for (const doc of ['student', 'solution', 'rubric']) {
        const marks = d[doc].filter((b) => b.part && b.title);
        assert.deepEqual(marks.map((b) => (b.piece ? [b.part, b.piece] : [b.part])), order, `${lang} ${hash} ${doc}`);
        const tcl = marks.filter((b) => b.part === 'tcl');
        if (tcl.length) assert.ok(Math.abs(tcl.reduce((t, b) => t + b.pts, 0) - d.points.tcl.pts) < 1e-9);
        if (tcl.length === 2) {
          assert.equal(tcl[0].title, I.t(lang, 'exam.part.tclMoments'));
          assert.equal(tcl[0].pts, d.points.tcl.items.moments);
        }
      }
      // Las medias, en la primera pieza; ninguna pregunta de medias en la segunda.
      const s = d.student;
      if (order[0][1] === 1) {
        const i = markIdx(s, 'tcl', 1); const j = s.findIndex((b, k) => k > i && b.part && b.title);
        assert.ok(s.slice(i, j).some((b) => b.p === I.t(lang, 'exam.ask.moments')));
        const k2 = markIdx(s, 'tcl', 2);
        assert.ok(!s.slice(k2).some((b) => b.p === I.t(lang, 'exam.ask.moments')));
      }
    }
  }
});

test('F6a A7 · hojas para dibujar solo con una parte que dibuja; el examen por defecto, sin enlace, QR ni hojas', () => {
  // «Sobre tu red PERT» sin la parte PERT (enunciado con sucesos o sucesores) también dibuja (revisión F6).
  for (const [ep, want] of [['times-floats', 0], ['roy', 1], ['pert-times', 1], ['det', 1], ['tcl-read', 0], ['lag', 0],
    ['stmt-times', 1], ['stmt-succ', 1], ['stmt-times&eq=times.events', 0], ['stmt-floats', 0]]) {
    const d = docsOf(`ep=${ep}&sd=4`).docs[0];
    assert.equal(d.student.filter((b) => b.annex === 'grid').length, want, ep);
  }
  const def = docsOf('sd=4').docs[0];
  assert.equal(def.student.filter((b) => 'link' in b || b.annex === 'grid').length, 0);
});
