/*
 * core/examown — la tabla propia del examen (spec f5g-tabla-examen; plan P1–P3 y P-A a P-C; análisis A2, A5 y A7; T003).
 * Sin DOM ni azar; el núcleo no tiene idioma: códigos, y la página pone los textos.
 *   FIELDS: id, duration, links, a, m, b (lo que se escribe, como texto).
 *   parse(rows) → { ok, empty, amb, acts: [{ id, d, preds, a?, m?, b? }], project, errors: [{ code, row, ids }] }
 *     Duración entera de 0 a 99 (P-A); a, m y b de 0 a 99 con dos decimales como mucho, en todas las filas o en
 *     ninguna, a ≤ m ≤ b; con ellos, d = tₑ a dos decimales (solo para enseñarla). Estructura con core/project
 *     (identificadores, reservados, repetidos, predecesoras desconocidas, ciclo). Como mucho MAX_ROWS filas.
 *   encode(rows) / decode(text): el valor de et en examen.html (filas con «;», campos con «,», cada campo con
 *     encodeURIComponent; sin los campos vacíos del final). decode da null si no vale (A7: ET_MAX, MAX_ROWS, topes).
 *   allowed(t, { level, seed, tcl }) → { parts: { parte: true | código }, stmtSeed, plan, exact } (P2):
 *     read y disc → own; tcl y rep sin a, m y b → noAmb; tcl → flat, tie o roundCrit (A1), rep → flat; minDummy →
 *     notExact; stmt → zero (una duración 0), mDec (con a, m y b, una m que no es entera ≥ 1; A2) o stmt (no sale en
 *     STMT_TRIES semillas desde la del examen). plan: probabilidad y plazo de la semilla (probgen.planOf; P-B).
 *   base(t, o, al) → el proyecto del modelo A, como series.exercise o fromTcl: duraciones (con a, m y b, la m, como los
 *     ejemplos de Klastorin y Hillier) y, con a, m y b, el ejercicio TCL con el plazo y la probabilidad de al.plan.
 *   pasteRows(text): filas de una hoja de cálculo (con a, m y b si hay cinco columnas o más con tres números).
 *   fromState(state) / fromLink(text) / fromXml(text, opts) → { ok, rows, warnings, error, rels? } (P3, P-C); rels: las
 *     relaciones que no son FC sin desfase, canónicas.
 *   studentLink(t, lang, nota): el enlace del alumno (análisis A3): la ruta guiada con la tabla o, con a, m y b, M6.
 * Las familias de examen.html (series, probgen, stmtgen, urlstate, examples, stochex, gpr, gprex, mspdi) se piden al usarlas.
 */
