(() => {
  'use strict';

  const rules = window.GAME_RULES;
  const kernel = rules && window.GAKernel?.(rules);
  const api = kernel?.api;
  let pendingRun = false;
  let configuring = false;
  let data, pack, screen, selected, lastFrame, openWord, loading = false;
  let unlocked = false;
  const urlParams = new URLSearchParams(location.search);
  let seed = Number(urlParams.get('seed')) || 1;
  let counted = {}, reveals = 0;
  const dismissed = new Set();

  if (api) {
    window.__GA__ = api;
    kernel.on((type, arg) => {
      if (configuring) return;
      if (type === 'reset') {
        seed = typeof arg?.seed === 'number' ? arg.seed : (kernel.S?.seed ?? seed);
        resetView();
      }
      pendingRun = true;
      if (pack) renderRun();
    });
    configuring = true;
    api.reset(seed);
    configuring = false;
  }

  const $ = id => document.getElementById(id);
  const config = window.STREET_TALK_CONFIG;
  const audio = window.StreetTalkAudio;
  const loader = window.StreetTalkData;
  const progressKey = 'streetTalk.progress.v1';
  const settingsKey = 'streetTalk.settings.v1';
  function read(key) {
    try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; }
  }
  function save(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
  }

  const settings = {
    lang: config.defaultLang, immersion: config.defaultImmersion,
    showNative: config.defaultShowNativeScript, slow: config.defaultSlowAudio,
    tones: config.defaultToneColors, relaxed: config.defaultRelaxedMode,
    dark: false, ...read(settingsKey)
  };
  const progress = read(progressKey);
  let record;
  const toggles = {
    toggleImmersion: 'immersion', toggleNativeScript: 'showNative',
    toggleSlowAudio: 'slow', toggleToneColors: 'tones', toggleRelaxed: 'relaxed',
    toggleTheme: 'dark', quickImmersion: 'immersion'
  };
  const photos = () => window.WordPhotoCue?.isAvailable() ? window.WordPhotoCue : null;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
  const icon = key => {
    const name = key === 'cafe' ? 'cup' : key;
    return '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-' +
      ($('i-' + name) ? esc(name) : 'chat') + '"/></svg>';
  };
  const num = n => String(n).padStart(2, '0');
  const chapterArt = {
    ch1_hellos: 'ch01', ch2_ordering: 'ch02', ch3_prices: 'ch03',
    ch4_directions: 'ch04', ch5_time: 'ch05', ch6_likes_pets: 'ch06',
    ch7_survival: 'ch07', ch8_boss: 'ch08', ch9_hsk1_school_work: 'ch09',
    ch10_hsk1_daily_talk: 'ch10'
  };
  const mandarinPartners = {
    'Lin': { portrait: 'lin', scenes: ['ch1_s1', 'ch3_s2', 'ch5_s1'] },
    'Auntie Wang': { portrait: 'wang', scenes: ['ch1_s2', 'ch5_s4'] },
    'Xiao Jia': { portrait: 'jia', scenes: ['ch4_s4', 'ch5_s2', 'ch8_s2', 'ch10_s1'] },
    'Liu Shifu': { portrait: 'liu', scenes: ['ch4_s1', 'ch8_s3'] }
  };
  function artwork(path, size) {
    // Offline snapshots can supply data URLs keyed by the full relative asset path.
    const src = window.__STREET_TALK_ART__?.[path] || path;
    return '<img class="art" alt="" width="' + size + '" height="' + size +
      '" src="' + esc(src) + '">';
  }
  // Removing failed decorative art restores the SVG or the plain name pill.
  for (const container of [$('chapterGrid'), $('conversationFeed')]) {
    container.addEventListener('error', event => {
      if (event.target.matches('img.art')) event.target.remove();
    }, true);
  }
  function emblem(chapter) {
    const key = chapterArt[chapter.id];
    const image = key ? artwork('assets/art/chapters/' + key + '.webp', 50) : '';
    return image + icon(chapter.id === 'ch10_hsk1_daily_talk' ? 'replies' : chapter.icon);
  }
  function partnerPortrait(sceneId, name) {
    if (data.lang !== 'zh-CN' || pack.lang !== 'zh-CN') return '';
    const partner = mandarinPartners[name];
    if (!partner?.scenes?.includes(sceneId)) return '';
    return artwork('assets/art/portraits/zh-CN/' + partner.portrait + '.webp', 26);
  }
  const tokenFor = id => loader.resolveToken(pack, id);
  const translation = line => !settings.immersion && line.english ?
    '<span class="translation">' + esc(line.english) + '</span>' : '';
  const native = line => settings.showNative && line.native ?
    '<span class="native" lang="' + esc(pack.lang) + '">' + esc(line.native) + '</span>' : '';

  function speak(line, slow = settings.slow, chunks = false) {
    if (!line || !unlocked) return;
    const lang = pack.ttsLang || data.lang;
    if (chunks && line.tokens?.length) {
      audio?.speakSlowChunks(line.tokens.map(id => {
        const t = tokenFor(id);
        return t.ttsText || t.native || t.display;
      }), lang);
    } else audio?.speak(line.ttsText || line.native || line.display, lang, { slow });
  }
  function unlock() {
    if (unlocked) return;
    unlocked = true;
    audio?.unlock();
    if (screen === 'session') {
      const s = api.state();
      const turn = pack.turns[s.current.turnId];
      speak(s.subphase === 'feedback' ? turn.targetLine : turn.partnerLine);
    }
  }
  for (const event of ['pointerdown', 'keydown', 'click']) {
    document.addEventListener(event, unlock, { once: true, capture: true });
  }

  // Paint slices of the authored display string so sentence case, apostrophes,
  // punctuation and the spacing of scripts without word separators all survive.
  function aligned(text, parts, getText, paint, attachPunctuation = false) {
    let pos = 0, html = '', cursor = 0;
    if (!parts?.length) return esc(text);
    // Lexicon entries may join syllables that are separated in a sentence.
    const fold = value => value.toLowerCase().normalize('NFD')
      .replace(/[\u0300-\u036f\s'’ʼ-]/gu, '');
    const offsets = [];
    let folded = '', offset = 0;
    for (const char of text) {
      const unit = fold(char);
      for (let i = 0; i < unit.length; i++) offsets.push(offset);
      folded += unit;
      offset += char.length;
    }
    offsets.push(text.length);
    for (const part of parts || []) {
      const word = fold(getText(part) || '');
      if (!word) continue;
      const index = folded.indexOf(word, cursor);
      if (index < 0) continue;
      cursor = index + word.length;
      const start = offsets[index];
      html += esc(text.slice(pos, start));
      const matched = text.slice(start, offsets[cursor]).replace(/[\s'’ʼ-]+$/u, '');
      pos = start + matched.length;
      const punctuation = attachPunctuation ? text.slice(pos).match(/^[.,!?;:，。！？、…]+/u)?.[0] || '' : '';
      html += paint(part, matched, punctuation);
      pos += punctuation.length;
      cursor += punctuation.length;
    }
    return html + esc(text.slice(pos));
  }
  function colored(token, text = token.display) {
    if (!settings.tones || !token.syllables?.length) return esc(text);
    return aligned(text, token.syllables, syl => syl.s,
      (syl, part) => '<span class="tone-' + Number(syl.t) + '">' + esc(part) + '</span>');
  }
  function phrase(line, tappable = false) {
    const html = aligned(line.display || '', line.tokens, id => tokenFor(id).display, (id, text, punctuation) => {
      const word = colored(tokenFor(id), text);
      return tappable ? '<button class="token" data-word="' + esc(id) +
        '" aria-haspopup="dialog">' + word + esc(punctuation) + '</button>' : word;
    }, tappable);
    return '<span class="phrase" lang="' + esc(pack.lang) + '">' + html + '</span>';
  }
  function lineText(line, tappable) {
    return phrase(line, tappable) + native(line) + translation(line);
  }
  function stars(count) {
    return '<span class="stars" aria-label="' + count + ' of 3 stars">' +
      [1, 2, 3].map(i => '<span class="' + (i <= count ? 'earned' : '') + '">' +
        icon('star') + '</span>').join('') + '</span>';
  }
  function show(next) {
    for (const name of ['loading', 'welcome', 'session', 'summary']) $(name).hidden = next !== name;
    if (screen !== next) window.scrollTo(0, 0);
    screen = next;
    document.body.classList.toggle('playing', screen === 'session');
    $('switchNote').hidden = screen !== 'session';
    $('modeNote').textContent = screen === 'session' ?
      'Changes apply next chapter' : 'Turn off for a five-heart challenge';
  }

  function chapters() {
    const ids = data.availablePacks.find(p => p.lang === data.lang)?.chapterIds;
    return rules.getChapters().filter(c => pack.chapters[c.id] && (!ids?.length || ids.includes(c.id)));
  }
  function drawMap() {
    const list = chapters();
    if (!list.some(c => c.id === selected)) selected = list[0]?.id;
    const done = list.filter(c => record.completedChapters.includes(c.id)).length;
    $('progressLabel').textContent = done + ' of ' + list.length + ' complete';
    $('progressTrack').innerHTML = list.map(c => '<i class="' +
      (record.completedChapters.includes(c.id) ? 'done' : '') + '"></i>').join('');
    $('chapterGrid').innerHTML = list.map(c => {
      const ch = pack.chapters[c.id];
      const complete = record.completedChapters.includes(c.id);
      return '<button class="chapter" data-chapter-id="' + esc(c.id) +
        '" aria-pressed="' + (selected === c.id) + '">' +
        '<span class="emblem">' + emblem(c) + '</span><span class="chapterText">' +
        '<span class="row"><span class="eyebrow">Chapter ' + num(c.order) +
        (complete ? icon('check') : '') + '</span>' + stars(record.bestStars[c.id] || 0) +
        '</span><strong>' + esc(ch.title) + '</strong><span class="preview">' +
        esc(ch.patternHint || ch.subtitle) + '</span></span></button>';
    }).join('');
    $('startBtn').disabled = !selected;
  }
  function home() {
    resetView();
    pendingRun = false;
    drawMap();
    show('welcome');
  }
  function resetView() {
    audio?.stop();
    $('conversationFeed').replaceChildren();
    photos()?.clear();
    $('wordPopover').close();
    lastFrame = null;
    counted = {};
    reveals = 0;
    dismissed.clear();
  }
  function start() {
    if (!selected || loading) return;
    resetView();
    configuring = true;
    api.reset(seed);
    const useRelaxed = urlParams.has('seed') ? false : settings.relaxed;
    rules.configure(kernel.S, {
      chapterId: selected, relaxed: useRelaxed,
      mistakeWeights: { ...record.mistakeWeights }, modeFilter: 'all'
    });
    configuring = false;
    pendingRun = true;
    renderRun();
  }

  function syncSettings() {
    document.documentElement.dataset.theme = settings.dark ? 'dark' : 'light';
    document.documentElement.dataset.tones = settings.tones ? 'on' : 'off';
    document.querySelector('meta[name="theme-color"]').content = settings.dark ? '#111418' : '#FAF8F4';
    for (const [id, key] of Object.entries(toggles)) $(id).checked = settings[key];
    $('relaxed').setAttribute('aria-pressed', settings.relaxed);
    $('challenge').setAttribute('aria-pressed', !settings.relaxed);
    $('toggleWordPhotos').closest('label').hidden = !photos();
    $('toggleWordPhotos').checked = Boolean(photos()?.isEnabled());
    $('settingsBtn').disabled = !pack;
    audio?.setOptions({ slow: settings.slow });
    if (!pack) return;
    $('nativeLabel').textContent = 'Show ' + (pack.nativeScriptLabel || 'native script');
    $('toggleNativeScript').closest('label').hidden = !pack.nativeScriptLabel;
    $('toggleToneColors').closest('label').hidden = !pack.toneColors;
    $('toneLegend').hidden = !settings.tones || !pack.toneLegend?.length;
    $('toneLegend').innerHTML = (pack.toneLegend || []).map(t =>
      '<span class="tone-' + Number(t.tone) + '"><b>' + esc(t.example) + '</b> ' +
      esc(t.label) + '</span>').join('');
  }
  function changeSetting(key, value) {
    settings[key] = value;
    save(settingsKey, settings);
    syncSettings();
    if (screen === 'session') renderRun(true);
  }
  async function load(lang) {
    if (loading) return;
    loading = true;
    $('langSelect').disabled = true;
    $('settingsStatus').textContent = '';
    try {
      if (!api || !loader) throw new Error('Game modules are missing.');
      const loaded = await loader.load({ lang });
      rules.setScenarios(loaded.scenarios);
      if (pack) pendingRun = false;
      data = loaded;
      pack = data.pack;
      settings.lang = data.lang;
      save(settingsKey, settings);
      // Keep language-specific progress separate, retaining the default pack at the root.
      record = data.lang === config.defaultLang ? progress : (progress[data.lang] ||= {});
      record.completedChapters ||= [];
      record.bestStars ||= {};
      record.mistakeWeights ||= {};
      $('languageName').textContent = pack.shortName || pack.name;
      document.title = 'Street Talk: ' + $('languageName').textContent;
      $('langSelect').replaceChildren(...data.availablePacks.map(p =>
        new Option((p.shortName || p.name) + (p.isSample ? ' (sample)' : ''), p.lang)));
      $('langSelect').value = data.lang;
      if ($('languageGrid')) {
        $('languageGrid').innerHTML = data.availablePacks.map(p =>
          '<button type="button" class="langCard" data-lang-pick="' + esc(p.lang) +
          '" aria-pressed="' + (p.lang === data.lang) + '"><strong>' +
          esc(p.shortName || p.name) + (p.isSample ? ' (sample)' : '') +
          '</strong><span>' + esc(p.sample || p.name) + '</span></button>'
        ).join('');
      }
      if ($('languageBtn')) $('languageBtn').disabled = false;
      try {
        const u = new URL(location.href);
        if (u.protocol !== 'file:' && u.searchParams.get('lang') !== data.lang) {
          u.searchParams.set('lang', data.lang);
          history.replaceState(null, '', u);
        }
      } catch {}
      syncSettings();
      if (pendingRun) renderRun();
      else home();
      if (lang !== data.lang) $('settingsStatus').textContent = 'Loaded ' + pack.name + ' instead.';
      else {
        $('settingsDrawer').close();
        $('languageDrawer')?.close();
      }
    } catch (error) {
      if (pack) {
        $('langSelect').value = data.lang;
        $('settingsStatus').textContent = 'Unable to load this language. Try again.';
      } else {
        $('loading').innerHTML = 'Could not load conversations. <button id="retry">Try again</button>';
        $('retry').onclick = () => load(lang);
      }
      console.error('Street Talk failed to load', error);
    } finally {
      loading = false;
      $('langSelect').disabled = false;
    }
  }
  function replayButton(id, side, slow) {
    const label = slow ? 'Play slowly in chunks' : 'Play at normal speed';
    return '<button class="plain replay" data-line="' + esc(id) + '" data-side="' +
      side + '" data-slow="' + slow + '" aria-label="' + label + '" title="' + label + '">' +
      (slow ? '0.65×' : icon('sound') + '1.0×') + '</button>';
  }
  function bubble(id, partner, partnerLabel) {
    const side = partner ? 'partnerLine' : 'targetLine';
    const line = pack.turns[id]?.[side];
    if (!line) return '';
    return '<article class="bubble' + (partner ? '' : ' mine') + '"><div class="row">' +
      '<span class="pill">' + (partner ? partnerLabel : 'You') +
      '</span>' + replayButton(id, side, false) + replayButton(id, side, true) + '</div>' +
      '<div class="speech">' + lineText(line, true) + '</div></article>';
  }
  function drawFeed(s, scene) {
    const cur = s.current;
    const partnerLabel = partnerPortrait(cur.sceneId, scene.partnerName) +
      esc(scene.partnerName || scene.partnerRole);
    const transcript = (cur.transcript || []).filter(item =>
      item.sceneId === cur.sceneId && item.turnId !== cur.turnId);
    let html = transcript.map(item => bubble(item.turnId, true, partnerLabel) +
      (item.completed ? bubble(item.turnId, false) : '')).join('');
    html += bubble(cur.turnId, true, partnerLabel);
    if (s.subphase === 'feedback') html += bubble(cur.turnId, false);
    $('conversationFeed').innerHTML = html;
  }

  function drawPhotos(cur) {
    const cue = photos();
    if (!cue?.isEnabled()) {
      cue?.clear();
      $('wordPhotoStrip').hidden = true;
      return;
    }
    const tokens = Object.values(pack.lexicon);
    const fresh = (cur.newPhotoIds || []).filter(id => !dismissed.has(id))
      .map(id => tokens.find(t => t.photoId === id)).filter(Boolean).slice(0, 2);
    cue.renderNewWordStrip($('wordPhotoStrip'), fresh, {
      pack, photoMap: data.photoMap, showNative: settings.showNative,
      showEnglish: !settings.immersion, onPlayWord: token => speak(token),
      onDismiss: token => dismissed.add(token.photoId)
    });
  }

  function breakdown(id) {
    const t = openWord = tokenFor(id);
    $('wordTitle').innerHTML = colored(t);
    $('wordTitle').lang = pack.lang;
    $('wordTones').innerHTML = (t.syllables || []).map(({ s, t: tone }) =>
      '<span class="tone-' + Number(tone) + '"><i></i>' + esc(s) +
      ' <small>· ' + Number(tone) + '</small></span>').join('');
    const cue = photos();
    if (cue?.isEnabled()) cue.renderPopoverPhoto($('wordPopoverPhoto'), t, { photoMap: data.photoMap });
    else $('wordPopoverPhoto').hidden = true;
    const script = t.native ? '<details' + (settings.showNative ? ' open' : '') +
      '><summary>' + esc(pack.nativeScriptLabel || 'Native script') + '</summary>' +
      '<p lang="' + esc(pack.lang) + '">' + esc(t.native) + '</p></details>' : '';
    $('wordDetails').innerHTML = '<p class="meaning">' + esc(t.english) + '</p>' + script +
      (t.hook ? '<p><b>Sounds like</b> ' + esc(t.hook) + '</p>' : '') +
      (t.watchOut ? '<div class="note"><b>Watch out</b> ' + esc(t.watchOut) + '</div>' : '');
    $('wordPopover').showModal();
  }

  const legalActions = () => new Set(api.legalActions().map(a => typeof a === 'string' ? a : a.id));
  function action(id, html, legal, cls = '', attrs = '') {
    return '<button class="' + cls + '" data-ga-action="' + esc(id) + '" ' + attrs +
      (legal.has(id) ? '' : ' disabled') + '>' + html + '</button>';
  }
  function numberKey(id) {
    return '<span class="key" aria-hidden="true">' + (Number(id.split('-')[1]) + 1) + '</span>';
  }
  function choices(cur, turn, legal) {
    const gap = turn.gapTemplate;
    let html = '';
    if (cur.mode === 'gap_fill' && gap) {
      html = '<div class="frame">' + phrase({ display: gap.before, tokens: gap.beforeTokens }) +
        '<span class="blank" role="img" aria-label="blank"></span>' +
        phrase({ display: gap.after, tokens: gap.afterTokens }) +
        native({ native: (gap.nativeBefore || '') + ' ____ ' + (gap.nativeAfter || '') }) + '</div>';
    }
    return html + '<div class="choices">' + cur.options.map(({ actionId, optionId }) => {
      const option = turn.options[optionId];
      return '<div class="choice">' + action(actionId, numberKey(actionId) +
        '<span>' + lineText(option, false) + '</span>', legal, 'pick') +
        '<button class="plain previewAudio" data-audio="' + esc(optionId) +
        '" aria-label="Preview ' + esc(option.display) + '">' + icon('sound') + '</button></div>';
    }).join('') + '</div>';
  }
  function chunks(cur, turn, legal) {
    const placed = cur.placed.map(id => turn.chunks[id]);
    return '<div class="tray" aria-live="polite">' + (placed.length ?
      placed.map(item => phrase(item) + native(item)).join(' ') :
      '<span>Tap the phrases in order</span>') + '</div><div class="tiles">' +
      cur.bank.map(({ actionId, chunkId, used }) => action(actionId, numberKey(actionId) +
        '<span>' + lineText(turn.chunks[chunkId], false) + '</span>', legal,
        'tile' + (used ? ' used' : ''))).join('') + '</div><div class="row buildActions">' +
      action('undo', icon('undo') + 'Undo', legal) +
      action('submit', 'Check' + icon('check'), legal, 'primary') + '</div>';
  }
  function feedback(s, turn, legal) {
    const correct = s.lastOutcome?.correct && !s.lastOutcome?.revealed;
    const coaching = turn.targetLine.coaching || turn.coaching;
    const caution = turn.targetLine.watchOut || turn.watchOut;
    return '<div role="status" class="status ' + (correct ? 'good' : 'retry') + '">' +
      icon(correct ? 'check' : 'hint') + (correct ? 'That’s right!' : 'Here’s the full reply.') +
      '</div>' + (coaching ? '<p class="note"><b>Coaching</b> ' + esc(coaching) + '</p>' : '') +
      (caution ? '<p class="note"><b>Watch out</b> ' + esc(caution) + '</p>' : '') +
      '<div class="row feedbackActions"><button data-line="' + esc(s.current.turnId) +
      '" data-side="targetLine">' + icon('sound') + 'Replay sentence</button>' +
      action('next', 'Next' + icon('arrow'), legal, 'primary', 'id="nextBtn"') + '</div>';
  }
  function drawDock(s, turn) {
    const cur = s.current;
    const legal = legalActions();
    const dock = $('responseDock');
    if (s.subphase === 'feedback') {
      dock.innerHTML = feedback(s, turn, legal);
    } else {
      const build = cur.mode === 'chunk_build';
      const title = build ? 'Build your reply' :
        cur.mode === 'gap_fill' ? 'Fill in the blank' : 'Choose your reply';
      let info = '';
      if (s.attemptsOnTurn > 0) info = 'Try again. ';
      if (s.hintUsed) {
        const first = build ? turn.chunks[cur.expectedChunks[0]] :
          turn.options[cur.options.find(o => o.correct)?.optionId];
        info += turn.hint || (first ? 'Starts with “' +
          first.display.trim().split(/\s+/)[0] + '”' : 'Listen to the line again.');
      }
      const promptActions = [
        legal.has('hint') ? action('hint', icon('hint') + 'Hint', legal, 'plain') : '',
        legal.has('skip') ? action('skip', 'Show me', legal, 'plain') : ''
      ].filter(Boolean).join('');
      dock.innerHTML = '<div class="row prompt"><div><h2>' + title + '</h2>' +
        (turn.promptEnglish ? '<p>' + esc(turn.promptEnglish) + '</p>' : '') + '</div>' +
        (promptActions ? '<div class="promptActions">' + promptActions + '</div>' : '') +
        '</div>' + (info ? '<p class="status retry" role="status">' + esc(info) + '</p>' : '') +
        (build ? chunks(cur, turn, legal) : choices(cur, turn, legal));
    }
    dock.scrollTop = 0;
  }

  function saveMistakes(s) {
    for (const [tag, count] of Object.entries(s.mistakeCounts || {})) {
      const delta = count - (counted[tag] || 0);
      if (delta <= 0) continue;
      record.mistakeWeights[tag] = (record.mistakeWeights[tag] || 0) + delta;
      counted[tag] = count;
      save(progressKey, progress);
    }
  }
  function renderRun(refresh = false) {
    const s = api.state();
    const status = api.status();
    const cur = s.current;
    selected = s.chapterId;
    saveMistakes(s);
    const frame = [s.chapterId, s.turnIndex, cur?.turnId, s.subphase, status].join('/');
    const changed = lastFrame !== frame;
    lastFrame = frame;
    if (changed) {
      $('wordPopover').close();
      audio?.stop();
    }
    if (changed && s.subphase === 'feedback' && s.lastOutcome?.revealed && status === 'playing') reveals++;
    if (status !== 'playing') {
      if (changed) finish(s, status === 'won');
      return;
    }
    const turn = pack.turns[cur.turnId];
    const scene = pack.scenes[cur.sceneId];
    show('session');
    $('runChapter').textContent = pack.chapters[s.chapterId].title;
    $('runStats').innerHTML = (s.relaxed ? '' : icon('heart') + s.hearts + ' · ') + s.score + ' pts';
    $('turnNumber').textContent = (s.turnIndex + 1) + ' / ' + s.totalTurns;
    $('turnProgress').max = s.totalTurns;
    $('turnProgress').value = s.completedTurns;
    $('sceneTitle').textContent = scene.title;
    const setting = data.scenarios.scenes.find(item => item.id === cur.sceneId);
    $('location').innerHTML = icon(setting?.settingIcon) +
      esc([scene.setting, scene.partnerRole].filter(Boolean).join(' · ')) +
      (cur.review ? ' <span class="pill reviewBadge">Review</span>' : '');
    $('context').textContent = scene.context || '';
    if (changed || refresh) {
      drawFeed(s, scene);
      if (s.subphase === 'feedback') photos()?.clear();
      else drawPhotos(cur);
    }
    drawDock(s, turn);
    if (changed || refresh) $('conversationFeed').scrollTop = $('conversationFeed').scrollHeight;
    if (changed) {
      if (s.subphase === 'feedback') {
        audio?.playSfx(s.lastOutcome?.correct ? 'correct' : 'wrong');
        speak(turn.targetLine);
      } else speak(turn.partnerLine);
    }
  }

  function finish(s, won) {
    photos()?.clear();
    if (won) audio?.playSfx('complete');
    const first = s.firstTryCount / Math.max(1, s.totalTurns);
    const count = won ? (first >= .9 ? 3 : first >= .7 ? 2 : 1) : 0;
    if (won) {
      if (!record.completedChapters.includes(s.chapterId)) record.completedChapters.push(s.chapterId);
      record.bestStars[s.chapterId] = Math.max(record.bestStars[s.chapterId] || 0, count);
      save(progressKey, progress);
      if (['zh-CN', 'th-TH', 'el-GR'].includes(pack.lang) && window.parent !== window) {
        try { window.parent.postMessage({ mandarinDone: 'street-talk', lang: pack.lang }, '*'); } catch (e) {}
      }
    }
    $('endChapter').textContent = pack.chapters[s.chapterId].title;
    $('endTitle').textContent = won ? 'Chapter complete' : 'Out of hearts';
    $('endStars').innerHTML = won ? stars(count) : '';
    const success = Math.max(0, s.completedTurns - reveals);
    const accuracy = Math.round(100 * success / Math.max(1, success + s.misses));
    $('metrics').innerHTML = [['Accuracy', accuracy + '%'], ['First try', s.firstTryCount + ' / ' + s.totalTurns],
      ['Best streak', s.bestStreak]].map(([label, value]) =>
      '<div><dt>' + label + '</dt><dd>' + esc(value) + '</dd></div>').join('');
    const weak = Object.entries(s.mistakeCounts || {}).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
    $('weakSpots').hidden = !weak.length;
    $('weakSpots').querySelector('ul').innerHTML = weak.map(([tag, n]) =>
      '<li>' + esc(pack.mistakeTags?.[tag] || tag.replace(/_/g, ' ')) + '<span>' + n + (n === 1 ? ' miss' : ' misses') + '</span></li>').join('');
    $('copyObsidianBtn').innerHTML = icon('copy') + 'Copy for Obsidian';
    $('copyFallback').hidden = true;
    show('summary');
  }
  async function copySummary() {
    const text = rules.formatObsidianSummary(api.state(), pack);
    const field = $('copyFallback');
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      field.value = text;
      field.hidden = false;
      field.select();
      try { if (!document.execCommand('copy')) return; } catch { return; }
      field.hidden = true;
    }
    $('copyObsidianBtn').innerHTML = icon('check') + 'Copied!';
    setTimeout(() => { $('copyObsidianBtn').innerHTML = icon('copy') + 'Copy for Obsidian'; }, 2200);
  }

  function act(id) {
    if (!id || screen !== 'session' || !legalActions().has(id)) return;
    const misses = api.state().misses;
    window.__GA__.step(id);
    const after = api.state();
    if (api.status() !== 'playing' || after.subphase === 'feedback') return;
    audio?.playSfx(after.misses > misses ? 'wrong' :
      id.startsWith('tile-') ? 'tile' : id === 'next' ? 'next' : 'tap');
  }

  $('startBtn').onclick = start;
  $('againBtn').onclick = () => {
    seed = (seed * 1103515245 + 12345) % 2147483647 || 1;
    start();
  };
  $('chapterGrid').onclick = event => {
    const chapter = event.target.closest('[data-chapter-id]');
    if (!chapter) return;
    selected = chapter.dataset.chapterId;
    for (const card of $('chapterGrid').children) card.setAttribute('aria-pressed', chapter === card);
    audio?.playSfx('tap');
  };
  $('copyObsidianBtn').onclick = copySummary;
  $('playWord').onclick = () => speak(openWord);
  $('settingsBtn').onclick = () => {
    syncSettings();
    $('settingsDrawer').showModal();
  };
  if ($('languageBtn')) {
    $('languageBtn').onclick = () => {
      $('languageDrawer')?.showModal();
    };
  }
  if ($('languageGrid')) {
    $('languageGrid').onclick = event => {
      const btn = event.target.closest('[data-lang-pick]');
      if (!btn) return;
      load(btn.dataset.langPick);
    };
  }
  $('langSelect').onchange = event => load(event.target.value);
  for (const [id, key] of Object.entries(toggles)) {
    $(id).onchange = event => changeSetting(key, event.target.checked);
  }
  $('relaxed').onclick = () => changeSetting('relaxed', true);
  $('challenge').onclick = () => changeSetting('relaxed', false);
  $('toggleWordPhotos').onchange = event => {
    photos()?.setEnabled(event.target.checked);
    if (screen === 'session') renderRun(true);
  };

  document.addEventListener('click', event => {
    const el = event.target.closest('button,dialog');
    if (!el) return;
    if (el instanceof HTMLDialogElement) {
      const box = el.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right ||
          event.clientY < box.top || event.clientY > box.bottom) el.close();
      return;
    }
    const d = el.dataset;
    if ('close' in d) el.closest('dialog').close();
    else if ('home' in d) home();
    else if (d.gaAction) act(d.gaAction);
    else if (d.word) breakdown(d.word);
    else if (d.audio) speak(pack.turns[api.state().current.turnId].options[d.audio]);
    else if (d.line) speak(pack.turns[d.line][d.side],
      d.slow == null ? settings.slow : d.slow === 'true', d.slow === 'true');
  });
  document.addEventListener('keydown', event => {
    if (event.altKey || event.metaKey || event.ctrlKey || event.repeat) return;
    if (document.querySelector('dialog[open]') || screen !== 'session' ||
        event.target.closest('input, select, textarea, [contenteditable]')) return;
    const s = api.state();
    const key = event.key.toLowerCase();
    if (key === 'r' || key === 's') {
      event.preventDefault();
      speak(pack.turns[s.current.turnId].partnerLine, key === 's', key === 's');
      return;
    }
    let id;
    if (/^[1-6]$/.test(key)) id = (s.current.mode === 'chunk_build' ? 'tile-' : 'choice-') + (Number(key) - 1);
    else if (key === 'backspace') id = 'undo';
    else if (key === 'enter') {
      if (event.target.closest('button')) return;
      id = s.subphase === 'feedback' ? 'next' : 'submit';
    }
    if (id) {
      event.preventDefault();
      if (!legalActions().has(id)) return;
      act(id);
      // Move keyboard focus off prior controls, including the settings opener.
      // The next Enter should activate the newly available action.
      if (screen === 'session') {
        const primary = $('responseDock').querySelector('.primary:enabled');
        if (primary) primary.focus({ preventScroll: true });
        else if (event.target.closest('button')) event.target.blur();
      }
    }
  });

  syncSettings();
  load(new URLSearchParams(location.search).get('lang') || settings.lang);
})();
