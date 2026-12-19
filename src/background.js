'use strict';

async function reinjectDuolingoTabs() {
  try {
    const tabs = await chrome.tabs.query({
      url: ['https://*.duolingo.com/*', 'https://duolingo.com/*']
    });
    for (const tab of tabs) {
      if (!tab.id) continue;
      try {
        await chrome.scripting.insertCSS({
          target: { tabId: tab.id },
          files: ['src/content.css']
        });
        await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          files: ['src/dictionary.js', 'src/converter.js', 'src/content.js']
        });
      } catch (_err) {
        // Ignore tabs that cannot be scripted (e.g. discarded or restricted)
      }
    }
  } catch (_err) {
    // Ignore query errors
  }
}

chrome.runtime.onInstalled.addListener(() => {
  reinjectDuolingoTabs();
});
