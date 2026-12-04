/*
 * core/examlag — la parte «Desfases» del examen imprimible (spec f5j-examen-desfases; plan P1 y notas A1, A2, A5–A7). Su
 * tabla es aparte, siempre generada: la de core/gprgen con el nivel del examen y la semilla de cada modelo (la misma que
 * abre «Ejercicios» con xk=lag), resuelta con core/gprgrade (core/gpr). Cuatro apartados (ITEMS): tiempos y duración,
 * holguras total y libre, actividades y relaciones críticas, y la clase de cada crítica (Valls y Lino, 2001).
 *   table(level, sd, o) → la tabla de la primera s = sd, sd + 1… (hasta SEARCH) que sirve: con «críticas», al menos una
 *     relación crítica; con «clases», al menos una crítica con clase que no sea normal (decisiones del autor en clarify,
 *     como las etapas 21 y 22 de Moodle); que no repite la de un modelo anterior (o.avoid, sus claves); y cuya red en papel
 *     no tiene etiquetas que se tocan ni sobre una caja (o.clash(modelo) → true si algo se toca; obligatorio, nota A2).
 *     { level, seed: s, used, gv, rows, gp, sol, key } o null. La semilla del enlace es s (no used): abre la misma tabla.
 *   netModel(t, o) → el modelo de views/net-svg de la red ROY con la relación en cada flecha, a 13 px (LABEL_PX) y con los
 *     parámetros de papel (o.dx, o.maxW); o.bold, las flechas críticas; o.nota y o.lang, la notación de las etiquetas.
 *   part(t, items, ctx, paper) → { s, o, r, v }: los bloques del enunciado (frase de la notación, tabla de datos, red,
 *     preguntas, las seis clases y la tabla en blanco), de la solución, de la rúbrica por apartado (con un ejemplo de error
 *     consecuente corregido con gprgrade.grade, si se puede) y las cifras. ctx = { lang, nota, labels, tr, svg }.
 *   link(t, ctx, app) → el enlace del alumno al mismo ejercicio de «Ejercicios».
 * Sin DOM ni azar.
 */
