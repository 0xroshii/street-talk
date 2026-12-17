// Street Talk data loader. Offline first: window.__STREET_TALK_DATA__ (single-file export) before any fetch().
//   window.__STREET_TALK_DATA__ = { scenarios: {...}, packs: { 'zh-CN': {...}, 'th-TH': {...} } }
//   window.__STREET_TALK_PHOTOS__ = { [photoId]: 'data:image/webp;base64,...' }   (optional)
// API: window.StreetTalkData = { KNOWN_LANGS, load({ lang }), resolveToken(pack, tokenId), resolveTokens(pack, ids),
//      turnCoverage(scenarios, pack), pickLang(lang) }
(() => {
  const KNOWN_LANGS = ['zh-CN', 'th-TH'];
  const DEFAULT_LANG = 'zh-CN';
  const cache = new Map();

  function pickLang(lang) {
    let fromQuery = null;
    try { fromQuery = new URLSearchParams(location.search).get('lang'); } catch { /* no location */ }
    const cfg = window.STREET_TALK_CONFIG || {};
    let saved = null;
    try { saved = localStorage.getItem('streetTalk.lang'); } catch { /* storage blocked */ }
    const want = lang || fromQuery || saved || cfg.defaultLang || DEFAULT_LANG;
    return KNOWN_LANGS.includes(want) ? want : DEFAULT_LANG;
  }

  function baseUrl() {
    const s = document.currentScript && document.currentScript.src;
    return s && /^https?:/i.test(s) ? new URL('data/', s).href : 'data/';
  }
  const BASE = typeof document !== 'undefined' ? baseUrl() : 'data/';

  function fetchJSON(rel) {
    if (cache.has(rel)) return cache.get(rel);
    const p = fetch(BASE + rel).then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${rel}`);
      return res.json();
    });
    cache.set(rel, p);
    p.catch(() => cache.delete(rel));
    return p;
  }

  // Pack file for a language: full pack first, then its sample.
  async function fetchPack(lang) {
    try { return await fetchJSON(`packs/${lang}.json`); } catch { /* try sample */ }
    return fetchJSON(`packs/${lang}.sample.json`);
  }

  const FALLBACK_TOKEN = (tokenId) => ({ id: tokenId, display: String(tokenId), native: '', ttsText: String(tokenId), english: '', hook: '', syllables: [], photoId: null, watchOut: null });
  function resolveToken(pack, tokenId) {
    const entry = pack && pack.lexicon && pack.lexicon[tokenId];
    if (!entry) return FALLBACK_TOKEN(tokenId);
    return {
      id: tokenId, display: entry.display || String(tokenId), native: entry.native || '', ttsText: entry.ttsText || entry.native || entry.display || String(tokenId),
      english: entry.english || '', hook: entry.hook || '', syllables: Array.isArray(entry.syllables) ? entry.syllables : [],
      photoId: entry.photoId || null, watchOut: entry.watchOut || null,
    };
  }
  const resolveTokens = (pack, ids) => (ids || []).map((id) => resolveToken(pack, id));

  // Chapters whose every turn is authored in this pack (a sample pack may cover only chapter 1).
  function turnCoverage(scenarios, pack) {
    const turns = (pack && pack.turns) || {};
    return scenarios.chapters.slice().sort((a, b) => a.order - b.order).filter((ch) => ch.sceneIds.every((sid) => {
      const sc = scenarios.scenes.find((s) => s.id === sid);
      return sc && sc.turns.every((t) => turns[t.id]);
    })).map((ch) => ch.id);
  }

  function describe(lang, pack, scenarios) {
    return { lang, name: pack.name || lang, shortName: pack.shortName || lang, isSample: !!pack.isSample, chapterIds: turnCoverage(scenarios, pack) };
  }

  function buildPhotoMap(scenarios, packs) {
    const inline = window.__STREET_TALK_PHOTOS__ || {};
    const ids = new Set();
    for (const sc of scenarios.scenes) for (const t of sc.turns) for (const p of t.newPhotoIds || []) ids.add(p);
    for (const pack of packs) for (const e of Object.values((pack && pack.lexicon) || {})) if (e && e.photoId) ids.add(e.photoId);
    const map = {};
    for (const id of ids) map[id] = inline[id] || `assets/photos/${id}.webp`;
    return map;
  }

  async function load({ lang } = {}) {
    const want = pickLang(lang);
    const inline = window.__STREET_TALK_DATA__;
    let scenarios, pack, chosen = want, availablePacks;
    if (inline && inline.scenarios && inline.packs) {
      scenarios = inline.scenarios;
      chosen = inline.packs[want] ? want : (inline.packs[DEFAULT_LANG] ? DEFAULT_LANG : Object.keys(inline.packs)[0]);
      pack = inline.packs[chosen];
      availablePacks = KNOWN_LANGS.filter((l) => inline.packs[l]).map((l) => describe(l, inline.packs[l], scenarios));
    } else {
      scenarios = await fetchJSON('scenarios.json');
      try { pack = await fetchPack(want); } catch { chosen = DEFAULT_LANG; pack = await fetchJSON(`packs/${DEFAULT_LANG}.json`); }
      const others = await Promise.all(KNOWN_LANGS.map((l) => (l === chosen ? Promise.resolve(pack) : fetchPack(l).catch(() => null))));
      availablePacks = KNOWN_LANGS.map((l, i) => (others[i] ? describe(l, others[i], scenarios) : null)).filter(Boolean);
    }
    if (window.GAME_RULES && typeof window.GAME_RULES.setScenarios === 'function') window.GAME_RULES.setScenarios(scenarios);
    try { localStorage.setItem('streetTalk.lang', chosen); } catch { /* storage blocked */ }
    const photoMap = buildPhotoMap(scenarios, [pack]);
    return { lang: chosen, scenarios, pack, availablePacks, photoMap };
  }

  window.StreetTalkData = { KNOWN_LANGS, DEFAULT_LANG, load, resolveToken, resolveTokens, turnCoverage, pickLang };
})();
