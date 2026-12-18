# Duolingo Kanji & Furigana

A Manifest V3 Chrome extension that automatically displays Japanese **Kanji with Furigana on top** (`<ruby>`) on Duolingo, even when Duolingo only shows Hiragana.

## Features
- **Hiragana → Kanji + Furigana**: Converts hiragana words (spaced, unspaced, or split across `<ruby>`/`<span>` elements) into Kanji with Furigana on top.
- **Kanji → Kanji + Furigana**: Adds Furigana on top of bare Kanji words.
- **Context-Aware Segmentation**: Dynamic-programming matcher with verb/adjective conjugation expansion and grammar boundary checks.
- **Customizable Popup**: Toggle on/off, switch modes, adjust Furigana size, enable hover-only Furigana, and add custom word overrides (e.g., `はし` → `橋[はし]`).

## Installation (Chrome Desktop)
1. Open `chrome://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked** and select this folder
4. Open or reload [duolingo.com](https://www.duolingo.com)

## Installation (Android / Mobile via Tampermonkey)
1. Install **Firefox for Android** (or **Microsoft Edge** / **Kiwi Browser**) and add the **Tampermonkey** or **Violentmonkey** extension.
2. Open the raw userscript URL on your phone and tap **Install**:
   `https://raw.githubusercontent.com/chentso/duolingo-enhancer-chrome-extension/main/duolingo-kanji-furigana.user.js`
3. Open [duolingo.com](https://www.duolingo.com) in that browser (and optionally tap **Add to Home screen** for a full-screen app-like experience).

To rebuild `duolingo-kanji-furigana.user.js` after editing `src/*`:
```bash
node scripts/build-userscript.js
```

## Tests
```bash
node --test tests/converter.test.js
```
