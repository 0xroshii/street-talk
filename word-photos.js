(() => {
  'use strict';

  const key = 'streetTalk.wordPhotos';
  let userEnabled = true;
  try { userEnabled = localStorage.getItem(key) !== 'false'; } catch {}
  const isAvailable = () => window.STREET_TALK_CONFIG?.enableWordPhotos !== false;
  const isEnabled = () => isAvailable() && userEnabled;
  let strip, preview;

  function empty(container) {
    if (!container) return;
    container.replaceChildren();
    container.hidden = true;
  }

  function clear() {
    empty(strip?.container);
    empty(preview?.container);
    strip = preview = undefined;
  }

  function setEnabled(enabled) {
    userEnabled = Boolean(enabled);
    try { localStorage.setItem(key, String(userEnabled)); } catch {}
    drawStrip();
    drawPreview();
  }

  function element(tag, className, text) {
    const el = document.createElement(tag);
    el.className = className;
    if (text) el.textContent = text;
    return el;
  }

  function control(icon, label, action) {
    const btn = element('button', 'plain');
    btn.type = 'button';
    btn.setAttribute('aria-label', label);
    btn.innerHTML = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-' + icon + '"/></svg>';
    btn.onclick = action;
    return btn;
  }

  function photo(container, token, map, size, remove) {
    const src = map?.[token.photoId] || window.__STREET_TALK_PHOTOS__?.[token.photoId];
    if (!src) return false;
    const img = new Image(size, size);
    img.alt = '';
    img.decoding = 'async';
    img.style.visibility = 'hidden';
    img.onload = () => { img.style.visibility = ''; };
    img.onerror = () => { if (img.parentNode === container) remove(); };
    img.src = src;
    container.append(img);
    return true;
  }

  function drawPreview() {
    if (!preview) return;
    const { container, token, options } = preview;
    empty(container);
    if (!isEnabled() || !token?.photoId) return;
    container.hidden = !photo(container, token, options.photoMap, 96, () => empty(container));
  }

  function drawStrip() {
    if (!strip) return;
    const { container, tokens, options } = strip;
    const { pack, photoMap, showNative, showEnglish, onPlayWord, onDismiss } = options;
    empty(container);
    if (!isEnabled()) return;
    for (const token of tokens) {
      if (container.childElementCount === 2) break;
      const card = element('div', 'peek');
      function remove() {
        card.remove();
        container.hidden = !container.childElementCount;
      }
      if (!photo(card, token, photoMap, 72, remove)) continue;
      const copy = element('div', 'peekCopy');
      const word = element('div', 'peekWord');
      word.lang = pack?.lang || '';
      if (token.syllables?.length) {
        for (const { s, t } of token.syllables) word.append(element('span', 'tone-' + t, s));
      } else word.textContent = token.display;
      copy.append(element('span', 'eyebrow', 'New word'), word);
      if (showNative && token.native) copy.append(element('div', 'native', token.native));
      if (showEnglish && token.english) copy.append(element('div', 'translation', token.english));
      card.append(copy, control('sound', 'Play ' + token.display, () => onPlayWord?.(token)),
        control('close', 'Dismiss ' + token.display, () => {
          strip.tokens = strip.tokens.filter(item => item.photoId !== token.photoId);
          remove();
          onDismiss?.(token);
        }));
      container.append(card);
    }
    container.hidden = !container.childElementCount;
  }

  function renderNewWordStrip(container, tokensWithPhotos, options = {}) {
    if (strip?.container !== container) empty(strip?.container);
    const unique = new Map();
    for (const token of tokensWithPhotos || []) {
      if (token?.photoId && !unique.has(token.photoId)) unique.set(token.photoId, token);
    }
    strip = { container, tokens: [...unique.values()], options };
    drawStrip();
  }

  function renderPopoverPhoto(container, token, options = {}) {
    if (preview?.container !== container) empty(preview?.container);
    preview = { container, token, options };
    drawPreview();
  }

  window.WordPhotoCue = { isAvailable, isEnabled, setEnabled, renderNewWordStrip, renderPopoverPhoto, clear };
})();
