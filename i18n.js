// Street Talk UI chrome strings. Rules emit stable ids only; this file turns message keys into English text.
// Offline first: checks window.__STREET_TALK_I18N__ (single-file export) before any fetch().
//   window.__STREET_TALK_I18N__ = { en: { "app.title": "..." } }   (or a flat table for the default locale)
// API: window.StreetTalkI18n = { ready, lang, t(key, vars), has(key), apply(root), load(lang) }
// Also exposes window.GAI18n (Promise<t>) for game-anything conventions.
(() => {
  const SUPPORTED = ['en'];
  const DEFAULT = 'en';
  let table = {};
  let current = DEFAULT;

  function pickLang() {
    let requested = null;
    try { requested = new URLSearchParams(location.search).get('ui'); } catch { /* no location */ }
    const docLang = typeof document !== 'undefined' ? document.documentElement.getAttribute('data-ui-lang') : null;
    const want = requested || docLang || DEFAULT;
    return SUPPORTED.includes(want) ? want : DEFAULT;
  }

  function inlineTable(lang) {
    const inline = typeof window !== 'undefined' ? window.__STREET_TALK_I18N__ : null;
    if (!inline || typeof inline !== 'object') return null;
    if (inline[lang] && typeof inline[lang] === 'object') return inline[lang];
    if (lang === DEFAULT && Object.keys(inline).some((k) => k.includes('.'))) return inline;
    return null;
  }

  function t(key, vars = {}) {
    const raw = Object.prototype.hasOwnProperty.call(table, key) ? table[key] : null;
    if (raw == null) {
      if (typeof console !== 'undefined') console.warn(`[i18n] missing ${current} string: ${key}`);
      return key;
    }
    return String(raw).replace(/\{(\w+)\}/g, (_, name) => (vars[name] !== undefined ? String(vars[name]) : `{${name}}`));
  }
  const has = (key) => Object.prototype.hasOwnProperty.call(table, key);

  function apply(root) {
    if (typeof document === 'undefined') return;
    const scope = root || document;
    for (const el of scope.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
    for (const el of scope.querySelectorAll('[data-i18n-label]')) el.setAttribute('aria-label', t(el.dataset.i18nLabel));
    for (const el of scope.querySelectorAll('[data-i18n-title]')) el.setAttribute('title', t(el.dataset.i18nTitle));
    for (const el of scope.querySelectorAll('[data-i18n-placeholder]')) el.setAttribute('placeholder', t(el.dataset.i18nPlaceholder));
  }

  function load(lang = pickLang()) {
    current = SUPPORTED.includes(lang) ? lang : DEFAULT;
    const inline = inlineTable(current);
    if (inline) { table = inline; apply(); return Promise.resolve(t); }
    const scriptSrc = typeof document !== 'undefined' && document.currentScript && document.currentScript.src;
    const url = scriptSrc && /^https?:/i.test(scriptSrc) ? new URL(`i18n/${current}.json`, scriptSrc).href : `i18n/${current}.json`;
    return fetch(url)
      .then((res) => { if (!res.ok) throw new Error(`Cannot load locale ${current}: HTTP ${res.status}`); return res.json(); })
      .then((json) => { table = json; apply(); return t; })
      .catch((err) => { if (typeof console !== 'undefined') console.warn('[i18n]', err.message); table = {}; return t; });
  }

  const ready = load();
  window.StreetTalkI18n = {
    ready, t, has, apply, load: (lang) => load(lang),
    get lang() { return current; },
    get table() { return table; },
  };
  window.GAI18n = ready;
})();
