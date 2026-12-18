const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));

const css = fs.readFileSync(path.join(root, 'src/content.css'), 'utf8');
const dictJs = fs.readFileSync(path.join(root, 'src/dictionary.js'), 'utf8');
const converterJs = fs.readFileSync(path.join(root, 'src/converter.js'), 'utf8');
const contentJs = fs.readFileSync(path.join(root, 'src/content.js'), 'utf8');

const rawUrl =
  'https://raw.githubusercontent.com/chentso/duolingo-enhancer-chrome-extension/main/duolingo-kanji-furigana.user.js';

const header = `// ==UserScript==
// @name         ${manifest.name}
// @namespace    https://github.com/chentso/duolingo-enhancer-chrome-extension
// @version      ${manifest.version}
// @description  ${manifest.description}
// @author       chentso
// @match        https://*.duolingo.com/*
// @grant        GM_addStyle
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @run-at       document-idle
// @updateURL    ${rawUrl}
// @downloadURL  ${rawUrl}
// ==/UserScript==

`;

const styleInjector = `(function () {
  'use strict';
  const css = ${JSON.stringify(css)};
  if (typeof GM_addStyle === 'function') {
    GM_addStyle(css);
  } else {
    const style = document.createElement('style');
    style.textContent = css;
    (document.head || document.documentElement).appendChild(style);
  }
})();

`;

const output = [header, styleInjector, dictJs, '\n', converterJs, '\n', contentJs].join('');
const outPath = path.join(root, 'duolingo-kanji-furigana.user.js');
fs.writeFileSync(outPath, output, 'utf8');
console.log(`Built ${outPath} (${output.length} bytes)`);
