/* 网盘猫URL批量管理 v1.2.0 — 复制网址 / 批量打开 / 网址库（MV3） */

const $ = (s) => document.querySelector(s);
const t = (k, v) => I18N.t(k, v);

const FALLBACK_ICON =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"><rect width="16" height="16" rx="3" fill="#dfe5ef"/><path d="M5 8h6" stroke="#93a1b7" stroke-width="1.6" stroke-linecap="round"/></svg>'
  );

const DEFAULTS = {
  copyScope: 'window',
  copyFormat: 'text',
  copyTemplate: '$index. $title - $url',
  onlyHttp: true,
  dedupeCopy: false,
  titleAsAnchor: true,
  openMode: 'tab',
  openMax: 0,
  addScheme: true,
  dedupeOpen: true,
  rememberList: true,
  cleanOpened: false,
  urlsText: '',
  libAfter: 'keep',
  libCat: 'all',
  saveCatId: '',
  importCatId: '',
  lang: 'auto'
};

const LIB_KEY = 'library';
const DEFAULT_CATS = [
  { id: 'c_wallpaper', name: '壁纸', builtin: true },
  { id: 'c_taobao', name: '淘宝', builtin: true },
  { id: 'c_xhs', name: '小红书', builtin: true },
  { id: 'c_misc', name: '未分类', builtin: true }
];

/* 首次安装时「壁纸」分类自带的 10 个网址（按界面语言给对应语种的站） */
const SEED_WALLPAPERS = {
  zh: [
    { title: '网盘猫壁纸 · 本站', url: 'https://wallpaper.wangpanmao.com/' },
    { title: '彼岸图网 · 4K 风景', url: 'https://pic.netbian.com/4kfengjing/' },
    { title: '极简壁纸 · 手机竖屏', url: 'https://bz.zzzmh.cn/' },
    { title: 'Wallhaven · 高清壁纸', url: 'https://wallhaven.cc/' },
    { title: 'Pixabay · 壁纸图库', url: 'https://pixabay.com/zh/images/search/wallpaper/' },
    { title: 'Unsplash · Wallpapers', url: 'https://unsplash.com/t/wallpapers' },
    { title: '百度图片 · 4K 壁纸', url: 'https://image.baidu.com/search/index?tn=baiduimage&word=4K%E5%A3%81%E7%BA%B8' },
    { title: 'B站 · 动态壁纸', url: 'https://search.bilibili.com/all?keyword=%E5%8A%A8%E6%80%81%E5%A3%81%E7%BA%B8' },
    { title: '淘宝 · 壁纸', url: 'https://s.taobao.com/search?q=%E5%A3%81%E7%BA%B8' },
    { title: '小红书 · 壁纸', url: 'https://www.xiaohongshu.com/search_result?keyword=%E5%A3%81%E7%BA%B8' }
  ],
  en: [
    { title: 'Wangpanmao Wallpapers', url: 'https://wallpaper.wangpanmao.com/' },
    { title: 'Wallhaven', url: 'https://wallhaven.cc/' },
    { title: 'Unsplash · Wallpapers', url: 'https://unsplash.com/t/wallpapers' },
    { title: 'Pexels · Wallpapers', url: 'https://www.pexels.com/search/wallpaper/' },
    { title: 'Pixabay · Wallpapers', url: 'https://pixabay.com/images/search/wallpaper/' },
    { title: 'WallpaperFlare', url: 'https://www.wallpaperflare.com/' },
    { title: '4K Wallpapers', url: 'https://4kwallpapers.com/' },
    { title: 'Reddit · r/wallpapers', url: 'https://www.reddit.com/r/wallpapers/' },
    { title: 'Pinterest · wallpapers', url: 'https://www.pinterest.com/search/pins/?q=wallpapers' },
    { title: 'YouTube · live wallpaper', url: 'https://www.youtube.com/results?search_query=live+wallpaper+4k' }
  ]
};

let settings = { ...DEFAULTS };
let currentTabs = [];
let saveTimer = null;

/* 库：{ categories:[{id,name}], items:[{id,catId,title,url,addedAt,openedAt,opens}] } */
let lib = { categories: [], items: [] };

/* 选择集 */
const copySel = new Set(); // tabId
const libSel = new Set(); // item id

/* ---------------- 小工具 ---------------- */
function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}

