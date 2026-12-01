/*
 * core/xml — lector y escritor XML mínimos, sin DOM, para el intercambio con MS Project y ProjectLibre (spec
 * f5f-intercambio; plan P1). Sirve igual en Node y en el navegador.
 *
 * Lector (parse): elementos y su texto, con las cinco entidades predefinidas y las numéricas. Ignora los atributos, los
 * comentarios y las instrucciones de proceso; una sección CDATA cuenta como texto. Un prefijo de espacio de nombres se
 * quita («ns:Task» es Task). Es una superficie de entrada, así que rechaza cualquier declaración «<!» que no sea un
 * comentario o CDATA (DOCTYPE, ENTITY: nada de entidades externas ni expansiones) y tiene topes de tamaño y de
 * profundidad. Nodo: { name, kids: [nodos], text } (text, el texto propio, sin el de los hijos).
 * Errores (sin excepciones): { ok: false, error } con error ∈ tooBig, tooDeep, doctype, badXml.
 *
 * Escritor: esc (texto de un elemento, sin caracteres que XML 1.0 no admite) y el (un elemento con su texto).
 */
(function (root) {
  'use strict';

  const MAX_SIZE = 1024 * 1024;   // 1 MB (en caracteres)
  const MAX_DEPTH = 32;
  const NAMED = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" };
  const NAME = '[A-Za-z_\u00C0-\uFFEF][\\w.\\-\u00B7\u00C0-\uFFEF]*';   // letras de cualquier alfabeto, como XML
  const NAME_RE = new RegExp(`^${NAME}(?::${NAME})?$`);
  // Caracteres que XML 1.0 no admite: controles salvo tabulador, salto y retorno, FFFE, FFFF y suplentes sueltos (un par
  // de suplentes es un carácter válido y se queda). Sin «lookbehind», que algunos navegadores aún no tienen.
  const CHARS = /[\uD800-\uDBFF][\uDC00-\uDFFF]|[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF\uD800-\uDFFF]/g;   // eslint-disable-line no-control-regex
  const clean = (s) => s.replace(CHARS, (m) => (m.length === 2 ? m : ''));

  const fail = (error) => ({ ok: false, error });
  const local = (name) => name.slice(name.indexOf(':') + 1);

  // Texto con entidades → texto; null si hay una entidad que no se conoce o un carácter que no vale.
  function decode(s) {
    if (s.indexOf('&') < 0) return s;
    let bad = false;
    const out = s.replace(/&([^;&\s]{0,10});?/g, (m, ent) => {
      if (!m.endsWith(';')) { bad = true; return ''; }
      if (Object.prototype.hasOwnProperty.call(NAMED, ent)) return NAMED[ent];   // no las del prototipo (&toString;; revisión F12)
      const n = /^#x[0-9A-Fa-f]{1,6}$/.test(ent) ? parseInt(ent.slice(2), 16) : /^#\d{1,7}$/.test(ent) ? parseInt(ent.slice(1), 10) : NaN;
      if (!(n === 0x9 || n === 0xA || n === 0xD || (n >= 0x20 && n <= 0xD7FF) || (n >= 0xE000 && n <= 0xFFFD) || (n >= 0x10000 && n <= 0x10FFFF))) {
        bad = true; return '';
      }
      return String.fromCodePoint(n);
    });
    return bad ? null : out;
  }

  /** Texto XML → { ok: true, root } o { ok: false, error }. opts: { maxSize, maxDepth }. */
  function parse(text, opts) {
    const maxSize = (opts && opts.maxSize) || MAX_SIZE;
    const maxDepth = (opts && opts.maxDepth) || MAX_DEPTH;
    if (typeof text !== 'string') return fail('badXml');
    if (text.length > maxSize) return fail('tooBig');
    let s = text.charCodeAt(0) === 0xFEFF ? text.slice(1) : text;
    if (/<!DOCTYPE|<!ENTITY/i.test(s)) return fail('doctype');
    if (clean(s) !== s) return fail('badXml');
    s = s.replace(/\r\n?/g, '\n');
    const stack = [];
    let top = null;
    let i = 0;
    const addText = (t) => {
      if (!stack.length) return /^\s*$/.test(t);
      stack[stack.length - 1].text += t;
      return true;
    };
    while (i < s.length) {
      const lt = s.indexOf('<', i);
      const chunk = s.slice(i, lt < 0 ? s.length : lt);
      if (chunk) {
        if (chunk.includes(']]>')) return fail('badXml');
        const t = decode(chunk);
        if (t === null || !addText(t)) return fail('badXml');
      }
      if (lt < 0) break;
      if (s.startsWith('<!--', lt)) {
        const e = s.indexOf('-->', lt + 4);
        if (e < 0) return fail('badXml');
        i = e + 3;
      } else if (s.startsWith('<![CDATA[', lt)) {
        const e = s.indexOf(']]>', lt + 9);
        if (e < 0 || !stack.length) return fail('badXml');
        stack[stack.length - 1].text += s.slice(lt + 9, e);
        i = e + 3;
      } else if (s.startsWith('<?', lt)) {
        const e = s.indexOf('?>', lt + 2);
        if (e < 0) return fail('badXml');
        i = e + 2;
      } else if (s[lt + 1] === '!') {
        return fail('doctype');
      } else {
        const e = tagEnd(s, lt + 1);
        if (e < 0) return fail('badXml');
        const body = s.slice(lt + 1, e);
        i = e + 1;
        if (body[0] === '/') {
          const name = body.slice(1).trim();
          const open = stack.pop();
          if (!open || open.raw !== name) return fail('badXml');
          delete open.raw;
          if (!stack.length) top = open;
          continue;
        }
        const selfClose = body.endsWith('/');
        const m = /^([^\s/>]+)(\s[\s\S]*)?$/.exec(selfClose ? body.slice(0, -1) : body);
        if (!m || !NAME_RE.test(m[1])) return fail('badXml');
        if (top) return fail('badXml');   // un segundo elemento raíz
        if (stack.length + 1 > maxDepth) return fail('tooDeep');
        const node = { name: local(m[1]), kids: [], text: '', raw: m[1] };
        if (stack.length) stack[stack.length - 1].kids.push(node);
        if (selfClose) {
          delete node.raw;
          if (!stack.length) top = node;
        } else {
          stack.push(node);
        }
      }
    }
    if (stack.length || !top) return fail('badXml');
    return { ok: true, root: top };
  }

  // Fin de una etiqueta: el primer «>» fuera de comillas (los valores de los atributos pueden llevar «>»); −1 si no hay.
  function tagEnd(s, from) {
    let q = null;
    for (let k = from; k < s.length; k++) {
      const c = s[k];
      if (q) { if (c === q) q = null; } else if (c === '"' || c === "'") q = c;
      else if (c === '>') return k;
      else if (c === '<') return -1;
    }
    return -1;
  }

  /** El primer hijo con ese nombre (o null). */
  const child = (node, name) => (node && node.kids.find((k) => k.name === name)) || null;
  /** Los hijos con ese nombre. */
  const kids = (node, name) => (node ? node.kids.filter((k) => k.name === name) : []);
  /** El texto del primer hijo con ese nombre, sin espacios a los lados (o null si no está). */
  const text = (node, name) => { const k = child(node, name); return k ? k.text.trim() : null; };

  /** Texto para un elemento: &, < y > escapados y sin los caracteres que XML 1.0 no admite. */
  const esc = (v) => clean(String(v == null ? '' : v)).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  /** Un elemento con su texto: el('Name', 'A & B') → <Name>A &amp; B</Name>. */
  const el = (name, value) => `<${name}>${esc(value)}</${name}>`;

  const api = { MAX_SIZE, MAX_DEPTH, parse, child, kids, text, esc, el };
  root.PNL = root.PNL || {};
  root.PNL.xml = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
