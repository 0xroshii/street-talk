// Street Talk data loader (13 languages, lazy HTTP loading + zero-network offline bundle fallback).
//   window.__STREET_TALK_DATA__ = { scenarios: {...}, packs: { 'zh-CN': {...}, ... } }
//   window.__STREET_TALK_PHOTOS__ = { [photoId]: 'data:image/webp;base64,...' }   (optional)
(() => {
  const CATALOG = [
    { lang: 'zh-CN', name: 'Mandarin Chinese (Pinyin-First)', shortName: 'Mandarin', sample: 'Nǐ hǎo · Wǒ hěn hǎo · Bú kèqi' },
    { lang: 'th-TH', name: 'Thai (Romanized-First)', shortName: 'Thai', sample: 'Sawàtdii · Sàbaai dii · Khòp khun' },
    { lang: 'ja-JP', name: 'Japanese (Romaji-First)', shortName: 'Japanese', sample: 'Konnichiwa · Arigatō · Kudasai' },
    { lang: 'es-ES', name: 'Spanish', shortName: 'Spanish', sample: 'Hola · ¿Cómo estás? · Por favor' },
    { lang: 'fr-FR', name: 'French', shortName: 'French', sample: 'Bonjour · Je voudrais · Merci' },
    { lang: 'el-GR', name: 'Greek (Romanized-First)', shortName: 'Greek', sample: 'Geiá sou · Efcharistó · Póso káni?' },
    { lang: 'de-DE', name: 'German', shortName: 'German', sample: 'Hallo · Ich möchte · Danke schön' },
    { lang: 'ru-RU', name: 'Russian (Romanized-First)', shortName: 'Russian', sample: 'Privét · Spasíbo · Pozháluysta' },
    { lang: 'ar-SA', name: 'Arabic (Romanized-First)', shortName: 'Arabic', sample: 'Marḥaban · Shukran · Min faḍlik' },
    { lang: 'haw-US', name: 'Hawaiian (ʻŌlelo Hawaiʻi)', shortName: 'Hawaiian', sample: 'Aloha · Pehea ʻoe? · Mahalo' },
    { lang: 'vi-VN', name: 'Vietnamese', shortName: 'Vietnamese', sample: 'Xin chào · Cảm ơn · Bao nhiêu tiền?' },
    { lang: 'pt-BR', name: 'Portuguese (Brazilian)', shortName: 'Portuguese', sample: 'Olá · Tudo bem? · Obrigado' },
    { lang: 'en-US', name: 'English (Everyday Beginner)', shortName: 'English', sample: 'Hi there · Could I get · Thank you' },
  ];
  const KNOWN_LANGS = CATALOG.map((c) => c.lang);
  const CATALOG_BY_LANG = Object.fromEntries(CATALOG.map((c) => [c.lang, c]));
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

  async function fetchPack(lang) {
    try { return await fetchJSON(`packs/${lang}.json`); } catch { /* try sample */ }
    return fetchJSON(`packs/${lang}.sample.json`);
  }

  const FALLBACK_TOKEN = (tokenId) => ({
    id: tokenId, display: String(tokenId), native: '', ttsText: String(tokenId),
    english: '', hook: '', syllables: [], photoId: null, watchOut: null,
  });

  function resolveToken(pack, tokenId) {
    const entry = pack && pack.lexicon && pack.lexicon[tokenId];
    if (!entry) return FALLBACK_TOKEN(tokenId);
    return {
      id: tokenId,
      display: entry.display || String(tokenId),
      native: entry.native || '',
      ttsText: entry.ttsText || entry.native || entry.display || String(tokenId),
      english: entry.english || '',
      hook: entry.hook || '',
      syllables: Array.isArray(entry.syllables) ? entry.syllables : [],
      photoId: entry.photoId || null,
      watchOut: entry.watchOut || null,
    };
  }
  const resolveTokens = (pack, ids) => (ids || []).map((id) => resolveToken(pack, id));

  function turnCoverage(scenarios, pack) {
    const turns = (pack && pack.turns) || {};
    return scenarios.chapters.slice().sort((a, b) => a.order - b.order).filter((ch) => ch.sceneIds.every((sid) => {
      const sc = scenarios.scenes.find((s) => s.id === sid);
      return sc && sc.turns.every((t) => turns[t.id]);
    })).map((ch) => ch.id);
  }

  function describe(lang, pack, scenarios) {
    const meta = CATALOG_BY_LANG[lang] || {};
    return {
      lang,
      name: (pack && pack.name) || meta.name || lang,
      shortName: (pack && pack.shortName) || meta.shortName || lang,
      sample: meta.sample || '',
      isSample: Boolean(pack && pack.isSample),
      chapterIds: pack ? turnCoverage(scenarios, pack) : scenarios.chapters.slice().sort((a, b) => a.order - b.order).map((c) => c.id),
    };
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
      try {
        pack = await fetchPack(want);
      } catch {
        chosen = DEFAULT_LANG;
        pack = await fetchJSON(`packs/${DEFAULT_LANG}.json`);
      }
      // Lazy catalog: list all 13 languages without downloading 12 unused JSON files on boot!
      availablePacks = KNOWN_LANGS.map((l) => describe(l, l === chosen ? pack : null, scenarios));
    }
    if (window.GAME_RULES && typeof window.GAME_RULES.setScenarios === 'function') window.GAME_RULES.setScenarios(scenarios);
    try { localStorage.setItem('streetTalk.lang', chosen); } catch { /* storage blocked */ }
    const photoMap = buildPhotoMap(scenarios, [pack]);
    return { lang: chosen, scenarios, pack, availablePacks, photoMap };
  }

  window.StreetTalkData = { KNOWN_LANGS, CATALOG, DEFAULT_LANG, load, resolveToken, resolveTokens, turnCoverage, pickLang };
})();
