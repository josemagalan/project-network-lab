/*
 * views/fig-tikz — una figura del laboratorio (el SVG que pinta la pantalla) en TikZ para LaTeX (spec f5d-exportar-figuras,
 * AC1, AC2, AC5 y AC6; plan §0, §3, P6 y P7; prototipo de T001, spikes/f5d-exportar-figuras/svg2tikz.js). Sin DOM: recibe
 * un árbol (fig-export lo saca del DOM con los estilos calculados; parse lo saca de un SVG en texto, como el de net-svg) y
 * devuelve texto. Determinista y con todo el texto escapado para LaTeX.
 *   parse(svgString) → árbol { tag, attrs, cls, style, text, children }
 *   toTikz(árbol, { title, scale, standalone }) → texto TikZ
 * style: { hidden, anchor, size, weight, dashed, fill, stroke } (fill y stroke: si se pinta o no; los colores no cuentan).
 * En blanco y negro: el grosor y los trazos salen de las clases (THICK, DASHED, GRID…) o de un trazo de 3 px o más escrito en
 * el elemento (F5k), no de los colores, así que la figura sale igual con la página en claro o en oscuro. Un rectángulo con relleno
 * blanco escrito se rellena, y la etiqueta de una relación de net-svg (caja de 3 px de esquina y su texto) es un solo nodo (F5k).
 * Cada grupo con translate (una caja, un suceso) va en un scope con su shift: se mueve editando una línea. La escala de la primera línea cambia el dibujo y no la letra (T001).
 */
