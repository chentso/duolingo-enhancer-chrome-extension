(function () {
  'use strict';

  const DEFAULT_SETTINGS = {
    enabled: true,
    mode: 'kanji_and_furigana', // 'kanji_and_furigana' | 'furigana_only'
    furiganaSize: 58,           // percentage (45 - 85)
    hoverOnly: false,
    customOverrides: {}         // { "はし": "橋[はし]" }
  };

  const SKIP_TAGS = new Set([
    'SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'INPUT',
    'SELECT', 'OPTION', 'SVG', 'CANVAS', 'VIDEO', 'AUDIO',
    'RT', 'RP', 'CODE', 'PRE'
  ]);

  const NON_LEAF_BLOCK_TAGS = new Set([
    'DIV', 'P', 'SECTION', 'ARTICLE', 'HEADER', 'FOOTER', 'NAV', 'MAIN', 'ASIDE',
    'UL', 'OL', 'LI', 'TABLE', 'THEAD', 'TBODY', 'TR', 'TD', 'TH',
    'BUTTON', 'A', 'FORM', 'FIELDSET', 'IMG', 'SVG', 'CANVAS', 'VIDEO', 'AUDIO',
    'INPUT', 'TEXTAREA', 'SELECT', 'IFRAME'
  ]);

  const HAS_KANA_RE = /[\u3040-\u309F\u30A0-\u30FF]/;

  let settings = { ...DEFAULT_SETTINGS };
  let converter = null;
  let observer = null;
  let isMutating = false;

  // Track original Text nodes -> { original, container, wordCount }
  const trackedNodes = new Map();
  // Track inline phrase containers (e.g. split <ruby>/<span>) -> { hiddenElements, hiddenTexts, container, wordCount }
  const trackedContainers = new Map();
  // Track already-dismissed app upsell buttons/modals
  const dismissedPrompts = new WeakSet();

  function dismissAppUpsell(rootNode = document.body) {
    if (!rootNode || rootNode.nodeType !== Node.ELEMENT_NODE) return;

    const candidates = rootNode.matches('[role="dialog"], [aria-modal="true"]')
      ? [rootNode]
      : Array.from(rootNode.querySelectorAll('[role="dialog"], [aria-modal="true"], div, section'));

    for (const el of candidates) {
      if (!el.isConnected || dismissedPrompts.has(el)) continue;
      // Avoid matching huge top-level app wrappers
      if (el === document.body || el === document.documentElement) continue;

      const text = (el.textContent || '').toLowerCase();
      if (!text.includes('continue in browser')) continue;
      if (
        !text.includes('get the full experience') &&
        !text.includes('continue in app') &&
        !text.includes('duolingo app')
      ) {
        continue;
      }

      // Prefer the innermost container that holds both the message and button
      const hasInnerMatch = Array.from(el.children).some((child) => {
        const ct = (child.textContent || '').toLowerCase();
        return ct.includes('continue in browser') && (ct.includes('duolingo app') || ct.includes('continue in app'));
      });
      if (hasInnerMatch) continue;

      dismissedPrompts.add(el);

      const buttons = el.querySelectorAll('button, a, [role="button"]');
      let clicked = false;
      for (const btn of buttons) {
        const bt = (btn.textContent || '').trim().toLowerCase();
        if (bt === 'continue in browser' || bt.includes('continue in browser')) {
          btn.click();
          clicked = true;
          break;
        }
      }

      if (!clicked) {
        el.style.setProperty('display', 'none', 'important');
      }
    }
  }

  function rebuildConverter() {
    converter = globalThis.DuolingoKanjiConverter.createConverter(
      globalThis.DuolingoKanjiDict,
      settings.customOverrides
    );
  }

  function applyVisualSettings() {
    const root = document.documentElement;
    if (!root) return;
    const sizeEm = Math.max(40, Math.min(90, Number(settings.furiganaSize) || 58)) / 100;
    root.style.setProperty('--dl-furigana-size', `${sizeEm}em`);
    root.classList.toggle('dl-kanji-hover-only', Boolean(settings.hoverOnly));
  }

  function shouldSkipElement(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE) return true;
    if (SKIP_TAGS.has(el.tagName)) return true;
    if (el.classList.contains('dl-kanji-injected')) return true;
    if (el.classList.contains('dl-kanji-hidden-orig')) return true;
    if (el.isContentEditable) return true;
    if (el.closest('.dl-kanji-injected, .dl-kanji-hidden-orig, [contenteditable="true"], [contenteditable=""]')) {
      return true;
    }
    return false;
  }

  const PURE_KANA_RE = /^[\u3040-\u309F\u30A0-\u30FFー]+$/;

  /**
   * Returns true if `el` already has Duolingo's non-<ruby> furigana rendered
   * visually above it (a smaller, pure-kana sibling element positioned above `el`).
   */
  function hasVisualFuriganaAbove(el) {
    if (!el || typeof window === 'undefined' || !window.getComputedStyle) return false;
    let cur = el;
    for (let depth = 0; depth < 3 && cur && cur.parentElement; depth++) {
      const parent = cur.parentElement;
      if (parent.children.length >= 2) {
        const curRect = cur.getBoundingClientRect();
        const curSize = parseFloat(window.getComputedStyle(cur).fontSize) || 0;
        if (curSize > 0 && curRect.height > 0 && curRect.width > 0) {
          for (const sib of parent.children) {
            if (sib === cur) continue;
            if (sib.classList.contains('dl-kanji-injected') || sib.classList.contains('dl-kanji-hidden-orig')) {
              continue;
            }
            const sibText = (sib.textContent || '').trim();
            if (!sibText || !PURE_KANA_RE.test(sibText)) continue;
            const sibSize = parseFloat(window.getComputedStyle(sib).fontSize) || 0;
            if (sibSize <= 0 || sibSize >= curSize * 0.85) continue;
            const sibRect = sib.getBoundingClientRect();
            if (sibRect.height <= 0 || sibRect.width <= 0) continue;
            const horizOverlap =
              sibRect.right > curRect.left - 8 && sibRect.left < curRect.right + 8;
            const isAbove = sibRect.top < curRect.top + curRect.height * 0.45;
            if (horizOverlap && isAbove) {
              return true;
            }
          }
        }
      }
      cur = parent;
    }
    return false;
  }

  /**
   * Returns true if `el` already contains Duolingo's own Japanese furigana (<rt> with kana).
   */
  function hasExistingJapaneseFurigana(el) {
    const rts = el.querySelectorAll('rt');
    for (const rt of rts) {
      if (HAS_KANA_RE.test(rt.textContent || '')) {
        return true;
      }
    }
    return false;
  }

  /**
   * Extracts visible base text from an element, ignoring <rt> and <rp>.
   */
  function getBaseText(el) {
    let text = '';
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const p = node.parentElement;
        if (!p) return NodeFilter.FILTER_REJECT;
        if (p.closest('rt, rp, .dl-kanji-injected, .dl-kanji-hidden-orig')) {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    let current;
    while ((current = walker.nextNode())) {
      text += current.nodeValue;
    }
    return text;
  }

  /**
   * Checks if an element is an inline phrase container (e.g. <span dir="ltr">
   * containing split <ruby> or <span> characters) that should be processed as one unit.
   */
  const PHRASE_CONTAINER_TAGS = new Set([
    'SPAN', 'RUBY', 'P', 'LABEL', 'BUTTON', 'DIV', 'B', 'STRONG', 'EM', 'I',
    'H1', 'H2', 'H3', 'H4', 'H5', 'H6'
  ]);

  function isInlinePhraseContainer(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE) return false;
    if (!PHRASE_CONTAINER_TAGS.has(el.tagName)) return false;
    if (shouldSkipElement(el)) return false;
    if (trackedContainers.has(el)) return false;

    // Must have element children (otherwise text node walker handles it directly)
    if (el.children.length === 0) return false;

    // Must not contain interactive/media descendants or separate text-bearing block badges
    for (const desc of el.querySelectorAll('*')) {
      if (desc.classList.contains('dl-kanji-injected')) return false;
      const tag = desc.tagName;
      if (
        tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' ||
        tag === 'IMG' || tag === 'SVG' || tag === 'CANVAS' ||
        tag === 'VIDEO' || tag === 'AUDIO' || tag === 'IFRAME' ||
        tag === 'BUTTON' || tag === 'A'
      ) {
        return false;
      }
      if (NON_LEAF_BLOCK_TAGS.has(tag) && (desc.textContent || '').trim().length > 0) {
        return false;
      }
    }

    if (el.tagName === 'RUBY' && hasExistingJapaneseFurigana(el)) return false;
    if (hasVisualFuriganaAbove(el)) return false;
    if (el.tagName !== 'RUBY' && hasExistingJapaneseFurigana(el)) {
      // Only skip if there is no bare kanji/kana outside existing <ruby> tags
      let bareText = '';
      for (const child of el.childNodes) {
        if (child.nodeType === Node.TEXT_NODE) {
          bareText += child.nodeValue;
        } else if (child.nodeType === Node.ELEMENT_NODE && child.tagName !== 'RUBY') {
          bareText += getBaseText(child);
        }
      }
      if (!globalThis.DuolingoKanjiConverter.HAS_JAPANESE_RE.test(bareText)) {
        return false;
      }
    }

    const baseText = getBaseText(el);
    if (!baseText || !baseText.trim()) return false;
    return globalThis.DuolingoKanjiConverter.HAS_JAPANESE_RE.test(baseText);
  }

  function buildInjectedSpan(segments) {
    const span = document.createElement('span');
    span.className = 'dl-kanji-injected';
    span.setAttribute('data-dl-kanji', '1');

    for (const seg of segments) {
      if (Array.isArray(seg)) {
        const ruby = document.createElement('ruby');
        ruby.className = 'dl-kanji-ruby';
        ruby.appendChild(document.createTextNode(seg[0]));

        const rt = document.createElement('rt');
        rt.textContent = seg[1];
        ruby.appendChild(rt);

        span.appendChild(ruby);
      } else {
        span.appendChild(document.createTextNode(seg));
      }
    }

    return span;
  }

  function processPhraseContainer(el) {
    if (!settings.enabled || !converter) return false;
    if (!isInlinePhraseContainer(el)) return false;

    const baseText = getBaseText(el);
    const result = converter.convertText(baseText, settings.mode);
    if (!result.changed) return false;

    const container = buildInjectedSpan(result.segments);
    const hiddenElements = [];
    const hiddenTexts = [];

    isMutating = true;
    try {
      for (const child of Array.from(el.childNodes)) {
        if (child.nodeType === Node.ELEMENT_NODE) {
          child.classList.add('dl-kanji-hidden-orig');
          hiddenElements.push(child);
        } else if (child.nodeType === Node.TEXT_NODE && child.nodeValue !== '') {
          hiddenTexts.push({ node: child, original: child.nodeValue });
          child.nodeValue = '';
        }
      }
      el.appendChild(container);
      trackedContainers.set(el, {
        hiddenElements,
        hiddenTexts,
        container,
        wordCount: result.wordCount
      });
    } finally {
      isMutating = false;
    }
    return true;
  }

  function processTextNode(textNode) {
    if (!settings.enabled || !converter) return;
    if (!textNode || textNode.nodeType !== Node.TEXT_NODE) return;
    if (trackedNodes.has(textNode)) return;

    const parent = textNode.parentElement;
    if (!parent || shouldSkipElement(parent)) return;
    if (parent.closest('rt, rp')) return;

    // If inside a <ruby> that already has Japanese furigana, skip
    const rubyAncestor = parent.closest('ruby');
    if (rubyAncestor && hasExistingJapaneseFurigana(rubyAncestor)) return;
    if (hasVisualFuriganaAbove(parent)) return;

    const text = textNode.nodeValue;
    if (!text || !text.trim()) return;
    if (!globalThis.DuolingoKanjiConverter.HAS_JAPANESE_RE.test(text)) return;

    const result = converter.convertText(text, settings.mode);
    if (!result.changed) return;

    const container = buildInjectedSpan(result.segments);

    isMutating = true;
    try {
      trackedNodes.set(textNode, {
        original: text,
        container,
        wordCount: result.wordCount
      });
      textNode.nodeValue = '';
      parent.insertBefore(container, textNode.nextSibling);
    } finally {
      isMutating = false;
    }
  }

  function scanSubtree(rootNode) {
    if (!settings.enabled || !rootNode) return;

    if (rootNode.nodeType === Node.TEXT_NODE) {
      processTextNode(rootNode);
      return;
    }

    if (rootNode.nodeType !== Node.ELEMENT_NODE) return;
    if (shouldSkipElement(rootNode)) return;

    // 1. Check inline phrase containers bottom-up (innermost first)
    const candidates = [rootNode, ...rootNode.querySelectorAll('*')].reverse();
    for (const el of candidates) {
      if (!el.isConnected || shouldSkipElement(el)) continue;
      if (el.querySelector('.dl-kanji-injected')) continue;
      processPhraseContainer(el);
    }

    // 2. Process remaining standalone text nodes
    const walker = document.createTreeWalker(
      rootNode,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode(node) {
          const p = node.parentElement;
          if (!p || shouldSkipElement(p)) return NodeFilter.FILTER_REJECT;
          if (p.closest('rt, rp')) return NodeFilter.FILTER_REJECT;
          let anc = p;
          while (anc) {
            if (trackedContainers.has(anc)) return NodeFilter.FILTER_REJECT;
            anc = anc.parentElement;
          }
          return NodeFilter.FILTER_ACCEPT;
        }
      }
    );

    const nodes = [];
    let current;
    while ((current = walker.nextNode())) {
      nodes.push(current);
    }

    for (const node of nodes) {
      processTextNode(node);
    }
  }

  function restoreNode(textNode) {
    const entry = trackedNodes.get(textNode);
    if (!entry) return;

    isMutating = true;
    try {
      if (textNode.parentNode && textNode.nodeValue === '') {
        textNode.nodeValue = entry.original;
      }
      if (entry.container && entry.container.parentNode) {
        entry.container.parentNode.removeChild(entry.container);
      }
      trackedNodes.delete(textNode);
    } finally {
      isMutating = false;
    }
  }

  function restoreContainer(el) {
    const entry = trackedContainers.get(el);
    if (!entry) return;

    isMutating = true;
    try {
      for (const childEl of entry.hiddenElements) {
        if (childEl && childEl.classList) {
          childEl.classList.remove('dl-kanji-hidden-orig');
        }
      }
      for (const item of entry.hiddenTexts) {
        if (item.node && item.node.parentNode && item.node.nodeValue === '') {
          item.node.nodeValue = item.original;
        }
      }
      if (entry.container && entry.container.parentNode) {
        entry.container.parentNode.removeChild(entry.container);
      }
      trackedContainers.delete(el);
    } finally {
      isMutating = false;
    }
  }

  function restoreAll() {
    for (const textNode of Array.from(trackedNodes.keys())) {
      restoreNode(textNode);
    }
    for (const el of Array.from(trackedContainers.keys())) {
      restoreContainer(el);
    }
    isMutating = true;
    try {
      document.querySelectorAll('.dl-kanji-injected').forEach((el) => el.remove());
      document.querySelectorAll('.dl-kanji-hidden-orig').forEach((el) => {
        el.classList.remove('dl-kanji-hidden-orig');
      });
    } finally {
      isMutating = false;
    }
  }

  function cleanupDisconnected() {
    for (const [textNode, entry] of trackedNodes.entries()) {
      if (!textNode.isConnected) {
        if (entry.container && entry.container.parentNode) {
          isMutating = true;
          try {
            entry.container.parentNode.removeChild(entry.container);
          } finally {
            isMutating = false;
          }
        }
        trackedNodes.delete(textNode);
      }
    }
    for (const [el] of trackedContainers.entries()) {
      if (!el.isConnected) {
        trackedContainers.delete(el);
      }
    }
  }

  function handleMutations(mutations) {
    if (isMutating || !settings.enabled) return;

    for (const mutation of mutations) {
      if (mutation.type === 'characterData') {
        const target = mutation.target;
        if (trackedNodes.has(target)) {
          if (target.nodeValue !== '') {
            const entry = trackedNodes.get(target);
            isMutating = true;
            try {
              if (entry.container && entry.container.parentNode) {
                entry.container.parentNode.removeChild(entry.container);
              }
              trackedNodes.delete(target);
            } finally {
              isMutating = false;
            }
            processTextNode(target);
          }
        } else {
          processTextNode(target);
        }
      } else if (mutation.type === 'childList') {
        if (mutation.removedNodes.length > 0) {
          cleanupDisconnected();
        }
        for (const added of mutation.addedNodes) {
          if (
            added.nodeType === Node.ELEMENT_NODE &&
            added.classList &&
            added.classList.contains('dl-kanji-injected')
          ) {
            continue;
          }
          if (added.nodeType === Node.ELEMENT_NODE) {
            dismissAppUpsell(added);
          }
          scanSubtree(added);
        }
      }
    }
  }

  function startObserver() {
    if (observer) return;
    observer = new MutationObserver(handleMutations);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true
    });
  }

  function getStats() {
    let wordsEnhanced = 0;
    for (const [textNode, entry] of trackedNodes.entries()) {
      if (textNode.isConnected) {
        wordsEnhanced += entry.wordCount;
      }
    }
    for (const [el, entry] of trackedContainers.entries()) {
      if (el.isConnected) {
        wordsEnhanced += entry.wordCount;
      }
    }
    return { wordsEnhanced };
  }

  function loadAndApplySettings(newSettings) {
    settings = { ...DEFAULT_SETTINGS, ...newSettings };
    applyVisualSettings();
    restoreAll();
    dismissAppUpsell(document.body);
    if (settings.enabled) {
      rebuildConverter();
      scanSubtree(document.body);
    }
  }

  function hasChromeStorage() {
    return typeof chrome !== 'undefined' && chrome.storage && chrome.storage.sync;
  }

  function loadUserscriptSettings() {
    try {
      if (typeof GM_getValue === 'function') {
        const raw = GM_getValue('dl_kanji_settings', null);
        if (raw) {
          return { ...DEFAULT_SETTINGS, ...(typeof raw === 'string' ? JSON.parse(raw) : raw) };
        }
      } else if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem('dl_kanji_settings');
        if (raw) return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
      }
    } catch (_e) {
      // ignore storage parse errors
    }
    return { ...DEFAULT_SETTINGS };
  }

  function saveUserscriptSettings(next) {
    try {
      const json = JSON.stringify(next);
      if (typeof GM_setValue === 'function') {
        GM_setValue('dl_kanji_settings', json);
      } else if (typeof localStorage !== 'undefined') {
        localStorage.setItem('dl_kanji_settings', json);
      }
    } catch (_e) {
      // ignore storage write errors
    }
  }

  function registerUserscriptMenu() {
    if (typeof GM_registerMenuCommand !== 'function') return;

    GM_registerMenuCommand('Toggle Kanji & Furigana (On/Off)', () => {
      const next = { ...settings, enabled: !settings.enabled };
      saveUserscriptSettings(next);
      loadAndApplySettings(next);
    });

    GM_registerMenuCommand('Toggle Hover-Only Furigana', () => {
      const next = { ...settings, hoverOnly: !settings.hoverOnly };
      saveUserscriptSettings(next);
      loadAndApplySettings(next);
    });

    GM_registerMenuCommand('Switch Mode (Hiragana→Kanji / Kanji-only)', () => {
      const nextMode = settings.mode === 'kanji_and_furigana' ? 'furigana_only' : 'kanji_and_furigana';
      const next = { ...settings, mode: nextMode };
      saveUserscriptSettings(next);
      loadAndApplySettings(next);
    });
  }

  function cleanupInstance() {
    if (observer) {
      observer.disconnect();
      observer = null;
    }
    restoreAll();
  }

  function init() {
    if (typeof window !== 'undefined' && typeof window.__dlKanjiCleanup === 'function') {
      try {
        window.__dlKanjiCleanup();
      } catch (_e) {
        // ignore cleanup errors from invalidated previous instance
      }
    }
    if (typeof window !== 'undefined') {
      window.__dlKanjiCleanup = cleanupInstance;
    }

    if (hasChromeStorage()) {
      const storageChangeListener = (_changes, area) => {
        if (area !== 'sync') return;
        try {
          chrome.storage.sync.get(DEFAULT_SETTINGS, (stored) => {
            loadAndApplySettings(stored);
          });
        } catch (_e) {
          cleanupInstance();
        }
      };

      chrome.storage.sync.get(DEFAULT_SETTINGS, (stored) => {
        loadAndApplySettings(stored);
        startObserver();
      });

      chrome.storage.onChanged.addListener(storageChangeListener);

      if (chrome.runtime && chrome.runtime.onMessage) {
        chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
          if (msg && msg.type === 'GET_STATS') {
            sendResponse(getStats());
          } else if (msg && msg.type === 'RESCAN') {
            loadAndApplySettings(settings);
            sendResponse(getStats());
          }
        });
      }
    } else {
      loadAndApplySettings(loadUserscriptSettings());
      startObserver();
      registerUserscriptMenu();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
