'use strict';
// F5k · detalles tras la F5j (spec f5k-detalles): la parte «Holguras» del proyecto común como en la F5j (K4–K6) y
// «Exportar» en la red de desfases del examen (K1–K2). Las comprobaciones van contra fuentes independientes: la tabla en
// blanco del propio documento, los valores de la solución, un corrector a mano y el SVG de la red.
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');

const EA = require('../js/exam-app.js');
const E = require('../js/core/exam.js');
const NS = require('../js/views/net-svg.js');
const CS = require('../js/views/chart-svg.js');
const I = require('../js/i18n.js');
require('../js/i18n-exam.js');
require('../js/i18n-det.js');
require('../js/i18n-examlag.js');

const docsOf = (hash, lang) => {
  const o = EA.optsOf(EA.load(`#${hash}`, '', lang).state);
  const c = EA.docCtx(lang, lang, { netSvg: NS, chartSvg: CS });
  return { c, docs: E.models(o, c).map((m) => E.document(m, o, c)) };
};
const FL = ['floats', 'sf', 'critical'];
const SUBSETS = [];
for (let mask = 1; mask < 8; mask++) SUBSETS.push(FL.filter((_, i) => mask & (1 << i)));

// ---------- K4: la rúbrica y el ejemplo de «Holguras», con y sin los tiempos ----------

test('F5k K4 · «Holguras» con y sin los tiempos: el criterio de cada apartado y un ejemplo que siembra en una casilla de la tabla en blanco', () => {
  // Tres maneras de estar los tiempos: la parte «Tiempos» con los de las actividades, solo con los de los sucesos, o sin ella.
  const T = [['times-floats', '', true], ['times-floats', 'times.times', false], ['floats', '', false]];
  let examples = 0;
  for (const lang of ['es', 'en']) {
    const R = I.dict[lang].exam.rub;
    for (const [ep, eqT, withT] of T) {
      for (const items of SUBSETS) {
        const eq = [eqT, ...FL.filter((x) => !items.includes(x)).map((x) => `floats.${x}`)].filter(Boolean).join('-');
        for (const [lv, sd] of [['easy', 1], ['medium', 5], ['hard', 9]]) {
          const hash = `ep=${ep}${eq ? `&eq=${eq}` : ''}&lv=${lv}&sd=${sd}`;
          const { c, docs } = docsOf(hash, lang);
          const d = docs[0]; const at = `${lang} ${hash}`;
          const ps = d.rubric.filter((b) => b.p).map((b) => b.p);
          const want = {
            floats: items.includes('floats') ? (withT ? R.floats : R.floatsS) : null,
            sf: items.includes('sf') ? (withT ? R.sf : R.sfS) : null,
            critical: items.includes('critical') ? (withT ? R.critical : items.includes('floats') ? R.criticalF : R.criticalS) : null,
          };
          for (const k of ['floats', 'floatsS', 'sf', 'sfS', 'critical', 'criticalF', 'criticalS']) {
            assert.equal(ps.includes(R[k]), Object.values(want).includes(R[k]), `${at}: ${k}`);
          }
          const ex = d.rubric.find((b) => b.consequent && b.consequent.kind === 'calc');
          const heads = d.student.filter((b) => b.table).map((b) => b.table.head);
          if (!withT) assert.equal(!!ex, items.includes('floats') && items.includes('critical'), `${at}: ejemplo`);
          if (!ex) continue;
          examples++;
          // El ejemplo va en la rúbrica de la parte donde está su casilla: «Tiempos» con los de las actividades; si no, «Holguras».
          const exAt = d.rubric.indexOf(ex);
          assert.equal(d.rubric.slice(0, exAt).reverse().find((b) => b.part).part, withT ? 'times' : 'floats', `${at}: parte del ejemplo`);
          // La casilla sembrada está en una tabla en blanco del alumno: su columna y su fila.
          const [a, f] = ex.consequent.sown.split('.');
          assert.ok(heads.some((h) => h.includes(c.labels[f])), `${at}: ${ex.consequent.sown} no está en la tabla en blanco`);
          assert.ok(d.student.some((b) => b.table && b.table.head.includes(c.labels[f]) && b.table.rows.some((r) => r[0] === a)), `${at}: fila de ${a}`);
        }
      }
    }
  }
  assert.ok(examples > 60, `ejemplos: ${examples}`);
});

// ---------- K5: con los tiempos y sin el apartado «Holguras», las marcas siguen los tiempos del alumno ----------

