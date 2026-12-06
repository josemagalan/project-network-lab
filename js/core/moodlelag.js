/*
 * core/moodlelag — las etapas 18 a 22 del banco de Moodle, las de precedencias generalizadas (spec f5i-moodle-desfases;
 * plan P1, P6 y notas A1, A2 y A5). Cada pregunta sale de una tabla de core/gprgen (la misma que abre «Ejercicios» con
 * xk=lag, la semilla y el nivel) con la solución de core/gpr (por core/gprgrade.solve), y da los datos de la etapa
 * anterior, porque Moodle no admite error consecuente:
 *   lagEarly (18): ES y EF de cada actividad y la duración;  lagLate (19): LS y LF, con los tempranos y la duración;
 *   lagFloats (20): TF y FF, con los cuatro tiempos;  lagCrit (21): casillas de actividades (en fila) y de relaciones
 *   (una por línea, P-A), +100/c cada acierto y −100/c cada falsa, con los cuatro tiempos;  lagClass (22): un desplegable
 *   con las seis clases por actividad crítica con clase, con las críticas como datos.
 * Las etapas 21 y 22 piden algo a la tabla (21: al menos una relación crítica y no más de MAX_MR críticas de cada clase;
 * 22: al menos una crítica con clase que no sea normal): si la de la semilla no lo cumple, la de la siguiente que sirve, hasta SEARCH semillas seguidas (A2). La
 * semilla de la pregunta es la que abre esa tabla en «Ejercicios». Cada pregunta lleva la tabla, la red ROY con la
 * relación en cada flecha como imagen (ctx.svg, la de views/net-svg; alternativa: alt.lagNet y la tabla) y los enlaces.
 * El modelo de pregunta es el de core/moodle (que la llama con kit = { APP, MR_FRACTIONS }). Sin DOM ni azar.
 */
