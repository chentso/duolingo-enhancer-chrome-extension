'use strict';

async function reinjectTab(tabId) {
  if (!tabId) return false;
  try {
    await chrome.scripting.insertCSS({
      target: { tabId },
      files: ['src/content.css']
    });
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['src/dictionary.js', 'src/converter.js', 'src/content.js']
    });
    return true;
  } catch (_err) {
    return false;
  }
}

async function reinjectDuolingoTabs() {
  try {
    const tabs = await chrome.tabs.query({
      url: ['https://*.duolingo.com/*', 'https://duolingo.com/*']
    });
    for (const tab of tabs) {
      if (tab.id) {
        await reinjectTab(tab.id);
      }
    }
  } catch (_err) {
    // Ignore query errors
  }
}

chrome.runtime.onInstalled.addListener(() => {
  reinjectDuolingoTabs();
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg && msg.type === 'REINJECT_TAB' && msg.tabId) {
    reinjectTab(msg.tabId).then((ok) => sendResponse({ ok }));
    return true;
  }
});