(function (root) {
  'use strict';

  // ---------- Lector mínimo de SVG ----------
  const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
  const unent = (s) => String(s).replace(/&(#x?[0-9a-fA-F]+|amp|lt|gt|quot|apos);/g, (m, e) => (e[0] === '#'
    ? String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)) : ENT[e]));
  const INHERIT = ['font-size', 'font-weight', 'text-anchor', 'display'];

  /** Los atributos de estilo de un elemento (atributo o style="…"), con los heredados que importan. */
  function styleOf(attrs, parent) {
    const own = Object.assign({}, attrs);
    for (const decl of String(attrs.style || '').split(';')) {
      const i = decl.indexOf(':');
      if (i > 0) own[decl.slice(0, i).trim()] = decl.slice(i + 1).trim();
    }
    const inh = Object.assign({}, parent || {});
    for (const k of INHERIT) if (own[k] != null) inh[k] = own[k];
    const paint = (v, dflt) => (v == null ? dflt : !(v === 'none' || v === 'transparent' || /^url\(/.test(v) || v === 'url'));
    return {
      inh,
      style: {
        hidden: inh.display === 'none' || own.visibility === 'hidden' || own.opacity === '0' || own['data-fx-skip'] != null,
        anchor: inh['text-anchor'] === 'middle' ? 'middle' : inh['text-anchor'] === 'end' ? 'end' : 'start',
        size: parseFloat(inh['font-size']) || 12,
        weight: inh['font-weight'] === 'bold' ? 700 : parseFloat(inh['font-weight']) || 400,
        dashed: own['stroke-dasharray'] != null && own['stroke-dasharray'] !== 'none',
        fill: paint(own.fill, true),
        stroke: paint(own.stroke, false),
      },
    };
  }

  /** Un SVG en texto → árbol. Solo lo que escriben net-svg y las pruebas: elementos, atributos, texto y las entidades de XML. */
  function parse(src) {
    const re = /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!\[CDATA\[([\s\S]*?)\]\]>|<(\/?)([a-zA-Z][\w:-]*)((?:\s+[\w:-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|([^<]+)/g;
    const top = { tag: '#root', children: [], inh: {} };
    const stack = [top];
    let m;
    while ((m = re.exec(String(src)))) {
      const cur = stack[stack.length - 1];
      if (m[1] != null) { cur.text = (cur.text || '') + m[1]; continue; }
      if (m[6] != null) { if (/\S/.test(m[6]) || cur.tag === 'text' || cur.tag === 'tspan') cur.text = (cur.text || '') + unent(m[6]); continue; }
      if (!m[3]) continue;
      if (m[2]) { if (stack.length > 1) stack.pop(); continue; }
      const attrs = {};
      const ar = /([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
      let a;
      while ((a = ar.exec(m[4]))) attrs[a[1]] = unent(a[2] != null ? a[2] : a[3]);
      const { inh, style } = styleOf(attrs, cur.inh);
      const el = { tag: m[3], attrs, cls: String(attrs.class || '').split(/\s+/).filter(Boolean), style, text: '', children: [], inh };
      cur.children.push(el);
      if (!m[5]) stack.push(el);
    }
    const clean = (el) => { delete el.inh; el.children.forEach(clean); return el; };
    const svg = top.children.find((c) => c.tag === 'svg');
    if (!svg) throw new Error('fig-tikz: no es un SVG');
    return clean(svg);
  }

  // ---------- TikZ ----------
  const THICK = ['crit', 'chosen', 'sel', 'active', 'bar-c', 'rule'];
  const DASHED = ['dummy', 'compared', 'float', 'wait', 'zero'];
  const GRID = ['grid', 'rsg-grid'];
  const THIN = ['sep'];
  const SKIP = ['defs', 'title', 'desc', 'marker', 'pattern', 'style', 'metadata', 'clipPath', 'mask', 'linearGradient', 'radialGradient'];
  const SYM = { '★': '$\\star$', '✓': '$\\surd$', '✗': '$\\times$', '½': '$\\frac{1}{2}$', '−': '$-$', '→': '$\\to$', '←': '$\\leftarrow$', '≤': '$\\le$', '≥': '$\\ge$', '×': '$\\times$', '…': '\\ldots{}', '–': '--', '—': '---' };
  const SPECIAL = { '\\': '\\textbackslash{}', '{': '\\{', '}': '\\}', '&': '\\&', '%': '\\%', '#': '\\#', _: '\\_', $: '\\$', '^': '\\^{}', '~': '\\~{}' };
  /** Texto para LaTeX: los diez caracteres especiales y los símbolos que pdfLaTeX no conoce sin un paquete. */
  const tex = (s) => String(s).replace(/[\\{}&%#_$^~]/g, (c) => SPECIAL[c]).replace(/[★✓✗½−→←≤≥×…–—]/g, (c) => SYM[c]);
  const f1 = (v) => { const r = Math.round(v * 10) / 10; return (Object.is(r, -0) ? 0 : r).toString(); };
  const has = (el, list) => el.cls.some((c) => list.includes(c));
  const WHITE = /^\s*(#fff|#ffffff|white)\s*$/i;
  /** ¿Lleva el elemento un relleno blanco escrito (atributo fill o style="fill:…")? Los colores de las hojas de estilos no cuentan. */
  const whiteFill = (el) => WHITE.test(el.attrs.fill || '') || String(el.attrs.style || '').split(';').some((d) => /^\s*fill\s*:/.test(d) && WHITE.test(d.split(':')[1]));
  const num = (el, k) => parseFloat(el.attrs[k]) || 0;
  const CM = 0.035;   // 1 px de la figura = 0,035 cm (plan §0)

  /** La escala por defecto: el dibujo en 16 cm como mucho, sin pasar de 1, con dos decimales; nunca por debajo de 0,4, donde
   *  el texto (que no escala) ya no cabría en las cajas: una red grande pasa de 16 cm (evidencia de T010). */
  const MIN_SCALE = 0.4;
  const defaultScale = (w) => Math.min(1, Math.max(MIN_SCALE, Math.floor((16 / (CM * Math.max(w, 1))) * 100) / 100));
  const viewBoxOf = (svg) => {
    const v = String(svg.attrs.viewBox || '').trim().split(/[\s,]+/).map(Number);
    if (v.length === 4 && v.every(Number.isFinite)) return { x: v[0], y: v[1], w: v[2], h: v[3] };
    return { x: 0, y: 0, w: num(svg, 'width') || 100, h: num(svg, 'height') || 100 };
  };
  /** ¿Es next el texto de la etiqueta de la caja (x, y, w, h)? Un <text> centrado en la caja, con la base dentro de ella. */
  const labelText = (rect, next, x, y, w, h) => !!next && next.tag === 'text' && !next.style.hidden && next.style.anchor === 'middle'
    && Math.abs((parseFloat(next.attrs.x) || 0) - (x + w / 2)) < 1 && (parseFloat(next.attrs.y) || 0) > y && (parseFloat(next.attrs.y) || 0) <= y + h;
  /** El texto propio de un elemento <text> (con sus <tspan>, sin <title>). */
  const textOf = (el) => (el.text || '') + el.children.filter((c) => c.tag === 'tspan').map(textOf).join('');
  const translateOf = (el) => {
    const m = /translate\(\s*([-\d.eE]+)(?:[\s,]+([-\d.eE]+))?\s*\)/.exec(el.attrs.transform || '');
    return m ? [parseFloat(m[1]), parseFloat(m[2] || 0)] : null;
  };
  /** El trazo de un path (M, L, H, V, C, Q, Z, absolutos y relativos); null si lleva arcos u otras órdenes. */
  function pathOf(d, P) {
    const toks = String(d).match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g) || [];
    let i = 0; let cmd = ''; let x = 0; let y = 0; let sx = 0; let sy = 0; let out = '';
    const n = () => parseFloat(toks[i++]);
    while (i < toks.length) {
      if (/[a-zA-Z]/.test(toks[i])) cmd = toks[i++];
      const rel = cmd === cmd.toLowerCase(); const C = cmd.toUpperCase();
      const pt = () => { const a = n(); const b = n(); return rel ? [x + a, y + b] : [a, b]; };
      if (C === 'M') { [x, y] = pt(); sx = x; sy = y; out += `${out ? ' ' : ''}${P(x, y)}`; cmd = rel ? 'l' : 'L'; }
      else if (C === 'L') { [x, y] = pt(); out += ` -- ${P(x, y)}`; }
      else if (C === 'H') { const a = n(); x = rel ? x + a : a; out += ` -- ${P(x, y)}`; }
      else if (C === 'V') { const a = n(); y = rel ? y + a : a; out += ` -- ${P(x, y)}`; }
      else if (C === 'C') { const a = pt(); const b = pt(); [x, y] = pt(); out += ` .. controls ${P(...a)} and ${P(...b)} .. ${P(x, y)}`; }
      else if (C === 'Q') { const a = pt(); const [x0, y0] = [x, y]; [x, y] = pt(); const c1 = [x0 + (2 / 3) * (a[0] - x0), y0 + (2 / 3) * (a[1] - y0)]; const c2 = [x + (2 / 3) * (a[0] - x), y + (2 / 3) * (a[1] - y)]; out += ` .. controls ${P(...c1)} and ${P(...c2)} .. ${P(x, y)}`; }
      else if (C === 'Z') { out += ' -- cycle'; x = sx; y = sy; }
      else return null;
    }
    return out || null;
  }

  function toTikz(svg, opts) {
    const o = opts || {};
    const vb = viewBoxOf(svg);
    const sc = o.scale != null ? o.scale : defaultScale(vb.w);
    const small = sc < 0.5;
    const SIZES = small ? ['\\footnotesize', '\\scriptsize', '\\tiny'] : ['\\small', '\\footnotesize', '\\scriptsize'];
    const fontOf = (st) => `\\sffamily${st.weight >= 600 ? '\\bfseries' : ''}${st.size >= 15 ? SIZES[0] : st.size >= 13 ? SIZES[1] : SIZES[2]}`;
    const lines = [];
    const out = (s, depth) => lines.push(`${'  '.repeat(depth)}${s}`);
    // El contorno de un grupo crítico (la caja del detective, .dt-box.crit .frame; el suceso de la PERT, .ev.crit circle) va
    // en grueso como en pantalla, aunque la clase esté en el grupo; sus separadores y sus casillas, no (T010).
    // El suceso activo de la ruta guiada (.ev.active circle), igual (T012, C-F8).
    const outlineOfCrit = (el, parent) => !!parent && has(parent, ['crit', 'active']) && (el.tag === 'circle' || has(el, ['frame']));
    const styleOfEl = (el, arrow, parent) => {
      // También un trazo de 3 px o más escrito en el elemento: la flecha crítica de la red de desfases (net-svg, bold; F5k).
      const s = [has(el, THICK) || outlineOfCrit(el, parent) || parseFloat(el.attrs['stroke-width']) >= 3 ? 'pnl thick' : has(el, GRID) ? 'pnl grid' : has(el, THIN) ? 'pnl sep' : 'pnl line'];
      if (has(el, DASHED) || el.style.dashed) s.push('dashed');
      if (arrow) s.push(arrow);
      return s.join(', ');
    };
    const arrowOf = (el) => (el.attrs['marker-end'] && el.attrs['marker-start'] ? '{Stealth[length=5pt]}-{Stealth[length=5pt]}'
      : el.attrs['marker-end'] ? '-{Stealth[length=5pt]}' : el.attrs['marker-start'] ? '{Stealth[length=5pt]}-' : null);
    const nameOf = (g) => {
      if (g.attrs['data-act'] || g.attrs['data-node']) return g.attrs['data-act'] || g.attrs['data-node'];
      const t = [];
      const walkT = (e) => { if (e.tag === 'text') t.push(e); else e.children.forEach(walkT); };
      walkT(g);
      const best = t.find((e) => e.style.weight >= 600) || t[0];
      return best ? textOf(best).trim() : '';
    };

    function walk(el, depth, ox, oy) {
      const kids = el.children;
      for (let ci = 0; ci < kids.length; ci++) {
        const c = kids[ci];
        if (c.style.hidden || SKIP.includes(c.tag)) continue;
        const next = kids[ci + 1];
        const P = (x, y) => `(${f1(ox + x)},${f1(oy + y)})`;
        if (c.tag === 'g' || c.tag === 'a') {
          const t = translateOf(c);
          if (t && c.children.length) {
            const name = nameOf(c);
            out(`\\begin{scope}[shift={(${f1(ox + t[0])},${f1(oy + t[1])})}]${name ? ` % ${tex(name).replace(/\n/g, ' ')}` : ''}`, depth);
            walk(c, depth + 1, 0, 0);
            out('\\end{scope}', depth);
          } else walk(c, depth, ox, oy);
          continue;
        }
        const st = c.style;
        if (c.tag === 'rect') {
          const bar = has(c, ['bar-c', 'bar-n']);
          if (!bar && !st.stroke) continue;
          const x = num(c, 'x'); const y = num(c, 'y'); const w = num(c, 'width'); const h = num(c, 'height');
          if (!(w > 0 && h > 0)) continue;
          const rx = Math.min(num(c, 'rx') || num(c, 'ry'), h / 2, w / 2);
          // En función de la escala de la primera línea (\pnlsc): una medida fija no la cambia scale= y, al cambiar la
          // escala, las esquinas se comerían las cajas (T012, C-F2).
          const round = rx > 0 ? `, rounded corners=\\pnlsc*${f1(rx * CM * 10)}mm` : '';
          if (bar) out(`\\filldraw[${styleOfEl(c)}, fill=black!${has(c, ['bar-c']) ? 75 : 20}${round}] ${P(x, y)} rectangle ${P(x + w, y + h)};`, depth);
          // La etiqueta de una relación (net-svg: caja blanca de esquinas de 3 px y, justo detrás, su texto centrado): un solo
          // nodo con borde y relleno, al menos del tamaño de la caja; si la letra (que no escala) es más ancha, la caja crece con
          // ella y el texto nunca se sale (F5k, revisión H1).
          else if (whiteFill(c) && rx > 0 && rx <= 3 && labelText(c, next, x, y, w, h)) {
            const ts = next.style;
            out(`\\node[draw, ${styleOfEl(c, null, el)}, fill=white, rounded corners=\\pnlsc*${f1(rx * CM * 10)}mm, inner sep=1pt, minimum width=\\pnlsc*${f1(w * CM * 10)}mm, minimum height=\\pnlsc*${f1(h * CM * 10)}mm, font=${fontOf(ts)}] at ${P(x + w / 2, y + h / 2)} {${tex(textOf(next).replace(/\s+/g, ' ').trim())}};`, depth);
            ci++;
          }
          // Con relleno blanco escrito en el propio elemento (las cajas de net-svg), se rellena: tapa la flecha que pasa por
          // debajo, como en pantalla (F5k).
          else if (whiteFill(c)) out(`\\filldraw[${styleOfEl(c, null, el)}, fill=white${round}] ${P(x, y)} rectangle ${P(x + w, y + h)};`, depth);
          else out(`\\draw[${styleOfEl(c, null, el)}${round}] ${P(x, y)} rectangle ${P(x + w, y + h)};`, depth);
        } else if (c.tag === 'line') {
          if (!st.stroke && !has(c, [...THICK, ...DASHED, ...GRID, ...THIN])) continue;
          out(`\\draw[${styleOfEl(c, arrowOf(c))}] ${P(num(c, 'x1'), num(c, 'y1'))} -- ${P(num(c, 'x2'), num(c, 'y2'))};`, depth);
        } else if (c.tag === 'polyline' || c.tag === 'polygon') {
          const v = String(c.attrs.points || '').trim().split(/[\s,]+/).map(Number);
          const pts = [];
          for (let k = 0; k + 1 < v.length; k += 2) if (Number.isFinite(v[k]) && Number.isFinite(v[k + 1])) pts.push(P(v[k], v[k + 1]));
          // La flecha crítica de net-svg (bold): un trazo ancho sin punta y, detrás, la misma flecha con punta. Van juntas en un
          // solo trazo grueso con punta: separadas, el trazo ancho llega al vértice y tapa la punta (F5k, revisión H2).
          const merged = !arrowOf(c) && parseFloat(c.attrs['stroke-width']) >= 3 && next && next.tag === c.tag && !next.style.hidden
            && next.attrs.points === c.attrs.points && arrowOf(next);
          if (merged) ci++;
          if (pts.length > 1) out(`\\draw[${styleOfEl(c, merged ? arrowOf(next) : arrowOf(c))}] ${pts.join(' -- ')}${c.tag === 'polygon' ? ' -- cycle' : ''};`, depth);
        } else if (c.tag === 'path') {
          // Puntas de flecha y rellenos (las flechas salen de marker-end) y trazos sin pintar, como la zona para pulsar de una
          // flecha del detective, que saldría continua bajo la flecha a trazos (T010).
          if (!st.stroke) continue;
          const d = pathOf(c.attrs.d || '', P);
          if (d) out(`\\draw[${styleOfEl(c, arrowOf(c))}] ${d};`, depth);
        } else if (c.tag === 'circle' || c.tag === 'ellipse') {
          if (!st.stroke) continue;
          const r = num(c, 'r');
          const rr = c.tag === 'circle' ? `radius=${f1(r)}` : `x radius=${f1(num(c, 'rx'))}, y radius=${f1(num(c, 'ry'))}`;
          out(`\\draw[${styleOfEl(c, null, el)}] ${P(num(c, 'cx'), num(c, 'cy'))} circle[${rr}];`, depth);
        } else if (c.tag === 'text') {
          const s = textOf(c).replace(/\s+/g, ' ').trim();
          if (!s || /^[·/\s]+$/.test(s)) continue; // vacío, «·» o «·/·/·» (la caja compacta sin cifras)
          const anchor = st.anchor === 'middle' ? 'base' : st.anchor === 'end' ? 'base east' : 'base west';
          out(`\\node[anchor=${anchor}, font=${fontOf(st)}] at ${P(num(c, 'x'), num(c, 'y'))} {${tex(s)}};`, depth);
        }
      }
    }

    const title = String(o.title || '').replace(/\s+/g, ' ').trim();
    out(`% ${tex(title || 'Figura')} · Project Network Lab`, 0);
    // La línea de la escala, en el idioma de «Ajustes» (scaleNote, con {s}; T012, C-F3); la siguiente define \pnlsc.
    const note = o.scaleNote || 'Escala del dibujo: cambia {s} en la línea siguiente (las letras no cambian de tamaño).';
    out(`% ${note.replace('{s}', String(sc))}`, 0);
    out(`\\def\\pnlsc{${sc}}%`, 0);   // con «%»: el fin de línea no deja un espacio delante del dibujo (ronda 2)
    out(`\\begin{tikzpicture}[scale=\\pnlsc, x=${CM}cm, y=-${CM}cm, every node/.style={inner sep=0pt},`, 0);
    out('  pnl line/.style={line width=0.6pt}, pnl thick/.style={line width=1.8pt}, pnl sep/.style={line width=0.4pt},', 0);
    out('  pnl grid/.style={line width=0.3pt, black!25}]', 0);
    walk(svg, 1, -vb.x, -vb.y);
    out('\\end{tikzpicture}', 0);
    const body = lines.join('\n');
    if (!o.standalone) return `${body}\n`;
    return `\\documentclass[border=4pt]{standalone}\n\\usepackage{tikz}\n\\usetikzlibrary{arrows.meta}\n\\begin{document}\n${body}\n\\end{document}\n`;
  }

  const api = { parse, toTikz, tex, defaultScale, THICK, DASHED, GRID, THIN };
  root.PNL = root.PNL || {};
  root.PNL.figTikz = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
