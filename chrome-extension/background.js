// Knowly AI Background Service Worker (Manifest V3)
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "knowly-ask-selection",
    title: "Tanyakan ke Knowly AI: \"%s\"",
    contexts: ["selection"]
  });

  chrome.contextMenus.create({
    id: "knowly-import-page",
    title: "Impor Halaman ini ke Knowly AI",
    contexts: ["page"]
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "knowly-ask-selection" && info.selectionText) {
    const url = `https://www.knowly-ai.my.id?prompt=${encodeURIComponent(info.selectionText)}`;
    chrome.tabs.create({ url });
  } else if (info.menuItemId === "knowly-import-page" && tab?.url) {
    const url = `https://www.knowly-ai.my.id?import_url=${encodeURIComponent(tab.url)}`;
    chrome.tabs.create({ url });
  }
});
