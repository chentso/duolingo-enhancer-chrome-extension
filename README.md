# Duolingo Kanji & Furigana

A Manifest V3 Chrome extension that automatically displays Japanese **Kanji with Furigana on top** (`<ruby>`) on Duolingo, even when Duolingo only shows Hiragana.

## Features
- **Hiragana → Kanji + Furigana**: Converts hiragana words (spaced, unspaced, or split across `<ruby>`/`<span>` elements) into Kanji with Furigana on top.
- **Kanji → Kanji + Furigana**: Adds Furigana on top of bare Kanji words.
- **Context-Aware Segmentation**: Dynamic-programming matcher with verb/adjective conjugation expansion and grammar boundary checks.
- **Customizable Popup**: Toggle on/off, switch modes, adjust Furigana size, enable hover-only Furigana, and add custom word overrides (e.g., `はし` → `橋[はし]`).

## Installation (Chrome)
1. Open `chrome://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked** and select this folder
4. Open or reload [duolingo.com](https://www.duolingo.com)

## Tests
```bash
node --test tests/converter.test.js
```
