/* URL 工具箱 — 后台（MV3 service worker） */

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------------- 复制到剪贴板（后台场景，如快捷键） ---------------- */
async function ensureOffscreen() {
  if (!chrome.offscreen) return false;
  const ctxs = await chrome.runtime.getContexts({
    contextTypes: ['OFFSCREEN_DOCUMENT']
  });
  if (ctxs && ctxs.length) return true;
  try {
    await chrome.offscreen.createDocument({
      url: 'offscreen.html',
      reasons: ['CLIPBOARD'],
      justification: '把标签页网址写入剪贴板'
    });
    return true;
  } catch (e) {
    return false;
  }
}

async function copyToClipboard(text) {
  if (!text) return false;
  if (await ensureOffscreen()) {
    try {
      const res = await chrome.runtime.sendMessage({ target: 'offscreen', type: 'COPY', text });
      if (res && res.ok) return true;
    } catch (e) {
      /* 继续尝试其它办法 */
    }
  }
  return false;
}

async function copyCurrentWindowUrls() {
  const tabs = await chrome.tabs.query({ currentWindow: true });
  const list = tabs.filter((t) => /^https?:\/\//i.test(t.url || '')).sort((a, b) => a.index - b.index);
  const text = list.map((t) => t.url).join('\n');
  const ok = await copyToClipboard(text);
  if (ok) {
    chrome.action.setBadgeText({ text: String(list.length) });
    chrome.action.setBadgeBackgroundColor({ color: '#2f6bff' });
    setTimeout(() => chrome.action.setBadgeText({ text: '' }), 2000);
  }
  return ok ? list.length : 0;
}

/* ---------------- 批量打开 ---------------- */
async function openUrls(urls, mode) {
  const total = urls.length;
  let done = 0;
  const report = () => {
    try {
      chrome.runtime.sendMessage({ type: 'OPEN_PROGRESS', done, total }).catch(() => {});
    } catch (e) {
      /* popup 已关闭 */
    }
  };

  const safeCreateTab = async (url, windowId) => {
    const props = { url, active: false };
    if (typeof windowId === 'number') props.windowId = windowId;
    try {
      await chrome.tabs.create(props);
    } catch (e) {
      /* 单个失败不影响后续 */
    }
  };

  if (mode === 'each') {
    for (const url of urls) {
      try {
        await chrome.windows.create({ url, focused: false });
      } catch (e) {
        /* ignore */
      }
      done++;
      report();
      if (done % 5 === 0) await sleep(80);
    }
  } else if (mode === 'window') {
    let winId;
    try {
      const win = await chrome.windows.create({ url: urls[0], focused: true });
      winId = win && win.id;
    } catch (e) {
      /* ignore */
    }
    done = 1;
    report();
    for (let i = 1; i < urls.length; i++) {
      await safeCreateTab(urls[i], winId);
      done++;
      report();
      if (done % 10 === 0) await sleep(60);
    }
  } else {
    for (const url of urls) {
      await safeCreateTab(url, undefined);
      done++;
      report();
      if (done % 10 === 0) await sleep(60);
    }
  }

  try {
    chrome.runtime.sendMessage({ type: 'OPEN_DONE', total }).catch(() => {});
  } catch (e) {
    /* ignore */
  }
  return done;
}

/* ---------------- 网址库：右键把当前页收进库 ---------------- */
const DEFAULT_CATS = [
  { id: 'c_wallpaper', name: '壁纸' },
  { id: 'c_taobao', name: '淘宝' },
  { id: 'c_xhs', name: '小红书' },
  { id: 'c_misc', name: '未分类' }
];

async function saveTabToLibrary(tab, catId) {
  if (!tab || !/^https?:\/\//i.test(tab.url || '')) return 0;
  const st = await chrome.storage.local.get('library');
  const lib = st.library && Array.isArray(st.library.items)
    ? st.library
    : { categories: [], items: [] };
  if (!Array.isArray(lib.categories)) lib.categories = [];
  for (const d of DEFAULT_CATS) {
    if (!lib.categories.some((c) => c.id === d.id)) lib.categories.push({ ...d });
  }
  const cat = catId || 'c_misc';
  const url = tab.url;
  const title = tab.title || url;
  const exist = lib.items.find((i) => i.url === url && i.catId === cat);
  if (exist) {
    exist.title = title;
  } else {
    lib.items.push({
      id: 'i_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      catId: cat,
      title,
      url,
      addedAt: Date.now(),
      openedAt: 0,
      opens: 0
    });
  }
  await chrome.storage.local.set({ library: lib, libPing: Date.now() });
  const n = lib.items.length;
  try {
    chrome.action.setBadgeBackgroundColor({ color: '#2ec27e' });
    chrome.action.setBadgeText({ text: '✓' });
    setTimeout(() => chrome.action.setBadgeText({ text: '' }), 1600);
  } catch (e) {}
  return n;
}

/* ---------------- 消息 ---------------- */
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || msg.target === 'offscreen') return;

  if (msg.type === 'OPEN_URLS') {
    const urls = Array.isArray(msg.urls) ? msg.urls.filter((u) => typeof u === 'string' && u) : [];
    openUrls(urls, msg.mode || 'tab')
      .then((n) => sendResponse({ ok: true, count: n }))
      .catch((e) => sendResponse({ ok: false, error: String(e) }));
    return true;
  }

  if (msg.type === 'SAVE_TAB_TO_LIB') {
    const tabId = msg.tabId || (sender.tab && sender.tab.id);
    const getTab = tabId
      ? chrome.tabs.get(tabId)
      : chrome.tabs.query({ active: true, currentWindow: true }).then((l) => l[0]);
    getTab
      .then((tab) => saveTabToLibrary(tab, msg.catId))
      .then((n) => sendResponse({ ok: true, total: n }))
      .catch((e) => sendResponse({ ok: false, error: String(e) }));
    return true;
  }

  if (msg.type === 'COPY_TEXT') {
    copyToClipboard(msg.text || '')
      .then((ok) => sendResponse({ ok }))
      .catch(() => sendResponse({ ok: false }));
    return true;
  }

  return;
});