test('F5k K5 · con «Tiempos» y «Críticas» sin el apartado «Holguras», un corrector a mano: el alumno marca las de tᵢ* = tᵢ con sus tiempos, ninguna marca se cobra dos veces y las arrastradas son las que dice el ejemplo', () => {
  let carriedMarks = 0; let n = 0;
  for (const eq of ['floats.floats-floats.sf', 'floats.floats']) {
    for (const lv of ['easy', 'medium', 'hard']) {
      for (let sd = 1; sd <= 20; sd++) {
        const hash = `ep=times-floats&eq=${eq}&lv=${lv}&sd=${sd}`;
        const d = docsOf(hash, 'es').docs[0];
        const ex = d.rubric.find((b) => b.consequent && b.consequent.kind === 'calc');
        if (!ex) continue;
        n++;
        const { answers, carried, sown } = ex.consequent;
        const V = d.values.times;
        const marked = new Set(answers.crit);
        const markCarried = [];
        for (const a of Object.keys(answers.act)) {
          const isCrit = Math.abs(V[`${a}.LS`] - V[`${a}.ES`]) < 1e-9;
          const exp = Math.abs(Number(answers.act[a].LS) - Number(answers.act[a].ES)) < 1e-9;
          // El alumno coherente marca las de holgura nula con sus tiempos: ninguna marca está mal (no se cobra dos veces).
          assert.equal(marked.has(a), exp, `${hash}: marca de ${a}`);
          if (marked.has(a) !== isCrit) markCarried.push(`${a}.crit`);
        }
        assert.deepEqual(carried.filter((k) => k.endsWith('.crit')).sort(), markCarried.sort(), `${hash}: marcas arrastradas`);
        // Con la HS en el examen: toda HS que el alumno arrastra (distinta de la solución, sin ser la sembrada) está en la lista.
        if (eq === 'floats.floats') {
          const W = d.values.floats;
          const sfCarried = Object.keys(answers.act).filter((a) => Math.abs(Number(answers.act[a].SF) - W[`${a}.SF`]) > 1e-9).map((a) => `${a}.SF`);
          assert.deepEqual(carried.filter((k) => k.endsWith('.SF')).sort(), sfCarried.sort(), `${hash}: HS arrastradas`);
          assert.ok(!carried.some((k) => /\.(TF|FF|IF)$/.test(k)), `${hash}: sin holguras que no se piden`);
        }
        assert.ok(!carried.includes(sown), hash);
        carriedMarks += markCarried.length;
      }
    }
  }
  assert.ok(n > 100, `ejemplos: ${n}`);
  assert.ok(carriedMarks > 0, 'algún ejemplo arrastra marcas');
});

// ---------- K6: lo que no cambia ----------

test('F5k K6 · sin la parte «Holguras», o con «Tiempos» y «Holguras» completas, los exámenes no cambian (huella de e92c9ae)', () => {
  const H = crypto.createHash('sha256');
  const hashes = ['ep=times&lv=easy&sd=3', 'ep=times-floats&lv=medium&sd=5&em=2', 'ep=stmt-times-floats&lv=hard&sd=7', 'ep=times-floats&ee=ej6&sd=2',
    'ep=roy-times&lv=medium&sd=11', 'ep=times-floats&eq=times.events&lv=easy&sd=13', 'ep=pert-times-floats&lv=medium&sd=17&em=2', 'ep=times-floats-tcl&lv=easy&sd=19'];
  for (const lang of ['es', 'en']) for (const h of hashes) {
    for (const d of docsOf(h, lang).docs) H.update(JSON.stringify([d.student, d.solution, d.rubric, d.points, d.values]));
  }
  // F6a: huella renovada (rúbrica con números y reparto, hojas para dibujar, enlace y QR desmarcados por defecto, medias
  // delante con TCL); lo demás, igual que con b842290 (comprobado por partes). Renovada en la revisión de la F6a: frente a
  // 3ca2143, solo las reglas ROY de la rúbrica, las líneas de la red del alumno y las hojas «Sobre tu red PERT».
  // F6c: renovada; sin los pasos de nivel de la traza ROY (y sin rl=1) sale la de antes (comprobado).
  // F6f: renovada; cambian solo los datos internos de la traza y de la solución que van dentro de los documentos (colocar en
  // dos pasos, ejemplos, preguntas y errores típicos de las holguras, rawIF y traps); sin ellos sale la de antes (comprobado).
  // F6g: renovada; cambian los nombres de las ficticias con una actividad F (f1, f2…) y la etapa 4a (una fila de casillas);
  // con los nombres en minúscula en las dos versiones y sin la 4a, sale la de antes (comprobado).
  // F6s: renovada; en inglés, solo cambian los textos de la terminología americana (comillas “ ”, replication, error carried forward, check, Form A; comprobado con eb8a332).
  // R4a: renovada; solo cambian los títulos de los ejemplos, sin «(Ejercicio N)» ni «(Exercise N)» (comprobado palabra a palabra con c1bde11).
  // T6 (traducción): renovada; en inglés solo cambian «the other path» (route), «Backward», «Generalized», «95%» y los enunciados generados (contractors, walk through, commercial, moving company); comparada documento a documento con 1a449c9 (comprobado).
  // T6 (traducción, 2.ª tanda): renovada; en inglés solo cambian la coma de serie y «points»/«full credit» por «marks»; comparada documento a documento con 71b6813 (comprobado).
  assert.equal(H.digest('hex'), '6462dff53dd4c57109eef6a22df05bb4fb4ad291ffaf380d8ff342ece219225c');
});

