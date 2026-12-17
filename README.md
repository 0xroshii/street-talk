# Street Talk

**Play live:** https://0xroshii.github.io/street-talk/

A context-first beginner conversational language game built to teach vocabulary inside realistic 2–4 line everyday conversations — never isolated single-word flashcards.

## Features
- **Learn in Real Conversations:** 8 progressive chapters (32 everyday dialogues, 89 interactive turns) spanning greetings, ordering food & drinks, prices & paying, directions, time & plans, family/pets/likes, everyday survival, and a mistake-weighted mixed Boss chapter.
- **Adaptive 3-Step Ladder:** Progresses smoothly from contextual reply picks and fill-in-the-blank sentences to full-sentence chunk building, with an optional **Immersion Mode** (hide English translations).
- **Script-Optional Beginner Design:** Starts with readable romanization (tone-colored Pinyin for Mandarin, romanization for non-Latin scripts) while keeping native scripts behind a Settings toggle and using them silently for native browser speech audio (`1.0×` normal + `0.65×` slow chunked playback).
- **Tap-Any-Word Breakdown:** Tap any word in a dialogue bubble for syllable tones, English meaning, approximate pronunciation hooks, grammar watch-outs, and replay audio.
- **Modular Real-Photo Word Cues:** Optional curated `384×384` WebP real photographs for newly introduced concrete nouns (`Settings → Word photos` or `enableWordPhotos: false` in `config.js`). Zero emojis.
- **Decoupled Multi-Language Architecture:** All conversation structure lives in `data/scenarios.json` and every language is a drop-in pack in `data/packs/<lang>.json`.
- **100% Static & Offline-Friendly:** Runs purely in the browser with local progress storage and Markdown practice-log export.

## Adding a Language Pack
Drop a new pack file into `data/packs/<lang>.json` implementing the chapters, scenes, turns, and lexicon referenced by `data/scenarios.json`, register its code in `pack-loader.js`, and switch to it via Settings or `?lang=<code>`.

## License & Photo Credits
Code is released under the [MIT License](LICENSE). Bundled real-world stock photographs are credited in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