(function (root) {
  'use strict';

  const isNode = typeof module !== 'undefined' && module.exports;
  const GG = isNode ? require('./gprgen.js') : root.PNL.gprgen;
  const GR = isNode ? require('./gprgrade.js') : root.PNL.gprgrade;
  const C = isNode ? require('./cpm.js') : root.PNL.cpm;
  const U = isNode ? require('./urlstate.js') : root.PNL.urlstate;
  const NET = isNode ? require('../views/gpr-net.js') : root.PNL.gprNet;

  const STAGES = ['lagEarly', 'lagLate', 'lagFloats', 'lagCrit', 'lagClass'];
  const SEARCH = 50;
  // T010 (revisión, F7): la etapa 21 da +100/c con c ≤ MAX_MR (las fracciones de core/moodle que admite Moodle); una tabla
  // con más críticas (actividades o relaciones; 11 relaciones en unas 14 de cada 100 000 difíciles) no sirve: la siguiente.
  const MAX_MR = 10;
  const CLASSES = GR.CLASSES;
  // Qué le pasa al proyecto si la actividad se alarga o se acorta un poco (como en «Ejercicios», ex-gpr.EFF).
  const EFF = { normal: ['up', 'down'], reverse: ['down', 'up'], neutral: ['same', 'same'], bicritical: ['up', 'up'], incNormal: ['up', 'same'], decReverse: ['same', 'up'] };
  const codes = (nota) => ({ fs: NET.code('FS', nota), ss: NET.code('SS', nota), sf: NET.code('SF', nota) });
  const relLabel = (r, nota, lang) => `${r.from} → ${r.to} ${NET.relTag(r, nota, lang)}`;
  /** Las críticas con clase (las que corrige el ejercicio). */
  const classed = (sol) => sol.critical.filter((a) => sol.classes[a] && sol.classes[a].cls);

  /** ¿Sirve la tabla para la etapa? (21: al menos una relación crítica y, de cada lista, MAX_MR como mucho; 22: al menos una crítica con clase no normal). */
  function fits(stage, sol) {
    if (stage === 'lagCrit') return sol.critRels.length > 0 && sol.critRels.length <= MAX_MR && sol.critical.length <= MAX_MR;
    if (stage === 'lagClass') return classed(sol).some((a) => sol.classes[a].cls !== 'normal');
    return true;
  }

  /**
   * El ejercicio de una etapa, nivel y semilla: la tabla de gprgen.generate(level, s) para la primera s = sd, sd + 1… que
   * sirve a la etapa (A2: SEARCH como mucho), o null. { stage, level, seed: s, gv, rows, gp, sol }.
   */
  function exercise(stage, level, sd) {
    for (let t = 0; t < SEARCH; t++) {
      const s = GG.seedAt(sd, t);
      const g = GG.generate(level, s);
      if (!g.ok) continue;
      const S = GR.solve(g.rows);
      if (!S || !fits(stage, S.sol)) continue;
      return { stage, level, seed: s, used: g.sdUsed, gv: GG.VERSION, rows: g.rows, gp: S.gp, sol: S.sol };
    }
    return null;
  }

  /** La red ROY de la imagen: la estructura de la tabla (una flecha por par relacionado), con Inicio y Fin. */
  function netModel(ex, ctx, tr, title, alt) {
    const cp = NET.structure(ex.gp);
    const cs = C.solve(cp);
    const arcs = [];
    for (const a of cp.activities) {
      if (!cp.preds[a.id].length) arcs.push({ from: '_S', to: a.id });
      for (const p of cp.preds[a.id]) arcs.push({ from: p, to: a.id });
      if (!cp.succs[a.id].length) arcs.push({ from: a.id, to: '_E' });
    }
    const nodes = [{ id: '_S' }, ...cp.activities.map((a) => ({ id: a.id })), { id: '_E' }];
    return { graph: 'aon', project: cp, solution: cs, roy: { arcs, nodes }, names: { start: tr('start'), end: tr('end') }, title, desc: alt,
      labels: NET.labels(ex.gp, ctx.nota, ctx.lang, (type) => tr(`lag.relName.${type}`)) };
  }

  /** La pregunta de una etapa (el modelo de core/moodle), o null si el ejercicio no sale. */
  function question(stage, ex, ctx, tr, kit) {
    if (!ex) return null;
    const { gp, sol } = ex;
    const L = ctx.labels;
    const acts = gp.activities.map((a) => a.id);
    const d = Object.fromEntries(gp.activities.map((a) => [a.id, a.d]));
    const T = sol.times; const F = sol.floats; const D = sol.duration;
    const into = (id) => gp.rels.filter((r) => r.to === id).map((r) => NET.relText(r, ctx.nota, ctx.lang));
    const prec = (id) => [id, d[id], into(id).length ? into(id).join(', ') : tr('none')];
    const precHead = [tr('col.act'), tr('col.dur'), tr('col.lagLinks')];
    const times = (id) => [T[id].ES, T[id].EF, T[id].LS, T[id].LF];
    const timeHead = [L.ES, L.EF, L.LS, L.LF];
    const answers = {};
    const hole = (c) => { answers[c.key] = 'num' in c ? c.num : c.answer; return c; };
    const num = (v, key) => hole({ num: v, key });
    const table = (head, rows) => ({ table: { head, rows } });
    const stageName = tr(`stage.${stage}`);
    const alt = tr('alt.lagNet', { n: acts.length, m: gp.rels.length });
    const files = [];
    const img = [];
    if (ctx.svg) {
      const file = `pnl-lag-${ex.level}-s${ex.seed}.svg`;
      files.push({ name: file, svg: ctx.svg(netModel(ex, ctx, tr, stageName, alt)) });
      img.push({ img: { src: file, alt, fit: true } });   // T010: que se encoja en pantallas estrechas (solo 18–22)
    }
    const relText = (ks) => (ks.length ? ks.map((k) => relLabel(gp.rels[k], ctx.nota, ctx.lang)).join(', ') : tr('none'));
    const given = tr('lag.given', { acts: sol.critical.join(', ') || tr('none'), rels: relText(sol.critRels) });
    let text; let sol0;

    if (stage === 'lagEarly') {
      text = [{ p: tr('stem.lagEarly', codes(ctx.nota)) }, table(precHead, acts.map(prec)), ...img,
        table([tr('col.act'), L.ES, L.EF], acts.map((id) => [id, num(T[id].ES, `${id}.ES`), num(T[id].EF, `${id}.EF`)])),
        { p: tr('projectDur'), hole: num(D, 'dur') }];
      sol0 = [table([tr('col.act'), L.ES, L.EF], acts.map((id) => [id, T[id].ES, T[id].EF])), { p: `${tr('projectDur')} ${D}` }];
    } else if (stage === 'lagLate') {
      text = [{ p: tr('stem.lagLate', { dur: D }) }, ...img,
        table([...precHead, L.ES, L.EF, L.LS, L.LF], acts.map((id) => [...prec(id), T[id].ES, T[id].EF, num(T[id].LS, `${id}.LS`), num(T[id].LF, `${id}.LF`)]))];
      sol0 = [table([tr('col.act'), L.LS, L.LF], acts.map((id) => [id, T[id].LS, T[id].LF]))];
    } else if (stage === 'lagFloats') {
      text = [{ p: tr('stem.lagFloats', { dur: D }) }, ...img,
        table([...precHead, ...timeHead, L.TF, L.FF], acts.map((id) => [...prec(id), ...times(id), num(F[id].TF, `${id}.TF`), num(F[id].FF, `${id}.FF`)]))];
      sol0 = [table([tr('col.act'), L.TF, L.FF], acts.map((id) => [id, F[id].TF, F[id].FF]))];
    } else if (stage === 'lagCrit') {
      const crit = new Set(sol.critical);
      const rels = new Set(sol.critRels);
      const fa = kit.MR_FRACTIONS[crit.size]; const fr = kit.MR_FRACTIONS[rels.size];
      if (!fa || !fr) return null;
      const actHole = hole({ mr: acts.map((id) => ({ label: id, fraction: crit.has(id) ? fa : `-${fa}` })), key: 'critActs', answer: sol.critical.slice() });
      const relHole = hole({ mr: gp.rels.map((r, k) => ({ label: relLabel(r, ctx.nota, ctx.lang), fraction: rels.has(k) ? fr : `-${fr}` })), key: 'critRels', vertical: true,
        answer: sol.critRels.map((k) => relLabel(gp.rels[k], ctx.nota, ctx.lang)) });
      text = [{ p: tr('stem.lagCrit', { dur: D }) }, ...img, table([...precHead, ...timeHead], acts.map((id) => [...prec(id), ...times(id)])),
        { p: tr('lag.critActs'), hole: actHole }, { p: tr('lag.critRels'), hole: relHole }];
      sol0 = [{ p: given }];
    } else if (stage === 'lagClass') {
      const ids = classed(sol);
      const pick = (id) => hole({ mc: CLASSES.map((k) => ({ label: tr(`lag.cls.${k}`), ok: k === sol.classes[id].cls })), key: `${id}.cls`, answer: sol.classes[id].cls });
      text = [{ p: tr('stem.lagClass', { dur: D }) }, ...img, table([...precHead, ...timeHead], acts.map((id) => [...prec(id), ...times(id)])), { p: given },
        table([tr('col.act'), tr('col.lagCls')], ids.map((id) => [id, pick(id)]))];
      const eff = (id) => EFF[sol.classes[id].cls];
      sol0 = [table([tr('col.act'), tr('col.lagCls'), tr('col.lagUp'), tr('col.lagDown')],
        ids.map((id) => [id, tr(`lag.cls.${sol.classes[id].cls}`), tr(`lag.eff.${eff(id)[0]}`), tr(`lag.eff.${eff(id)[1]}`)]))];
    } else return null;

    const base = { lang: ctx.lang, nota: ctx.nota };
    const l = {
      ex: kit.APP + U.encode(Object.assign(U.defaults(), { v: 'ex', xk: 'lag', sd: ex.seed, lv: ex.level, lgv: ex.gv }, base)), exKey: 'link.lagEx',
      step: kit.APP + U.encode(Object.assign(U.defaults(), { v: 'gpr', qe: 'own', qt: ex.rows.map((r) => ({ id: r.id, duration: r.duration, links: r.links, name: '' })), step: 1 }, base)),
      stepKey: 'link.lagStep',
    };
    const levelName = tr(`level.${ex.level}`);
    const q = {
      stage, level: ex.level, seed: ex.seed, gv: ex.gv, n: acts.length, table: `${ex.level}|${ex.used}`,
      category: [tr('root'), stageName, levelName],
      name: [stageName, levelName.toLowerCase(), `n=${acts.length}`, `s=${ex.seed}`, `lgv=${ex.gv}`].join(' · '),
      tags: [`pnl-${stage}`, `level-${ex.level}`, `lang-${ctx.lang}`, `lgv-${ex.gv}`],
      qtype: 'cloze',
      text,
      general: [{ strong: tr('sol.title') }, ...sol0, { links: l }],
      links: l,
      answers,
    };
    if (files.length) q.files = files;
    return q;
  }

  const api = { STAGES, SEARCH, MAX_MR, EFF, fits, classed, exercise, question, netModel, relLabel };
  root.PNL = root.PNL || {};
  root.PNL.moodlelag = api;
  if (isNode) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
