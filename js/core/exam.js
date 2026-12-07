/*
 * core/exam — el examen completo imprimible (spec f3f-examen-imprimible; plan §0, §3, P1–P3; análisis H1–H4, H7 y H9).
 * Primera parte (T005–T006): las partes y su orden, los apartados, la compatibilidad y los avisos, el detective en el
 * encadenado, el proyecto común y los modelos. Segunda parte (T007–T008): los puntos y los tres documentos.
 * - Partes, en el orden del recorrido (PARTS): enunciado → tabla, construir la ROY y la PERT, detective, tiempos,
 *   holguras y caminos, mínimo de ficticias, sucesores, TCL, «Leer», discretas a mano y réplicas a mano.
 * - Proyecto común (P1): una semilla s que vale para todas las partes marcadas a la vez, buscada desde la del modelo
 *   (s, s + 1…; tope TRIES_EXAM): la tabla del generador para s; con el TCL, «Leer», las discretas y las réplicas, las de
 *   core/probgen para s (probgen.candidate, sin cambios); con las partes que admiten las series, series.question no
 *   nulo (con el TCL, lo determinista con las medias; con el enunciado, que se pueda escribir); con el detective, que
 *   se pueda sembrar. Nada de lo existente cambia de salida.
 * - Detective (H1): con «Construir la ROY», sobre la PERT; con «Construir la PERT», sobre la ROY; con las dos (o con el
 *   enunciado, porque su red daría la tabla; T008), con su propio proyecto (detective.forSeed desde s + 1) y un aviso;
 *   sin construcción, la red que se elija. Con «Tiempos» u
 *   «Holguras», solo errores de red (los de cálculo darían esas respuestas); con un ejemplo sin duraciones, también.
 * - Modelos: el k parte de modelSeed(sd, k) = 1 + ((sd − 1 + k · MODEL_STEP) mod SEED_MAX); si su tabla repite la de un
 *   modelo anterior, sigue buscando. Con un ejemplo citado (EXAMPLES), el modelo A es el ejemplo y los demás, tablas
 *   generadas; las partes que permite cada ejemplo salen de sus datos (partsOf).
 * - Puntos: points (la propuesta: la escala, 10 por defecto, según los apartados que quedan; stmt, minDummy y succ cuentan 1
 *   y roy, pert y det, 2; en pasos de la escala, con el resto a la parte más grande) e itemPoints (los de una parte entre
 *   sus apartados, según su trabajo). F6p: escala 10 (cuartos de punto), 20 (medios) o 100 (enteros): o.scale, SCALES.
 * - document(model, opts, ctx) → { meta, student, solution, rubric, values, points, link }: listas de bloques sin DOM
 *   (marca de parte, apartado de la rúbrica, ejemplo de error consecuente, anexo, enlace, salto, encabezado, párrafo,
 *   cita, tabla con celdas en blanco, dibujo SVG con su modelo y su texto alternativo, recuadro y rejilla). Las cifras
 *   (values) son las del núcleo: lo determinista con grade.solve (con el TCL, con las medias de dos decimales, enteras
 *   ×100 como core/series), el TCL como las series (H7), Montecarlo con probgen.solve, la ROY con roycheck, la PERT con
 *   mindummy y el detective con detective.seed. El ejemplo de error consecuente de la rúbrica es una hoja del alumno con
 *   un error sembrado que se completa con las fórmulas de grade o probgrade (lo que arrastra). Ninguna parte enseña lo
 *   que pide una anterior; con «Construir la PERT» o con el enunciado, los sucesos y los sucesores se responden sobre la
 *   red del alumno. Las redes se dibujan con dx = 95 (papel), sin pasar de 1120 px (maxW, T012), y wide si pasan de 829 px
 *   (P2). Enlace del alumno: P3 y H3.
 *   Los textos nuevos llegan con tr('exam.…') (i18n-exam, T010–T011); los demás, los de i18n-moodle.
 * La búsqueda va a trozos (start, step, result), como probgen. ctx = { lang, nota, labels, tr }, como core/moodle (lo usa
 * series.question). Sin DOM ni azar.
 */
