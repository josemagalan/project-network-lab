/*
 * views/gpr-net — las piezas de la red ROY con relaciones que comparten la pestaña «Desfases» (js/gpr.js) y el tipo
 * «Desfases» de «Ejercicios» (spec f5h-ejercicios-desfases, plan P3): la escritura de las relaciones con la notación
 * (code, relTag, relText), las etiquetas de las flechas (labels) y su lista en texto (relList), la estructura de la red
 * (structure) y las flechas críticas (critEdges). Sacadas de js/gpr.js sin cambiar su salida (tests/f5h-gpr-net.test.js),
 * para que «Ejercicios» no cargue la pestaña entera. Sin DOM; las pinta views/roy-view.
 */
(function (root) {
  'use strict';

  const isNode = typeof module !== 'undefined' && module.exports;
  const req = (path, name) => (isNode ? require(path) : root.PNL[name]);
  const I = req('../i18n.js', 'i18n');
  const G = req('../core/gpr.js', 'gpr');
  const { START, END } = req('../core/topo.js', 'topo');
  const TOL = 1e-9;

  /** Código de un tipo canónico con la notación: FS, SS, FF, SF (anglosajona) o FC, CC, FF, CF (española). */
  const code = (type, nota) => (nota === 'es' ? G.ES_NAME[type] : type);
  /** Una cifra con el separador decimal del idioma, sin redondear (un desfase se escribe como se leyó). */
  const numTxt = (v, lang) => (lang === 'es' ? String(v).replace('.', ',') : String(v));
  /** La etiqueta del arco: tipo y desfase con su signo («SS+2», «FF», «FF-1,5»). */
  const relTag = (r, nota, lang) => `${code(r.type, nota)}${r.lag ? `${r.lag < 0 ? '-' : '+'}${numTxt(Math.abs(r.lag), lang)}` : ''}`;
  /** La relación como se escribe en la tabla: «B» (FS+0) o «B SS+2». */
  const relText = (r, nota, lang) => (r.type === 'FS' && !r.lag ? r.from : `${r.from} ${relTag(r, nota, lang)}`);
  const plain = (r) => r.type === 'FS' && !r.lag;

  /** Las relaciones que llevan etiqueta: todas menos una FS+0 que va sola en su flecha (tablero 115). Si comparte flecha
   *  con otra relación, la lleva: sin ella, la flecha se leería como una sola relación (revisión de cierre, I-F5). */
  function labelled(gp) {
    const per = new Map();
    for (const r of gp.rels) { const k = `${r.from}>${r.to}`; per.set(k, (per.get(k) || 0) + 1); }
    return (r) => !plain(r) || per.get(`${r.from}>${r.to}`) > 1;
  }
  /** Etiquetas de los arcos: Map('U>V' → [{ text, title }]), sin las FS+0 que van solas en su flecha (tablero 115). El
   *  nombre de cada tipo, de gpr.relName (la pestaña) o de nameOf(tipo) («Ejercicios», sin los textos de la pestaña). */
  function labels(gp, nota, lang, nameOf) {
    const name = nameOf || ((type) => I.t(lang, `gpr.relName.${type}`));
    const out = new Map();
    const shown = labelled(gp);
    for (const r of gp.rels) {
      if (!shown(r)) continue;
      const k = `${r.from}>${r.to}`;
      if (!out.has(k)) out.set(k, []);
      out.get(k).push({ rel: gp.rels.indexOf(r), text: relTag(r, nota, lang), title: `${r.from} → ${r.to}: ${name(r.type)}${r.lag ? ` ${relTag(r, nota, lang).slice(code(r.type, nota).length)}` : ''}` });
    }
    return out;
  }

  /** Las relaciones con etiqueta, en texto (la alternativa de la red ROY). */
  const relList = (gp, nota, lang) => { const shown = labelled(gp); return gp.rels.filter(shown).map((r) => `${r.from} → ${r.to} ${relTag(r, nota, lang)}`); };

  /** La estructura de la red (cada par de actividades relacionadas, una flecha) como proyecto de core/project. */
  const structure = (gp) => G.toCpm(Object.assign({}, gp, { rels: gp.rels.map((r) => Object.assign({}, r, { type: 'FS', lag: 0 })) }));

  /** Flechas críticas: las relaciones que mandan entre críticas, la del Inicio a las críticas que empiezan en 0 y la de las
   *  críticas que acaban en T al Fin (solo las que dibuja la red: sin predecesoras o sin sucesoras). */
  function critEdges(gp, sol, cp) {
    const out = new Set(sol.critRels.map((k) => `${gp.rels[k].from}>${gp.rels[k].to}`));
    for (const id of sol.critical) {
      if (!cp.preds[id].length && Math.abs(sol.times[id].ES) < TOL) out.add(`${START}>${id}`);
      if (!cp.succs[id].length && Math.abs(sol.times[id].EF - sol.duration) < TOL) out.add(`${id}>${END}`);
    }
    return out;
  }

  const api = { code, numTxt, relTag, relText, plain, labelled, labels, relList, structure, critEdges };
  root.PNL = root.PNL || {};
  root.PNL.gprNet = api;
  if (isNode) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