(function (root) {
  'use strict';

  const isNode = typeof module !== 'undefined' && module.exports;
  const GG = isNode ? require('./gprgen.js') : root.PNL.gprgen;
  const GR = isNode ? require('./gprgrade.js') : root.PNL.gprgrade;
  const C = isNode ? require('./cpm.js') : root.PNL.cpm;
  const NET = isNode ? require('../views/gpr-net.js') : root.PNL.gprNet;

  const ITEMS = ['lagTimes', 'lagFloats', 'lagCrit', 'lagCls'];
  const SEARCH = 50;
  const LABEL_PX = 13;
  const CLASSES = GR.CLASSES;
  /** Las críticas con clase (las que corrige el ejercicio). */
  const classed = (sol) => sol.critical.filter((a) => sol.classes[a] && sol.classes[a].cls);

  /** ¿Sirve la tabla para los apartados marcados? */
  function fits(sol, items) {
    if (items.includes('lagCrit') && !sol.critRels.length) return false;
    if (items.includes('lagCls') && !classed(sol).some((a) => sol.classes[a].cls !== 'normal')) return false;
    return true;
  }

  /** La red ROY de la tabla (una flecha por par relacionado, con Inicio y Fin) con sus etiquetas. */
  function netModel(t, o) {
    const opt = o || {};
    const cp = NET.structure(t.gp);
    const arcs = [];
    for (const a of cp.activities) {
      if (!cp.preds[a.id].length) arcs.push({ from: '_S', to: a.id });
      for (const p of cp.preds[a.id]) arcs.push({ from: p, to: a.id });
      if (!cp.succs[a.id].length) arcs.push({ from: a.id, to: '_E' });
    }
    const m = { graph: 'aon', project: cp, solution: C.solve(cp), roy: { arcs, nodes: [{ id: '_S' }, ...cp.activities.map((a) => ({ id: a.id })), { id: '_E' }] },
      names: opt.names || { start: 'S', end: 'E' }, title: opt.title || '', desc: opt.desc || '',
      labels: NET.labels(t.gp, opt.nota || 'en', opt.lang || 'en', opt.relName || ((x) => x)), labelPx: LABEL_PX, dx: opt.dx, maxW: opt.maxW };
    if (opt.bold) m.bold = opt.bold;
    return m;
  }

  /** La tabla de la parte para un nivel y una semilla (ver arriba), o null si en SEARCH semillas ninguna sirve. */
  function table(level, sd, o) {
    const items = (o && o.items) || ITEMS;
    const avoid = new Set((o && o.avoid) || []);
    if (!o || typeof o.clash !== 'function') throw new Error('examlag.table: falta o.clash (nota A2)');
    for (let i = 0; i < SEARCH; i++) {
      const s = GG.seedAt(sd, i);
      const g = GG.generate(level, s);
      if (!g.ok) continue;
      const S = GR.solve(g.rows);
      if (!S || !fits(S.sol, items)) continue;
      const key = JSON.stringify(g.rows);
      if (avoid.has(key)) continue;
      const t = { level, seed: s, used: g.sdUsed, gv: GG.VERSION, rows: g.rows, gp: S.gp, sol: S.sol, key };
      // Las etiquetas miden lo mismo en las dos notaciones y los dos idiomas: la comprobación no depende de ellos.
      if (o.clash(netModel(t, { dx: o.dx, maxW: o.maxW }))) continue;
      return t;
    }
    return null;
  }

  /** El enlace del alumno al mismo ejercicio de «Desfases» en «Ejercicios» (nota A1: aparte del del proyecto). */
  function link(t, ctx, app) {
    const lang = ctx.lang === 'en' ? 'en' : 'es';
    // F6d (revisión, 1): sin nota, el laboratorio abre la del idioma; solo se omite cuando coincide con ella en inglés (QR
    // más corto, como antes). Con lang=es va siempre: nota=en ya no es lo que se abre sin ella.
    return `${app}#v=ex&xk=lag&lv=${t.level}&sd=${t.seed}&lang=${lang}${ctx.nota === 'es' ? '&nota=es' : (lang === 'es' ? '&nota=en' : '')}`;
  }

  /** El ejemplo de error consecuente: un fin temprano equivocado (con «tiempos») o una holgura total (con «críticas»). */
  function example(t, items, ctx) {
    const { gp, sol } = t;
    const S = { gp, sol };
    const ids = gp.activities.map((a) => a.id);
    const ask = [];
    if (items.includes('lagTimes')) ask.push('ES', 'EF', 'LS', 'LF');
    if (items.includes('lagFloats')) ask.push('TF', 'FF');
    const withTimes = items.includes('lagTimes');
    // Sin «tiempos», el error va en una holgura total que el alumno escriba: hace falta «holguras» (y «críticas»).
    if (!withTimes && !(items.includes('lagFloats') && items.includes('lagCrit'))) return null;
    // F3 de la revisión (decisión del autor): con «tiempos» y sin «holguras», las marcas se juzgan con la holgura total que
    // dan los tiempos del alumno (tᵢ* − tᵢ), que no escribe; se rellena antes de cada corrección.
    const hiddenTF = withTimes && !items.includes('lagFloats') && items.includes('lagCrit');
    const field = withTimes ? 'EF' : 'TF';
    const right = (a, f) => (f in sol.times[a] ? sol.times[a][f] : sol.floats[a][f]);
    const base = () => ({
      act: Object.fromEntries(ids.map((a) => [a, Object.fromEntries(ask.map((f) => [f, String(right(a, f))]))])),
      dur: withTimes ? String(sol.duration) : '',
      crit: items.includes('lagCrit') ? sol.critical.slice() : [],
      rels: items.includes('lagCrit') ? sol.critRels.slice() : [],
    });
    const fields = [...ids.flatMap((a) => ask.map((f) => `${a}.${f}`)), ...(withTimes ? ['dur'] : [])];
    const marks = items.includes('lagCrit') ? [...ids.map((a) => `${a}.crit`), ...gp.rels.map((r, k) => `r${k}.crit`)] : [];
    const tryOne = (a, delta) => {
      const sheet = base();
      if (!withTimes) sheet.act[a].TF = String(right(a, 'TF') + delta);
      else sheet.act[a].EF = String(right(a, 'EF') + delta);
      const sown = `${a}.${field}`;
      // El alumno coherente: cada casilla (salvo la del error) cuya fórmula, con los datos del alumno, da otra cosa que la
      // solución toma ese valor, y vuelve a la solución si deja de darla, hasta que no cambia nada; las marcas de crítica,
      // igual (como settle en core/exam).
      let cells = null;
      const set = (k, val) => {
        if (k === 'dur') { if (sheet.dur === val) return false; sheet.dur = val; return true; }
        const [x, f] = k.split('.');
        if (sheet.act[x][f] === val) return false;
        sheet.act[x][f] = val; return true;
      };
      const mark = (k, on) => {
        const [x] = k.split('.');
        const rel = /^r\d+$/.test(x);
        const list = rel ? sheet.rels : sheet.crit; const id = rel ? Number(x.slice(1)) : x;
        const at = list.indexOf(id);
        if (on && at < 0) { list.push(id); return true; }
        if (!on && at >= 0) { list.splice(at, 1); return true; }
        return false;
      };
      for (let i = 0; i < 200; i++) {
        if (hiddenTF) for (const x of ids) sheet.act[x].TF = String(Number(sheet.act[x].LS) - Number(sheet.act[x].ES));
        cells = GR.grade(S, sheet).cells;
        let changed = false;
        for (const k of fields) {
          if (k === sown) continue;
          const c = cells[k];
          if (set(k, String(Math.abs(c.expect - c.right) > 1e-9 ? c.expect : c.right))) changed = true;
        }
        for (const k of marks) if (mark(k, cells[k].expect)) changed = true;
        if (!changed) break;
      }
      const carried = [...fields, ...marks].filter((k) => cells[k] && cells[k].state === 'carried');
      return { a, sown, wrong: Number(withTimes ? sheet.act[a].EF : sheet.act[a].TF), sheet, carried, ok: cells[sown].state === 'wrong' };
    };
    const crit = new Set(sol.critical);
    const succ = (a) => gp.rels.some((r) => r.from === a);
    const cands = ids.slice().sort((x, y) => Number(crit.has(x)) - Number(crit.has(y)));
    const tier = (x) => { const n = x.carried.length; const mid = n >= 3 && n <= 15; return [mid && succ(x.a) ? 0 : mid ? 1 : n >= 3 ? 2 : 3, n >= 3 ? n : -n]; };
    let best = null;
    for (const a of cands) {
      for (const delta of [1, 2, 3, 4, 5]) {
        const x = tryOne(a, delta);
        if (!x.ok || !x.carried.length) continue;
        const [k1, k2] = tier(x);
        if (!best || k1 < best.k1 || (k1 === best.k1 && k2 < best.k2)) best = Object.assign(x, { k1, k2 });
      }
    }
    if (!best) return null;
    const { tr } = ctx; const L = ctx.labels;
    const relLabel = (k) => { const r = gp.rels[k]; return `${r.from} → ${r.to} ${NET.relTag(r, ctx.nota, ctx.lang)}`; };
    const name = (k) => {
      if (k === 'dur') return tr('exam.cell.dur');
      const [x, f] = k.split('.');
      if (f === 'crit') return /^r\d+$/.test(x) && !ids.includes(x) ? tr('exam.lag.cellRel', { rel: relLabel(Number(x.slice(1))) }) : tr('exam.cell.crit', { a: x });
      return tr('exam.cell.act', { f: L[f] || f, a: x });
    };
    return { consequent: { kind: 'lag', answers: best.sheet, sown: best.sown, carried: best.carried },
      p: tr('exam.rub.example', { cell: name(best.sown), wrong: String(best.wrong), right: String(right(best.a, field)), list: best.carried.map(name).join(', ') }) };
  }

  /** Los bloques de la parte (ver arriba). paper = { dx, maxW, wide(svg) }. */
  function part(t, items, ctx, paper) {
    const { tr } = ctx; const L = ctx.labels;
    const { gp, sol } = t;
    const ids = gp.activities.map((a) => a.id);
    const d = Object.fromEntries(gp.activities.map((a) => [a.id, a.d]));
    const has = (x) => items.includes(x);
    const into = (id) => gp.rels.filter((r) => r.to === id).map((r) => NET.relText(r, ctx.nota, ctx.lang));
    const relLabel = (k) => { const r = gp.rels[k]; return `${r.from} → ${r.to} ${NET.relTag(r, ctx.nota, ctx.lang)}`; };
    const tbl = (head, rows) => { const x = { table: { head, rows } }; if (rows.some((r) => r.includes(null))) x.fill = true; return x; };
    const alt = tr('alt.lagNet', { n: ids.length, m: gp.rels.length });
    const names = { start: tr('start'), end: tr('end') };
    const svgBlock = (bold) => {
      const m = netModel(t, { nota: ctx.nota, lang: ctx.lang, relName: (x) => tr(`lag.relName.${x}`), names, title: alt, desc: alt, dx: paper.dx, maxW: paper.maxW, bold });
      const svg = ctx.svg ? ctx.svg(m) : null;
      return { svg, model: m, alt, wide: !!svg && paper.wide(svg) };
    };
    const cols = [...(has('lagTimes') ? ['ES', 'EF', 'LS', 'LF'] : []), ...(has('lagFloats') ? ['TF', 'FF'] : [])];
    const head = [tr('col.act'), ...cols.map((f) => L[f]), ...(has('lagCrit') ? [tr('exam.lag.colCrit')] : []), ...(has('lagCls') ? [tr('col.lagCls')] : [])];
    const right = (a, f) => (f in sol.times[a] ? sol.times[a][f] : sol.floats[a][f]);
    const crit = new Set(sol.critical);
    const clsOf = (a) => (crit.has(a) && sol.classes[a] && sol.classes[a].cls ? tr(`lag.cls.${sol.classes[a].cls}`) : tr('none'));
    const s = []; const o = []; const r = {}; const v = {};
    // El enunciado: la notación, la tabla, la red, las preguntas y la tabla en blanco.
    s.push({ p: tr('exam.lag.data', { fs: NET.code('FS', ctx.nota) }) },
      tbl([tr('col.act'), tr('col.dur'), tr('col.lagLinks')], ids.map((id) => [id, d[id], into(id).length ? into(id).join(', ') : tr('none')])),
      svgBlock(null));
    for (const x of ITEMS) if (has(x)) s.push({ p: tr(`exam.lag.ask.${x}`) });
    if (has('lagCls')) s.push({ p: tr('exam.lag.classes', { list: CLASSES.map((c) => tr(`lag.cls.${c}`)).join(', ') }) });
    s.push(tbl(head, ids.map((id) => [id, ...head.slice(1).map(() => null)])));
    if (has('lagTimes')) s.push({ p: tr('projectDur') }, { box: 1 });
    // La solución.
    o.push({ p: tr('exam.lag.solIntro', { sd: t.seed }) },
      tbl(head, ids.map((id) => [id, ...cols.map((f) => right(id, f)), ...(has('lagCrit') ? [crit.has(id) ? tr('yes') : tr('no')] : []), ...(has('lagCls') ? [clsOf(id)] : [])])));
    if (has('lagTimes')) o.push({ p: `${tr('projectDur')} ${sol.duration}` });
    if (has('lagCrit')) {
      o.push({ p: tr('lag.given', { acts: sol.critical.join(', ') || tr('none'), rels: sol.critRels.map(relLabel).join('; ') || tr('none') }) },
        svgBlock(NET.critEdges(gp, sol, NET.structure(gp))));
    }
    // Las cifras.
    for (const id of ids) for (const f of cols) v[`${id}.${f}`] = right(id, f);
    if (has('lagTimes')) v.dur = sol.duration;
    if (has('lagCrit')) { v.critical = sol.critical.slice(); v.critRels = sol.critRels.map(relLabel); }
    if (has('lagCls')) v.classes = Object.fromEntries(classed(sol).map((a) => [a, sol.classes[a].cls]));
    // La rúbrica.
    // «Críticas» (F3 de la revisión de la F5j y F5k): con «holguras», la HT escrita (y sin «tiempos», las relaciones con los
    // de la solución: lagCritF); sin «holguras», la HT de los tiempos del alumno, o solo la solución si tampoco hay «tiempos».
    const critKey = () => (has('lagFloats') ? (has('lagTimes') ? 'lagCrit' : 'lagCritF') : has('lagTimes') ? 'lagCritT' : 'lagCritS');
    // «Holguras» sin «tiempos»: contra la solución (no hay tiempos del alumno con los que arrastrar; F5k, revisión M1).
    const rubKey = (x) => (x === 'lagCrit' ? critKey() : x === 'lagFloats' && !has('lagTimes') ? 'lagFloatsS' : x);
    for (const x of ITEMS) if (has(x)) r[x] = [{ p: tr(`exam.lag.rub.${rubKey(x)}`) }];
    const ex = example(t, items, ctx);
    return { s, o, r, v, ex };
  }

  const api = { ITEMS, SEARCH, LABEL_PX, fits, netModel, table, link, part, _: { example, classed } };
  root.PNL = root.PNL || {};
  root.PNL.examlag = api;
  if (isNode) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