(function (root) {
  'use strict';

  const isNode = typeof module !== 'undefined' && module.exports;
  const req = (f, k) => (isNode ? require(f) : root.PNL[k]);
  const G = req('./generator.js', 'generator');
  const PR = req('./project.js', 'project');
  // Los de las familias de examen.html se piden al usarlos (en Node, al cargarse).
  const SR = () => req('./series.js', 'series');
  const PG = () => req('./probgen.js', 'probgen');
  const D = () => req('./detective.js', 'detective');
  const X = () => req('./examples.js', 'examples');
  const EO = () => req('./examown.js', 'examown');
  const XL = () => req('./examlag.js', 'examlag');

  // F5j (plan P2): «Desfases», la última, con su propia tabla (core/examlag); no entra en la búsqueda del proyecto común.
  const PARTS = ['stmt', 'roy', 'pert', 'det', 'times', 'floats', 'minDummy', 'succ', 'tcl', 'read', 'disc', 'rep', 'lag'];
  const ITEMS = {
    times: ['times', 'events'],
    floats: ['floats', 'sf', 'critical'],
    tcl: ['moments', 'path', 'project', 'prob', 'deadline', 'route'],
    read: ['pct', 'pT', 'crit', 'questions'],
    disc: ['combos', 'mean', 'pT', 'crit'],
    rep: ['reps', 'marks', 'pT', 'crit'],
    lag: ['lagTimes', 'lagFloats', 'lagCrit', 'lagCls'],
  };
  const OFF_BY_DEFAULT = { tcl: ['route'] };
  const LEVELS = ['easy', 'medium', 'hard'];
  const MAX_MODELS = 8;
  const TRIES_EXAM = 2000;
  const MODEL_STEP = 7919;
  const SEED_MAX = 999999;
  const LETTERS = 'ABCDEFGH';

  // ---------- ejemplos citados (H4) ----------
  const EXAMPLES = ['ej1', 'ej2', 'ej3', 'ej4', 'ej6', 'ej7', 'kl', 'hl', 'kd'];
  const OWN = 'own';                     // F5g: la tabla propia del profesor (o.own), en el lugar de un ejemplo
  const STRUCT = ['stmt', 'roy', 'pert', 'det', 'minDummy', 'succ'];
  /** Las partes que permite un ejemplo, según sus datos: solo la estructura, duraciones, a, m y b, o discretas. */
  // Los ejercicios de la F2a sin duraciones (structureOnly en core/examples; una prueba lo comprueba). Aquí, para que
  // partsOf y check no necesiten core/examples: en examen.html llega con su familia, después de elegir el ejemplo (T015).
  const STRUCT_ONLY = ['ej1', 'ej2', 'ej3'];
  function partsOf(id) {
    if (!EXAMPLES.includes(id)) return null;
    // F5j (spec, objetivo 2): «Desfases» lleva su propia tabla generada, así que vale con cualquier ejemplo.
    if (id === 'kd') return ['roy', 'pert', 'disc', 'lag'];
    if (id === 'kl' || id === 'hl') return PARTS.filter((p) => p !== 'stmt' && !['read', 'disc'].includes(p));
    return STRUCT_ONLY.includes(id) ? STRUCT.concat(['lag']) : PARTS.filter((p) => STRUCT.includes(p) || p === 'times' || p === 'floats' || p === 'lag');
  }
  const durationless = (id) => id === 'kd' || STRUCT_ONLY.includes(id);
  // Los ejemplos cuya red no admite los errores del detective (detective.seed no siembra, sea cual sea la semilla; una
  // prueba lo comprueba con todos): ahí el detective lleva un proyecto aparte, con aviso (revisión de nivel 2, N-F1).
  const DET_OWN_EX = { kl: { 'aoa:net': ['medium', 'hard'] } };
  const detOwnEx = (id, graph, kind, level) => !!(DET_OWN_EX[id] && (DET_OWN_EX[id][`${graph}:${kind}`] || []).includes(level));

  // ---------- comprobación de las opciones ----------
  function check(o) {
    const errors = []; const warnings = [];
    if (!LEVELS.includes(o.level)) errors.push({ key: 'level' });
    if (!(Number.isInteger(o.models) && o.models >= 1 && o.models <= MAX_MODELS)) errors.push({ key: 'models' });
    const asked = Array.isArray(o.parts) ? o.parts : [];
    if (asked.some((p) => !PARTS.includes(p))) errors.push({ key: 'part' });
    const parts = PARTS.filter((p) => asked.includes(p));
    if (!parts.length && !asked.length) errors.push({ key: 'empty' });
    const items = {};
    for (const p of parts) {
      if (!ITEMS[p]) continue;
      const cfg = (o.items && o.items[p]) || {};
      const off = new Set([...(OFF_BY_DEFAULT[p] || []), ...(cfg.off || [])]);
      for (const x of cfg.on || []) if (!(cfg.off || []).includes(x)) off.delete(x);
      items[p] = ITEMS[p].filter((x) => !off.has(x));
      if (!items[p].length && !errors.some((e) => e.key === 'items')) errors.push({ key: 'items' });
    }
    const example = o.example == null || o.example === '' ? null : o.example;
    // F5g (plan P4): la tabla propia del profesor (o.own, sus filas) como modelo A; las partes, según sus datos (allowed).
    let ownT = null; let ownAl = null;
    if (example === OWN) {
      ownT = EO().parse(o.own || []);
      if (!ownT.ok) errors.push({ key: 'own', params: { errors: ownT.errors, empty: ownT.empty } });
      else {
        ownAl = EO().allowed(ownT, { level: o.level, seed: o.seed, tcl: parts.includes('tcl'), fit: o.ownFit || null });
        const bad = parts.filter((p) => ownAl.parts[p] !== true);
        if (bad.length) errors.push({ key: 'ownParts', params: { parts: bad, reasons: Object.fromEntries(bad.map((p) => [p, ownAl.parts[p]])) } });
        if (items.tcl && items.tcl.includes('route')) errors.push({ key: 'exampleRoute' });
      }
    } else if (example != null) {
      const ok = partsOf(example);
      if (!ok) errors.push({ key: 'example' });
      else {
        const bad = parts.filter((p) => !ok.includes(p));
        if (bad.length) errors.push({ key: 'exampleParts', params: { parts: bad } });
        if (items.tcl && items.tcl.includes('route')) errors.push({ key: 'exampleRoute' });
      }
    }
    const scale = o.scale == null ? 10 : o.scale;
    if (!SCALES.includes(scale)) errors.push({ key: 'scale' });
    else if (o.points != null) {
      const u = UNITS[scale];
      const bad = typeof o.points !== 'object' || Object.entries(o.points).some(([p, v]) => !PARTS.includes(p) || typeof v !== 'number' || !(v >= 0 && v <= scale) || !Number.isInteger(Math.round(v * u * 1e6) / 1e6));
      if (bad) errors.push({ key: 'points' });
      else if (parts.length && !errors.length) {
        const prop = proposal(parts, items, scale);
        const sum = parts.reduce((t, p) => t + (p in o.points ? o.points[p] : prop[p]), 0);
        if (Math.abs(sum - scale) > 1e-9) warnings.push({ key: 'pointsSum', params: { sum: Math.round(sum * 100) / 100, scale } });
      }
    }
    let det = null;
    if (parts.includes('det')) {
      const roy = parts.includes('roy'); const pert = parts.includes('pert');
      // Aparte con las dos redes que construir y con el enunciado (la red con errores daría la tabla que se pide; T008).
      const own = (roy && pert) || parts.includes('stmt');
      const graph = roy && pert ? 'aon' : roy ? 'aoa' : pert ? 'aon' : (o.det === 'aoa' ? 'aoa' : 'aon');
      const net = parts.includes('times') || parts.includes('floats') || (example != null && EXAMPLES.includes(example) && durationless(example));
      det = { graph, kind: net ? 'net' : 'all', own };
      if (own) warnings.push({ key: 'detOwn' });
      else if (example != null && example !== OWN && detOwnEx(example, graph, det.kind, o.level)) { det.own = true; warnings.push({ key: 'detOwnEx' }); }
      // Con la tabla propia, la red que no admite los errores lo dice la propia siembra (con su familia ya cargada; A F5g).
      else if (example === OWN && ownT && ownT.ok && o.ownFit && !o.ownFit[graph]) { det.own = true; warnings.push({ key: 'detOwnPaper' }); }
      else if (example === OWN && ownT && ownT.ok && D() && !D().seed(ownT.project, { graph, kind: det.kind, level: o.level, sd: o.seed })) { det.own = true; warnings.push({ key: 'detOwnTable' }); }
    }
    return { ok: !errors.length, parts, items, det, warnings, errors, example, own: ownT, ownAl };
  }

  /** Las etapas de las series que corresponden a las partes (las que admite core/series). */
  function stagesOf(c) {
    const st = [];
    for (const p of c.parts) {
      if (p === 'stmt') st.push('stmt');
      if (p === 'times') st.push('early', 'late', ...(c.items.times.includes('events') ? ['evEarly', 'evLate'] : []));
      if (p === 'floats') st.push('floats', 'critPath');
      if (p === 'minDummy' || p === 'succ') st.push(p);
      if (p === 'tcl') st.push('tclMoments', 'tclPath', 'tclProb', ...(c.items.tcl.includes('route') ? ['tclRoute'] : []));
    }
    return st;
  }

  /** El proyecto de la semilla sin etapas de las series (solo construcción, detective o Montecarlo): la tabla del generador. */
  function plain(level, s) {
    const g = G.generate(s, G.LEVELS[level]);
    return g.ok ? { level, seed: s, gv: G.VERSION, rows: g.rows, info: g.info, tcl: null } : null;
  }

  /** El nivel de la rejilla de una tabla de n actividades (F5g, A4): fácil hasta 7, media hasta 10, difícil el resto. */
  const gridLevel = (n) => (n <= 7 ? 'easy' : n <= 10 ? 'medium' : 'hard');
  const modelSeed = (sd, k) => 1 + ((((sd - 1 + k * MODEL_STEP) % SEED_MAX) + SEED_MAX) % SEED_MAX);
  const rowsKey = (base) => JSON.stringify(base.rows);

  /** El proyecto de la semilla s para todas las partes, o null si alguna no vale con ella. */
  function at(o, c, s, ctx) {
    const st = stagesOf(c);
    const base = st.length ? SR().exercise(st, o.level, s) : plain(o.level, s);
    if (!base) return null;
    const pick = (k) => {
      if (!c.parts.includes(k)) return null;
      const r = PG().candidate(k, s, o.level);
      return r.ok ? r.ex : undefined;
    };
    const read = pick('read'); const disc = pick('disc'); const rep = pick('rep');
    if (read === undefined || disc === undefined || rep === undefined) return null;
    if (st.length && !SR().question(st, base, ctx, ctx.tr)) return null;
    let det = null;
    if (c.det) {
      const { graph, kind, own } = c.det;
      if (own) {
        const r = D().forSeed(G.LEVELS[o.level], s + 1, { graph, kind, level: o.level });
        if (!r) return null;
        det = { own: true, graph, kind, sd: r.sd, rows: r.rows, errors: r.seeded.errors };
      } else {
        const seeded = D().seed(PR.parse(base.rows, 'pred').project, { graph, kind, level: o.level, sd: s });
        if (!seeded) return null;
        det = { own: false, graph, kind, sd: s, errors: seeded.errors };
      }
    }
    return { base, tcl: base.tcl || null, read, disc, rep, det };
  }

  /** El modelo A con la tabla propia (F5g, plan P4): su proyecto (EO.base), las réplicas de sus a, m y b y el detective. */
  function fromOwn(o, c, ctx) {
    const t = c.own; const al = c.ownAl;
    const base = EO().base(t, { level: o.level, seed: o.seed, tcl: c.parts.includes('tcl') }, al);
    const meta = { level: 'own', example: null, sd: o.seed, sdUsed: o.seed };
    const rep = c.parts.includes('rep') ? PG().fromRows(EO()._.tclRows(t), { kind: 'rep', n: PG().REPS[o.level], us: o.seed, deadline: al.plan.deadline, meta }) : null;
    let det = null;
    if (c.det) {
      const { graph, kind, own } = c.det;
      if (own) {
        const r = D().forSeed(G.LEVELS[o.level], modelSeed(o.seed, 0), { graph, kind, level: o.level });
        det = r && { own: true, graph, kind, sd: r.sd, rows: r.rows, errors: r.seeded.errors };
      } else {
        const seeded = D().seed(t.project, { graph, kind, level: o.level, sd: o.seed });
        det = seeded && { own: false, graph, kind, sd: o.seed, errors: seeded.errors };
      }
      if (!det) return { ok: false, reason: 'det' };
    }
    // Las etapas de los caminos críticos, de los sucesores y del camino del TCL piden lo que pide Moodle (distractores; 8
    // opciones correctas como mucho; de 3 a 50 caminos), que en papel no hace falta: con la tabla propia no se exige (T007;
    // una tabla de 3 actividades no tenía examen; revisión F4, el TCL con 2 caminos).
    const st = stagesOf(c).filter((x) => x !== 'critPath' && x !== 'succ' && x !== 'tclPath');
    if (st.length && !SR().question(st, base, ctx, ctx.tr)) return { ok: false, reason: 'own' };
    return { ok: true, seed: null, sdUsed: null, tries: 0, example: OWN, base, tcl: base.tcl, read: null, disc: null, rep, det, own: t, exact: al.exact };
  }

  /** El modelo A con un ejemplo citado (sin semilla). */
  function fromExample(o, c) {
    const id = c.example;
    let base; let tcl = null; let disc = null; let rep = null;
    if (id === 'kl' || id === 'hl') {
      tcl = PG().fromExample(id);
      base = SR().fromTcl(tcl);
      if (c.parts.includes('rep')) rep = PG().fromExample(id, { kind: 'rep', n: PG().REPS[o.level], us: o.seed });
      if (!c.parts.includes('tcl')) tcl = null;
    } else if (id === 'kd') {
      disc = PG().fromExample('kd');
      base = SR().fromRows(disc.rows.map((r) => ({ id: r.id, name: '', duration: String(r.x[0]), links: r.preds.join(', ') })), 'pred');
      if (!c.parts.includes('disc')) disc = null;
    } else {
      const e = X().get(id);
      // Los de solo estructura no tienen duraciones: se dibujan y se construyen igual (con duración 1, que no se enseña).
      base = SR().fromRows(e.structureOnly ? e.rows.map((r) => Object.assign({}, r, { duration: '1' })) : e.rows, e.mode);
    }
    let det = null;
    if (c.det) {
      const { graph, kind, own } = c.det;
      if (own) {
        const r = D().forSeed(G.LEVELS[o.level], modelSeed(o.seed, 0), { graph, kind, level: o.level });
        det = r && { own: true, graph, kind, sd: r.sd, rows: r.rows, errors: r.seeded.errors };
      } else {
        const seeded = D().seed(PR.parse(base.rows, 'pred').project, { graph, kind, level: o.level, sd: o.seed });
        det = seeded && { own: false, graph, kind, sd: o.seed, errors: seeded.errors };
      }
      if (!det) return { ok: false, reason: 'det' };
    }
    return { ok: true, seed: null, sdUsed: null, tries: 0, example: id, base, tcl, read: null, disc, rep, det };
  }

  // ---------- búsqueda a trozos ----------
  function start(o, k, ctx, avoid) {
    const c = check(o);
    const job = { o, c, k, ctx, done: false, res: null, tries: 0, avoid: avoid || [] };
    if (!c.ok) { job.done = true; job.res = { ok: false, reason: 'check', errors: c.errors }; return job; }
    if (c.example && k === 0) { job.done = true; job.res = c.example === OWN ? fromOwn(o, c, ctx) : fromExample(o, c); return job; }
    job.seed = o._seeds && o._seeds[k] != null ? o._seeds[k] : modelSeed(o.seed, k);
    job.s = job.seed;
    job.valid = (s) => at(o, c, s, ctx);
    return job;
  }
  function step(job, limit) {
    for (let i = 0; !job.done && i < limit; i++) {
      if (job.tries >= TRIES_EXAM) { job.done = true; job.res = { ok: false, reason: 'tries' }; break; }
      const s = job.s;
      job.tries++;
      job.s = s >= SEED_MAX ? 1 : s + 1;
      const r = job.valid(s);
      if (r && !job.avoid.includes(rowsKey(r.base))) {
        job.done = true;
        job.res = Object.assign({ ok: true, seed: job.seed, sdUsed: s, tries: job.tries, example: null }, r);
      }
    }
    return job.done;
  }
  const result = (job) => job.res;

  function project(o, k, ctx) {
    const job = start(o, k || 0, ctx);
    while (!step(job, Infinity));
    return result(job);
  }

  function models(o, ctx) {
    const out = [];
    for (let k = 0; k < o.models; k++) {
      const job = start(o, k, ctx, out.filter((m) => m.ok).map((m) => rowsKey(m.base)));
      while (!step(job, Infinity));
      out.push(Object.assign({ letter: LETTERS[k] }, result(job)));
    }
    return out;
  }

  // ---------- puntos (plan §0; análisis H9) ----------
  const WEIGHT = { stmt: 1, minDummy: 1, succ: 1, roy: 2, pert: 2, det: 2 };
  // F6p: las escalas y cuántos pasos tiene cada punto (sobre 10, cuartos; sobre 20, medios; sobre 100, enteros).
  const SCALES = [10, 20, 100];
  const UNITS = { 10: 4, 20: 2, 100: 1 };
  /**
   * Reparte total entre claves con pesos: cada una al paso más cercano (1/u) y el resto a la de más peso (la primera si
   * empatan). Si así alguna quedara por debajo de 0 (pocos puntos entre muchos apartados), por restos mayores en pasos.
   */
  function share(keys, w, total, u = 4) {
    const q = (x) => Math.round(x * u) / u;
    const W = keys.reduce((t, k) => t + w[k], 0);
    const out = Object.fromEntries(keys.map((k) => [k, W ? q(total * w[k] / W) : 0]));
    const rest = q(total - keys.reduce((t, k) => t + out[k], 0));
    if (rest && keys.length) {
      const big = keys.reduce((b, k) => (w[k] > w[b] ? k : b), keys[0]);
      out[big] = q(out[big] + rest);
    }
    if (keys.every((k) => out[k] >= 0)) return out;
    const U = Math.round(total * u);
    const exact = keys.map((k) => U * w[k] / W);
    const units = exact.map(Math.floor);
    let left = U - units.reduce((t, x) => t + x, 0);
    const order = keys.map((k, i) => i).sort((i, j) => (exact[j] - units[j]) - (exact[i] - units[i]) || w[keys[j]] - w[keys[i]] || i - j);
    for (const i of order) { if (!left) break; units[i]++; left--; }
    return Object.fromEntries(keys.map((k, i) => [k, units[i] / u]));
  }
  function proposal(parts, items, scale = 10) {
    return share(parts, Object.fromEntries(parts.map((p) => [p, WEIGHT[p] || (items[p] || []).length])), scale, UNITS[scale] || 4);
  }
  /** La propuesta de puntos: la escala (10 por defecto) repartida según los apartados que quedan de cada parte. */
  function points(o) {
    const c = check(o);
    return proposal(c.parts, c.items, o.scale == null ? 10 : o.scale);
  }
  // F6a (D2): el trabajo de cada apartado, las columnas (o casillas por fila) que hay que rellenar; 1 si no está aquí.
  const WORK = {
    times: { times: 4, events: 3 },
    floats: { floats: 3, sf: 1, critical: 1 },
    tcl: { moments: 2, path: 1, project: 2, prob: 2, deadline: 2, route: 4 },
    lag: { lagTimes: 4, lagFloats: 2, lagCrit: 2, lagCls: 1 },
  };
  /** Los puntos de una parte repartidos entre sus apartados según su trabajo (WORK), en pasos de 1/u (cuartos de punto
   *  sobre 10), por restos mayores. F6a (D2): antes, a partes iguales (el resto, al primero). */
  function itemPoints(part, pts, items, u = 4) {
    if (!items || !items.length) return { [part]: pts };
    const W = WORK[part] || {};
    const w = items.map((x) => W[x] || 1);
    const tot = w.reduce((a, b) => a + b, 0);
    // Por restos mayores en cuartos: cada apartado, su parte entera de cuartos; los que sobran, a los de mayor resto (a
    // igualdad, al de más peso y luego al primero).
    const U = Math.round(pts * u);
    const exact = w.map((x) => (U * x) / tot);
    const units = exact.map((x) => Math.floor(x + 1e-9));
    let left = U - units.reduce((a, b) => a + b, 0);
    const order = items.map((x, i) => i).sort((i, j) => (exact[j] - units[j]) - (exact[i] - units[i]) || w[j] - w[i] || i - j);
    for (const i of order) { if (left <= 0) break; units[i]++; left--; }
    return Object.fromEntries(items.map((x, i) => [x, units[i] / u]));
  }

  // ---------- documentos (plan §0, §3, P2 y P3; análisis H2, H3 y H7) ----------
  const APP = 'https://josemagalan.github.io/project-network-lab/cpm.html';
  // Qué casillas de core/probgrade pide cada apartado de probabilidad (los ejemplos y los números de la rúbrica, F6a).
  const PROB_WANT = {
    tcl: { moments: (f) => /\.(te|var)$/.test(f) && !f.startsWith('r.'), path: (f) => f === 'path', project: (f) => f === 'mu' || f === 'var', prob: (f) => f === 'z' || f === 'p', deadline: (f) => f === 'zp' || f === 'Tp', route: (f) => f.startsWith('r.') || f === 'both' },
    disc: { combos: (f) => /^c\d+\./.test(f), mean: (f) => f === 'mean', pT: (f) => f === 'pT', crit: (f) => /^[^c].*\.crit$|^c[^\d].*\.crit$/.test(f) || (/\.crit$/.test(f) && !/^c\d+\./.test(f)) },
    rep: { reps: (f) => /^r\d+\.T$/.test(f), marks: (f) => /^r\d+\.crit$/.test(f), pT: (f) => f === 'pT', crit: (f) => /\.crit$/.test(f) && !/^r\d+\./.test(f) },
  };
  const DRAWS = ['roy', 'pert', 'det'];   // las partes que piden dibujar o marcar sobre una red (F6a, hojas para dibujar)
  const PAPER_DX = 95;                 // dibujo compacto de las redes en papel (T001)
  const WIDE = 829;                    // ancho (px) por encima del cual una red va en su página girada (P2)
  const PAPER_MAX = 1120;              // ancho máximo de una red: 8 pt en la página girada de carta (T012; net-svg baja dx lo justo)
  const GRID = { aon: { easy: [880, 420], medium: [880, 420], hard: [1080, 480] }, aoa: { easy: [680, 360], medium: [680, 360], hard: [960, 420] } };
  const SEP = ' – ';
  const M = () => req('./moodle.js', 'moodle');
  const GRD = () => req('./grade.js', 'grade');
  const C = () => req('./cpm.js', 'cpm');
  const A = () => req('./aoa.js', 'aoa');
  const RC = () => req('./roycheck.js', 'roycheck');
  // El mínimo de ficticias de un proyecto (hasta ~2 s con 16 actividades), guardado por su estructura en core/examown, una
  // sola memoria para las dos (revisión F5g, F5; ronda 2, N1).
  const mdSolve = (project) => EO().mdOf(project);
  const TL = () => req('./tcl.js', 'tcl');
  const PGR = () => req('./probgrade.js', 'probgrade');
  const STS = () => req('./statements.js', 'statements');
  const natural = (a, b) => String(a).localeCompare(String(b), 'en', { numeric: true });
  const r2 = (x) => Math.round(x * 100) / 100;
  /** Una probabilidad como fracción (1/3, 7/10), como en «Ejercicios» y en Moodle. */
  function fracText(p) {
    for (let d = 1; d <= 1000; d++) { const n = Math.round(p * d); if (Math.abs(n / d - p) < 1e-9) return d === 1 ? String(n) : `${n}/${d}`; }
    return String(p);
  }
  const oneNormal = (mu, v, query) => TL().exam({ acts: [{ id: 'T', preds: [], dist: { kind: 'normal', mu, var: v } }] }, query);
  const widthOf = (svg) => { const m = /width="(\d+(?:\.\d+)?)"/.exec(svg || ''); return m ? Number(m[1]) : 0; };

  /** Lo determinista del examen: con el TCL, con las medias de dos decimales (enteras ×100, como core/series). */
  function detSolution(base, tcl) {
    if (!tcl) return { sol: GRD().solve(PR.parse(base.rows, 'pred').project), scale: 1 };
    const amb = Object.fromEntries(tcl.rows.map((r) => [r.id, r]));
    const d = (r) => Math.round(M()._.roundTo((amb[r.id].a + 4 * amb[r.id].m + amb[r.id].b) / 6, 2) * 100);
    const project = PR.parse(base.rows.map((r) => ({ id: r.id, name: '', duration: String(d(r)), links: r.links })), 'pred').project;
    return { sol: GRD().solve(project), scale: 100 };
  }
  /** Las cifras del TCL como las series (H7): tₑ, σ², camino, μ y σ² exactos; z, P y el plazo con μ y σ² a dos decimales. */
  function tclValues(tcl) {
    const d = M()._.tclData(tcl);
    const c = d.crit; const q = oneNormal(d.mu, d.v, { prob: tcl.prob });
    const v = { mom: d.mom, path: d.exact.path.slice(), mu: d.exact.mu, var: d.exact.var, z: c.table.z2, p: c.table.p4, zp: q.table.z2, Tp: q.table.deadline, sd: c.sd, muR: d.mu, vR: d.v, pe: c.exact, zpe: q.z };
    if (tcl.route) {
      const muR = tcl.route.reduce((s, id) => s + d.mom[id].te, 0);
      const vR = tcl.route.reduce((s, id) => s + d.mom[id].var, 0);
      const rA = oneNormal(d.r2(muR), d.r2(vR), { deadline: tcl.deadline });
      v.route = { acts: tcl.route.slice(), mu: muR, var: vR, z: rA.table.z2, p: rA.table.p4, both: c.table.p4 * rA.table.p4, sd: rA.sd, pe: rA.exact };
    }
    return v;
  }

  /**
   * La hoja de quien se equivoca en sown y sigue bien con sus propios datos: cada casilla que, con los datos de la hoja,
   * debería valer otra cosa que la solución toma el valor de la fórmula (expected), hasta que no cambia nada.
   */
  function settle(gradeOf, ans, sown, fields, fmt) {
    const orig = Object.assign({}, ans);
    for (let i = 0; i < 200; i++) {
      const cells = gradeOf(ans);
      let changed = false;
      for (const f of fields) {
        const c = cells[f];
        if (f === sown || !c || c.status === 'carried' || c.expected == null) continue;
        const moved = typeof c.expected === 'number' ? Math.abs(c.expected - c.right) > 1e-6 : fmt(c.expected) !== fmt(c.right);
        // Si vuelve a valer lo correcto, la casilla vuelve a lo que tenía (punto fijo; N-F4).
        const want = moved ? fmt(c.expected) : orig[f];
        if (ans[f] === want) continue;
        ans[f] = want;
        changed = true;
      }
      if (!changed) return cells;
    }
    return gradeOf(ans);
  }

  /**
   * F5j (plan P2): la tabla de «Desfases» del modelo k: la de examlag.table desde modelSeed(sd, k) (con un ejemplo o la
   * tabla propia en el A, la semilla del examen, que es modelSeed(sd, 0)), sin repetir la de un modelo anterior. Se
   * recorren los anteriores para saber cuáles son: unos milisegundos por modelo.
   */
  function lagTable(o, k, items, ctx) {
    const avoid = [];
    let t = null;
    for (let j = 0; j <= k; j++) {
      t = XL().table(o.level, modelSeed(o.seed, j), { items, avoid, clash: ctx.clash, dx: PAPER_DX, maxW: PAPER_MAX });
      if (!t) return null;
      avoid.push(t.key);
    }
    return t;
  }

  function document(model, o, ctx) {
    if (!model || !model.ok) return { ok: false, reason: (model && model.reason) || 'model' };
    const c = check(o);
    if (!c.ok) return { ok: false, reason: 'check', errors: c.errors };
    // F5j (nota A2): la tabla de «Desfases» depende de cómo se dibuja su red; sin ctx.clash no se elige a ciegas.
    if (c.parts.includes('lag') && typeof ctx.clash !== 'function') return { ok: false, reason: 'lagSvg' };
    const tr = ctx.tr; const L = ctx.labels;
    const lang = ctx.lang === 'en' ? 'en' : 'es';
    const I = M()._;
    const n2 = (v) => I.numText(lang, v, 2);
    const n3 = (v) => I.numText(lang, v, 3);
    const n4 = (v) => I.numText(lang, v, 4);
    const none = (xs) => (xs.length ? xs.join(', ') : tr('none'));
    const has = (p) => c.parts.includes(p);
    // ¿Escribe el alumno los tiempos de las actividades? (F5k: lo que decide la rúbrica y el ejemplo de «Holguras»).
    const withT = () => has('times') && c.items.times.includes('times');
    const it = c.items;
    const level = LEVELS.includes(o.level) ? o.level : 'medium';
    const base = model.base;
    // La rejilla para dibujar (F5g, análisis A4): con la tabla propia, la del menor nivel que cubre su tamaño.
    const gridLv = model.example === OWN ? gridLevel(base.rows.length) : level;
    const project = PR.parse(base.rows, 'pred').project;
    const acts = project.activities.map((a) => a.id);
    const preds = project.preds;
    const tcl = has('tcl') ? model.tcl : null;
    const D0 = detSolution(base, has('tcl') && model.tcl && (has('times') || has('floats')) ? model.tcl : null);
    const sol = D0.sol; const sc = D0.scale;
    const show = (v) => (sc === 1 ? v : n2(v / sc));
    const val = (v) => v / sc;
    const table = (head, rows) => { const t = { table: { head, rows } }; if (rows.some((r) => r.includes(null))) t.fill = true; return t; };
    const extras = Object.assign({ id: true, normal: true, grid: true, qr: true }, o.extras || {});
    const ptsOf = Object.fromEntries(c.parts.map((p) => [p, p in (o.points || {}) ? o.points[p] : null]));
    const scale = o.scale == null ? 10 : o.scale;
    const U = UNITS[scale] || 4;
    const prop = proposal(c.parts, it, scale);
    const points = Object.fromEntries(c.parts.map((p) => { const pts = ptsOf[p] == null ? prop[p] : ptsOf[p]; return [p, { pts, items: itemPoints(p, pts, it[p], U) }]; }));
    const svgBlock = (m, alt, chart) => {
      const svg = chart ? (ctx.chart ? ctx.chart(m) : null) : (ctx.svg ? ctx.svg(m) : null);
      return { svg, model: m, alt, wide: !!svg && widthOf(svg) > WIDE };
    };
    const names = { start: tr('start'), end: tr('end') };
    const amb = model.tcl ? Object.fromEntries(model.tcl.rows.map((r) => [r.id, r])) : null;
    const stmtOn = has('stmt');
    // Con «Construir la PERT» o con el enunciado, los sucesos y los sucesores se responden sobre la red del alumno: una
    // tabla de sucesos o de arcos daría la red o las precedencias que se piden antes (decisión del autor, 2026-11-21).
    const ownNet = has('pert') || stmtOn;
    const values = {};
    const student = []; const solution = []; const rubric = [];

    // ---------- la cabecera de cada documento: los datos del proyecto ----------
    // «Desfases» (F5j) trae sus propios datos: no pide los del proyecto común.
    const needsData = !stmtOn && c.parts.some((p) => !['disc', 'rep', 'lag'].includes(p) && !(p === 'det' && c.det && c.det.own));
    if (needsData) {
      if (tcl) {
        student.push({ p: tr('exam.dataTcl') }, table([tr('col.act'), tr('col.preds'), 'a', 'm', 'b'], acts.map((id) => [id, none(preds[id]), n2(amb[id].a), n2(amb[id].m), n2(amb[id].b)])));
        if (has('times') || has('floats')) student.push({ p: tr('exam.means') });
      } else if (model.example && durationless(model.example)) {
        // Sin duraciones (ej1–ej3) o con duraciones discretas (Kd, que las da su parte): solo las precedencias (N-F2).
        student.push({ p: tr('exam.dataStruct') }, table([tr('col.act'), tr('col.preds')], acts.map((id) => [id, none(preds[id])])));
      } else {
        const dur = Object.fromEntries(project.activities.map((a) => [a.id, a.d]));
        // Con «Discretas a mano» o «Réplicas a mano», el mismo proyecto va en semanas, como en esas partes (revisión del cap. 18).
        student.push({ p: tr(has('disc') || has('rep') ? 'exam.dataWeeks' : 'exam.data') }, table([tr('col.act'), tr('col.dur'), tr('col.preds')], acts.map((id) => [id, dur[id], none(preds[id])])));
      }
    }
    // Con un ejemplo citado (T013), su nombre en vez de la semilla. Con solo «Desfases», el proyecto común no sale: la
    // semilla es la de su tabla, que se sabe más abajo (F7 de la revisión de la F5j).
    const lagOnly = c.parts.every((p) => p === 'lag');
    const introAt = solution.length;
    if (!lagOnly) {
      solution.push({ p: model.example ? tr('exam.sol.introEx', { letter: model.letter || 'A', name: tr(`exam.ex.${model.example}`) })
        : tr('exam.sol.intro', { letter: model.letter || 'A', sd: model.sdUsed == null ? '—' : model.sdUsed }) });
    }
    if (D0.scale !== 1) solution.push({ p: tr('exam.sol.means') });
    rubric.push({ p: tr('exam.rub.intro') }, { p: tr('exam.rub.carriedRule') });

    // ---------- las partes ----------
    const net = sol.net;
    const edges = [...net.arcs, ...net.dummies];
    const T = () => sol.cpm.times; const F = () => sol.cpm.floats;
    let tv = null; const TV = () => (tv = tv || tclValues(model.tcl));
    // Con «Construir la PERT» o con el enunciado, los sucesos y los sucesores de la solución son los de la red de las
    // reglas (como Moodle, AC2): si no es la PERT mínima dibujada (o no hay ninguna), se dibuja ella también, una vez,
    // junto a la frase que la nombra (exam.sol.refNet; revisión de nivel 2, N-F3, decisión del autor).
    const netKey = (n) => JSON.stringify([n.events.length, [...n.arcs.map((a) => `${a.from}>${a.to}:${a.act}`), ...n.dummies.map((x) => `${x.from}>${x.to}:f`)].sort()]);
    let refDrawn = has('pert') && netKey(mdSolve(project).net) === netKey(net);
    const refNet = () => {
      const out = [{ p: tr('exam.sol.refNet') }];
      if (refDrawn) return out;
      refDrawn = true;
      const alt = tr('exam.alt.refNet', { n: net.events.length, m: net.arcs.length, k: net.dummies.length });
      const rows = [...net.arcs.map((x) => ({ label: x.act, from: x.from, to: x.to, dummy: false })), ...net.dummies.map((x) => ({ label: x.name, from: x.from, to: x.to, dummy: true }))]
        .sort((x, y) => x.from - y.from || x.to - y.to || natural(x.label, y.label));
      // Con la tabla propia, si la red no cabe en papel a 8 pt (o.ownFit, revisión F11), solo la tabla, que dice lo mismo.
      if (!(model.example === OWN && o.ownFit && !o.ownFit.aoa)) out.push(svgBlock({ graph: 'aoa', base: net, pert: net, title: alt, desc: alt, dx: PAPER_DX, maxW: PAPER_MAX }, alt));
      out.push(table([tr('col.arc'), tr('col.from'), tr('col.to')], rows.map((x) => [x.dummy ? tr('dummy', { name: x.label }) : x.label, x.from, x.to])));
      return out;
    };
    let calcExample = false;
    // La explicación de un error del detective con los datos de la red, como «Ejercicios» (ex-det; bocetos de T009).
    function detText(e, dp, seeded) {
      const x = D().explain(e).params;
      const nm = (id) => (id === '_S' ? names.start : id === '_E' ? names.end : id);
      const who = String(e.element).split('.')[0];
      const lab = () => { const [w, f] = String(e.element).split('.'); return /^e\d+$/.test(w) ? tr('exam.det.labEv', { f: L[f], n: w.slice(1) }) : tr('exam.det.lab', { f: L[f], a: w }); };
      const val = () => ({ lab: lab(), wrong: 'wrong' in x ? n2(x.wrong) : '', right: 'right' in x ? n2(x.right) : '' });
      switch (e.type) {
        case 'royMissing': case 'royFalse': case 'royInverted': case 'royCycle': return { key: e.type, params: { from: nm(x.from), to: nm(x.to) } };
        case 'pertFalseDummy': { const d = seeded.shown.pert.dummies.find((q) => q.from === x.from && q.to === x.to); return { key: e.type, params: { name: d ? d.name : '', from: x.from, to: x.to } }; }
        case 'pertMissingDummy': case 'pertInvertedDummy': return { key: e.type, params: { dummy: x.dummy, from: x.from, to: x.to } };
        case 'pertParallel': return { key: e.type, params: { act: x.act, twin: x.twin, from: x.from, to: x.to, dummy: x.dummy } };
        case 'calcES': return { key: e.type, params: Object.assign({ f: L.EF }, val()) };
        case 'calcLF': return { key: e.type, params: Object.assign({ f: L.LS }, val()) };
        case 'calcFloat': return { key: e.type, params: Object.assign({ lf: L.LF, es: L.ES }, val()) };
        case 'calcCrit': return { key: e.wrong ? 'calcCritOn' : 'calcCritOff', params: { x: who, tf: n2(C().solve(dp).floats[who].TF) } };
        case 'calcSlack': return { key: e.type, params: Object.assign({ tl: L.TL, te: L.TE }, val()) };
        default: return { key: e.type, params: val() };
      }
    }
    // El nombre de una casilla de una hoja (para el ejemplo de error consecuente), con la notación elegida.
    function cellName(kind, k) {
      const [w, f] = k.split('.');
      if (kind === 'calc') {
        if (k === 'dur') return tr('exam.cell.dur');
        if (f === 'crit') return tr('exam.cell.crit', { a: w });
        if (/^e\d+$/.test(w)) return tr('exam.cell.ev', { f: L[f], n: w.slice(1) });
        return tr('exam.cell.act', { f: L[f] || f, a: w });
      }
      if (kind === 'tcl') {
        if (w === 'r') return tr('exam.cell.route', { f: { mu: 'μ', var: 'σ²', z: 'z', p: 'P' }[f] });
        if (f) return tr('exam.cell.act', { f: f === 'te' ? 'tₑ' : 'σ²', a: w });
        return { mu: 'μ', var: 'σ²', z: 'z', p: 'P', zp: 'z', Tp: tr('exam.cell.Tp'), path: tr('exam.cell.path'), both: tr('exam.cell.both') }[k] || k;
      }
      if (k === 'mean') return 'E[T]';
      if (k === 'pT') return tr('exam.cell.pT');
      if (/^c\d+$/.test(w)) return tr('exam.cell.combo', { f: f === 'T' ? 'T' : 'P', i: w.slice(1) });
      if (/^r\d+$/.test(w)) return f === 'T' ? tr('exam.cell.run', { i: w.slice(1) }) : tr('exam.cell.runCrit', { i: w.slice(1) });
      return tr('exam.cell.critIdx', { a: w });
    }
    const P = {};

    P.stmt = () => {
      let lines; let nameOf;
      if (model.example && model.example !== OWN) {
        const def = STS().get(model.example);
        lines = def.text[lang].map((x) => (typeof x === 'string' ? x : x[1])).join('').split('\n').filter((x) => x.trim());
        nameOf = Object.fromEntries((def.ref.rows || []).map((r) => [r.id, (r.name && (r.name[lang] || r.name)) || '']));
      } else {
        const q = SR().question(['stmt'].concat(model.tcl ? ['tclMoments'] : []), base, Object.assign({}, ctx, { tr }), tr);
        lines = q.text.find((b) => b.quote).quote;
        const solT = q.general.find((b) => b.table).table;
        nameOf = Object.fromEntries(solT.rows.map((r) => [r[0], r[1]]));
      }
      const s = [{ p: tr('exam.ask.stmt') }, { quote: lines }];
      if (tcl) s.push({ p: tr('series.ab') }, table([tr('col.act'), ...acts], [['a', ...acts.map((id) => n2(amb[id].a))], ['b', ...acts.map((id) => n2(amb[id].b))]]));
      s.push(table([tr('col.act'), tr('col.name'), tr('col.immPreds')], acts.map((id) => [id, nameOf[id] || '', null])));
      const v = Object.fromEntries(acts.map((id) => [`${id}.preds`, preds[id].slice().sort()]));
      return { s, o: [table([tr('col.act'), tr('col.name'), tr('col.preds')], acts.map((id) => [id, nameOf[id] || '', none(preds[id])]))],
        r: { stmt: [{ p: tr('exam.rub.stmt') }] }, v };
    };
    P.roy = () => {
      const roy = RC().fromTable(project);
      const alt = tr('exam.alt.roy', { n: roy.nodes.length, m: roy.arcs.length });
      const m = { graph: 'aon', project, solution: sol.cpm, roy, names, title: tr('exam.part.roy'), desc: alt, dx: PAPER_DX, maxW: PAPER_MAX };
      const name = (id) => (id === '_S' ? names.start : id === '_E' ? names.end : id);
      const ids = acts.concat(['_E']);
      return { s: [{ p: tr('exam.ask.roy') }, { grid: 'aon', w: GRID.aon[gridLv][0], h: GRID.aon[gridLv][1] }],
        o: [svgBlock(m, alt), table([tr('col.node'), tr('col.netPreds')], ids.map((id) => [name(id), roy.arcs.filter((e) => e.to === id).map((e) => name(e.from)).join(', ') || tr('none')]))],
        r: { roy: [{ p: tr('exam.rub.roy') }] }, v: { arcs: roy.arcs.map((e) => `${e.from}>${e.to}`) } };
    };
    P.pert = () => {
      const min = mdSolve(project);
      const k = base.info && Number.isInteger(base.info.dummies) ? base.info.dummies : min.value;
      // F5g (AC20): con la tabla propia, el mínimo puede no estar demostrado: la mejor red encontrada, dicho así.
      const best = model.example === OWN && !min.exact;
      const pn = min.net;
      const alt = tr(best ? 'exam.alt.pertBest' : 'exam.alt.pert', { n: pn.events.length, m: pn.arcs.length, k: pn.dummies.length });
      const m = { graph: 'aoa', base: pn, pert: pn, title: tr('exam.part.pert'), desc: alt, dx: PAPER_DX, maxW: PAPER_MAX };
      const rows = [...pn.arcs.map((a) => ({ label: a.act, from: a.from, to: a.to, dummy: false })), ...pn.dummies.map((d, i) => ({ label: d.name || `f${i + 1}`, from: d.from, to: d.to, dummy: true }))]
        .sort((x, y) => x.from - y.from || x.to - y.to || natural(x.label, y.label));
      return { s: [{ p: tr('exam.ask.pert') }, { grid: 'aoa', w: GRID.aoa[gridLv][0], h: GRID.aoa[gridLv][1] }],
        o: [{ p: best ? tr('exam.sol.pertBest', { n: k }) : k === 0 ? tr('sol.minDummyNone') : k === 1 ? tr('sol.minDummyOne') : tr('sol.minDummy', { n: k }) }, svgBlock(m, alt),
          table([tr('col.arc'), tr('col.from'), tr('col.to')], rows.map((a) => [a.dummy ? tr('dummy', { name: a.label }) : a.label, a.from, a.to]))],
        r: { pert: [{ p: tr(best ? 'exam.rub.pertBest' : 'exam.rub.pert', { n: k }) }] }, v: { dummies: k } };
    };
    P.det = () => {
      const dt = model.det;
      const dp = dt.own ? PR.parse(dt.rows, 'pred').project : project;
      const seeded = D().seed(dp, { graph: dt.graph, kind: dt.kind, level, sd: dt.sd });
      const dacts = dp.activities.map((a) => a.id);
      const one = seeded.errors.length === 1 ? 'One' : '';
      const s = [{ p: tr(dt.graph === 'aon' ? `exam.ask.detAon${one}` : `exam.ask.detAoa${one}`, { n: seeded.errors.length }) }];
      if (dt.own) {
        const dur = Object.fromEntries(dp.activities.map((a) => [a.id, a.d]));
        s.push({ p: tr('exam.detOwn') }, table([tr('col.act'), tr('col.dur'), tr('col.preds')], dacts.map((id) => [id, dur[id], none(dp.preds[id])])));
      }
      const name = (id) => (id === '_S' ? names.start : id === '_E' ? names.end : id);
      if (dt.graph === 'aon') {
        const R0 = seeded.shown.roy;
        const alt = tr('exam.alt.det', { n: R0.nodes.length, m: R0.arcs.length });
        s.push(svgBlock({ graph: 'aon', project: dp, solution: C().solve(dp), roy: R0, names, title: tr('exam.part.det'), desc: alt, dx: PAPER_DX, maxW: PAPER_MAX }, alt),
          table([tr('col.node'), tr('col.netPreds')], dacts.concat(['_E']).map((id) => {
            const ps = R0.arcs.filter((e) => e.to === id).map((e) => e.from).sort((a, b) => (a === '_S' ? -1 : b === '_S' ? 1 : natural(a, b)));
            return [name(id), ps.length ? ps.map(name).join(', ') : tr('none')];
          })));
      } else {
        const Pn = seeded.shown.pert;
        const alt = tr('exam.alt.detAoa', { n: Pn.events.length, m: Pn.arcs.length, k: Pn.dummies.length });
        s.push(svgBlock({ graph: 'aoa', base: A().build(dp, { method: 'rules' }), pert: Pn, title: tr('exam.part.det'), desc: alt, dx: PAPER_DX, maxW: PAPER_MAX }, alt));
        const rows = [...Pn.arcs.map((a) => ({ label: a.act, from: a.from, to: a.to, dummy: false })), ...Pn.dummies.map((d) => ({ label: d.name, from: d.from, to: d.to, dummy: true }))]
          .sort((x, y) => x.from - y.from || x.to - y.to || natural(x.label, y.label));
        s.push(table([tr('col.arc'), tr('col.from'), tr('col.to')], rows.map((a) => [a.dummy ? tr('dummy', { name: a.label }) : a.label, a.from, a.to])));
      }
      const vals = seeded.shown.values;
      if (vals) {
        if (dt.graph === 'aon') s.push({ p: tr('valuesTitle') }, table([tr('col.act'), L.ES, L.EF, L.LS, L.LF, L.TF, tr('col.crit')], dacts.map((id) => [id, vals.acts[id].ES, vals.acts[id].EF, vals.acts[id].LS, vals.acts[id].LF, vals.acts[id].TF, vals.acts[id].crit ? tr('yes') : tr('no')])));
        else s.push({ p: tr('valuesTitle') }, table([tr('col.event'), L.TE, L.TL, tr('col.slack')], seeded.shown.pert.events.map((e) => [e.n, vals.events[e.n].TE, vals.events[e.n].TL, vals.events[e.n].slack])), { p: tr('critMarked', { acts: dacts.filter((id) => vals.crit[id]).join(', ') || tr('none') }) });
      }
      s.push({ box: 4 });
      const o2 = seeded.errors.map((e, i) => { const x = detText(e, dp, seeded); return { p: tr('exam.sol.detErr', { i: i + 1, text: tr(`exam.det.${x.key}`, x.params) }) }; });
      return { s, o: o2, r: { det: [{ p: tr('exam.rub.det', { n: seeded.errors.length }) }] }, v: { errors: seeded.errors.map((e) => ({ type: e.type, element: e.element })) } };
    };
    P.times = () => {
      const s = []; const o2 = []; const r = {}; const v = {};
      if (sc !== 1) s.push({ p: tr('exam.withMeans') });
      if (it.times.includes('times')) {
        s.push({ p: tr('exam.ask.times') }, table([tr('col.act'), L.ES, L.EF, L.LS, L.LF], acts.map((id) => [id, null, null, null, null])), { p: tr('projectDur') }, { box: 1 });
        o2.push(table([tr('col.act'), L.ES, L.EF, L.LS, L.LF], acts.map((id) => [id, show(T()[id].ES), show(T()[id].EF), show(T()[id].LS), show(T()[id].LF)])), { p: `${tr('projectDur')} ${show(sol.cpm.duration)}` });
        for (const id of acts) for (const f of ['ES', 'EF', 'LS', 'LF']) v[`${id}.${f}`] = val(T()[id][f]);
        v.dur = val(sol.cpm.duration);
        r.times = [{ p: tr('exam.rub.times') }];
      }
      if (it.times.includes('events')) {
        const evs = net.events.map((e) => e.n);
        if (ownNet) s.push({ p: tr('exam.ask.eventsOwn') }, { box: 6 });
        else {
          if (has('succ')) s.push({ p: tr('exam.ask.eventsSucc') });
          else {
            const arcs = [...net.arcs.map((a) => ({ label: a.act, from: a.from, to: a.to, dummy: false })), ...net.dummies.map((x) => ({ label: x.name, from: x.from, to: x.to, dummy: true }))]
              .sort((x, y) => x.from - y.from || x.to - y.to || natural(x.label, y.label));
            s.push({ p: tr('series.ask.evNet') }, table([tr('col.arc'), tr('col.from'), tr('col.to')], arcs.map((a) => [a.dummy ? tr('dummy', { name: a.label }) : a.label, a.from, a.to])));
          }
          s.push({ p: tr('exam.ask.events') }, table([tr('col.event'), L.TE, L.TL, tr('col.slack')], evs.map((nn) => [nn, null, null, null])));
        }
        o2.push(table([tr('col.event'), L.TE, L.TL, tr('col.slack')], evs.map((nn) => [nn, show(sol.events.TE[nn]), show(sol.events.TL[nn]), show(sol.events.slack[nn])])));
        if (ownNet) o2.push(...refNet());
        for (const nn of evs) { v[`e${nn}.TE`] = val(sol.events.TE[nn]); v[`e${nn}.TL`] = val(sol.events.TL[nn]); v[`e${nn}.slack`] = val(sol.events.slack[nn]); }
        r.events = [{ p: tr(ownNet ? 'exam.rub.eventsOwn' : 'exam.rub.events') }];
      }
      return { s, o: o2, r, v };
    };
    P.floats = () => {
      const s = []; const o2 = []; const r = {}; const v = {};
      if (sc !== 1 && !has('times')) s.push({ p: tr('exam.withMeans') });
      const fs = (it.floats.includes('floats') ? ['TF', 'FF', 'IF'] : []).concat(it.floats.includes('sf') ? ['SF'] : []);
      if (fs.length) {
        s.push({ p: tr('exam.ask.floats') }, table([tr('col.act'), ...fs.map((x) => L[x])], acts.map((id) => [id, ...fs.map(() => null)])));
        o2.push(table([tr('col.act'), ...fs.map((x) => L[x])], acts.map((id) => [id, ...fs.map((x) => show(F()[id][x]))])));
        for (const id of acts) for (const x of fs) v[`${id}.${x}`] = val(F()[id][x]);
        // Sin los tiempos de las actividades en el examen, contra la solución (F5k).
        if (it.floats.includes('floats')) r.floats = [{ p: tr(withT() ? 'exam.rub.floats' : 'exam.rub.floatsS') }];
        if (it.floats.includes('sf')) r.sf = [{ p: tr(withT() ? 'exam.rub.sf' : 'exam.rub.sfS') }];
      }
      if (it.floats.includes('critical')) {
        const paths = sol.cpm.criticalPaths.map((x) => x.acts.join(SEP)).sort(natural);
        s.push({ p: tr('exam.ask.critical') }, { box: 2 });
        o2.push({ p: tr('sol.critical', { acts: sol.cpm.critical.join(', ') }) }, { p: tr('sol.paths', { paths: paths.join('; '), dur: show(sol.cpm.duration) }) });
        v.critical = sol.cpm.critical.slice();
        v.paths = paths;
        // Con tiempos, según los del alumno; sin ellos, según las HT que escribe, o la solución si tampoco hay holguras (F5k).
        r.critical = [{ p: tr(withT() ? 'exam.rub.critical' : it.floats.includes('floats') ? 'exam.rub.criticalF' : 'exam.rub.criticalS') }];
      }
      return { s, o: o2, r, v };
    };
    P.minDummy = () => {
      const k = base.info && Number.isInteger(base.info.dummies) ? base.info.dummies : mdSolve(project).value;
      return { s: [{ p: tr('exam.ask.minDummy') }, { box: 1 }], o: [{ p: k === 0 ? tr('sol.minDummyNone') : k === 1 ? tr('sol.minDummyOne') : tr('sol.minDummy', { n: k }) }],
        r: { minDummy: [{ p: tr('exam.rub.minDummy') }] }, v: { dummies: k } };
    };
    P.succ = () => {
      const order = [...acts, ...net.dummies.map((d) => d.name)];
      const byOpt = (a, b) => order.indexOf(a) - order.indexOf(b);
      const lab = (xs) => xs.map((e) => e.act || e.name);
      const rows = []; const solRows = []; const v = {};
      for (const e of net.events) {
        const out = lab(edges.filter((x) => x.from === e.n)).sort(byOpt);
        if (!out.length) continue;
        rows.push([e.n, none(lab(edges.filter((x) => x.to === e.n)).sort(byOpt)), null]);
        solRows.push([e.n, out.join(', ')]);
        v[`e${e.n}.succ`] = out;
      }
      const s = ownNet ? [{ p: tr('exam.ask.succOwn') }, { box: 6 }] : [{ p: tr('exam.ask.succ') }, table([tr('col.event'), tr('col.arrives'), tr('col.leaves')], rows)];
      const o2 = [table([tr('col.event'), tr('col.leaves')], solRows)];
      if (ownNet) o2.push(...refNet());
      return { s, o: o2, r: { succ: [{ p: tr(ownNet ? 'exam.rub.succOwn' : 'exam.rub.succ') }] }, v };
    };
    P.tcl = () => {
      const t = TV(); const ti = it.tcl; const X = model.tcl;
      const s = []; const o2 = []; const r = {}; const v = {};
      const pct = Math.round(X.prob * 100);
      if (ti.includes('moments')) {
        s.push({ p: tr('exam.ask.moments') }, table([tr('col.act'), 'tₑ', 'σ²'], X.rows.map((x) => [x.id, null, null])));
        o2.push(table([tr('col.act'), 'tₑ', 'σ²'], X.rows.map((x) => [x.id, n2(t.mom[x.id].te), n2(t.mom[x.id].var)])));
        for (const x of X.rows) { v[`${x.id}.te`] = t.mom[x.id].te; v[`${x.id}.var`] = t.mom[x.id].var; }
        r.moments = [{ p: tr('exam.rub.moments') }];
      }
      const mEnd = { s: s.length, o: o2.length };   // F6a (D3, P-A1): hasta aquí, «Medias y varianzas»
      if (ti.includes('path')) { s.push({ p: tr('ask.path') }, { box: 1 }); v.path = t.path.slice(); r.path = [{ p: tr('exam.rub.path') }]; }
      if (ti.includes('project')) { s.push({ p: tr('ask.mu') }, { box: 1 }, { p: tr('ask.var') }, { box: 1 }); v.mu = t.mu; v.var = t.var; r.project = [{ p: tr('exam.rub.project') }]; }
      if (ti.includes('path') || ti.includes('project')) o2.push({ p: tr('sol.tclPath', { path: t.path.join(SEP), mu: n2(t.mu), var: n2(t.var) }) });
      if (ti.includes('prob')) {
        s.push({ p: tr('ask.z', { T: X.deadline }) }, { box: 1 }, { p: tr('ask.p', { T: X.deadline }) }, { box: 1 });
        o2.push({ p: tr('sol.tclProb', { var: n2(t.vR), sd: n2(t.sd), T: X.deadline, mu: n2(t.muR), z: n2(t.z), p: n4(t.p), pe: n4(t.pe) }) });
        v.z = t.z; v.p = t.p; r.prob = [{ p: tr('exam.rub.prob') }];
      }
      if (ti.includes('deadline')) {
        s.push({ p: tr('ask.zp', { pct }) }, { box: 1 }, { p: tr('ask.Tp') }, { box: 1 });
        o2.push({ p: tr('sol.tclProbQ', { pct, zp: n2(t.zp), zpe: I.numText(lang, t.zpe, 3), Tp: n2(t.Tp) }) });
        if (X.prob === 0.95) o2.push({ p: tr('sol.tcl95') });
        v.zp = t.zp; v.Tp = t.Tp; r.deadline = [{ p: tr(X.prob === 0.95 ? 'exam.rub.deadline95' : 'exam.rub.deadline') }];
      }
      if (ti.includes('route') && t.route) {
        const R0 = t.route; const route = R0.acts.join(SEP);
        s.push({ p: tr('series.ask.tclRoute', { route }) }, { p: tr('ask.rMu', { route }) }, { box: 1 }, { p: tr('ask.rVar') }, { box: 1 },
          { p: tr('ask.rZ', { T: X.deadline }) }, { box: 1 }, { p: tr('ask.rP', { T: X.deadline }) }, { box: 1 }, { p: tr('ask.both', { T: X.deadline }) }, { box: 1 });
        o2.push({ p: tr('sol.tclRoute', { route, mu: n2(R0.mu), var: n2(R0.var), sd: n2(R0.sd), T: X.deadline, z: n2(R0.z), p: n4(R0.p), pe: n4(R0.pe) }) },
          { p: tr('sol.tclBoth', { pc: n4(t.p), pr: n4(R0.p), both: n4(R0.both) }) });
        Object.assign(v, { 'r.mu': R0.mu, 'r.var': R0.var, 'r.z': R0.z, 'r.p': R0.p, both: R0.both });
        r.route = [{ p: tr('exam.rub.route') }];
      }
      return { s, o: o2, r, v, mEnd };
    };
    P.read = () => {
      const X = model.read; const so = PG().solve('read', X); const ri = it.read;
      const s = [{ p: tr('stem.mcRead') }]; const o2 = []; const r = {}; const v = {};
      const sameAmb = model.tcl && tcl && JSON.stringify(X.tcl.rows) === JSON.stringify(model.tcl.rows);
      if (!sameAmb) s.push(table([tr('col.act')].concat(stmtOn ? [] : [tr('col.preds')], ['a', 'm', 'b']), X.tcl.rows.map((x) => [x.id].concat(stmtOn ? [] : [none(x.preds)], [n2(x.a), n2(x.m), n2(x.b)]))));
      const dec = lang === 'es' ? ',' : '.';
      const ch = (key, pp) => tr(`chart.${key}`, pp);
      const deadline = X.ask.deadline;
      const ids = X.tcl.rows.map((x) => x.id);
      const dist = { kind: 'dist', durations: so.sorted, deadline, title: ch('dist'), desc: ch('distDesc'), dec,
        labels: { deadline: ch('deadline', { d: n2(deadline) }), x: ch('x'), hist: ch('hist'), cdf: ch('cdf') } };
      const idx = { kind: 'indices', rows: ids.map((id) => ({ id, crit: so.crit[id], cruc: so.cruc[id] })), title: ch('idx'), desc: ch('idxDesc'), dec, labels: { crit: ch('crit'), cruc: ch('cruc') } };
      s.push(svgBlock(dist, `${dist.title}. ${dist.desc}`, true), svgBlock(idx, `${idx.title}. ${idx.desc}`, true));
      const pct = Math.round(X.ask.pct * 100);
      const optText = (q, x) => (q.key === 'normal' ? tr(`mcq.${x}`) : q.key === 'promise' ? I.numText(lang, x, 1) : x);
      if (ri.includes('pct')) { s.push({ p: tr('ask.pct', { p: pct }) }, { box: 1 }); v.pct = so.pct.value; r.pct = [{ p: tr('exam.rub.pct', { w: n2(so.classW) }) }]; }
      if (ri.includes('pT')) { s.push({ p: tr('ask.p', { T: deadline }) }, { box: 1 }); v.pT = so.pT; r.pT = [{ p: tr('exam.rub.read') }]; }
      if (ri.includes('crit')) { s.push({ p: tr('ask.crit', { a: X.ask.act }) }, { box: 1 }); v.crit = so.act.crit; r.crit = [{ p: tr('exam.rub.read') }]; }
      if (ri.includes('pct') || ri.includes('pT') || ri.includes('crit')) o2.push({ p: tr('sol.mcRead', { p: pct, v: n2(so.pct.value), w: n2(so.classW), T: deadline, pT: n2(so.pT), a: X.ask.act, c: n2(so.act.crit) }) });
      if (ri.includes('questions')) {
        for (const q of X.questions) {
          const qt = tr(`mcq.${q.key}`, { T: deadline, pn: n4(so.normal.pT) });
          s.push({ p: qt }, { p: q.options.map((x) => optText(q, x)).join(' · ') });
          o2.push({ p: tr('exam.sol.mcq', { q: qt, a: optText(q, q.correct) }) });
          v[`q.${q.key}`] = q.correct;
        }
        r.questions = [{ p: tr('exam.rub.questions') }];
      }
      return { s, o: o2, r, v };
    };
    P.disc = () => {
      const X = model.disc; const so = PG().solve('disc', X); const di = it.disc;
      const durP = (x) => (x.x ? x.x.map((y, i) => `${y} (${fracText(x.p[i])})`).join(' · ') : String(x.d));
      const s = [{ p: tr('stem.mcDisc', { list: X.disc.join(', '), T: X.deadline }) },
        table([tr('col.act'), tr('col.durP')].concat(stmtOn ? [] : [tr('col.preds')]), X.rows.map((x) => [x.id, durP(x)].concat(stmtOn ? [] : [none(x.preds)])))];
      const o2 = []; const r = {}; const v = {};
      if (di.includes('combos')) {
        const head = [tr('exam.col.combo'), ...X.disc, 'T', tr('col.prob')];
        s.push({ p: tr('exam.ask.combos') }, table(head, so.combos.map((x, i) => [i + 1, ...X.disc.map((id) => x.vals[id]), null, null])));
        o2.push(table(head, so.combos.map((x, i) => [i + 1, ...X.disc.map((id) => x.vals[id]), x.T, fracText(x.p)])));
        so.combos.forEach((x, i) => { v[`c${i + 1}.T`] = x.T; v[`c${i + 1}.p`] = x.p; });
        r.combos = [{ p: tr('exam.rub.combos') }];
      }
      if (di.includes('mean')) { s.push({ p: tr('ask.mean') }, { box: 1 }); v.mean = so.mean; r.mean = [{ p: tr('exam.rub.mean') }]; }
      if (di.includes('pT')) { s.push({ p: tr('ask.p', { T: X.deadline }) }, { box: 1 }); v.pT = so.pT; r.pT = [{ p: tr('exam.rub.discP') }]; }
      if (di.includes('mean') || di.includes('pT')) o2.push({ p: tr('sol.mcDisc', { mean: n3(so.mean), T: X.deadline, pT: n3(so.pT) }) });
      if (di.includes('crit')) {
        s.push({ p: tr('exam.ask.critIdx') }, table([tr('col.act'), tr('col.critIdx')], X.disc.map((id) => [id, null])));
        o2.push({ p: tr('sol.crit', { list: X.disc.map((id) => `${id} ${n3(so.crit[id])}`).join(' · ') }) });
        for (const id of X.disc) v[`${id}.crit`] = so.crit[id];
        r.crit = [{ p: tr('exam.rub.discCrit') }];
      }
      return { s, o: o2, r, v };
    };
    P.rep = () => {
      const X = model.rep; const so = PG().solve('rep', X); const ri = it.rep;
      const ids = X.rows.map((x) => x.id);
      const head = [tr('col.run'), ...ids, 'T', tr('exam.col.critRun')];
      const s = [{ p: tr('stem.mcRep', { T: X.deadline }) }];
      if (!stmtOn && !needsData) s.push(table([tr('col.act'), tr('col.preds')], X.rows.map((x) => [x.id, none(x.preds)])));
      s.push(table(head, X.reps.map((row, i) => [i + 1, ...row, ri.includes('reps') ? null : so.reps[i].T, ri.includes('marks') ? null : so.reps[i].crit.join(', ')])));
      const o2 = [table(head, X.reps.map((row, i) => [i + 1, ...row, so.reps[i].T, so.reps[i].crit.join(', ')]))];
      const r = {}; const v = {};
      if (ri.includes('reps')) { so.reps.forEach((x, i) => { v[`r${i + 1}.T`] = x.T; }); r.reps = [{ p: tr('exam.rub.reps') }]; }
      if (ri.includes('marks')) { so.reps.forEach((x, i) => { v[`r${i + 1}.crit`] = x.crit.slice().sort(); }); r.marks = [{ p: tr('exam.rub.marks') }]; }
      if (ri.includes('pT')) { s.push({ p: tr('ask.p', { T: X.deadline }) }, { box: 1 }); v.pT = so.pT; o2.push({ p: tr('sol.mcRep', { k: so.k, n: X.n, T: X.deadline, p: n3(so.pT) }) }); r.pT = [{ p: tr('exam.rub.repP') }]; }
      if (ri.includes('crit')) {
        s.push({ p: tr('exam.ask.critIdx') }, table([tr('col.act'), tr('col.critIdx')], ids.map((id) => [id, null])));
        o2.push({ p: tr('sol.crit', { list: ids.map((id) => `${id} ${so.count[id]}/${X.n}`).join(' · ') }) });
        for (const id of ids) v[`${id}.crit`] = so.crit[id];
        r.crit = [{ p: tr('exam.rub.repCrit') }];
      }
      return { s, o: o2, r, v };
    };

    // ---------- los ejemplos de error consecuente (con el corrector del núcleo) ----------
    function calcExampleOf() {
      // Lo que modela la hoja: tiempos, holguras y marcas de crítica (los sucesos no: nunca arrastran en este ejemplo).
      const ask = [...(it.times || []), ...(it.floats || [])].filter((x) => x !== 'events');
      const shown = (x) => String(r2(x));
      const durRows = base.rows.map((r) => {
        const d0 = r2(sol.project.activities.find((x) => x.id === r.id).d / sc);
        return { id: r.id, name: '', duration: String(d0), links: r.links };
      });
      const gs = GRD().solve(PR.parse(durRows, 'pred').project);
      const sheetOf = () => {
        const sh = { act: {}, dur: shown(gs.cpm.duration) };
        for (const id of acts) sh.act[id] = { ES: shown(gs.cpm.times[id].ES), EF: shown(gs.cpm.times[id].EF), LS: shown(gs.cpm.times[id].LS), LF: shown(gs.cpm.times[id].LF),
          TF: shown(gs.cpm.floats[id].TF), FF: shown(gs.cpm.floats[id].FF), IF: shown(gs.cpm.floats[id].IF), SF: shown(gs.cpm.floats[id].SF) };
        return sh;
      };
      // La hoja de quien se equivoca en el EF de a (δ de más) y sigue bien con sus datos: tiempos, duración y holguras.
      const tryOne = (a, delta) => {
        const sheet = sheetOf(); const orig = sheetOf();
        const sown = `${a}.EF`;
        sheet.act[a].EF = shown(gs.cpm.times[a].EF + delta);
        for (let i = 0; i < 200; i++) {
          const cl = GRD().grade(gs, sheet, ['times', 'floats', 'sf']).cells;
          let changed = false;
          for (const [k, cell] of Object.entries(cl)) {
            const [id, f] = k.split('.');
            if (k === sown || !sheet.act[id] || f === 'crit' || cell.state === 'carried') continue;
            // Si con los datos de la hoja vuelve a valer lo correcto, la casilla vuelve a su valor (punto fijo; N-F4).
            const want = r2(cell.expect) === r2(cell.right) ? orig.act[id][f] : String(cell.expect);
            if (sheet.act[id][f] === want) continue;
            sheet.act[id][f] = want;
            changed = true;
          }
          const ef = shown(Math.max(...acts.filter((id) => !gs.project.succs[id].length).map((id) => Number(sheet.act[id].EF))));
          if (ef !== sheet.dur) { sheet.dur = ef; changed = true; }
          if (!changed) break;
        }
        markCrit(sheet);
        const cl = gradeAsk(sheet);
        return { a, sown, sheet, wrong: Number(sheet.act[a].EF), right: gs.cpm.times[a].EF, carried: Object.keys(cl).filter((k) => cl[k].state === 'carried'), ok: !cl[sown] || cl[sown].state === 'wrong' };
      };
      // Marca como críticas las de holgura total 0 con sus datos, como el alumno coherente que corrige grade: con
      // «holguras», la HT que escribe; si no, la de sus tiempos (F5k); sin los dos, las de verdad (N-F4).
      const markCrit = (sheet) => {
        sheet.crit = ask.includes('floats') ? acts.filter((id) => Math.abs(Number(sheet.act[id].TF)) < 1e-9)
          : ask.includes('times') && ask.includes('critical') ? acts.filter((id) => Math.abs(Number(sheet.act[id].LS) - Number(sheet.act[id].ES)) < 1e-9) : gs.cpm.critical.slice();
      };
      // Sin los tiempos (F5k), el error va en una HT que el alumno escribe (hacen falta «holguras» y «críticas»): solo arrastra
      // las marcas de crítica. Las demás holguras no dependen de la HT.
      const tryTF = (a, delta) => {
        const sheet = sheetOf();
        const sown = `${a}.TF`;
        sheet.act[a].TF = shown(gs.cpm.floats[a].TF + delta);
        markCrit(sheet);
        const cl = gradeAsk(sheet);
        return { a, sown, sheet, wrong: Number(sheet.act[a].TF), right: gs.cpm.floats[a].TF, carried: Object.keys(cl).filter((k) => cl[k].state === 'carried'), ok: !cl[sown] || cl[sown].state === 'wrong' };
      };
      // Corrige lo que pide el examen. core/grade solo corrige la HS con «floats» (grade.js, want.delete('sf')): si se pide la
      // HS sin las demás holguras, se corrige con ellas y luego se quitan HT, HL y HI, que el alumno no escribe (F5k, revisión).
      const gradeAsk = (sheet) => {
        const extra = ask.includes('sf') && !ask.includes('floats');
        const cl = GRD().grade(gs, sheet, extra ? [...ask, 'floats'] : ask, { tfFromTimes: true }).cells;
        if (extra) for (const k of Object.keys(cl)) if (/\.(TF|FF|IF)$/.test(k)) delete cl[k];
        return cl;
      };
      const withTimes = ask.includes('times');
      if (!withTimes && !(ask.includes('floats') && ask.includes('critical'))) return null;
      // El ejemplo: de 3 a 15 casillas arrastradas, mejor si el error pasa a las posteriores; si no, el más corto de al
      // menos 3; si no, el que más arrastre. Primero las actividades no críticas; δ de 1 a 5 o su holgura total.
      const crit = new Set(gs.cpm.critical);
      // Con los tiempos, primero las no críticas; sin ellos, las críticas (su HT de más quita su marca).
      const cands = acts.slice().sort((x, y) => (withTimes ? 1 : -1) * (Number(crit.has(x)) - Number(crit.has(y))));
      const tier = (t) => { const n = t.carried.length; const mid = n >= 3 && n <= 15; return [mid && gs.project.succs[t.a].length ? 0 : mid ? 1 : n >= 3 ? 2 : 3, n >= 3 ? n : -n]; };
      let best = null;
      for (const a of cands) for (const delta of [...new Set([1, 2, 3, 4, 5, r2(gs.cpm.floats[a].TF)])].filter((x) => x > 0)) {
        const t = withTimes ? tryOne(a, delta) : tryTF(a, delta);
        if (!t.ok || !t.carried.length) continue;
        const [k1, k2] = tier(t);
        if (!best || k1 < best.k1 || (k1 === best.k1 && k2 < best.k2)) best = Object.assign(t, { k1, k2 });
      }
      if (!best) return null;
      const { sown, sheet, carried } = best;
      const wrong = best.wrong;
      return { consequent: { kind: 'calc', ask, answers: sheet, sown, carried },
        p: tr('exam.rub.example', { cell: cellName('calc', sown), wrong: I.numText(lang, wrong, 2), right: I.numText(lang, best.right, 2), list: carried.map((k) => cellName('calc', k)).join(', ') }) };
    }
    function probExampleOf(kind) {
      const X = model[kind];
      const so = PG().solve(kind, X);
      const want = PROB_WANT[kind];
      const fields = PGR().fields(kind, X).filter((f) => it[kind].some((x) => want[x] && want[x](f)));
      const fmt = (x) => (Array.isArray(x) ? x.join(', ') : String(x));
      const right = {};
      if (kind === 'tcl') {
        const t = TV();
        for (const x of X.rows) { right[`${x.id}.te`] = r2(t.mom[x.id].te); right[`${x.id}.var`] = r2(t.mom[x.id].var); }
        Object.assign(right, { path: t.path.join(', '), mu: r2(t.mu), var: r2(t.var), z: t.z, p: t.p, zp: t.zp, Tp: r2(t.Tp) });
        if (t.route) Object.assign(right, { 'r.mu': r2(t.route.mu), 'r.var': r2(t.route.var), 'r.z': t.route.z, 'r.p': t.route.p, both: Math.round(t.route.both * 1e4) / 1e4 });
      } else if (kind === 'disc') {
        so.combos.forEach((x, i) => { right[`c${i + 1}.T`] = x.T; right[`c${i + 1}.p`] = x.p; });
        Object.assign(right, { mean: so.mean, pT: so.pT });
        for (const id of X.disc) right[`${id}.crit`] = so.crit[id];
      } else {
        so.reps.forEach((x, i) => { right[`r${i + 1}.T`] = x.T; right[`r${i + 1}.crit`] = x.crit.join(', '); });
        right.pT = so.pT;
        for (const x of X.rows) right[`${x.id}.crit`] = so.crit[x.id];
      }
      const ans = Object.fromEntries(fields.map((f) => [f, fmt(right[f])]));
      let sown = null; let wrongTxt = null;
      if (kind === 'tcl') {
        const a = TV().path[0];
        sown = fields.includes(`${a}.te`) ? `${a}.te` : fields.includes('mu') ? 'mu' : fields.includes('var') ? 'var' : null;
        if (sown) { const w = r2(Number(right[sown]) + 1); ans[sown] = String(w); wrongTxt = I.numText(lang, w, 2); }
      } else if (kind === 'disc') {
        sown = fields.includes('c1.T') ? 'c1.T' : null;
        if (sown) { const w = Number(right[sown]) + 1; ans[sown] = String(w); wrongTxt = String(w); }
      } else {
        sown = fields.includes('r1.crit') ? 'r1.crit' : fields.includes('r1.T') ? 'r1.T' : null;
        if (sown === 'r1.crit') { const cr = so.reps[0].crit; const extra = X.rows.map((x) => x.id).find((id) => !cr.includes(id)); const w = extra ? cr.concat([extra]) : cr.slice(1); ans[sown] = w.join(', '); wrongTxt = w.join(', '); }
        else if (sown) { const w = Number(right[sown]) + 1; ans[sown] = String(w); wrongTxt = String(w); }
      }
      if (!sown) return null;
      const cells = settle((x) => PGR().grade(kind, X, x).cells, ans, sown, fields, fmt);
      const carried = fields.filter((f) => cells[f] && cells[f].status === 'carried');
      if (!carried.length || cells[sown].status !== 'wrong') return null;
      const rightTxt = typeof right[sown] === 'number' && kind === 'tcl' ? I.numText(lang, right[sown], 2) : fmt(right[sown]);
      return { consequent: { kind, answers: ans, sown, carried }, p: tr('exam.rub.example', { cell: cellName(kind, sown), wrong: wrongTxt, right: rightTxt, list: carried.map((k) => cellName(kind, k)).join(', ') }) };
    }

    // ---------- F5j: la parte «Desfases» (plan P1 y P2; notas A1, A2, A5–A7) ----------
    let lagT = null;
    if (has('lag')) {
      lagT = lagTable(o, LETTERS.indexOf(model.letter || 'A'), it.lag, ctx);
      if (!lagT) return { ok: false, reason: 'lag' };
      if (lagOnly) solution.splice(introAt, 0, { p: tr('exam.sol.intro', { letter: model.letter || 'A', sd: lagT.seed }) });
      P.lag = () => XL().part(lagT, it.lag, ctx, { dx: PAPER_DX, maxW: PAPER_MAX, wide: (svg) => widthOf(svg) > WIDE });
    }

    // ---------- F6a (D2): los números de cada criterio de la rúbrica ----------
    // Cuántas casillas, actividades, sucesos o valores tiene cada apartado (de los valores de la solución) y lo que vale
    // cada uno con los puntos del apartado; ROY y PERT, con las reglas de core/roycheck; el detective y las críticas, por
    // mitades. null si el apartado no lleva línea.
    // Hasta tres decimales; «≈» si no es exacto (0,5 entre 37 casillas: ≈ 0,014).
    const pv = (x) => { const r = Math.round(x * 1000) / 1000; return `${Math.abs(r - x) > 1e-9 ? '≈ ' : ''}${I.numText(lang, r, 3)}`; };
    const cnt = (V, re) => Object.keys(V || {}).filter((k) => re.test(k)).length;
    const probN = (kind, x) => PGR().fields(kind, model[kind]).filter((f) => PROB_WANT[kind][x] && PROB_WANT[kind][x](f)).length;
    function numLine(p, x, V, pts) {
      const line = (k, prm) => ({ p: tr(`exam.rub.num.${k}`, prm) });
      const each = (k, n) => (n ? line(n === 1 ? 'one' : k, { v: pv(pts / n), n, pts: pv(pts) }) : null);
      const half = pts / 2;
      if (p === 'stmt') return each('acts', cnt(V, /\.preds$/));
      if (p === 'roy') return line('roy', { pts: pv(pts), n: V.arcs.length, half: pv(half) });
      if (p === 'pert') {
        // Las precedencias inmediatas, como las cuenta core/roycheck.pertHits (sin las redundantes de la tabla; revisión F1).
        const m = RC().pertHits({ events: [], arcs: [], dummies: [] }, sol.project).total;
        return line('pert', { pts: pv(pts), n: V.dummies, d: pv(pts * 0.05), dmax: pv(pts * 0.2), m, max: pv(pts * 0.6) });
      }
      if (p === 'det') { const n = V.errors.length; return line('det', { v: pv(pts / n), n, h: pv(pts / n / 2), pts: pv(pts) }); }
      // Con la red PERT del alumno, sus sucesos son los de su red: la línea da lo de la red de la solución como referencia
      // (revisión F2).
      if (p === 'times' && x === 'events') { const n = cnt(V, /^e\d+\.(TE|TL|slack)$/); return n && ownNet ? line('cellsOwn', { v: pv(pts / n), n, pts: pv(pts) }) : each('cells', n); }
      if (p === 'times') return each('cells', cnt(V, /^(?!e\d+\.).*\.(ES|EF|LS|LF)$/) + ('dur' in V ? 1 : 0));
      if (p === 'floats') {
        if (x === 'floats') return each('cells', cnt(V, /\.(TF|FF|IF)$/));
        if (x === 'sf') return each('cells', cnt(V, /\.SF$/));
        const acts = sol.project.activities.length;
        return line('crit', { half: pv(half), v: pv(half / acts), n: acts, w: pv(half / Math.max(1, V.paths.length)) });
      }
      if (p === 'minDummy') return line('all', { v: pv(pts) });
      if (p === 'succ') { const n = cnt(V, /\.succ$/); return n && ownNet ? line('eventsOwn', { v: pv(pts / n), n, pts: pv(pts) }) : each('events', n); }
      if (p === 'tcl' || p === 'disc' || p === 'rep') return each('values', probN(p, x));
      if (p === 'read') return each('values', x === 'questions' ? cnt(V, /^q\./) : 1);
      if (p === 'lag') {
        if (x === 'lagTimes') return each('cells', cnt(V, /\.(ES|EF|LS|LF)$/) + ('dur' in V ? 1 : 0));
        if (x === 'lagFloats') return each('cells', cnt(V, /\.(TF|FF)$/));
        if (x === 'lagCls') return each('acts', Object.keys(V.classes || {}).length);
        const acts = lagT.rows.length;
        return line('lagCrit', { half: pv(half), v: pv(half / acts), n: acts, w: pv(half / Math.max(1, V.critRels.length)) });
      }
      return null;
    }

    // ---------- montaje ----------
    // F6a (D3, P-A1): con «Probabilidad» (con sus medias) y «Tiempos» u «Holguras», «Medias y varianzas» va delante, como
    // una pieza aparte de la parte de probabilidad; el resto de la parte sigue en su sitio. Los puntos son los de hoy.
    const splitT = has('tcl') && it.tcl.includes('moments') && (has('times') || has('floats'));
    let tclDone = null;
    const pieceOf = (p) => {
      if (!splitT || p !== 'tcl' && p !== 'tclM') return null;
      if (!tclDone) tclDone = P.tcl();
      const { s: S, o: O, r: R, v: V, mEnd } = tclDone;
      const mPts = points.tcl.items.moments;
      return p === 'tclM'
        ? { part: { s: S.slice(0, mEnd.s), o: O.slice(0, mEnd.o), r: { moments: R.moments }, v: V }, title: tr(tclRestOn ? 'exam.part.tclMoments' : 'exam.part.tcl'), pts: mPts, items: ['moments'], piece: tclRestOn ? 1 : undefined }
        : { part: { s: S.slice(mEnd.s), o: O.slice(mEnd.o), r: R, v: V }, title: tr('exam.part.tclRest'), pts: Math.round((points.tcl.pts - mPts) * U) / U, items: it.tcl.filter((x) => x !== 'moments'), piece: 2 };
    };
    // Sin más apartados de probabilidad que las medias, la parte entera va delante (no hay resto).
    const tclRestOn = splitT && it.tcl.some((x) => x !== 'moments');
    // Las medias, tras «Del enunciado a la tabla» si lo hay (sus datos están ahí; revisión F5), y si no, delante.
    const order = splitT ? c.parts.filter((x) => x !== 'tcl' || tclRestOn) : c.parts;
    if (splitT) order.splice(order[0] === 'stmt' ? 1 : 0, 0, 'tclM');
    for (const p of order) {
      const piece = pieceOf(p);
      const part = piece ? piece.part : P[p]();
      const key = piece ? 'tcl' : p;
      values[key] = part.v;
      const title = piece ? piece.title : tr(`exam.part.${p}`);
      const mark = () => (piece ? Object.assign({ part: 'tcl', title, pts: piece.pts }, piece.piece ? { piece: piece.piece } : {}) : { part: p, title, pts: points[p].pts });
      student.push(mark(), ...part.s);
      solution.push(mark(), ...part.o);
      rubric.push(mark());
      const items = piece ? piece.items : it[p] || [p];
      for (const x of items) {
        const num = numLine(key, x, part.v, points[key].items[x]);
        rubric.push({ item: x, part: key, pts: points[key].items[x] }, ...((part.r && part.r[x]) || [{ p: tr(`exam.rub.${key}`) }]), ...(num ? [num] : []));
      }
      if (((p === 'times' && withT()) || (p === 'floats' && !withT())) && !calcExample) {
        calcExample = true;
        const ex = calcExampleOf();
        if (ex) rubric.push(ex);
      }
      if (p === 'lag' && part.ex) rubric.push(part.ex);
      if (['tcl', 'disc', 'rep'].includes(p)) {   // con la pieza aparte, el ejemplo va con el resto de la parte
        const ex = probExampleOf(p);
        if (ex) rubric.push(ex);
      }
    }
    // Con solo «Desfases», el proyecto común no sale en el examen: solo el enlace de su parte (F5j).
    const link = c.parts.some((p) => p !== 'lag') ? linkOf(model, o, c, ctx) : null;
    const lagLink = lagT ? XL().link(lagT, ctx, APP) : null;
    // Con la tabla propia y «Del enunciado a la tabla», el enlace llevaría la tabla, que es la respuesta: va en la solución
    // (revisión F5g, F2; decisión del autor).
    if (link && extras.qr && model.example === OWN && stmtOn) solution.push({ link });
    else if (link && extras.qr) student.push({ link });
    // El de «Desfases», aparte y siempre en el enunciado (su tabla no es la respuesta de nada; notas A1 y A6).
    if (lagLink && extras.qr) student.push({ link: lagLink, lag: true, alone: !student.some((b) => 'link' in b) });
    if (has('tcl') && extras.normal) student.push({ annex: 'normal' });
    // F6a (D5, P-B): las hojas para dibujar, solo si alguna parte dibuja (ROY, PERT o Detective).
    // También cuando el alumno trabaja «Sobre tu red PERT» sin la parte que la construye (revisión F6).
    const ownDraw = stmtOn && !has('pert') && ((has('times') && it.times.includes('events')) || has('succ'));
    if (extras.grid && (c.parts.some((p) => DRAWS.includes(p)) || ownDraw)) student.push({ annex: 'grid', w: GRID.aon[gridLv][0], h: GRID.aon[gridLv][1] });
    const meta = { letter: model.letter || 'A', seed: model.seed, sdUsed: model.sdUsed, example: model.example || null, level: o.level };
    const out = { ok: true, meta, student, solution, rubric, values, points, link };
    if (lagT) { out.lagLink = lagLink; out.meta.lag = { level: lagT.level, seed: lagT.seed }; }
    // Con solo «Desfases», el pie y la línea de estado dan la semilla de su tabla, sin el ejemplo del proyecto común (F7).
    if (lagT && lagOnly) Object.assign(out.meta, { seed: meta.seed == null ? modelSeed(o.seed, LETTERS.indexOf(meta.letter)) : meta.seed, sdUsed: lagT.seed, example: null, lagOnly: true });
    return out;
  }

  // ---------- F5g (revisión, F11): ¿caben en papel las redes de la tabla propia? ----------
  /** El cuerpo de la hoja (A4: 680×987; carta: 703×921) y el de la girada (921×680, menos el título): lo menor de los dos
   *  papeles. Una red de hasta 829 px va derecha (a 680 px de ancho como mucho); una más ancha, girada, hasta 1120 px. Con
   *  eso, la letra (13 px) no baja de 8 pt; además, el alto no puede pasar del de la hoja. */
  const PAPER_BODY = { w: 680, h: 921, rotH: 640 };
  function fitsPaper(svg) {
    const num = (k) => { const m = new RegExp(`${k}="(\\d+(?:\\.\\d+)?)"`).exec(svg || ''); return m ? Number(m[1]) : 0; };
    const w = num('width'); const h = num('height');
    if (!w || !h) return true;
    if (w <= WIDE) return h * Math.min(1, PAPER_BODY.w / w) <= PAPER_BODY.h;
    return w <= PAPER_MAX && h * Math.min(1, PAPER_BODY.h / w) <= PAPER_BODY.rotH;
  }
  /** Las redes de una tabla propia válida (t, de examown.parse) como se dibujan en papel: { aon, aoa } (null sin ctx.svg). */
  function paperFit(t, ctx) {
    if (!t || !t.ok || !ctx || !ctx.svg) return null;
    const project = t.project;
    const sol = GRD().solve(project);
    const names = { start: ctx.tr ? ctx.tr('start') : 'Inicio', end: ctx.tr ? ctx.tr('end') : 'Fin' };
    const aon = ctx.svg({ graph: 'aon', project, solution: sol.cpm, roy: RC().fromTable(project), names, title: '', desc: '', dx: PAPER_DX, maxW: PAPER_MAX });
    const aoa = [mdSolve(project).net, sol.net].every((n) => fitsPaper(ctx.svg({ graph: 'aoa', base: n, pert: n, title: '', desc: '', dx: PAPER_DX, maxW: PAPER_MAX })));
    return { aon: fitsPaper(aon), aoa };
  }

  /** El enlace corto del alumno (P3; con un ejemplo, H3). */
  function linkOf(model, o, c, ctx) {
    const lang = ctx.lang === 'en' ? 'en' : 'es';
    // F6d (revisión, 1): sin nota, el laboratorio abre la del idioma; solo se omite cuando coincide con ella en inglés (QR
    // más corto, como antes). Con lang=es va siempre: nota=en ya no es lo que se abre sin ella.
    const nota = ctx.nota === 'es' ? '&nota=es' : (lang === 'es' ? '&nota=en' : '');
    const id = model.example;
    if (id === OWN) return EO().studentLink(c.own, lang, ctx.nota);
    if (id) {
      if (id === 'kl' || id === 'hl') return `${APP}#v=unc&um=m6&ue=${id}&lang=${lang}${nota}`;
      if (id === 'kd') return `${APP}#v=unc&um=m7&ue=kd&lang=${lang}${nota}`;
      return `${APP}#v=route&ex=${id}&lang=${lang}${nota}`;
    }
    const head = (xk) => `${APP}#v=ex&xk=${xk}&lv=${o.level}&sd=${model.sdUsed}&lang=${lang}${nota}`;
    if (c.parts.includes('tcl')) return head('tcl') + (c.items.tcl.includes('route') ? '&xo=1' : '');
    const mc = ['read', 'disc', 'rep'].filter((p) => c.parts.includes(p)).pop();
    if (mc) return `${head('mc')}&mv=${mc}`;
    return head('calc');
  }

  const api = { PARTS, ITEMS, LEVELS, MAX_MODELS, TRIES_EXAM, MODEL_STEP, SEED_MAX, EXAMPLES, STRUCT_ONLY, partsOf, detOwnEx, check, stagesOf,
    modelSeed, start, step, result, project, models, APP, PAPER_DX, PAPER_MAX, WIDE, GRID, OWN, gridLevel, points, itemPoints, document, SCALES, UNITS,
    PAPER_BODY, fitsPaper, paperFit, WORK, DRAWS };
  root.PNL = root.PNL || {};
  root.PNL.exam = api;
  if (isNode) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
