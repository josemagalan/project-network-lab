/*
 * views/prec-table — la tabla de precedencias de la ruta guiada ROY (spec d1-tabla-antes-de-la-red; plan §1, P2–P5; T001).
 * En el paso 1, en el lienzo en lugar de la red; en el paso 2, junto a la red, con una fila resaltada que la red pinta con
 * su selección (selected y selPrecs). Las predecesoras salen de core/project (project.preds): aquí no se calcula nada.
 *   rows(project, lang) → [{ id, name, d, preds }] en el orden de la tabla, las predecesoras ordenadas.
 *   hasNames(project) → si alguna actividad tiene nombre.
 *   defaultRow(project) → la fila de entrada del paso 2: la primera con dos o más predecesoras; si no, la primera con
 *     alguna; si tampoco, null.
 *   succSample(rows, mode) → con una tabla dada por posteriores, sus dos primeras filas con posteriores, separadas por
 *     punto y coma («A < E; B < E, F, G»), para el aviso; si no, null.
 *   render(container, o) → pinta la tabla (sin innerHTML). o: { project, lang, t, caption, names, sel, onRow, numFmt }; con onRow,
 *     cada fila recibe el foco y avisa con su id al pasar el ratón o el foco, y con null al salir de la tabla.
 */
(function (root) {
  'use strict';

  const byId = (a, b) => a.localeCompare(b, 'en', { numeric: true });
  const nameOf = (n, lang) => (!n ? '' : typeof n === 'string' ? n : (n[lang] || n.es || n.en || ''));
  const predsOf = (project, id) => (project.preds[id] || []).slice().sort(byId);

  function rows(project, lang) {
    return project.activities.map((a) => ({ id: a.id, name: nameOf(a.name, lang), d: a.d, preds: predsOf(project, a.id) }));
  }

  const hasNames = (project) => project.activities.some((a) => !!nameOf(a.name, 'es') || !!nameOf(a.name, 'en'));

  function defaultRow(project) {
    const n = (a) => (project.preds[a.id] || []).length;
    const r = project.activities.find((a) => n(a) >= 2) || project.activities.find((a) => n(a) >= 1);
    return r ? r.id : null;
  }

  function succSample(tableRows, mode) {
    if (mode !== 'succ') return null;
    // Los identificadores, como los escribe core/project (sin espacios y en mayúsculas).
    const up = (v) => String(v || '').trim().toUpperCase();
    const links = (r) => String(r.links || '').split(/[\s,;]+/).filter(Boolean).map(up);
    const xs = (tableRows || []).filter((r) => links(r).length).slice(0, 2).map((r) => `${up(r.id)} < ${links(r).join(', ')}`);
    return xs.length ? xs.join('; ') : null;
  }

  function render(container, o) {
    const { h, clear } = root.PNL.dom;
    clear(container);
    const t = o.t;
    const num = o.numFmt || String;
    const head = [t('prec.colAct')].concat(o.names ? [t('prec.colName')] : [], ['d', t('prec.colPred')]);
    const body = rows(o.project, o.lang).map((r) => {
      const cells = [h('th', { scope: 'row' }, [r.id])];
      if (o.names) cells.push(h('td', { class: 'prec-name', title: r.name || null }, [r.name]));
      cells.push(h('td', { class: 'num' }, [num(r.d)]), h('td', {}, [r.preds.length ? r.preds.join(', ') : '—']));
      const attrs = { 'data-act': r.id, class: r.id === o.sel ? 'sel' : null };
      if (o.onRow) Object.assign(attrs, { tabindex: '0', onmouseenter: () => o.onRow(r.id), onfocus: () => o.onRow(r.id) });
      return h('tr', attrs, cells);
    });
    const table = h('table', { class: `data prec${o.onRow ? ' prec-live' : ''}` }, [
      h('caption', { class: 'sr-only' }, [o.caption || t('prec.colPred')]),
      h('thead', {}, [h('tr', {}, head.map((x) => h('th', { scope: 'col', class: x === 'd' ? 'num' : null }, [x])))]),
      h('tbody', {}, body)]);
    if (o.onRow) {
      // Al salir el ratón, manda la fila que tiene el foco, si la hay; si no, la de partida.
      table.addEventListener('mouseleave', () => {
        const f = root.document.activeElement;
        o.onRow(table.contains(f) && f.dataset && f.dataset.act ? f.dataset.act : null);
      });
      table.addEventListener('focusout', (e) => { if (!table.contains(e.relatedTarget)) o.onRow(null); });
    }
    container.appendChild(table);
    return table;
  }

  const api = { rows, hasNames, defaultRow, succSample, render };
  root.PNL = root.PNL || {};
  root.PNL.precTable = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