function uid(prefix) {
  return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

let flashSeq = 0;

function flash(node, text, isErr) {
  const seq = ++flashSeq;
  node.dataset.seq = String(seq);
  node.textContent = text;
  node.classList.toggle('err', !!isErr);
}

/* 自动消失的提示：只在没有被更新的提示覆盖时才清空 */
function flashTmp(node, text, isErr, ms) {
  flash(node, text, isErr);
  const seq = node.dataset.seq;
  setTimeout(() => {
    if (node.dataset.seq === seq) {
      node.textContent = '';
      node.classList.remove('err');
    }
  }, ms || 2200);
}

function fmtTime(ts) {
  const d = new Date(ts);
  const p = (n) => String(n).padStart(2, '0');
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  return sameDay
    ? `${p(d.getHours())}:${p(d.getMinutes())}`
    : `${d.getMonth() + 1}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

/* ---------------- 设置 ---------------- */
async function loadSettings() {
  const stored = await chrome.storage.local.get(Object.keys(DEFAULTS));
  settings = { ...DEFAULTS, ...stored };
}

function saveSettings() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    chrome.storage.local.set({ ...settings });
  }, 200);
}

/* ---------------- 库读写 ---------------- */
function normalizeLib(raw) {
  const out = { categories: [], items: [] };
  if (raw && Array.isArray(raw.categories)) {
    for (const c of raw.categories) {
      if (c && c.id && c.name) {
        out.categories.push({
          id: String(c.id),
          name: String(c.name),
          builtin: !!c.builtin || DEFAULT_CATS.some((d) => d.id === c.id)
        });
      }
    }
  }
  if (raw && Array.isArray(raw.items)) {
    for (const it of raw.items) {
      if (!it || !it.url) continue;
      out.items.push({
        id: it.id || uid('i_'),
        catId: it.catId || 'c_misc',
        title: it.title || '',
        url: it.url,
        addedAt: it.addedAt || Date.now(),
        openedAt: it.openedAt || 0,
        opens: it.opens || 0
      });
    }
  }
  const ids = new Set(out.categories.map((c) => c.id));
  for (const d of DEFAULT_CATS) {
    if (!ids.has(d.id)) {
      out.categories.push({ id: d.id, name: d.name, builtin: true });
      ids.add(d.id);
    }
  }
  out.seeded = !!(raw && raw.seeded);
  return out;
}

/* 首次初始化：只在库里一条都没有时塞入预设壁纸网址；已有数据的老用户只打标记，不动内容 */
function seedLibrary() {
  if (lib.seeded) return;
  if (!lib.items.length) {
    const list = SEED_WALLPAPERS[I18N.getLang() === 'en' ? 'en' : 'zh'];
    const now = Date.now();
    list.forEach((s, i) => {
      lib.items.push({
        id: uid('i_'),
        catId: 'c_wallpaper',
        title: s.title,
        url: s.url,
        addedAt: now + (list.length - i) * 1000,
        openedAt: 0,
        opens: 0
      });
    });
  }
  lib.seeded = true;
}

async function loadLibrary() {
  const st = await chrome.storage.local.get(LIB_KEY);
  lib = normalizeLib(st[LIB_KEY]);
  seedLibrary();
  await saveLibrary();
}

async function saveLibrary() {
  await chrome.storage.local.set({ [LIB_KEY]: lib });
}

function catLabel(c) {
  if (!c) return t('lib.uncat');
  if (c.builtin) {
    const key = 'cat.' + c.id;
    const s = t(key);
    if (s !== key) return s;
  }
  return c.name;
}

function catName(id) {
  return catLabel(lib.categories.find((x) => x.id === id));
}

function itemsInCat(catId) {
  return catId === 'all' ? lib.items.slice() : lib.items.filter((i) => i.catId === catId);
}

/* 加入库：同一分类内同网址只更新标题，不重复收录 */
function addToLibrary(list, catId) {
  const cat = catId || 'c_misc';
  let added = 0;
  let updated = 0;
  for (const raw of list) {
    const url = (raw && raw.url ? String(raw.url) : '').trim();
    if (!url) continue;
    const title = (raw.title || '').trim() || url;
    const exist = lib.items.find((i) => i.catId === cat && i.url === url);
    if (exist) {
      if (exist.title !== title) {
        exist.title = title;
        updated++;
      }
      continue;
    }
    lib.items.push({
      id: uid('i_'),
      catId: cat,
      title,
      url,
      addedAt: Date.now(),
      openedAt: 0,
      opens: 0
    });
    added++;
  }
  return { added, updated };
}

/* ---------------- 标签页数据 ---------------- */
function isHttp(url) {
  return /^https?:\/\//i.test(url || '');
}

function sortTabs(list) {
  return list.slice().sort((a, b) => a.windowId - b.windowId || a.index - b.index);
}

async function queryTabs() {
  let list;
  if (settings.copyScope === 'all') {
    list = await chrome.tabs.query({});
  } else {
    list = await chrome.tabs.query({ currentWindow: true });
    if (settings.copyScope === 'highlighted') list = list.filter((t) => t.highlighted);
  }
  list = sortTabs(list);
  if (settings.onlyHttp) list = list.filter((t) => isHttp(t.url));
  if (settings.dedupeCopy) {
    const seen = new Set();
    list = list.filter((t) => (seen.has(t.url) ? false : (seen.add(t.url), true)));
  }
  return list;
}

async function refreshTabs() {
  try {
    currentTabs = await queryTabs();
  } catch (e) {
    currentTabs = [];
  }
  const alive = new Set(currentTabs.map((t) => t.id));
  for (const id of Array.from(copySel)) if (!alive.has(id)) copySel.delete(id);
  renderTabs();
}

/* ---------------- 渲染：复制页 ---------------- */
function selectedCopyTabs() {
  const picked = currentTabs.filter((t) => copySel.has(t.id));
  return picked.length ? picked : currentTabs;
}

function renderTabs() {
  const box = $('#tabList');
  box.textContent = '';
  const picked = currentTabs.filter((t) => copySel.has(t.id)).length;
  $('#copyCount').textContent =
    t('copy.count', { n: currentTabs.length }) + (picked ? t('copy.selSuffix', { n: picked }) : '');
  $('#copySelAll').textContent =
    picked === currentTabs.length && currentTabs.length ? t('copy.selNone') : t('copy.selAll');

  if (!currentTabs.length) {
    box.appendChild(el('div', 'empty', t('copy.empty')));
    return;
  }

  const frag = document.createDocumentFragment();
  for (const t of currentTabs) {
    const row = el('div', 'row' + (copySel.has(t.id) ? ' sel' : ''));

    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.className = 'pick';
    cb.checked = copySel.has(t.id);
    cb.addEventListener('click', (e) => e.stopPropagation());
    cb.addEventListener('change', () => {
      if (cb.checked) copySel.add(t.id);
      else copySel.delete(t.id);
      row.classList.toggle('sel', cb.checked);
      renderTabs();
    });

    const img = document.createElement('img');
    img.src = t.favIconUrl || FALLBACK_ICON;
    img.onerror = () => {
      img.onerror = null;
      img.src = FALLBACK_ICON;
    };

    const mid = el('div', 'mid');
    const title = el('div', 't', t.title || t.url);
    title.title = t.title || '';
    const url = el('div', 'u', t.url);
    url.title = t.url;
    mid.append(title, url);

    row.append(cb, img, mid);
    row.addEventListener('click', () => {
      cb.checked = !cb.checked;
      if (cb.checked) copySel.add(t.id);
      else copySel.delete(t.id);
      row.classList.toggle('sel', cb.checked);
      renderTabs();
    });
    frag.appendChild(row);
  }
  box.appendChild(frag);
}

/* ---------------- 生成复制内容 ---------------- */
function buildOutput(tabs) {
  const fmt = settings.copyFormat;
  const tpl = settings.copyTemplate || '$url';

  if (fmt === 'html') {
    const rows = tabs.map((t) => {
      const label = settings.titleAsAnchor && t.title ? escapeHtml(t.title) : escapeHtml(t.url);
      return `<a href="${escapeAttr(t.url)}">${label}</a>`;
    });
    return { text: rows.join('\n'), html: rows.join('<br>\n') };
  }
  if (fmt === 'json') {
    const data = tabs.map((t) => ({ title: t.title || '', url: t.url }));
    return { text: JSON.stringify(data, null, 2) };
  }
  if (fmt === 'title-url') {
    return { text: tabs.map((t) => `${t.title || ''} - ${t.url}`).join('\n') };
  }
  if (fmt === 'custom') {
    const rows = tabs.map((t, i) =>
      tpl
        .replace(/\$url/gi, t.url)
        .replace(/\$title/gi, t.title || '')
        .replace(/\$index/gi, String(i + 1))
    );
    return { text: rows.join('\n') };
  }
  return { text: tabs.map((t) => t.url).join('\n') };
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function escapeAttr(s) {
  return escapeHtml(s);
}

/* ---------------- 剪贴板 ---------------- */
async function writeClipboard(text, html) {
  try {
    if (html && window.ClipboardItem && navigator.clipboard && navigator.clipboard.write) {
      await navigator.clipboard.write([
        new ClipboardItem({
          'text/plain': new Blob([text], { type: 'text/plain' }),
          'text/html': new Blob([html], { type: 'text/html' })
        })
      ]);
      return true;
    }
    await navigator.clipboard.writeText(text);
    return true;
  } catch (e) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (e2) {
      return false;
    }
  }
}

/* ---------------- 复制动作 ---------------- */
async function doCopy() {
  const btn = $('#copyBtn');
  const msg = $('#copyMsg');
  await refreshTabs();
  const tabs = selectedCopyTabs();
  if (!tabs.length) {
    flash(msg, t('copy.empty'), true);
    return;
  }
  const { text, html } = buildOutput(tabs);
  const ok = await writeClipboard(text, html);
  if (!ok) {
    flash(msg, t('copy.fail'), true);
    return;
  }
  const n = tabs.length;
  const label = btn.textContent;
  btn.textContent = t('copy.done', { n });
  flashTmp(msg, settings.copyFormat === 'text' ? t('copy.doneText') : t('copy.doneOther'), false, 2200);
  setTimeout(() => {
    btn.textContent = label;
  }, 2200);
}

/* ---------------- 保存到库（复制页 / 批量打开页） ---------------- */
function fillSaveCat() {
  const sel = $('#saveCat');
  const keep = settings.saveCatId || sel.value;
  sel.textContent = '';
  for (const c of lib.categories) {
    const o = document.createElement('option');
    o.value = c.id;
    o.textContent = catLabel(c);
    sel.appendChild(o);
  }
  if (keep && lib.categories.some((c) => c.id === keep)) sel.value = keep;
  else if (lib.categories.length) sel.value = lib.categories[0].id;
  settings.saveCatId = sel.value;
}

async function saveCopyToLib() {
  const msg = $('#copyMsg');
  await refreshTabs();
  const tabs = selectedCopyTabs();
  if (!tabs.length) {
    flash(msg, t('save.none'), true);
    return;
  }
  const catId = $('#saveCat').value || 'c_misc';
  const r = addToLibrary(tabs.map((t) => ({ title: t.title, url: t.url })), catId);
  await saveLibrary();
  renderCatChips();
  renderLibrary();
  flash(
    msg,
    t('save.ok', { n: r.added, cat: catName(catId) }) +
      (r.updated ? t('save.updated', { n: r.updated }) : '')
  );
}

async function saveOpenListToLib() {
  const msg = $('#pasteMsg');
  const list = parseList();
  if (!list.length) {
    flash(msg, t('save.emptyList'), true);
    return;
  }
  const catId = settings.saveCatId || (lib.categories[0] && lib.categories[0].id) || 'c_misc';
  const r = addToLibrary(list.map((u) => ({ title: u, url: u })), catId);
  await saveLibrary();
  renderCatChips();
  renderLibrary();
  flash(msg, t('save.ok', { n: r.added, cat: catName(catId) }));
}

/* ---------------- 批量打开 ---------------- */
function normalizeUrl(line) {
  let u = String(line || '').trim();
  if (!u) return '';
  if (!/^[a-z][a-z0-9+.-]*:/i.test(u)) {
    if (!settings.addScheme) return '';
    u = 'http://' + u;
  }
  return u;
}

function parseList() {
  const raw = $('#urls').value.split(/\r?\n/);
  let list = [];
  for (const line of raw) {
    const u = normalizeUrl(line);
    if (u) list.push(u);
  }
  if (settings.dedupeOpen) {
    const seen = new Set();
    list = list.filter((u) => (seen.has(u) ? false : (seen.add(u), true)));
  }
  const max = parseInt(settings.openMax, 10);
  if (max > 0 && list.length > max) list = list.slice(0, max);
  return list;
}

function updateOpenCount() {
  const n = parseList().length;
  $('#openCount').textContent = t('open.count', { n });
  return n;
}

async function doOpen() {
  const btn = $('#openBtn');
  const msg = $('#openMsg');
  const list = parseList();
  if (!list.length) {
    flash(msg, t('open.empty'), true);
    return;
  }
  btn.disabled = true;
  flash(msg, t('open.opening', { d: 0, n: list.length }));

  settings.urlsText = $('#urls').value;
  chrome.storage.local.set({ urlsText: settings.urlsText });

  try {
    await chrome.runtime.sendMessage({ type: 'OPEN_URLS', urls: list, mode: settings.openMode });
  } catch (e) {
    flash(msg, t('open.fail', { e: (e && e.message ? e.message : e) }), true);
    btn.disabled = false;
    return;
  }

  if (settings.cleanOpened) {
    const remain = $('#urls')
      .value.split(/\r?\n/)
      .filter((line) => {
        const u = normalizeUrl(line);
        return u && !list.includes(u);
      });
    $('#urls').value = remain.join('\n');
    settings.urlsText = $('#urls').value;
    chrome.storage.local.set({ urlsText: settings.urlsText });
    updateOpenCount();
  }
  btn.disabled = false;
}

/* ---------------- 导入：从一堆乱七八糟的文字里挑网址 ---------------- */
const URL_RE =
  /(?:https?:\/\/[^\s<>"'`，。、；：！？（）［］【】《》「」]+)|(?:www\.[^\s<>"'`，。、；：！？（）［］【】《》「」]+)/gi;
const BARE_RE = /^[a-z0-9][a-z0-9-]*(?:\.[a-z0-9-]+)+(?:\/[^\s]*)?$/i;

function tidyUrl(u) {
  let s = String(u).trim();
  s = s.replace(/^[(<\[「『"'《【]+/, '');
  while (/[)\]>\]」』"'，。、；：！？.,;:!?》】]$/.test(s)) s = s.slice(0, -1);
  if (/^www\./i.test(s)) s = 'https://' + s;
  return s;
}

function tidyTitle(t) {
  let s = String(t || '').replace(/\s+/g, ' ').trim();
  s = s.replace(/(?:复制(?:这段|此|本条|这条|链接|打开|口令)[\s\S]*)$/, '');
  s = s.replace(/(?:copy (?:this|the) (?:link|url|content)[\s\S]*)$/i, '');
  s = s.replace(/^[\s\-–—•·*#>|:：,、。，]+/, '');
  s = s.replace(/^(?:\d{1,3}[.、)）]|\(\d{1,3}\))\s*/, '');
  s = s.replace(/[\s\-–—•·*#>|:：,、。，；！？）】》」"'…]+$/, '');
  s = s.trim();
  if (s.length > 48) s = s.slice(0, 48) + '…';
  return s;
}

function extractLine(line) {
  const hits = [];
  URL_RE.lastIndex = 0;
  let m;
  while ((m = URL_RE.exec(line))) hits.push(m[0]);
  if (!hits.length) {
    if (BARE_RE.test(line)) return [{ raw: line, url: 'https://' + line }];
    return [];
  }
  return hits.map((raw) => ({ raw, url: tidyUrl(raw) }));
}

/* 返回 {items:[{title,url}], ignored:整行没有网址的行数, dup:重复条数} */
function parseImportText(text) {
  const out = { items: [], ignored: 0, dup: 0 };
  const seen = new Set();
  const lines = String(text || '').split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.replace(/[\u200b-\u200f\ufeff]/g, '').trim();
    if (!line) continue;
    const hits = extractLine(line);
    if (!hits.length) {
      out.ignored++;
      continue;
    }
    let rest = line;
    for (const h of hits) rest = rest.split(h.raw).join(' ');
    const title = tidyTitle(rest);
    hits.forEach((h, i) => {
      const url = h.url;
      if (!/^[a-z]+:\/\/[^\s]+$/i.test(url) || !/\.[a-z]{2,}/i.test(url)) {
        out.ignored++;
        return;
      }
      if (seen.has(url)) {
        out.dup++;
        return;
      }
      seen.add(url);
      out.items.push({ url, title: i === 0 ? title : '' });
    });
  }
  return out;
}

function fillImportCat() {
  const sel = $('#importCat');
  if (!sel) return;
  const keep = settings.importCatId || sel.value;
  sel.textContent = '';
  for (const c of lib.categories) {
    const o = document.createElement('option');
    o.value = c.id;
    o.textContent = catLabel(c);
    sel.appendChild(o);
  }
  if (keep && lib.categories.some((c) => c.id === keep)) sel.value = keep;
  else if (lib.categories.length) sel.value = lib.categories[0].id;
  settings.importCatId = sel.value;
}

function updateImportStat() {
  const { items, ignored } = parseImportText($('#importText').value);
  $('#importStat').textContent =
    t('imp.stat', { n: items.length }) + (ignored ? t('imp.statIgnored', { m: ignored }) : '');
}

async function toggleImport(open) {
  $('#importPane').hidden = !open;
  $('#panel-library').classList.toggle('importing', open);
  $('#importOpenBtn').textContent = open ? t('imp.collapse') : t('imp.btn');
  $('#importMsg').textContent = '';
  if (open) {
    fillImportCat();
    updateImportStat();
    try {
      const txt = await navigator.clipboard.readText();
      if (txt && !$('#importText').value.trim()) {
        $('#importText').value = txt;
        updateImportStat();
      }
    } catch (e) {
      /* 没给读剪贴板权限就手动粘 */
    }
    $('#importText').focus();
  }
}

async function doImport() {
  const msg = $('#importMsg');
  const { items, ignored, dup } = parseImportText($('#importText').value);
  if (!items.length) {
    flash(msg, t('imp.none'), true);
    return;
  }
  const cat = $('#importCat').value || 'c_misc';
  const r = addToLibrary(items, cat);
  await saveLibrary();
  settings.libCat = cat;
  saveSettings();
  renderCatChips();
  renderLibrary();
  $('#importText').value = '';
  await toggleImport(false);
  flash(
    $('#libMsg'),
    r.added
      ? t('imp.ok', { n: r.added, cat: catName(cat) }) +
          (ignored ? t('imp.ignored', { m: ignored }) : '') +
          (dup ? t('imp.dup', { k: dup }) : '')
      : t('imp.allDup', { cat: catName(cat) }) + (dup ? t('imp.allDupTail', { k: dup }) : ''),
    !r.added
  );
}

/* ---------------- 网址库：分类条 ---------------- */
function renderCatChips() {
  const box = $('#catChips');
  box.textContent = '';
  const mk = (id, name, count) => {
    const c = el('button', 'chip' + (settings.libCat === id ? ' on' : ''), '');
    c.type = 'button';
    c.append(el('span', 'cn', name), el('em', 'cc', String(count)));
    c.addEventListener('click', () => {
      settings.libCat = id;
      saveSettings();
      libSel.clear();
      renderCatChips();
      renderLibrary();
    });
    return c;
  };
  box.appendChild(mk('all', t('lib.all'), lib.items.length));
  for (const c of lib.categories) {
    box.appendChild(mk(c.id, catLabel(c), lib.items.filter((i) => i.catId === c.id).length));
  }

  const custom = settings.libCat !== 'all' && lib.categories.some((c) => c.id === settings.libCat);
  $('#libRenameBtn').hidden = !custom;
  $('#libDelCatBtn').hidden = !custom;

  const n = lib.items.length;
  $('#libTabNum').textContent = n ? String(n) : '';
  fillSaveCat();
  fillImportCat();
}

/* ---------------- 网址库：列表 ---------------- */
function visibleLibItems() {
  const kw = ($('#libSearch').value || '').trim().toLowerCase();
  let list = itemsInCat(settings.libCat);
  if (kw) {
    list = list.filter(
      (i) => i.title.toLowerCase().includes(kw) || i.url.toLowerCase().includes(kw)
    );
  }
  return list.sort((a, b) => b.addedAt - a.addedAt);
}

function renderLibrary() {
  const box = $('#libList');
  box.textContent = '';
  const list = visibleLibItems();
  const opened = list.filter((i) => i.openedAt).length;
  $('#libCount').textContent =
    t('lib.count', { n: list.length }) +
    (opened ? t('lib.countOpened', { n: opened }) : '') +
    (libSel.size ? t('lib.countSel', { n: libSel.size }) : '');
  $('#libOpenBtn').textContent = libSel.size
    ? t('lib.openSelN', { n: libSel.size })
    : t('lib.openSel');
  $('#libSelAll').textContent =
    list.length && list.every((i) => libSel.has(i.id)) ? t('copy.selNone') : t('copy.selAll');

  if (!list.length) {
    box.appendChild(
      el('div', 'empty', lib.items.length ? t('lib.emptyCat') : t('lib.emptyAll'))
    );
    return;
  }

  const frag = document.createDocumentFragment();
  for (const it of list) {
    const row = el('div', 'row libitem' + (it.openedAt ? ' opened' : '') + (libSel.has(it.id) ? ' sel' : ''));

    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.className = 'pick';
    cb.checked = libSel.has(it.id);
    cb.addEventListener('click', (e) => e.stopPropagation());
    cb.addEventListener('change', () => {
      if (cb.checked) libSel.add(it.id);
      else libSel.delete(it.id);
      renderLibrary();
    });

    const mid = el('div', 'mid');
    const title = el('div', 't', it.title || it.url);
    title.title = it.title || '';
    const url = el('div', 'u', it.url);
    url.title = it.url;
    if (it.openedAt) url.title = t('lib.badgeOpened', { time: fmtTime(it.openedAt) });
    mid.append(title, url);

    row.append(cb, mid);

    const right = el('div', 'rt');
    if (it.openedAt) {
      right.appendChild(el('span', 'badge ok', t('lib.badgeOpened', { time: fmtTime(it.openedAt) })));
      if (it.opens > 1) right.appendChild(el('span', 'badge', t('lib.badgeTimes', { n: it.opens })));
    } else {
      right.appendChild(el('span', 'badge wait', t('lib.badgeWait')));
    }
    row.appendChild(right);

    row.title = t('lib.rowTitle');
    row.addEventListener('click', () => openLibraryItems([it.id]));
    row.addEventListener('auxclick', (e) => {
      if (e.button === 1) openLibraryItems([it.id]);
    });

    frag.appendChild(row);
  }
  box.appendChild(frag);
}

/* ---------------- 网址库：打开 / 删除 ---------------- */
/* 网址比对用：忽略 #后面的锚点、结尾斜杠、大小写 */
function urlKey(u) {
  return String(u || '')
    .split('#')[0]
    .replace(/\/+$/, '')
    .toLowerCase();
}

async function openLibraryItems(ids) {
  const msg = $('#libMsg');
  const targets = lib.items.filter((i) => ids.includes(i.id));
  if (!targets.length) {
    flash(msg, t('lib.selectFirst'), true);
    return;
  }

  // 先看当前窗口已经开着哪些：已经开着的就不再重复开一个，直接切过去
  let openTabs = [];
  try {
    openTabs = await chrome.tabs.query({ currentWindow: true });
  } catch (e) {
    openTabs = [];
  }
  const openMap = new Map();
  for (const t of openTabs) {
    const k = urlKey(t.url || t.pendingUrl);
    if (k && !openMap.has(k)) openMap.set(k, t.id);
  }
  const toOpen = [];
  const already = [];
  for (const it of targets) {
    const tabId = openMap.get(urlKey(it.url));
    if (tabId != null) already.push({ item: it, tabId });
    else toOpen.push(it);
  }

  const now = Date.now();
  for (const it of targets) {
    it.openedAt = now;
    it.opens = (it.opens || 0) + 1;
  }
  let removed = 0;
  if (settings.libAfter === 'delete') {
    lib.items = lib.items.filter((i) => !ids.includes(i.id));
    removed = targets.length;
  }
  // 打开动作结束后把勾选清掉，避免下次点“打开选中”又把它们一起打开
  libSel.clear();
  await saveLibrary();
  renderCatChips();
  renderLibrary();

  // 已在标签页里的：激活那个标签
  for (const a of already) {
    try {
      await chrome.tabs.update(a.tabId, { active: true });
    } catch (e) {
      /* 标签刚关掉就算了 */
    }
  }
  // 其余才真正新建标签
  if (toOpen.length) {
    try {
      await chrome.runtime.sendMessage({ type: 'OPEN_URLS', urls: toOpen.map((i) => i.url), mode: 'tab' });
    } catch (e) {
      flash(msg, t('open.fail', { e: (e && e.message ? e.message : e) }), true);
      return;
    }
  }

  const parts = [t('lib.openedMsg', { n: targets.length })];
  if (already.length) parts.push(t('lib.already', { n: already.length }));
  parts.push(removed ? t('lib.removedSuffix') : t('lib.kept'));
  flash(msg, parts.join(t('lib.sep')));
}

async function deleteLibraryItems(ids, silent) {
  if (!ids.length) return 0;
  const n = lib.items.filter((i) => ids.includes(i.id)).length;
  lib.items = lib.items.filter((i) => !ids.includes(i.id));
  for (const id of ids) libSel.delete(id);
  await saveLibrary();
  renderCatChips();
  renderLibrary();
  if (!silent) flash($('#libMsg'), t('lib.deletedN', { n }));
  return n;
}

/* ---------------- 网址库：分类增删改 ---------------- */
async function addCategory(name) {
  const nm = String(name || '').trim().slice(0, 12);
  if (!nm) {
    flash($('#libMsg'), t('lib.catEmptyName'), true);
    return null;
  }
  if (lib.categories.some((c) => c.name === nm)) {
    flash($('#libMsg'), t('lib.catDup'), true);
    return null;
  }
  const cat = { id: uid('c_'), name: nm, builtin: false };
  lib.categories.push(cat);
  await saveLibrary();
  settings.libCat = cat.id;
  saveSettings();
  renderCatChips();
  renderLibrary();
  fillSaveCat();
  $('#newCatName').value = '';
  flash($('#libMsg'), t('lib.catCreated', { cat: nm }));
  return cat;
}

async function renameCategory() {
  const id = settings.libCat;
  if (id === 'all') return;
  const input = $('#newCatName');
  input.focus();
  const old = catName(id);
  input.value = old;
  input.select();
  // 复用新建输入框做重命名：点「改写」提交
  const btn = $('#newCatBtn');
  btn.textContent = t('lib.rewrite');
  const commit = async () => {
    const nm = input.value.trim().slice(0, 12);
    btn.textContent = t('lib.create');
    btn.addEventListener('click', newCatClickHandler);
    input.value = '';
    if (!nm || nm === old) return;
    if (lib.categories.some((c) => c.name === nm)) {
      flash($('#libMsg'), t('lib.catDup'), true);
      return;
    }
    const c = lib.categories.find((x) => x.id === id);
    if (c) {
      c.name = nm;
      c.builtin = false;
    }
    await saveLibrary();
    renderCatChips();
    renderLibrary();
    flash($('#libMsg'), t('lib.catRenamed', { cat: nm }));
  };
  btn.removeEventListener('click', newCatClickHandler);
  btn.addEventListener('click', commit, { once: true });
}

function newCatClickHandler() {
  addCategory($('#newCatName').value);
}

async function deleteCategory() {
  const id = settings.libCat;
  if (id === 'all') return;
  const name = catName(id);
  const btn = $('#libDelCatBtn');
  if (btn.dataset.armed !== '1') {
    btn.dataset.armed = '1';
    btn.textContent = t('lib.confirmDelCat', { cat: name });
    setTimeout(() => {
      if (btn.dataset.armed === '1') {
        btn.dataset.armed = '';
        btn.textContent = t('lib.delCat');
      }
    }, 4000);
    return;
  }
  btn.dataset.armed = '';
  btn.textContent = t('lib.delCat');
  const n = lib.items.filter((i) => i.catId === id).length;
  lib.items = lib.items.filter((i) => i.catId !== id);
  lib.categories = lib.categories.filter((c) => c.id !== id);
  settings.libCat = 'all';
  saveSettings();
  await saveLibrary();
  renderCatChips();
  renderLibrary();
  fillSaveCat();
  flash($('#libMsg'), t('lib.catDeleted', { cat: name, n }));
}

/* ---------------- 标签切换 ---------------- */
function switchTab(name) {
  document.querySelectorAll('.tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === name));
  document.querySelectorAll('.panel').forEach((p) => p.classList.toggle('active', p.id === 'panel-' + name));
  if (name === 'copy') refreshTabs();
  if (name === 'open') updateOpenCount();
  if (name === 'library') {
    renderCatChips();
    renderLibrary();
  }
}

/* ---------------- 绑定 ---------------- */
function bindSettings() {
  $('#copyScope').value = settings.copyScope;
  $('#copyFormat').value = settings.copyFormat;
  $('#copyTemplate').value = settings.copyTemplate;
  $('#onlyHttp').checked = settings.onlyHttp;
  $('#dedupeCopy').checked = settings.dedupeCopy;
  $('#titleAsAnchor').checked = settings.titleAsAnchor;

  $('#openMode').value = settings.openMode;
  $('#openMax').value = settings.openMax;
  $('#addScheme').checked = settings.addScheme;
  $('#dedupeOpen').checked = settings.dedupeOpen;
  $('#rememberList').checked = settings.rememberList;
  $('#cleanOpened').checked = settings.cleanOpened;

  $('#libAfterKeep').checked = settings.libAfter !== 'delete';
  $('#libAfterDel').checked = settings.libAfter === 'delete';

  if (settings.rememberList) $('#urls').value = settings.urlsText || '';
  toggleFormatRows();
}

function toggleFormatRows() {
  $('#templateField').hidden = settings.copyFormat !== 'custom';
  $('#anchorChk').hidden = settings.copyFormat !== 'html';
}

async function init() {
  await loadSettings();
  I18N.setLang(!settings.lang || settings.lang === 'auto' ? I18N.detect() : settings.lang);
  I18N.applyStatic(document);
  await loadLibrary();
  bindSettings();
  fillSaveCat();

  $('#ver').textContent = 'v' + chrome.runtime.getManifest().version;

  document.querySelectorAll('.tab').forEach((b) => {
    b.addEventListener('click', () => switchTab(b.dataset.tab));
  });

  const siteLink = $('#siteLink');
  if (siteLink) {
    siteLink.addEventListener('click', (e) => {
      e.preventDefault();
      chrome.tabs.create({ url: siteLink.href });
      window.close();
    });
  }

  /* 复制面板 */
  $('#copyScope').addEventListener('change', (e) => {
    settings.copyScope = e.target.value;
    saveSettings();
    copySel.clear();
    refreshTabs();
  });
  $('#copyFormat').addEventListener('change', (e) => {
    settings.copyFormat = e.target.value;
    saveSettings();
    toggleFormatRows();
  });
  $('#copyTemplate').addEventListener('input', (e) => {
    settings.copyTemplate = e.target.value;
    saveSettings();
  });
  $('#onlyHttp').addEventListener('change', (e) => {
    settings.onlyHttp = e.target.checked;
    saveSettings();
    refreshTabs();
  });
  $('#dedupeCopy').addEventListener('change', (e) => {
    settings.dedupeCopy = e.target.checked;
    saveSettings();
    refreshTabs();
  });
  $('#titleAsAnchor').addEventListener('change', (e) => {
    settings.titleAsAnchor = e.target.checked;
    saveSettings();
  });
  $('#refreshBtn').addEventListener('click', refreshTabs);
  $('#copySelAll').addEventListener('click', () => {
    const all = currentTabs.length && currentTabs.every((t) => copySel.has(t.id));
    copySel.clear();
    if (!all) for (const t of currentTabs) copySel.add(t.id);
    renderTabs();
  });
  $('#copyBtn').addEventListener('click', doCopy);
  $('#saveLibBtn').addEventListener('click', saveCopyToLib);
  $('#saveCat').addEventListener('change', (e) => {
    settings.saveCatId = e.target.value;
    saveSettings();
  });

  /* 批量打开面板 */
  $('#urls').addEventListener('input', () => {
    updateOpenCount();
    if (settings.rememberList) {
      settings.urlsText = $('#urls').value;
      saveSettings();
    }
  });
  $('#pasteBtn').addEventListener('click', async () => {
    try {
      const txt = await navigator.clipboard.readText();
      if (!txt) {
        flash($('#pasteMsg'), t('open.pasteEmpty'), true);
        return;
      }
      $('#urls').value = txt;
      settings.urlsText = txt;
      saveSettings();
      updateOpenCount();
      flash($('#pasteMsg'), t('open.pasted'));
    } catch (e) {
      flash($('#pasteMsg'), t('open.pasteFail'), true);
      $('#urls').focus();
    }
  });
  $('#copyListBtn').addEventListener('click', async () => {
    const ok = await writeClipboard($('#urls').value);
    flash($('#pasteMsg'), ok ? t('open.copiedList') : t('open.copyFail'), !ok);
  });
  $('#clearBtn').addEventListener('click', () => {
    $('#urls').value = '';
    settings.urlsText = '';
    saveSettings();
    updateOpenCount();
    $('#pasteMsg').textContent = '';
  });
  $('#openListSaveBtn').addEventListener('click', saveOpenListToLib);
  $('#openMode').addEventListener('change', (e) => {
    settings.openMode = e.target.value;
    saveSettings();
  });
  $('#openMax').addEventListener('input', (e) => {
    settings.openMax = e.target.value;
    saveSettings();
    updateOpenCount();
  });
  $('#addScheme').addEventListener('change', (e) => {
    settings.addScheme = e.target.checked;
    saveSettings();
    updateOpenCount();
  });
  $('#dedupeOpen').addEventListener('change', (e) => {
    settings.dedupeOpen = e.target.checked;
    saveSettings();
    updateOpenCount();
  });
  $('#rememberList').addEventListener('change', (e) => {
    settings.rememberList = e.target.checked;
    saveSettings();
  });
  $('#cleanOpened').addEventListener('change', (e) => {
    settings.cleanOpened = e.target.checked;
    saveSettings();
  });
  $('#openBtn').addEventListener('click', doOpen);

  /* 网址库面板 */
  $('#newCatBtn').addEventListener('click', newCatClickHandler);
  $('#newCatName').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') addCategory($('#newCatName').value);
  });
  $('#libRenameBtn').addEventListener('click', renameCategory);
  $('#libDelCatBtn').addEventListener('click', deleteCategory);
  $('#libSearch').addEventListener('input', renderLibrary);
  $('#libAfterKeep').addEventListener('change', () => {
    settings.libAfter = 'keep';
    saveSettings();
  });
  $('#libAfterDel').addEventListener('change', () => {
    settings.libAfter = 'delete';
    saveSettings();
  });
  $('#libSelAll').addEventListener('click', () => {
    const list = visibleLibItems();
    const all = list.length && list.every((i) => libSel.has(i.id));
    libSel.clear();
    if (!all) for (const i of list) libSel.add(i.id);
    renderLibrary();
  });
  $('#libSelNone').addEventListener('click', () => {
    libSel.clear();
    renderLibrary();
  });
  $('#libOpenBtn').addEventListener('click', () => {
    if (!libSel.size) {
      flash($('#libMsg'), t('lib.selectFirstHint'), true);
      return;
    }
    openLibraryItems(Array.from(libSel));
  });
  $('#libDelBtn').addEventListener('click', () => {
    if (!libSel.size) {
      flash($('#libMsg'), t('lib.selectDel'), true);
      return;
    }
    deleteLibraryItems(Array.from(libSel));
  });

  $('#importOpenBtn').addEventListener('click', () => toggleImport($('#importPane').hidden));
  $('#importCancel').addEventListener('click', () => toggleImport(false));
  $('#importGo').addEventListener('click', doImport);
  $('#importText').addEventListener('input', updateImportStat);
  $('#importCat').addEventListener('change', (e) => {
    settings.importCatId = e.target.value;
    saveSettings();
  });
  $('#importPaste').addEventListener('click', async () => {
    try {
      const txt = await navigator.clipboard.readText();
      if (!txt) {
        flash($('#importMsg'), t('imp.pasteEmpty'), true);
        return;
      }
      $('#importText').value = txt;
      updateImportStat();
      flash($('#importMsg'), t('imp.pasted'));
    } catch (e) {
      flash($('#importMsg'), t('imp.pasteFail'), true);
      $('#importText').focus();
    }
  });

  /* 后台消息 */
  chrome.runtime.onMessage.addListener((msg) => {
    if (!msg) return;
    if (msg.type === 'OPEN_PROGRESS') {
      flash($('#openMsg'), t('open.opening', { d: msg.done, n: msg.total }));
    } else if (msg.type === 'OPEN_DONE') {
      flash($('#openMsg'), t('open.doneMsg', { n: msg.total }));
    } else if (msg.type === 'LIB_CHANGED') {
      loadLibrary().then(() => {
        renderCatChips();
        renderLibrary();
        fillSaveCat();
      });
    }
  });

  /* 右键菜单刚加进来的网址 */
  const { libPing } = await chrome.storage.local.get('libPing');
  if (libPing) {
    chrome.storage.local.set({ libPing: 0 });
    switchTab('library');
  }

  /* 快捷键 Alt+V 唤起 */
  const { pendingPaste } = await chrome.storage.local.get('pendingPaste');
  if (pendingPaste) {
    chrome.storage.local.set({ pendingPaste: false });
    switchTab('open');
    try {
      const txt = await navigator.clipboard.readText();
      if (txt) {
        $('#urls').value = txt;
        settings.urlsText = txt;
        saveSettings();
        updateOpenCount();
      }
    } catch (e) {
      /* 需要用户点“粘贴” */
    }
    $('#urls').focus();
  } else {
    await refreshTabs();
  }

  renderCatChips();
  renderLibrary();
}

document.addEventListener('DOMContentLoaded', init);
