/*
 * portal — cambia el idioma de la portada y mantiene los enlaces al laboratorio en ese idioma (y en la notación de ?nota=,
 * si el enlace la lleva).
 * Sin JavaScript la portada sigue siendo navegable en español (los enlaces ya están en el HTML).
 * Los textos entran siempre con textContent. En el pie, el total de páginas vistas de la portada (GoatCounter).
 */
(function () {
  'use strict';
  const { messages, resolveLanguage, resolveNota, labHref, COUNTER, visitsText, BOOK, BOOK_COVER, bookHref } = window.PNLPortal;
  const KEY = 'pnl-language';
  let visits = null;   // total de páginas vistas de la portada, si GoatCounter lo da

  function renderVisits(language) {
    const node = document.getElementById('visitCount');
    const text = node && visitsText(language, visits);
    if (!text) return;
    node.textContent = text;
    node.hidden = false;
  }

  function savedLanguage() {
    try { return localStorage.getItem(KEY); } catch { return null; }
  }

  function render(language) {
    const text = messages[language];
    document.documentElement.lang = language;
    // F6e (T1): profesorado.html usa el mismo guion con su título y su descripción (data-title y data-description).
    document.title = text[document.body.dataset.title || 'docTitle'];
    document.querySelector('meta[name="description"]').content = text[document.body.dataset.description || 'description'];
    document.querySelectorAll('[data-i18n]').forEach((node) => { node.textContent = text[node.dataset.i18n]; });
    document.querySelectorAll('[data-i18n-aria]').forEach((node) => { node.setAttribute('aria-label', text[node.dataset.i18nAria]); });
    // F6l: el texto alternativo y el de «al pasar el ratón» (el logo de los Goonies).
    document.querySelectorAll('[data-i18n-alt]').forEach((node) => { node.setAttribute('alt', text[node.dataset.i18nAlt]); });
    document.querySelectorAll('[data-i18n-title]').forEach((node) => { node.setAttribute('title', text[node.dataset.i18nTitle]); });
    document.querySelectorAll('[data-lang]').forEach((button) => {
      button.disabled = false;
      button.setAttribute('aria-pressed', String(button.dataset.lang === language));
    });
    // T056 (11): la notación del enlace con el que se llegó (?nota=), si la lleva, pasa a los botones.
    const nota = resolveNota(location.search);
    document.querySelectorAll('[data-lab]').forEach((link) => { link.href = labHref(link.dataset.lab, language, nota); });
    // T6: los enlaces al libro, a la edición del idioma de la portada; y su portada.
    document.querySelectorAll(`a[href^="${BOOK}"]`).forEach((link) => {
      link.href = bookHref(link.getAttribute('href'), language);
      link.hreflang = language;
    });
    document.querySelectorAll('img[data-book-cover]').forEach((img) => { img.src = BOOK_COVER[language]; });
    try { localStorage.setItem(KEY, language); } catch { /* El idioma también va en la URL. */ }
    renderVisits(language);
  }

  function setLanguage(language, replace) {
    const url = new URL(window.location.href);
    const changed = url.searchParams.get('lang') !== language;
    url.searchParams.set('lang', language);
    try {
      if (replace) history.replaceState(null, '', url);
      else if (changed) history.pushState(null, '', url);
    } catch { /* Algunos navegadores limitan history con file://; el cambio de idioma funciona igual. */ }
    render(language);
  }

  setLanguage(resolveLanguage(location.search, savedLanguage(), navigator.language), true);
  document.querySelectorAll('[data-lang]').forEach((button) => {
    button.addEventListener('click', () => setLanguage(button.dataset.lang, false));
  });
  // F6g (G4): GoatCounter solo en el dominio publicado; fuera de él, ni el guion ni la lectura del contador.
  // (Las pruebas de navegador, servidas en local, lo simulan con window.PNL_COUNTER_HOST antes de cargar la página.)
  const published = location.hostname === (window.PNL_COUNTER_HOST || COUNTER.host);
  if (published && document.getElementById('visitCount')) {
    const gc = document.createElement('script');
    gc.async = true;
    gc.src = COUNTER.script;
    gc.setAttribute('data-goatcounter', COUNTER.endpoint);
    gc.setAttribute('data-goatcounter-settings', JSON.stringify({ path: COUNTER.path }));
    document.head.appendChild(gc);
  }
  // Sin conexión o con un bloqueador, el contador no aparece y nada más cambia.
  if (published && window.fetch && document.getElementById('visitCount')) {
    fetch(COUNTER.url).then((r) => (r.ok ? r.json() : null)).then((data) => {
      if (data && data.count) { visits = data.count; renderVisits(document.documentElement.lang); }
    }).catch(() => {});
  }
  window.addEventListener('popstate', () => render(resolveLanguage(location.search, savedLanguage(), navigator.language)));
})();