/* ---------------- 快捷键 ---------------- */
chrome.commands.onCommand.addListener(async (command) => {
  if (command === 'copy-all') {
    await copyCurrentWindowUrls();
  } else if (command === 'open-panel') {
    await chrome.storage.local.set({ pendingPaste: true });
    try {
      await chrome.action.openPopup();
    } catch (e) {
      /* 某些版本/窗口不支持直接开 popup，用户点图标即可 */
    }
  }
});

/* ---------------- 右键菜单 ---------------- */
const MENU_TEXT = {
  zh: {
    copy: '复制当前窗口全部网址',
    save: '保存到网址库',
    open: '批量打开网址…'
  },
  en: {
    copy: 'Copy all URLs in this window',
    save: 'Save to URL library',
    open: 'Open URLs in bulk…'
  }
};

function uiLang() {
  let ui = '';
  try {
    ui = (chrome.i18n && chrome.i18n.getUILanguage && chrome.i18n.getUILanguage()) || '';
  } catch (e) {
    ui = '';
  }
  return /^zh/i.test(ui || navigator.language || 'en') ? 'zh' : 'en';
}

function buildMenus() {
  const s = MENU_TEXT[uiLang()] || MENU_TEXT.zh;
  const m = (key, fallback) => {
    try {
      const v = chrome.i18n.getMessage(key);
      return v || fallback;
    } catch (e) {
      return fallback;
    }
  };
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: 'copy-window-urls',
      title: m('menuCopy', s.copy),
      contexts: ['page', 'frame', 'selection', 'link', 'image']
    });
    chrome.contextMenus.create({
      id: 'save-to-library',
      title: m('menuSave', s.save),
      contexts: ['page', 'frame', 'link', 'image']
    });
    chrome.contextMenus.create({
      id: 'open-panel',
      title: m('menuOpen', s.open),
      contexts: ['page', 'frame', 'selection', 'link', 'image']
    });
  });
}

chrome.runtime.onInstalled.addListener((details) => {
  buildMenus();
  if (details.reason === 'install') {
    chrome.action.setBadgeText({ text: '' });
    /* 首次安装：打开「恭贺安装成功」页（页面里带自家站点与广告位） */
    try {
      chrome.tabs.create({ url: chrome.runtime.getURL('welcome.html') });
    } catch (e) {
      /* ignore */
    }
  }
});

/* 卸载后跳到自家站点（只能开一个 URL，跑不了代码） */
try {
  const ver = chrome.runtime.getManifest().version;
  chrome.runtime.setUninstallURL(
    'https://wangpanmao.com/?from=url-manager-uninstall&v=' + encodeURIComponent(ver) + '&lang=' + uiLang()
  );
} catch (e) {
  /* ignore */
}

chrome.runtime.onStartup.addListener(buildMenus);

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === 'copy-window-urls') {
    await copyCurrentWindowUrls();
  } else if (info.menuItemId === 'save-to-library') {
    const target = info.linkUrl ? { url: info.linkUrl, title: info.linkUrl } : tab;
    await saveTabToLibrary(target);
  } else if (info.menuItemId === 'open-panel') {
    await chrome.storage.local.set({ pendingPaste: true });
    try {
      await chrome.action.openPopup();
    } catch (e) {
      /* ignore */
    }
  }
});
