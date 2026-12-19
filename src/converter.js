(function (root) {
  'use strict';

  const JAPANESE_RUN_RE = /[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FAF々]+/g;
  const HAS_JAPANESE_RE = /[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FAF々]/;
  const MAX_WORD_LEN = 16;

  // Common grammar endings and demonstratives that should stay in hiragana
  // rather than being partially matched by unrelated kanji nouns (e.g. しま in します -> 島).
  const GRAMMAR_KEEP_KANA = new Set([
    'します', 'しました', 'しません', 'しませんでした', 'しましょう',
    'しています', 'している', 'していた', 'していました', 'してください',
    'でした', 'でしょう', 'ではありません', 'じゃない', 'じゃありません',
    'ません', 'ました', 'ませんでした', 'ましょう',
    'ありません', 'ありました', 'あります', 'ありますか',
    'います', 'いました', 'いません', 'いましたか',
    'ください', 'ございます',
    'これ', 'それ', 'あれ', 'どれ',
    'この', 'その', 'あの', 'どの',
    'ここ', 'そこ', 'あそこ', 'どこ',
    'こちら', 'そちら', 'あちら', 'どちら',
    'から', 'まで', 'より', 'ほど', 'だけ', 'しか', 'ばかり',
    'けれど', 'けれども', 'しかし', 'そして', 'それから', 'それでは', 'では',
    'たなかさん', 'やまださん', 'すずきさん', 'さとうさん',
    'けんさん', 'けんじさん', 'なおみさん', 'たろうさん', 'はなこさん'
  ]);

  const PARTICLE_NEXT = new Set([
    'は', 'が', 'を', 'に', 'へ', 'で', 'と', 'も', 'の', 'か', 'よ', 'ね', 'や'
  ]);

  /**
   * Creates a converter instance from built dictionaries.
   */
  function createConverter(dictModule, customOverrides = {}) {
    const { hiraganaMap, kanjiMap, plainVerbForms = new Set() } =
      dictModule.buildDictionaries(customOverrides);
    const explicitSingleCharKeys = new Set(
      Object.keys(customOverrides || {}).filter((k) => k.trim().length === 1)
    );

    /**
     * Segments a contiguous Japanese run using dynamic programming to maximize
     * matched dictionary characters (preferring longer words and natural boundaries).
     *
     * @param {string} run
     * @param {'kanji_and_furigana' | 'furigana_only'} mode
     * @returns {Array<string | [string, string]>}
     */
    function segmentJapaneseRun(run, mode) {
      const n = run.length;
      const dpScore = new Int32Array(n + 1);
      const dpChoice = new Array(n); // { len, segments } or null

      for (let i = n - 1; i >= 0; i--) {
        // Option 1: leave character at i as-is
        let bestScore = dpScore[i + 1];
        let bestChoice = null;

        const maxLen = Math.min(MAX_WORD_LEN, n - i);
        for (let len = maxLen; len >= 1; len--) {
          const sub = run.slice(i, i + len);
          let segments = kanjiMap.get(sub);
          let fromHiragana = false;

          if (!segments && mode === 'kanji_and_furigana') {
            if (GRAMMAR_KEEP_KANA.has(sub) && !customOverrides[sub]) {
              segments = [sub];
            } else if (len >= 2 || explicitSingleCharKeys.has(sub)) {
              segments = hiraganaMap.get(sub);
              if (segments) fromHiragana = true;
            }
          }

          if (segments) {
            let score = len * 100 - 15 + dpScore[i + len];

            const nextIdx = i + len;
            const nextChar = nextIdx < n ? run[nextIdx] : '';
            const nextTwo = nextIdx + 2 <= n ? run.slice(nextIdx, nextIdx + 2) : '';

            // Boundary bonus: end of run, particle, or です
            if (nextIdx === n || PARTICLE_NEXT.has(nextChar) || nextTwo === 'です') {
              score += 20;
            }

            // Context check: plain-form verbs (e.g. かった = 買った) do not precede です/でした
            if (fromHiragana && plainVerbForms.has(sub) && (nextTwo === 'です' || nextTwo === 'でし')) {
              score -= 400;
            }

            if (score > bestScore) {
              bestScore = score;
              bestChoice = { len, segments };
            }
          }
        }

        dpScore[i] = bestScore;
        dpChoice[i] = bestChoice;
      }

      const output = [];
      let idx = 0;
      while (idx < n) {
        const choice = dpChoice[idx];
        if (choice) {
          for (const seg of choice.segments) {
            output.push(seg);
          }
          idx += choice.len;
        } else {
          // Merge consecutive plain strings
          const ch = run[idx];
          if (output.length > 0 && typeof output[output.length - 1] === 'string') {
            output[output.length - 1] += ch;
          } else {
            output.push(ch);
          }
          idx += 1;
        }
      }

      return output;
    }

    /**
     * Converts a plain text string into an array of segments:
     * - string: plain text
     * - [kanji, furigana]: ruby annotation
     *
     * @param {string} text
     * @param {'kanji_and_furigana' | 'furigana_only'} mode
     * @returns {{ changed: boolean, segments: Array<string | [string, string]>, wordCount: number }}
     */
    function convertText(text, mode = 'kanji_and_furigana') {
      if (!text || !HAS_JAPANESE_RE.test(text)) {
        return { changed: false, segments: [text], wordCount: 0 };
      }

      const segments = [];
      let lastIndex = 0;
      let wordCount = 0;
      let changed = false;

      JAPANESE_RUN_RE.lastIndex = 0;
      let match;
      while ((match = JAPANESE_RUN_RE.exec(text)) !== null) {
        if (match.index > lastIndex) {
          segments.push(text.slice(lastIndex, match.index));
        }

        const run = match[0];
        const runSegments = segmentJapaneseRun(run, mode);
        for (const seg of runSegments) {
          if (Array.isArray(seg)) {
            changed = true;
            wordCount += 1;
          }
          segments.push(seg);
        }

        lastIndex = JAPANESE_RUN_RE.lastIndex;
      }

      if (lastIndex < text.length) {
        segments.push(text.slice(lastIndex));
      }

      return { changed, segments, wordCount };
    }

    /**
     * Converts text to an HTML string with <ruby> tags (useful for testing/debugging).
     */
    function convertToHTML(text, mode = 'kanji_and_furigana') {
      const { segments } = convertText(text, mode);
      return segments
        .map((seg) => {
          if (Array.isArray(seg)) {
            return `<ruby>${escapeHtml(seg[0])}<rt>${escapeHtml(seg[1])}</rt></ruby>`;
          }
          return escapeHtml(seg);
        })
        .join('');
    }

    return {
      convertText,
      convertToHTML,
      hiraganaMap,
      kanjiMap
    };
  }

  function escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  const exported = {
    createConverter,
    HAS_JAPANESE_RE
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  } else {
    root.DuolingoKanjiConverter = exported;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
