// yzy-1HK Chrome Tab Bridge (MV3 Service Worker)
// Communicates strictly over localhost (127.0.0.1:41973) with yzy-1HK AHK v2 script.

const BASE = 'http://127.0.0.1:41973';
let polling = false;
let connected = false;

function setBadge(ok) {
  connected = ok;
  try {
    chrome.action.setBadgeText({ text: ok ? 'ON' : '' });
    chrome.action.setBadgeBackgroundColor({ color: ok ? '#16a34a' : '#64748b' });
    chrome.action.setTitle({
      title: ok
        ? 'yzy-1HK Chrome Tab Bridge — 연결됨 (127.0.0.1:41973)'
        : 'yzy-1HK Chrome Tab Bridge — 1HK AHK 대기 중'
    });
  } catch {}
}

async function postEvent(payload) {
  try {
    const res = await fetch(`${BASE}/event`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (res.ok && !connected) setBadge(true);
    return res.ok;
  } catch {
    if (connected) setBadge(false);
    return false;
  }
}

async function sendActiveTab(eventType = 'activated') {
  try {
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    if (!tab || !tab.id) return;
    await postEvent({
      type: eventType,
      tabId: tab.id,
      windowId: tab.windowId || 0,
      idx: (tab.index || 0) + 1,
      title: tab.title || '',
      url: tab.url || ''
    });
  } catch {}
}

async function sendAllTabIds() {
  try {
    const tabs = await chrome.tabs.query({});
    const ids = tabs.filter(t => t.id).map(t => t.id).join(',');
    await postEvent({ type: 'tabids', ids });
  } catch {}
}

async function handleCommand(cmdObj) {
  if (!cmdObj || !cmdObj.cmd) return;
  if (cmdObj.cmd === 'activate' && cmdObj.tabId) {
    const tabId = Number(cmdObj.tabId);
    try {
      const tab = await chrome.tabs.get(tabId);
      if (!tab) return;
      if (tab.windowId) {
        try {
          await chrome.windows.update(tab.windowId, { focused: true });
        } catch {}
      }
      await chrome.tabs.update(tabId, { active: true });
      await postEvent({
        type: 'activated',
        tabId: tab.id,
        windowId: tab.windowId || 0,
        idx: (tab.index || 0) + 1,
        title: tab.title || '',
        url: tab.url || ''
      });
    } catch {
      await postEvent({ type: 'removed', tabId });
    }
  } else if (cmdObj.cmd === 'moveTab' && cmdObj.targetWindowId) {
    const targetWindowId = Number(cmdObj.targetWindowId);
    let tabId = Number(cmdObj.tabId || 0);
    try {
      let tab = null;
      if (tabId > 0) {
        tab = await chrome.tabs.get(tabId);
      } else {
        const [activeTab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
        tab = activeTab || null;
        tabId = tab?.id || 0;
      }
      if (!tab || !tabId) {
        await postEvent({ type: 'move_error', tabId: 0, windowId: targetWindowId, title: 'no_active_tab' });
        return;
      }
      if (tab.windowId === targetWindowId) {
        await postEvent({
          type: 'move_same',
          tabId: tab.id,
          windowId: tab.windowId,
          idx: (tab.index || 0) + 1,
          title: tab.title || '',
          url: tab.url || ''
        });
        return;
      }
      await chrome.tabs.move(tabId, { windowId: targetWindowId, index: -1 });
      await chrome.tabs.update(tabId, { active: true });
      try {
        await chrome.windows.update(targetWindowId, { focused: true });
      } catch {}
      const moved = await chrome.tabs.get(tabId);
      await postEvent({
        type: 'moved',
        tabId: moved.id,
        windowId: moved.windowId || targetWindowId,
        idx: (moved.index || 0) + 1,
        title: moved.title || '',
        url: moved.url || ''
      });
    } catch (err) {
      await postEvent({
        type: 'move_error',
        tabId,
        windowId: targetWindowId,
        title: String(err?.message || 'move_failed')
      });
    }
  } else if (cmdObj.cmd === 'sync') {
    await sendAllTabIds();
    await sendActiveTab('sync');
  }
}

async function pollLoop() {
  if (polling) return;
  polling = true;
  while (polling) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 25000);
      const res = await fetch(`${BASE}/poll`, { signal: ctrl.signal });
      clearTimeout(timer);
      if (!res.ok) throw new Error('status ' + res.status);
      if (!connected) {
        setBadge(true);
        sendAllTabIds();
        sendActiveTab('sync');
      }
      const txt = await res.text();
      if (txt && txt.trim()) {
        try {
          const obj = JSON.parse(txt);
          if (obj.cmd && obj.cmd !== 'noop') {
            await handleCommand(obj);
          }
        } catch {}
      }
    } catch {
      if (connected) setBadge(false);
      await new Promise(r => setTimeout(r, 1500));
    }
  }
}

chrome.tabs.onActivated.addListener(async info => {
  pollLoop();
  try {
    const tab = await chrome.tabs.get(info.tabId);
    if (!tab) return;
    await postEvent({
      type: 'activated',
      tabId: tab.id,
      windowId: tab.windowId || 0,
      idx: (tab.index || 0) + 1,
      title: tab.title || '',
      url: tab.url || ''
    });
  } catch {}
});

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (!changeInfo.title && !changeInfo.url) return;
  await postEvent({
    type: 'updated',
    tabId,
    windowId: tab?.windowId || 0,
    idx: (tab?.index || 0) + 1,
    title: tab?.title || changeInfo.title || '',
    url: tab?.url || changeInfo.url || '',
    active: tab?.active ? 1 : 0
  });
});

chrome.tabs.onRemoved.addListener(async tabId => {
  await postEvent({ type: 'removed', tabId });
});

chrome.tabs.onAttached.addListener(async (tabId, attachInfo) => {
  try {
    const tab = await chrome.tabs.get(tabId);
    await postEvent({
      type: 'updated',
      tabId,
      windowId: attachInfo.newWindowId || tab?.windowId || 0,
      idx: (attachInfo.newPosition || 0) + 1,
      title: tab?.title || '',
      url: tab?.url || '',
      active: tab?.active ? 1 : 0
    });
  } catch {}
});

chrome.windows.onFocusChanged.addListener(async winId => {
  if (winId === chrome.windows.WINDOW_ID_NONE) return;
  pollLoop();
  await sendActiveTab('activated');
});

chrome.alarms.create('yzy1hk_keepalive', { periodInMinutes: 0.5 });
chrome.alarms.onAlarm.addListener(() => {
  pollLoop();
});

chrome.action.onClicked.addListener(async () => {
  pollLoop();
  await sendAllTabIds();
  await sendActiveTab('sync');
});

chrome.runtime.onInstalled.addListener(() => {
  pollLoop();
  sendAllTabIds();
  sendActiveTab('sync');
});

chrome.runtime.onStartup.addListener(() => {
  pollLoop();
});

pollLoop();
