/*
 * views/results — tabla de tiempos y las cuatro holguras con lo revelado hasta el paso (es también la
 * alternativa en texto de la red, spec AC14) y lista de caminos cuando ya se ha visto el camino crítico.
 */
(function (root) {
  'use strict';

  const G = root.PNL;
  const FIELDS = ['ES', 'EF', 'LS', 'LF', 'TF', 'FF', 'IF', 'SF'];

  function table(container, ctx) {
    const { h, clear } = G.dom;
    const { project, solution, revealed, lang, nota, criticalOn, numFmt } = ctx;
    const N = G.i18n.notation(nota);
    const t = (k, p) => G.i18n.t(lang, k, p);
    const crit = new Set(criticalOn ? solution.critical : []);
    const dur = Object.fromEntries(project.activities.map((a) => [a.id, a.d]));
    // F6f (B1, B2): las actividades del ejemplo del paso (ctx.examples) resaltadas; con ctx.onSelect, cada fila se elige con
    // un botón (el desglose de sus holguras).
    const ex = new Set(ctx.examples || []);
    const rowCls = (id) => [crit.has(id) ? 'crit' : '', ex.has(id) ? 'fl-ex' : '', ctx.selected === id ? 'sel' : ''].filter(Boolean).join(' ');
    const head = (id) => (ctx.onSelect ? h('button', { type: 'button', class: 'link', 'data-sel': id, 'aria-pressed': String(ctx.selected === id),
      'aria-label': t('sel.floatsSelect', { act: id }), onclick: () => ctx.onSelect(id) }, [id]) : id);
    const rows = solution.order.map((id) => h('tr', { class: rowCls(id) }, [
      h('th', { scope: 'row' }, [head(id), crit.has(id) ? h('span', { class: 'sr-only' }, [` (${t('legend.critical')})`]) : null]),
      h('td', {}, [numFmt(dur[id])]),
      // D1 (T005): con ctx.predCol («Ver como tabla»), las predecesoras de la tabla, junto a d.
      ctx.predCol ? h('td', {}, [(project.preds[id] || []).slice().sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).join(', ') || '—']) : null,
      ...FIELDS.map((f) => h('td', {}, [revealed.has(`${id}.${f}`) ? numFmt(revealed.get(`${id}.${f}`)) : '·'])),
    ]));
    clear(container).appendChild(h('table', { class: 'data' }, [
      h('caption', { class: 'sr-only' }, [t('a11y.tableCaption', { name: ctx.name })]),
      h('thead', {}, [h('tr', {}, [h('th', { scope: 'col' }, [t('results.act')]), h('th', { scope: 'col' }, ['d']), ctx.predCol ? h('th', { scope: 'col' }, [t('results.pred')]) : null,
        ...FIELDS.map((f) => h('th', { scope: 'col' }, [N[f]]))])]),
      h('tbody', {}, rows),
    ]));
  }

  function paths(container, ctx) {
    const { h, clear } = G.dom;
    const { solution, lang, unit, numFmt } = ctx;
    const t = (k, p) => G.i18n.t(lang, k, p);
    const cps = solution.criticalPaths;
    const shown = cps.slice(0, G.narrate.SHOWN_PATHS);
    const u = (v) => G.narrate.unitFor(lang, v, unit);   // F6g (G2, revisión F6): «1 día»
    const out = [h('p', { class: 'eyebrow' }, [t(solution.criticalCount > 1 ? 'results.criticalPaths' : 'results.criticalPath', { d: numFmt(solution.duration), unit: u(solution.duration) })]),
      ...shown.map((cp) => h('p', { class: 'crit-path' }, [cp.acts.join(' → ')]))];
    if (solution.criticalCount > shown.length) out.push(h('p', { class: 'crit-more small' }, [t('results.criticalMore', { n: solution.criticalCount - shown.length })]));
    if (solution.paths.list) {
      out.push(h('p', { class: 'muted small' }, [t('results.paths', { n: solution.paths.count })]));
      out.push(h('div', { class: 'paths' }, solution.paths.list.flatMap((p) => [
        h('span', { class: p.critical ? 'crit' : '' }, [p.acts.join(' ')]), h('span', { class: p.critical ? 'crit' : '' }, [`${numFmt(p.length)} ${u(p.length)}`])])));
    } else {
      out.push(h('p', { class: 'muted small' }, [t('results.pathsMany', { n: solution.paths.count })]));
    }
    clear(container);
    out.forEach((el) => container.appendChild(el));
  }

  const api = { table, paths, FIELDS };
  root.PNL = root.PNL || {};
  root.PNL.results = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