(function (root) {
  'use strict';

  const isNode = typeof module !== 'undefined' && module.exports;
  const req = (f, k) => (isNode ? require(f) : root.PNL[k]);
  const PR = req('./project.js', 'project');
  const GR = () => req('./grade.js', 'grade');
  const MD = () => req('./mindummy.js', 'mindummy');
  const SR = () => req('./series.js', 'series');
  const PG = () => req('./probgen.js', 'probgen');
  const G = () => req('./generator.js', 'generator');
  const U = () => req('./urlstate.js', 'urlstate');
  const EX = () => req('./examples.js', 'examples');
  const SX = () => req('./stochex.js', 'stochex');
  const GP = () => req('./gpr.js', 'gpr');
  const GX = () => req('./gprex.js', 'gprex');
  const MS = () => req('./mspdi.js', 'mspdi');

  const FIELDS = ['id', 'duration', 'links', 'a', 'm', 'b'];
  const AMB = ['a', 'm', 'b'];
  const MAX_ROWS = 16;
  const DUR_MAX = 99;
  const ET_MAX = 2000;
  const STMT_TRIES = 40;
  const FIELD_MAX = { id: 8, duration: 12, links: 200, a: 12, m: 12, b: 12 };
  // F5j: «Desfases» lleva su propia tabla generada: con la tabla propia, siempre se puede marcar.
  const PARTS = ['stmt', 'roy', 'pert', 'det', 'times', 'floats', 'minDummy', 'succ', 'tcl', 'read', 'disc', 'rep', 'lag'];
  const APP = 'https://josemagalan.github.io/project-network-lab/cpm.html';
  const EPS = 1e-9;

  const str = (v) => (v == null ? '' : String(v));
  const normId = (v) => str(v).trim().toUpperCase();
  const blank = (r) => FIELDS.every((f) => !str(r && r[f]).trim());
  const r2 = (x) => Math.round(x * 100) / 100;
  /** Duración: entero de 0 a DUR_MAX; null si no vale. */
  function intOf(v) {
    const s = str(v).trim();
    if (!/^\d{1,3}$/.test(s)) return null;
    const n = Number(s);
    return n <= DUR_MAX ? n : null;
  }
  /** a, m o b: de 0 a DUR_MAX con dos decimales como mucho, con coma o punto; null si está vacío, NaN si no vale. */
  function numOf(v) {
    const s = str(v).trim().replace(',', '.');
    if (!s) return null;
    if (!/^\d{1,2}(\.\d{1,2})?$/.test(s)) return NaN;
    return Number(s);
  }

  // ---------- la tabla (P1) ----------
  function parse(rows) {
    const list = Array.isArray(rows) ? rows : [];
    const used = list.map((r, i) => ({ r: r || {}, i })).filter((x) => !blank(x.r));
    const out = { ok: false, empty: !used.length, amb: false, acts: [], project: null, errors: [] };
    if (out.empty) return out;
    const errors = [];
    if (used.length > MAX_ROWS) errors.push({ code: 'tooMany', row: null, ids: [] });
    const amb = used.some(({ r }) => AMB.some((f) => str(r[f]).trim()));
    out.amb = amb;
    const num = {};
    for (const { r, i } of used) {
      const id = normId(r.id);
      if (amb) {
        const v = AMB.map((f) => numOf(r[f]));
        if (v.some((x) => x === null)) errors.push({ code: 'ambPartial', row: i, ids: [id] });
        else if (v.some((x) => Number.isNaN(x))) errors.push({ code: 'badAmb', row: i, ids: [id] });
        else if (!(v[0] <= v[1] && v[1] <= v[2])) errors.push({ code: 'ambOrder', row: i, ids: [id] });
        else num[i] = { a: v[0], m: v[1], b: v[2], d: r2((v[0] + 4 * v[1] + v[2]) / 6) };
      } else {
        const d = intOf(r.duration);
        if (d === null) errors.push({ code: 'badDuration', row: i, ids: [id] });
        else num[i] = { d };
      }
    }
    // La estructura, con core/project: las filas con algo escrito, con una duración que vale (la nuestra va aparte).
    const pr = PR.parse(list.map((r) => (blank(r) ? { id: '', duration: '', links: '' } : { id: str(r.id), name: '', duration: '0', links: str(r.links) })), 'pred');
    for (const e of pr.report.errors) if (e.code !== 'tooMany') errors.push(e);
    out.errors = errors.sort((x, y) => (x.row == null ? Infinity : x.row) - (y.row == null ? Infinity : y.row));
    if (errors.length) return out;
    const rowOf = Object.fromEntries(used.map(({ r, i }) => [normId(r.id), i]));
    out.acts = pr.project.activities.map((a) => Object.assign({ id: a.id, preds: pr.project.preds[a.id].slice() }, num[rowOf[a.id]]));
    out.project = PR.parse(out.acts.map((a) => ({ id: a.id, name: '', duration: String(a.d), links: a.preds.join(', ') })), 'pred').project;
    out.ok = true;
    return out;
  }

  // ---------- el enlace de examen.html (P1; A7) ----------
  function encode(rows) {
    return (rows || []).map((r) => {
      const f = FIELDS.map((k) => encodeURIComponent(str(r && r[k]).slice(0, FIELD_MAX[k])));
      while (f.length > 1 && f[f.length - 1] === '') f.pop();
      return f.join(',');
    }).join(';');
  }
  function decode(text) {
    const s = str(text);
    if (!s || s.length > ET_MAX) return null;
    const lines = s.split(';');
    if (lines.length > MAX_ROWS) return null;
    const rows = [];
    for (const line of lines) {
      const f = line.split(',');
      if (f.length > FIELDS.length) return null;
      const row = {};
      for (let k = 0; k < FIELDS.length; k++) {
        let v = '';
        try { v = decodeURIComponent(f[k] == null ? '' : f[k]); } catch { return null; }
        if (v.length > FIELD_MAX[FIELDS[k]]) return null;
        row[FIELDS[k]] = v;
      }
      rows.push(row);
    }
    return rows;
  }

  // ---------- lo que permite la tabla (P2) ----------
  const tclRows = (t) => t.acts.map((a) => ({ id: a.id, a: a.a, m: a.m, b: a.b, preds: a.preds.slice() }));
  /** Las filas de series (las de fromRows y fromTcl): con a, m y b, la duración es la m. */
  const seriesRows = (t) => t.acts.map((a) => ({ id: a.id, name: '', duration: String(t.amb ? a.m : a.d), links: a.preds.join(', ') }));
  /** ¿Cambian las críticas con las medias a dos decimales frente a las exactas? (como series.question; análisis A1) */
  function roundCrit(t) {
    const sol = (d) => GR().solve(PR.parse(t.acts.map((a) => ({ id: a.id, name: '', duration: String(d(a)), links: a.preds.join(', ') })), 'pred').project).cpm;
    const x = sol((a) => Math.round(r2((a.a + 4 * a.m + a.b) / 6) * 100));
    const y = sol((a) => a.a + 4 * a.m + a.b);
    const same = (p, q) => JSON.stringify(p) === JSON.stringify(q);
    return !same(x.critical, y.critical) || !same(x.criticalPaths.map((p) => p.acts), y.criticalPaths.map((p) => p.acts));
  }
  const memo = new Map();
  const MEMO_MAX = 64;
  const remember = (k, f) => {
    if (!memo.has(k)) { if (memo.size >= MEMO_MAX) memo.delete(memo.keys().next().value); memo.set(k, f()); }
    return memo.get(k);
  };
  const keyOf = (t) => JSON.stringify(t.acts);
  /** Solo la estructura (identificadores y predecesoras): el mínimo de ficticias no depende de las duraciones (revisión, F5). */
  /** El mínimo de ficticias de un proyecto, guardado por su estructura: lo comparten allowed y core/exam (ronda 2, N1). */
  const mdMemo = new Map();
  function mdOf(project) {
    const k = JSON.stringify(project.activities.map((a) => [a.id, project.preds[a.id]]));
    if (!mdMemo.has(k)) { if (mdMemo.size >= 16) mdMemo.delete(mdMemo.keys().next().value); mdMemo.set(k, MD().solve(project)); }
    return mdMemo.get(k);
  }
  const seedNext = (s, k) => 1 + ((s - 1 + k) % 999999);
  /** ¿Se puede escribir el enunciado? La primera semilla desde seed con la que sale (null si ninguna en STMT_TRIES). */
  function stmtSeed(t, level, seed, tcl) {
    const sg = isNode || (root.PNL && root.PNL.stmtgen);
    if (!sg) return undefined;   // en la página, sin la familia del enunciado todavía: no se sabe
    for (let k = 0; k < STMT_TRIES; k++) {
      const s = seedNext(seed, k);
      if (SR().stmtOf({ level, seed: s, rows: seriesRows(t), tcl: tcl ? { rows: tclRows(t) } : null })) return s;
    }
    return null;
  }
  /** o.fit (revisión, F11; lo mide la página con el dibujo de las redes): { aon, aoa }, si caben en papel a 8 pt. */
  function allowed(t, o) {
    const level = o.level; const seed = o.seed; const tcl = !!o.tcl;
    const fit = o.fit || null;
    return remember(`${keyOf(t)}|${level}|${seed}|${tcl}|${JSON.stringify(fit)}`, () => {
      const parts = Object.fromEntries(PARTS.map((p) => [p, true]));
      parts.read = 'own'; parts.disc = 'own';
      let plan = null;
      if (!t.amb) { parts.tcl = 'noAmb'; parts.rep = 'noAmb'; } else {
        const ck = PG().tclCheck(tclRows(t));
        if (!ck.ok) parts.tcl = ck.reason;
        else if (roundCrit(t)) parts.tcl = 'roundCrit';
        if (ck.e.var > EPS) plan = PG().planOf(ck.e, seed, null);
        else parts.rep = 'flat';
        if (!plan && parts.tcl === true) parts.tcl = 'flat';
      }
      const exact = mdOf(t.project).exact;
      if (!exact) parts.minDummy = 'notExact';
      if (fit && !fit.aon) parts.roy = 'paper';
      if (fit && !fit.aoa) parts.pert = 'paper';
      let sSeed = null;
      if (!t.amb && t.acts.some((a) => a.d < 1)) parts.stmt = 'zero';
      else if (t.amb && t.acts.some((a) => !(Number.isInteger(a.m) && a.m >= 1))) parts.stmt = 'mDec';
      else {
        sSeed = stmtSeed(t, level, seed, tcl);
        if (sSeed === null) parts.stmt = 'stmt';
      }
      return { parts, stmtSeed: sSeed == null ? null : sSeed, plan, exact };
    });
  }

  /** El proyecto del modelo A: como series.exercise (con el nivel y la semilla del enunciado) o fromTcl. */
  function base(t, o, al) {
    const tcl = t.amb && o.tcl && al.plan
      ? PG().fromRows(tclRows(t), { deadline: al.plan.deadline, prob: al.plan.prob, meta: { level: 'own', example: null, sd: o.seed, sdUsed: o.seed } })
      : null;
    const seed = al.stmtSeed == null ? o.seed : al.stmtSeed;
    return { level: o.level, seed, gv: G().VERSION, rows: seriesRows(t), info: null, tcl };
  }

  // ---------- pegar (P7) ----------
  function pasteRows(text) {
    const lines = str(text).split(/\r?\n/).filter((l) => l.trim());
    if (!lines.length) return [];
    const sep = lines.some((l) => l.includes('\t')) ? '\t' : ';';
    const cells = lines.map((l) => l.split(sep).map((c) => c.trim()));
    const isNum = (c) => /^\d+([.,]\d+)?$/.test(str(c).trim());
    const ambRow = (c) => c.length >= 5 && isNum(c[1]) && isNum(c[2]) && isNum(c[3]);
    if (cells.filter((c) => c.length >= 4).some(ambRow) || (cells.length > 1 && cells.slice(1).some(ambRow))) {
      const body = ambRow(cells[0]) ? cells : cells.slice(1);
      return body.map((c) => ({ id: c[0] || '', duration: '', links: c[4] || '', a: c[1] || '', m: c[2] || '', b: c[3] || '' }));
    }
    return PR.parsePasted(text).map((r) => ({ id: r.id, duration: r.duration, links: r.links, a: '', m: '', b: '' }));
  }

  // ---------- traer de fuera (P3) ----------
  const plain = (rows) => rows.map((r) => ({ id: str(r.id), duration: str(r.duration), links: str(r.links), a: '', m: '', b: '' }));
  const tooMany = (rows) => rows.filter((r) => !blank(r)).length > MAX_ROWS;
  /** Las filas de precedencias generalizadas, si todas sus relaciones son FC sin desfase; si no, las que sobran. */
  function fromGpr(rows) {
    const p = GP().parse(rows);
    if (!p.project) return { ok: false, error: 'badTable' };
    const bad = p.project.rels.filter((x) => x.type !== 'FS' || Math.abs(x.lag) > EPS);
    // Las que sobran, canónicas (FS, SS, FF, SF): la página las escribe con los nombres de su idioma.
    if (bad.length) return { ok: false, error: 'rels', rels: bad.map((x) => ({ from: x.from, to: x.to, type: x.type, lag: x.lag })) };
    const preds = Object.fromEntries(p.project.activities.map((a) => [a.id, []]));
    for (const x of p.project.rels) preds[x.to].push(x.from);
    return { ok: true, rows: p.project.activities.map((a) => ({ id: a.id, duration: str(a.d), links: preds[a.id].join(', '), a: '', m: '', b: '' })) };
  }
  function done(rows, warnings) {
    if (tooMany(rows)) return { ok: false, error: 'tooMany' };
    return { ok: true, rows, warnings: warnings || [] };
  }
  const named = (rows) => rows.some((r) => str(r.name).trim());
  function fromState(s) {
    const w = [];
    if (s.v === 'route' || s.v === 'work' || !s.v) {
      let rows; let mode = s.mode;
      if (s.t && s.t.some((r) => !blank({ id: r.id, duration: r.duration, links: r.links }))) rows = s.t;
      else {
        const e = EX().get(s.ex) || EX().get('ej6');
        rows = e.rows.map((r) => ({ id: r.id, name: r.name ? 'x' : '', duration: e.structureOnly ? '' : str(r.duration), links: r.links }));
        mode = e.mode;
        if (e.structureOnly) w.push({ code: 'noDur' });
      }
      if (named(rows)) w.push({ code: 'names' });
      // Con posteriores, se pasa a predecesoras (si la tabla vale; si no, tal cual, y la tabla propia dice qué falla).
      if (mode === 'succ') {
        const so = PR.blankDurations(rows);
        const p = PR.parse(rows, 'succ', { structureOnly: so }).project;
        if (p) rows = PR.toRows(p, 'pred').map((r) => Object.assign(r, { duration: so ? '' : r.duration }));
      }
      return done(plain(rows), w);
    }
    if (s.v === 'unc') {
      let rows;
      if (s.ue === 'own' && s.ut) {
        rows = s.ut.rows;
        // Con posteriores (revisión, F8), se pasa a predecesoras, como en el taller (si la estructura vale).
        if (s.ut.mode === 'succ') {
          // Las filas en blanco se saltan, como en el laboratorio (ronda 2, N2).
          rows = rows.filter((r) => [r.id, r.links, r.a, r.m, r.b].some((v) => str(v).trim()));
          const p = PR.parse(rows.map((r) => ({ id: str(r.id), name: '', duration: '1', links: str(r.links) })), 'succ').project;
          if (p) { const back = Object.fromEntries(PR.toRows(p, 'pred').map((r) => [r.id, r.links])); rows = rows.map((r) => Object.assign({}, r, { links: back[normId(r.id)] != null ? back[normId(r.id)] : '' })); }
          else return { ok: false, error: 'badTable' };
        }
      } else {
        const e = SX().get(s.ue) || SX().get('mec');
        if (e.m6only || e.rows[0].disc) return { ok: false, error: 'uncKind' };
        rows = e.rows.map((r) => ({ id: r.id, name: 'x', a: r.a, m: r.m, b: r.b, links: r.links }));
      }
      if (named(rows)) w.push({ code: 'names' });
      return done(rows.map((r) => ({ id: str(r.id), duration: '', links: str(r.links), a: str(r.a), m: str(r.m), b: str(r.b) })), w);
    }
    if (s.v === 'gpr') {
      const rows = s.qe === 'own' && s.qt ? s.qt : (GX().get(s.qe) || GX().get('fc')).rows;
      const g = fromGpr(rows);
      if (!g.ok) return g;
      if (named(rows)) w.push({ code: 'names' });
      return done(g.rows, w);
    }
    return { ok: false, error: 'labView' };
  }
  /** Un enlace del laboratorio (cpm.html#…), sin abrirlo. */
  function fromLink(text) {
    const s = str(text).trim();
    const m = /^(?:https?:\/\/[^\s#?]+\/)?cpm[.]html(?:\?[^#\s]*)?#(\S*)$/.exec(s);
    if (!m) return { ok: false, error: 'notLab' };
    const d = U().decode(m[1]);
    if (!d || !d.state) return { ok: false, error: 'notLab' };
    // Un enlace cortado o dañado: decode da los valores por defecto (revisión, F9); no se carga.
    if (d.warning === 'malformed') return { ok: false, error: 'badTable' };
    return fromState(d.state);
  }
  /** Un .xml de MS Project o ProjectLibre (con core/mspdi de la F5f; P-C: los recursos se quedan fuera con aviso). */
  function fromXml(text, opts) {
    const r = MS().read(text, opts);
    if (!r.ok) return { ok: false, error: r.error === 'tooMany' ? 'tooMany' : 'xml', xml: r.error, ids: r.ids };
    const w = (r.warnings || []).filter((x) => x.code !== 'resDropped').map((x) => ({ code: 'xml', xml: x.code, ids: x.ids }));
    if (r.view === 'gpr') {
      const g = fromGpr(r.rows);
      return g.ok ? done(g.rows, w) : g;
    }
    if (r.view === 'rs') w.push({ code: 'resDropped' });
    if (named(r.rows)) w.push({ code: 'names' });
    return done(r.rows.map((x) => ({ id: str(x.id), duration: str(x.duration != null ? x.duration : x.d), links: str(x.links), a: '', m: '', b: '' })), w);
  }

  // ---------- el enlace del alumno (análisis A3) ----------
  function studentLink(t, lang, nota) {
    const L = lang === 'en' ? 'en' : 'es';
    // F6d (revisión, 1): sin nota, el laboratorio abre la del idioma; solo se omite cuando coincide con ella en inglés (QR
    // más corto, como antes). Con lang=es va siempre: nota=en ya no es lo que se abre sin ella.
    const nt = nota === 'es' ? '&nota=es' : (L === 'es' ? '&nota=en' : '');
    if (!t.amb) {
      const enc = (v) => encodeURIComponent(v);
      const tt = t.acts.map((a) => [enc(a.id), String(a.d), a.preds.map(enc).join('%20'), ''].join(',')).join(';');
      return `${APP}#v=route&t=${tt}&lang=${L}${nt}`;
    }
    const ut = { mode: 'pred', rows: t.acts.map((a) => ({ id: a.id, name: '', a: String(a.a), m: String(a.m), b: String(a.b), links: a.preds.join(', ') })) };
    const h = U().encode(Object.assign(U().defaults(), { v: 'unc', um: 'm6', ue: 'own', ut, lang: L, nota: nota === 'es' ? 'es' : 'en' }));
    return `${APP}${h}`;
  }

  const api = { FIELDS, MAX_ROWS, DUR_MAX, ET_MAX, STMT_TRIES, FIELD_MAX, parse, encode, decode, allowed, base, pasteRows, mdOf,
    fromState, fromLink, fromXml, studentLink, _: { roundCrit, stmtSeed, seriesRows, tclRows } };
  root.PNL = root.PNL || {};
  root.PNL.examown = api;
  if (isNode) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
