/*
 * dom — creación de elementos sin innerHTML (constitución, principio 22): todo texto entra con
 * textContent. h('p', {class: 'x', onclick: fn}, ['texto', h('b', {}, ['más'])]).
 */
(function (root) {
  'use strict';

  function h(tag, attrs, children) {
    const el = root.document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'value') el.value = v;
      else if (k === 'checked' || k === 'disabled' || k === 'selected') el[k] = !!v;
      else el.setAttribute(k, v === true ? '' : String(v));
    }
    for (const c of children || []) {
      if (c == null || c === false) continue;
      el.appendChild(typeof c === 'string' || typeof c === 'number' ? root.document.createTextNode(String(c)) : c);
    }
    return el;
  }

  function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); return el; }

  // F5d (T005, P8; publicado en T009, P10): el botón «Exportar». El menú es del grupo fx (PNL.figLoad). Otra llamada con el
  // mismo contenedor le da la figura nueva sin cerrar el menú.
  const SVGNS = 'http://www.w3.org/2000/svg';
  function figButton(holder, spec) {
    if (!holder) return null;
    let d = holder.querySelector(':scope > details.fx');
    if (!spec || !root.PNL.figLoad) { if (d) d.remove(); return null; }
    const label = root.PNL.i18n.t(spec.lang, 'ctl.export');
    if (d) {
      d.querySelector('summary > span').textContent = label;
      if (spec.compact) d.querySelector('summary').title = label;
      d.fxSpec = spec;
      if (root.PNL.figExport && d.querySelector('.fx-panel')) root.PNL.figExport.update(d, spec);
      return d;
    }
    const icon = root.document.createElementNS(SVGNS, 'svg');
    for (const [k, v] of [['viewBox', '0 0 24 24'], ['width', '15'], ['height', '15'], ['aria-hidden', 'true'], ['focusable', 'false']]) icon.setAttribute(k, v);
    const path = root.document.createElementNS(SVGNS, 'path');
    for (const [k, v] of [['d', 'M12 3v12m0 0-5-5m5 5 5-5M4 20h16'], ['fill', 'none'], ['stroke', 'currentColor'], ['stroke-width', '2'], ['stroke-linecap', 'round'], ['stroke-linejoin', 'round']]) path.setAttribute(k, v);
    icon.appendChild(path);
    // compact: solo el icono a la vista (el nombre, para el lector de pantalla y al pasar el ratón), en las cabeceras estrechas.
    d = h('details', { class: spec.compact ? 'fx compact' : 'fx' }, [h('summary', { title: spec.compact ? label : null }, [icon, h('span', { class: spec.compact ? 'sr-only' : null, text: label }), h('span', { class: 'chev', 'aria-hidden': 'true', text: '▾' })])]);
    d.fxSpec = spec;
    d.addEventListener('toggle', () => {
      if (!d.open || d.querySelector('.fx-panel')) return;
      root.PNL.figLoad().then(() => { if (d.open && !d.querySelector('.fx-panel')) root.PNL.figExport.mount(d, d.fxSpec); }, () => { d.open = false; });
    });
    holder.appendChild(d);
    return d;
  }

  // F5f (T005, P5–P6; tableros 164–167): «Exportar a MS Project o ProjectLibre (.xml)» y «Abrir .xml» en el taller, las
  // precedencias generalizadas y los recursos. Aquí solo los botones, el campo de archivo, por qué no se puede exportar y el
  // hueco del panel y de los avisos: lo demás es del grupo xc (PNL.xchLoad, PNL.xch), que se carga al pulsar o al elegir un
  // archivo. spec: { view: 'work'|'gpr'|'rs', lang(), state(), dispatch(action, opts), source() → { project, example } o
  // { reason: 'errors'|'empty'|'noDur' } }. Devuelve { buttons, extra, update }: la vista pone los botones y extra donde van y
  // llama a update() cada vez que cambia la tabla (también sin rehacerla).
  function xchTools(spec) {
    const G = root.PNL;
    const v = spec.view;
    const t = (k) => G.i18n.t(spec.lang(), `xch.${k}`);
    const why = h('p', { class: 'muted small xch-why', id: `${v}XchWhy`, hidden: true });
    const slot = h('div', { class: 'xch-slot', id: `${v}XchSlot` });
    slot.xchSpec = spec;
    const exportBtn = h('button', { type: 'button', class: 'ghost', id: `${v}XchExport`, 'aria-expanded': 'false', 'aria-controls': `${v}XchSlot`, onclick: () => {
      if (exportBtn.getAttribute('aria-expanded') === 'true') { if (G.xch) G.xch.closePanel(slot); return; }
      G.xchLoad().then(() => G.xch.panel(slot, exportBtn), () => {});
    } }, [t('export')]);
    const file = h('input', { type: 'file', id: `${v}XchFile`, accept: '.xml,text/xml,application/xml', hidden: true, tabindex: '-1', 'aria-hidden': 'true', onchange: () => {
      const f = file.files && file.files[0];
      if (!f) return;
      G.xchLoad().then(() => { file.value = ''; return G.xch.open(f, slot, openBtn); }, () => { file.value = ''; });
    } });
    const openBtn = h('button', { type: 'button', class: 'ghost', id: `${v}XchOpen`, onclick: () => file.click() }, [t('open')]);
    function update() {
      const src = spec.source();
      const reason = src && src.reason;
      exportBtn.disabled = !!reason;
      why.hidden = !reason;
      why.textContent = reason ? t(reason === 'errors' ? 'disabled' : reason === 'empty' ? 'disabledEmpty' : 'disabledNoDur') : '';
      if (reason) exportBtn.setAttribute('aria-describedby', why.id); else exportBtn.removeAttribute('aria-describedby');
      if (G.xch) G.xch.refresh(slot, exportBtn);
    }
    return { buttons: [exportBtn, openBtn, file], extra: h('div', { class: 'xch' }, [why, slot]), update };
  }

  // F6n: la línea «En el libro: …» (core/booklinks). key: clave del mapa; null si no hay mapa o la clave no está.
  // Los enlaces abren en otra pestaña, para no perder el paso. id (opcional): el del primer enlace.
  function bookLine(key, lang, id) {
    const B = root.PNL && root.PNL.booklinks;
    const ps = B && B.parts(key, lang);
    if (!ps) return null;
    return h('p', { class: 'book-line muted small' }, ps.flatMap((p) => (p.href
      ? [h('a', { id: p === ps.find((x) => x.href) ? id : null, href: p.href, hreflang: B.hreflang(lang), target: '_blank', rel: 'noopener' }, [p.text]), h('span', { 'aria-hidden': 'true' }, [' ↗'])]
      : [p.text])));
  }

  const api = { h, clear, figButton, xchTools, bookLine };
  root.PNL = root.PNL || {};
  root.PNL.figButton = figButton;
  root.PNL = root.PNL || {};
  root.PNL.dom = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
