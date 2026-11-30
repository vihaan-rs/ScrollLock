const BLOCKED_SITES = ["tiktok.com", "instagram.com", "youtube.com"];
const FOCUS_TIMER_ALARM = "focusTimerEnd";

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name !== FOCUS_TIMER_ALARM) return;

  chrome.storage.local.set({ isBlocking: false, timerEnd: null, remainingSeconds: 0 });
});

function isBlockedUrl(url) {
  try {
    const hostname = new URL(url).hostname.toLowerCase();
    return BLOCKED_SITES.some((site) =>
      hostname === site || hostname.endsWith(`.${site}`)
    );
  } catch {
    return false;
  }
}

function blockTab(tab) {
  if (!tab || !tab.url || !isBlockedUrl(tab.url)) return;

  chrome.storage.local.get({ isBlocking: false }, ({ isBlocking }) => {
    if (!isBlocking) return;

    chrome.tabs.update(tab.id, {
      url: chrome.runtime.getURL("blocked.html")
    });
  });
}

function blockExistingTabs() {
  chrome.storage.local.get({ isBlocking: false }, ({ isBlocking }) => {
    if (!isBlocking) return;

    chrome.tabs.query({}, (tabs) => {
      tabs.forEach(blockTab);
    });
  });
}

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === "local" && changes.isBlocking?.newValue === true) {
    blockExistingTabs();
  }
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.url) {
    blockTab({ id: tabId, url: changeInfo.url });
  } else if (changeInfo.status === "complete") {
    blockTab({ id: tabId, url: tab.url });
  }
});

chrome.tabs.onActivated.addListener(({ tabId }) => {
  chrome.tabs.get(tabId, blockTab);
});

chrome.runtime.onStartup.addListener(blockExistingTabs);

blockExistingTabs();