/* 网盘猫URL批量管理 — 多语言（自动跟随浏览器语言，可在设置里手动覆盖） */

const I18N = (() => {
  const DICT = {
    zh: {
      'app.title': '网盘猫URL批量管理',
      'brand.name': '网盘猫',
      'brand.sub': 'URL 批量管理',
      'tab.copy': '复制网址',
      'tab.open': '批量打开',
      'tab.lib': '网址库',
      'site.title': '打开网盘猫主站',

      'copy.scope': '范围',
      'copy.scopeWindow': '当前窗口',
      'copy.scopeAll': '全部窗口',
      'copy.scopeHl': '仅选中的标签',
      'copy.format': '复制内容',
      'copy.fmtText': '只复制网址（默认）',
      'copy.fmtTitle': '复制所有 · 标题 + 网址',
      'copy.fmtHtml': 'HTML 链接',
      'copy.fmtJson': 'JSON',
      'copy.fmtCustom': '自定义模板',
      'copy.tpl': '模板（$title / $url / $index）',
      'copy.onlyHttp': '只保留 http/https',
      'copy.dedupe': '去重',
      'copy.anchor': 'HTML 用标题做链接文字',
      'copy.count': '{n} 个标签',
      'copy.selSuffix': ' · 已选 {n}',
      'copy.selAll': '全选',
      'copy.selNone': '取消全选',
      'copy.refresh': '刷新',
      'copy.btn': '复制到剪贴板',
      'copy.done': '已复制 {n} 个',
      'copy.doneText': '已复制网址，一行一个',
      'copy.doneOther': '已复制',
      'copy.fail': '复制失败，请重试',
      'copy.empty': '没有可复制的网址',
      'copy.saveCatTitle': '保存到哪个分类',

      'save.btn': '保存到库',
      'save.none': '没有可保存的网址',
      'save.ok': '已保存 {n} 条到「{cat}」',
      'save.updated': '，更新 {n} 条',
      'save.emptyList': '列表是空的',

      'open.onePerLine': '网址列表 · 一行一个',
      'open.count': '{n} 个',
      'open.paste': '粘贴',
      'open.copy': '复制',
      'open.clear': '清空',
      'open.mode': '打开方式',
      'open.modeTab': '当前窗口 · 新标签页',
      'open.modeWindow': '全部开在新窗口',
      'open.modeEach': '每个网址独立窗口',
      'open.max': '数量上限（0 = 不限）',
      'open.addScheme': '自动补全 http://',
      'open.dedupe': '去重',
      'open.remember': '记住列表',
      'open.clean': '打开后移除',
      'open.btn': '全部打开',
      'open.empty': '请先粘贴至少一个网址',
      'open.opening': '正在打开 {d} / {n} …',
      'open.fail': '打开失败：{e}',
      'open.doneMsg': '已打开 {n} 个网址',
      'open.pasteEmpty': '剪贴板是空的',
      'open.pasted': '已粘贴',
      'open.pasteFail': '无法读取剪贴板，请手动 Ctrl+V',
      'open.copiedList': '已复制列表',
      'open.copyFail': '复制失败',

      'lib.search': '搜索标题或网址…',
      'lib.newCat': '新分类名',
      'lib.create': '＋ 新建',
      'lib.rename': '重命名',
      'lib.delCat': '删除分类',
      'lib.afterLabel': '网址打开后：',
      'lib.afterKeep': '保留（默认，只标记不删）',
      'lib.afterDel': '从库里删除',
      'lib.count': '{n} 条',
      'lib.countOpened': ' · 已打开 {n}',
      'lib.countSel': ' · 已选 {n}',
      'lib.openSel': '打开选中',
      'lib.openSelN': '打开选中（{n}）',
      'lib.delSel': '删除选中',
      'lib.selNone': '清空选择',
      'lib.all': '全部',
      'lib.emptyCat': '这个分类还没收藏网址',
      'lib.emptyAll': '库是空的：去「复制网址」页勾选后点「保存到库」',
      'lib.badgeOpened': '已打开 {time}',
      'lib.badgeTimes': '{n} 次',
      'lib.badgeWait': '未打开',
      'lib.rowTitle': '点一下直接打开这个网址',
      'lib.selectFirst': '先勾选要打开的网址',
      'lib.selectFirstHint': '先勾选要打开的网址（点标题可单个打开）',
      'lib.selectDel': '先勾选要删除的网址',
      'lib.openedMsg': '已打开 {n} 个',
      'lib.sep': '，',
      'lib.already': '{n} 个本来就在当前窗口开着，已直接切过去',
      'lib.kept': '仍保留在库中',
      'lib.removedSuffix': '已从库中删除',
      'lib.deletedN': '已删除 {n} 条',
      'lib.catEmptyName': '分类名不能为空',
      'lib.catDup': '已经有同名分类了',
      'lib.catCreated': '已新建分类「{cat}」',
      'lib.rewrite': '改写',
      'lib.catRenamed': '已重命名为「{cat}」',
      'lib.confirmDelCat': '确认删除「{cat}」？',
      'lib.catDeleted': '已删除分类「{cat}」及其 {n} 条网址',
      'lib.uncat': '未分类',

      'imp.head': '粘贴一大段网址（一行一个，混着文字也行，会自动只留网址）',
      'imp.stat': '识别 {n} 个网址',
      'imp.statIgnored': ' · 忽略 {m} 行',
      'imp.to': '存到',
      'imp.btn': '导入',
      'imp.paste': '粘贴剪贴板',
      'imp.cancel': '取消',
      'imp.collapse': '收起',
      'imp.none': '没识别到网址，检查一下粘贴内容',
      'imp.ok': '已导入 {n} 条到「{cat}」',
      'imp.ignored': '，忽略 {m} 行',
      'imp.dup': '，重复 {k} 条',
      'imp.allDup': '这些网址都在「{cat}」里了，没有新增',
      'imp.allDupTail': '（重复 {k} 条）',
      'imp.pasteEmpty': '剪贴板是空的',
      'imp.pasted': '已粘贴',
      'imp.pasteFail': '读不了剪贴板，请在框里手动 Ctrl+V',

      'cat.c_wallpaper': '壁纸',
      'cat.c_taobao': '淘宝',
      'cat.c_xhs': '小红书',
      'cat.c_misc': '未分类'
    },

    en: {
      'app.title': 'Wangpanmao URL Batch Manager',
      'brand.name': 'Wangpanmao',
      'brand.sub': 'URL Batch Manager',
      'tab.copy': 'Copy URLs',
      'tab.open': 'Bulk Open',
      'tab.lib': 'Library',
      'site.title': 'Open wangpanmao.com',

      'copy.scope': 'Scope',
      'copy.scopeWindow': 'Current window',
      'copy.scopeAll': 'All windows',
      'copy.scopeHl': 'Highlighted only',
      'copy.format': 'Copy as',
      'copy.fmtText': 'URLs only (default)',
      'copy.fmtTitle': 'Title + URL',
      'copy.fmtHtml': 'HTML links',
      'copy.fmtJson': 'JSON',
      'copy.fmtCustom': 'Custom template',
      'copy.tpl': 'Template ($title / $url / $index)',
      'copy.onlyHttp': 'http/https only',
      'copy.dedupe': 'Deduplicate',
      'copy.anchor': 'Use title as link text',
      'copy.count': '{n} tabs',
      'copy.selSuffix': ' · {n} selected',
      'copy.selAll': 'Select all',
      'copy.selNone': 'Clear',
      'copy.refresh': 'Refresh',
      'copy.btn': 'Copy to clipboard',
      'copy.done': 'Copied {n}',
      'copy.doneText': 'URLs copied, one per line',
      'copy.doneOther': 'Copied',
      'copy.fail': 'Copy failed, try again',
      'copy.empty': 'No URLs to copy',
      'copy.saveCatTitle': 'Which category to save into',

      'save.btn': 'Save to library',
      'save.none': 'Nothing to save',
      'save.ok': 'Saved {n} to "{cat}"',
      'save.updated': ', {n} updated',
      'save.emptyList': 'The list is empty',

      'open.onePerLine': 'URLs · one per line',
      'open.count': '{n}',
      'open.paste': 'Paste',
      'open.copy': 'Copy',
      'open.clear': 'Clear',
      'open.mode': 'Open mode',
      'open.modeTab': 'New tabs in this window',
      'open.modeWindow': 'All in a new window',
      'open.modeEach': 'One window per URL',
      'open.max': 'Max count (0 = no limit)',
      'open.addScheme': 'Add http:// if missing',
      'open.dedupe': 'Deduplicate',
      'open.remember': 'Remember the list',
      'open.clean': 'Remove after opening',
      'open.btn': 'Open all',
      'open.empty': 'Paste at least one URL first',
      'open.opening': 'Opening {d} / {n} …',
      'open.fail': 'Failed to open: {e}',
      'open.doneMsg': 'Opened {n} URLs',
      'open.pasteEmpty': 'Clipboard is empty',
      'open.pasted': 'Pasted',
      'open.pasteFail': "Can't read the clipboard — press Ctrl+V manually",
      'open.copiedList': 'List copied',
      'open.copyFail': 'Copy failed',

      'lib.search': 'Search title or URL…',
      'lib.newCat': 'New category',
      'lib.create': '+ New',
      'lib.rename': 'Rename',
      'lib.delCat': 'Delete category',
      'lib.afterLabel': 'After opening a URL:',
      'lib.afterKeep': 'Keep (default, just mark it)',
      'lib.afterDel': 'Remove from library',
      'lib.count': '{n} items',
      'lib.countOpened': ' · {n} opened',
      'lib.countSel': ' · {n} selected',
      'lib.openSel': 'Open selected',
      'lib.openSelN': 'Open selected ({n})',
      'lib.delSel': 'Delete selected',
      'lib.selNone': 'Clear selection',
      'lib.all': 'All',
      'lib.emptyCat': 'Nothing saved in this category yet',
      'lib.emptyAll': 'Library is empty — tick some tabs on "Copy URLs", then hit "Save to library"',
      'lib.badgeOpened': 'Opened {time}',
      'lib.badgeTimes': '{n}×',
      'lib.badgeWait': 'Not opened',
      'lib.rowTitle': 'Click to open this URL',
      'lib.selectFirst': 'Tick the URLs you want to open first',
      'lib.selectFirstHint': 'Tick URLs first, or click a row to open it',
      'lib.selectDel': 'Tick the URLs you want to delete first',
      'lib.openedMsg': 'Opened {n}',
      'lib.sep': ', ',
      'lib.already': '{n} were already open in this window — switched to them',
      'lib.kept': 'kept in the library',
      'lib.removedSuffix': 'removed from the library',
      'lib.deletedN': 'Deleted {n}',
      'lib.catEmptyName': 'Category name cannot be empty',
      'lib.catDup': 'A category with that name already exists',
      'lib.catCreated': 'Created category "{cat}"',
      'lib.rewrite': 'Save',
      'lib.catRenamed': 'Renamed to "{cat}"',
      'lib.confirmDelCat': 'Delete "{cat}"?',
      'lib.catDeleted': 'Deleted "{cat}" and its {n} URLs',
      'lib.uncat': 'Unsorted',

      'imp.head': 'Paste a big blob of URLs — one per line, extra text is fine, only URLs are kept',
      'imp.stat': '{n} URLs found',
      'imp.statIgnored': ' · {m} lines ignored',
      'imp.to': 'Into',
      'imp.btn': 'Import',
      'imp.paste': 'Paste clipboard',
      'imp.cancel': 'Cancel',
      'imp.collapse': 'Close',
      'imp.none': 'No URLs found — check what you pasted',
      'imp.ok': 'Imported {n} into "{cat}"',
      'imp.ignored': ', {m} lines ignored',
      'imp.dup': ', {k} duplicates',
      'imp.allDup': 'All of these are already in "{cat}" — nothing added',
      'imp.allDupTail': ' ({k} duplicates)',
      'imp.pasteEmpty': 'Clipboard is empty',
      'imp.pasted': 'Pasted',
      'imp.pasteFail': "Can't read the clipboard — paste manually",

      'cat.c_wallpaper': 'Wallpapers',
      'cat.c_taobao': 'Marketplace',
      'cat.c_xhs': 'Social',
      'cat.c_misc': 'Unsorted'
    }
  };

  let lang = 'zh';

  function detect() {
    let ui = '';
    try {
      ui = (chrome.i18n && chrome.i18n.getUILanguage && chrome.i18n.getUILanguage()) || '';
    } catch (e) {
      ui = '';
    }
    if (!ui) ui = navigator.language || 'en';
    return /^zh/i.test(ui) ? 'zh' : 'en';
  }

  /* 静态界面：选择器 → 文案键；prop = text / placeholder / title / value */
  const STATIC = [
    ['#brandName', 'brand.name'],
    ['#brandSub', 'brand.sub'],
    ['.tab[data-tab="copy"]', 'tab.copy'],
    ['.tab[data-tab="open"]', 'tab.open'],
    ['.tab[data-tab="library"] .tablabel', 'tab.lib'],
    ['#siteLink', 'site.title', 'title'],
    ['label[for="copyScope"]', 'copy.scope'],
    ['#copyScope option[value="window"]', 'copy.scopeWindow'],
    ['#copyScope option[value="all"]', 'copy.scopeAll'],
    ['#copyScope option[value="highlighted"]', 'copy.scopeHl'],
    ['label[for="copyFormat"]', 'copy.format'],
    ['#copyFormat option[value="text"]', 'copy.fmtText'],
    ['#copyFormat option[value="title-url"]', 'copy.fmtTitle'],
    ['#copyFormat option[value="html"]', 'copy.fmtHtml'],
    ['#copyFormat option[value="json"]', 'copy.fmtJson'],
    ['#copyFormat option[value="custom"]', 'copy.fmtCustom'],
    ['label[for="copyTemplate"]', 'copy.tpl'],
    ['#onlyHttpLabel', 'copy.onlyHttp'],
    ['#dedupeCopyLabel', 'copy.dedupe'],
    ['#anchorChk', 'copy.anchor'],
    ['#copySelAll', 'copy.selAll'],
    ['#refreshBtn', 'copy.refresh'],
    ['#copyBtn', 'copy.btn'],
    ['#saveCat', 'copy.saveCatTitle', 'title'],
    ['#saveLibBtn', 'save.btn'],
    ['#openListHead', 'open.onePerLine'],
    ['#pasteBtn', 'open.paste'],
    ['#copyListBtn', 'open.copy'],
    ['#clearBtn', 'open.clear'],
    ['#openListSaveBtn', 'save.btn'],
    ['label[for="openMode"]', 'open.mode'],
    ['#openMode option[value="tab"]', 'open.modeTab'],
    ['#openMode option[value="window"]', 'open.modeWindow'],
    ['#openMode option[value="each"]', 'open.modeEach'],
    ['label[for="openMax"]', 'open.max'],
    ['#addSchemeLabel', 'open.addScheme'],
    ['#dedupeOpenLabel', 'open.dedupe'],
    ['#rememberListLabel', 'open.remember'],
    ['#cleanOpenedLabel', 'open.clean'],
    ['#openBtn', 'open.btn'],
    ['#libSearch', 'lib.search', 'placeholder'],
    ['#newCatName', 'lib.newCat', 'placeholder'],
    ['#newCatBtn', 'lib.create'],
    ['#libRenameBtn', 'lib.rename'],
    ['#libDelCatBtn', 'lib.delCat'],
    ['#libAfterLabel', 'lib.afterLabel'],
    ['#libAfterKeepLabel', 'lib.afterKeep'],
    ['#libAfterDelLabel', 'lib.afterDel'],
    ['#libSelAll', 'copy.selAll'],
    ['#libSelNone', 'lib.selNone'],
    ['#importHead', 'imp.head'],
    ['#importToLabel', 'imp.to'],
    ['#importGo', 'imp.btn'],
    ['#importPaste', 'imp.paste'],
    ['#importCancel', 'imp.cancel'],
    ['#libOpenBtn', 'lib.openSel'],
    ['#libDelBtn', 'lib.delSel'],
    ['#importOpenBtn', 'imp.btn']
  ];

  function t(key, vars) {
    const d = DICT[lang] || DICT.zh;
    let s = d[key];
    if (s == null) s = DICT.zh[key];
    if (s == null) return key;
    if (vars) {
      s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? String(vars[k]) : m));
    }
    return s;
  }

  /* label 里有 checkbox/radio，只能改文字节点，不能整段 textContent 覆盖 */
  function setLabelText(node, val) {
    const last = node.lastChild;
    if (last && last.nodeType === 3) {
      last.nodeValue = ' ' + val;
      return;
    }
    node.appendChild(document.createTextNode(' ' + val));
  }

  function applyStatic(root) {
    const doc = root || document;
    for (const [sel, key, prop] of STATIC) {
      const node = doc.querySelector(sel);
      if (!node) continue;
      const val = t(key);
      if (prop === 'placeholder') node.placeholder = val;
      else if (prop === 'title') node.title = val;
      else if (prop === 'value') node.value = val;
      else if (node.tagName === 'LABEL') setLabelText(node, val);
      else node.textContent = val;
    }
    doc.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    doc.title = t('app.title');
  }

  function setLang(l) {
    lang = l === 'en' ? 'en' : 'zh';
  }

  function getLang() {
    return lang;
  }

  return { t, detect, setLang, getLang, applyStatic, DICT };
})();