test('F5k K6 · core/grade sin la opción del examen corrige como siempre (Ejercicios y Moodle): sin «floats», las marcas contra la solución', () => {
  const GR = require('../js/core/grade.js');
  const PR = require('../js/core/project.js');
  const rows = [{ id: 'A', duration: '3', links: '' }, { id: 'B', duration: '2', links: '' }, { id: 'C', duration: '4', links: 'A, B' }];
  const S = GR.solve(PR.parse(rows, 'pred').project);
  // El alumno escribe mal tᵢ* de B (2 en vez de 1): con sus tiempos, B tendría holgura 1 → 1 y la marcaría igual.
  const sheet = { act: {}, dur: '7', crit: ['A', 'C'] };
  for (const a of ['A', 'B', 'C']) {
    const t = S.cpm.times[a];
    sheet.act[a] = { ES: String(t.ES), EF: String(t.EF), LS: String(t.LS), LF: String(t.LF) };
  }
  sheet.act.B.LS = '0'; // tᵢ* − tᵢ = 0: con sus tiempos, B sería crítica
  const plain = GR.grade(S, sheet, ['times', 'critical']).cells;
  assert.equal(plain['B.crit'].expect, false);
  assert.equal(plain['B.crit'].state, 'ok');
  const own = GR.grade(S, sheet, ['times', 'critical'], { tfFromTimes: true }).cells;
  assert.equal(own['B.crit'].expect, true);
  assert.deepEqual(own['B.crit'].uses, ['B.LS', 'B.ES']);
  // Con «floats» en lo que se pide, la opción no cambia nada: manda la HT escrita.
  const withF = GR.grade(S, Object.assign({}, sheet, { act: Object.fromEntries(Object.entries(sheet.act).map(([k, v]) => [k, Object.assign({ TF: k === 'B' ? '1' : '0' }, v)])) }), ['times', 'floats', 'critical'], { tfFromTimes: true }).cells;
  assert.equal(withF['B.crit'].expect, false);
});

// ---------- K1 y K2: TikZ de la red de desfases ----------

const T = require('../js/views/fig-tikz.js');
const lagNet = (blocks) => { const i = blocks.findIndex((b) => b.part === 'lag'); return blocks.slice(i).find((b) => b.svg && b.model); };

