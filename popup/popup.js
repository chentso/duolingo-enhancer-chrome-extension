(function () {
  'use strict';

  const DEFAULT_SETTINGS = {
    enabled: true,
    mode: 'kanji_and_furigana',
    furiganaSize: 58,
    hoverOnly: false,
    customOverrides: {}
  };

  const enabledToggle = document.getElementById('enabledToggle');
  const modeSelect = document.getElementById('modeSelect');
  const sizeRange = document.getElementById('sizeRange');
  const sizeValue = document.getElementById('sizeValue');
  const hoverOnlyToggle = document.getElementById('hoverOnlyToggle');
  const previewSample = document.getElementById('previewSample');
  const overrideForm = document.getElementById('overrideForm');
  const overrideKey = document.getElementById('overrideKey');
  const overrideVal = document.getElementById('overrideVal');
  const overrideList = document.getElementById('overrideList');
  const statsText = document.getElementById('statsText');
  const rescanBtn = document.getElementById('rescanBtn');

  let currentSettings = { ...DEFAULT_SETTINGS };

  function updatePreview() {
    const size = Number(currentSettings.furiganaSize) || 58;
    sizeValue.textContent = `${size}%`;
    previewSample.style.setProperty('--preview-rt-size', `${size / 100}em`);
    previewSample.classList.toggle('hover-only', Boolean(currentSettings.hoverOnly));
    previewSample.style.opacity = currentSettings.enabled ? '1' : '0.45';
  }

  function renderOverrides() {
    overrideList.innerHTML = '';
    const entries = Object.entries(currentSettings.customOverrides || {});
    for (const [key, val] of entries) {
      const li = document.createElement('li');
      li.className = 'override-item';

      const text = document.createElement('span');
      text.textContent = `${key} → ${val}`;

      const delBtn = document.createElement('button');
      delBtn.className = 'btn-del';
      delBtn.type = 'button';
      delBtn.textContent = '×';
      delBtn.title = 'Remove override';
      delBtn.addEventListener('click', () => {
        const next = { ...(currentSettings.customOverrides || {}) };
        delete next[key];
        saveSettings({ customOverrides: next });
      });

      li.appendChild(text);
      li.appendChild(delBtn);
      overrideList.appendChild(li);
    }
  }

  function saveSettings(patch) {
    currentSettings = { ...currentSettings, ...patch };
    chrome.storage.sync.set(patch, () => {
      updatePreview();
      renderOverrides();
      setTimeout(refreshStats, 120);
    });
  }

  function refreshStats(allowReinject = true) {
    if (!chrome.tabs || !chrome.tabs.query) return;
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs && tabs[0];
      if (!tab || !tab.id || !tab.url || !tab.url.includes('duolingo.com')) {
        statsText.textContent = 'Open duolingo.com to see enhanced words';
        return;
      }
      chrome.tabs.sendMessage(tab.id, { type: 'GET_STATS' }, (res) => {
        if (chrome.runtime.lastError || !res) {
          if (allowReinject) {
            chrome.runtime.sendMessage({ type: 'REINJECT_TAB', tabId: tab.id }, (bgRes) => {
              if (bgRes && bgRes.ok) {
                setTimeout(() => refreshStats(false), 180);
              } else {
                statsText.textContent = 'Reload Duolingo tab if just installed';
              }
            });
          } else {
            statsText.textContent = 'Reload Duolingo tab if just installed';
          }
          return;
        }
        statsText.textContent = `${res.wordsEnhanced} kanji/furigana words active`;
      });
    });
  }

  if (rescanBtn) {
    rescanBtn.addEventListener('click', () => {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        const tab = tabs && tabs[0];
        if (!tab || !tab.id || !tab.url || !tab.url.includes('duolingo.com')) return;
        chrome.tabs.sendMessage(tab.id, { type: 'RESCAN' }, (res) => {
          if (chrome.runtime.lastError || !res) {
            refreshStats(true);
            return;
          }
          statsText.textContent = `${res.wordsEnhanced} kanji/furigana words active`;
        });
      });
    });
  }

  chrome.storage.sync.get(DEFAULT_SETTINGS, (stored) => {
    currentSettings = { ...DEFAULT_SETTINGS, ...stored };
    enabledToggle.checked = Boolean(currentSettings.enabled);
    modeSelect.value = currentSettings.mode || 'kanji_and_furigana';
    sizeRange.value = String(currentSettings.furiganaSize || 58);
    hoverOnlyToggle.checked = Boolean(currentSettings.hoverOnly);
    updatePreview();
    renderOverrides();
    refreshStats();
  });

  enabledToggle.addEventListener('change', () => {
    saveSettings({ enabled: enabledToggle.checked });
  });

  modeSelect.addEventListener('change', () => {
    saveSettings({ mode: modeSelect.value });
  });

  sizeRange.addEventListener('input', () => {
    const val = Number(sizeRange.value);
    currentSettings.furiganaSize = val;
    updatePreview();
  });

  sizeRange.addEventListener('change', () => {
    saveSettings({ furiganaSize: Number(sizeRange.value) });
  });

  hoverOnlyToggle.addEventListener('change', () => {
    saveSettings({ hoverOnly: hoverOnlyToggle.checked });
  });

  overrideForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const key = overrideKey.value.trim();
    const val = overrideVal.value.trim();
    if (!key || !val) return;
    const next = { ...(currentSettings.customOverrides || {}), [key]: val };
    overrideKey.value = '';
    overrideVal.value = '';
    saveSettings({ customOverrides: next });
  });
})();