test('F5k K1 · el TikZ de la red de desfases: cada etiqueta, un nodo con borde y relleno blanco, al menos del tamaño de su caja y con su texto exacto, después de las flechas; las flechas críticas de la solución, un solo trazo grueso con punta', () => {
  let nets = 0;
  for (const lang of ['es', 'en']) {
    for (const lv of ['easy', 'medium', 'hard']) {
      for (let sd = 1; sd <= 25; sd++) {
        const d = docsOf(`ep=lag&lv=${lv}&sd=${sd}`, lang).docs[0];
        for (const [blocks, sol] of [[d.student, false], [d.solution, true]]) {
          const b = lagNet(blocks); nets++;
          const at = `${lang} ${lv} ${sd} ${sol ? 'solución' : 'enunciado'}`;
          const svgLabs = [...b.svg.matchAll(/<rect [^>]*width="([\d.]+)" height="([\d.]+)" rx="3" fill="#fff"[^>]*\/><text [^>]*>([^<]+)<\/text>/g)];
          assert.ok(svgLabs.length > 0, at);
          const lines = T.toTikz(T.parse(b.svg), { title: 't' }).split('\n');
          const labLines = lines.map((l, i) => [l, i]).filter(([l]) => /^\s*\\node\[draw, pnl line, fill=white, /.test(l));
          assert.deepEqual(labLines.map(([l]) => /\{([^}]*)\};$/.exec(l)[1].replace(/\$-\$/g, '−')), svgLabs.map((x) => x[3]), `${at}: etiquetas`);
          labLines.forEach(([l], k) => {
            const mm = (v) => String(Math.round(Number(v) * 0.035 * 10 * 10) / 10);
            assert.ok(l.includes(`minimum width=\\pnlsc*${mm(svgLabs[k][1])}mm`) && l.includes(`minimum height=\\pnlsc*${mm(svgLabs[k][2])}mm`), `${at}: tamaño ${l}`);
          });
          // Ninguna caja de etiqueta suelta ni ningún texto de etiqueta fuera de su nodo.
          assert.equal(lines.filter((l) => /rounded corners=\\pnlsc\*1\.1mm\] .* rectangle/.test(l)).length, 0, `${at}: cajas sueltas`);
          const lastArrow = Math.max(...lines.map((l, i) => (/-\{Stealth/.test(l) ? i : -1)));
          for (const [, i] of labLines) assert.ok(i > lastArrow, `${at}: la etiqueta, después de las flechas`);
          const thick = lines.filter((l) => /pnl thick/.test(l) && /\\draw/.test(l));
          const bold = (b.svg.match(/stroke-width="3\.6"/g) || []).length;
          assert.equal(thick.length, bold, `${at}: flechas gruesas`);
          for (const l of thick) assert.match(l, /^\s*\\draw\[pnl thick, -\{Stealth\[length=5pt\]\}\] /, `${at}: gruesa con punta`);
          assert.equal(lines.filter((l) => /-\{Stealth/.test(l)).length, (b.svg.match(/marker-end=/g) || []).length, `${at}: una línea por flecha`);
          assert.equal(bold > 0, sol, `${at}: gruesas solo en la solución`);
        }
      }
    }
  }
  assert.equal(nets, 300);
});

test('F5k K2 · en las demás figuras del examen, lo único que cambia en TikZ es el relleno blanco de los rectángulos que lo llevan escrito (las cajas de la ROY)', () => {
  let boxes = 0;
  for (const h of ['ep=roy-pert-times&lv=medium&sd=4', 'ep=roy-tcl-read&lv=hard&sd=8&em=2', 'ep=pert-disc-rep&lv=easy&sd=2', 'ep=succ-floats&ee=ej6&sd=3']) {
    for (const d of docsOf(h, 'es').docs) {
      for (const b of [...d.student, ...d.solution].filter((x) => x.svg)) {
        const lines = T.toTikz(T.parse(b.svg), { title: 't' }).split('\n');
        const white = lines.filter((l) => /fill=white/.test(l));
        const rects = [...b.svg.matchAll(/<rect [^>]*fill="#fff" stroke="[^"]+"[^>]*>/g)].length;
        assert.equal(white.length, rects, `${h}: rellenos blancos`);
        for (const l of white) assert.match(l, /^\s*\\filldraw\[pnl line, fill=white(, rounded corners=[^\]]*)?\] \([-\d.]+,[-\d.]+\) rectangle \([-\d.]+,[-\d.]+\);$/, h);
        // La regla nueva del trazo grueso (3 px o más escritos en el elemento) no toca estas figuras: no tienen ninguno; en
        // las redes, net-svg tampoco escribe clases, así que no hay ninguna línea gruesa; y ningún nodo de etiqueta.
        assert.equal((b.svg.match(/<(polyline|line|path|rect|circle|ellipse|polygon) [^>]*stroke-width="(?:[3-9]|\d{2,})(?:\.\d+)?"/g) || []).length, 0, `${h}: trazos de 3 px`);
        if (b.model && ['aon', 'aoa'].includes(b.model.graph)) assert.equal(lines.filter((l) => /pnl thick/.test(l) && /\\draw|\\node/.test(l)).length, 0, `${h}: ninguna gruesa en las redes`);
        assert.equal(lines.filter((l) => /\\node\[draw/.test(l)).length, 0, `${h}: ningún nodo de etiqueta`);
        boxes += rects;
      }
    }
  }
  assert.ok(boxes > 20);
});
