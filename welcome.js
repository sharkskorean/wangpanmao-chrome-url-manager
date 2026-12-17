/* 安装成功页：文案 + 广告位配置都在这里，改内容只动这个文件 */
(function () {
  /* ======================= 广告 / 推荐位配置 =======================
     改这里就能换广告：
     - banner：顶部大横幅（1 个）
     - cards：下面 4 个小卡片，url 为空时渲染成不可点的「占位」卡片
     注意：这里是扩展自己的页面，AdSense 等广告平台的代码放进来是违规的
     （AdSense 政策明确禁止在浏览器扩展里投放），会被封号 + 商店下架。
     放自家站点、自家软件、联盟链接（淘宝客 / 京东联盟之类）都没问题。
  ================================================================= */
  const ADS = {
    zh: {
      banner: {
        tag: '自家站点',
        title: '网盘猫壁纸 · 动态壁纸，全部免费',
        desc: '种类多、更新快，风景 / 星空 / 动物 / 二次元都有，看上哪张点开就能看它动起来。',
        url: 'https://wallpaper.wangpanmao.com/',
        go: '去壁纸站看看 →'
      },
      cards: [
        { ic: '🐱', title: '网盘猫主站', desc: '网盘猫出品的工具、资源与更新都在这里。', url: 'https://wangpanmao.com/' },
        { ic: '⭐', title: '本插件 GitHub', desc: '源码、更新日志、提需求 / 报 bug。', url: 'https://github.com/sharkskorean/wangpanmao-chrome-url-manager' },
        { ic: '🧰', title: '网盘猫文件夹', desc: 'Windows 速启文件夹管理器，多盘多目录一键切换。', url: 'https://wangpanmao.com/' },
        { ic: '📣', title: '这个广告位招租', desc: '想在这里放你的产品？Telegram 找我。', url: 'https://t.me/leoli2027' }
      ]
    },
    en: {
      banner: {
        tag: 'Our site',
        title: 'Wangpanmao Wallpapers — live wallpapers, all free',
        desc: 'Plenty of styles and updated often — scenery, space, animals, anime. Open any one to watch it move.',
        url: 'https://wallpaper.wangpanmao.com/',
        go: 'Browse the site →'
      },
      cards: [
        { ic: '🐱', title: 'Wangpanmao', desc: 'Tools and resources by the same author.', url: 'https://wangpanmao.com/' },
        { ic: '⭐', title: 'Source on GitHub', desc: 'Code, changelog, feature requests.', url: 'https://github.com/sharkskorean/wangpanmao-chrome-url-manager' },
        { ic: '🧰', title: 'Wangpanmao Folder', desc: 'A quick-launch folder manager for Windows.', url: 'https://wangpanmao.com/' },
        { ic: '📣', title: 'Ad slot available', desc: 'Want your product here? Ping me on Telegram.', url: 'https://t.me/leoli2027' }
      ]
    }
  };

  const TEXT = {
    zh: {
      title: '恭喜，安装成功！',
      sub: '网盘猫URL批量管理已就绪，工具栏点一下图标就能用。',
      start: '开始使用',
      site: '去看壁纸站',
      steps: [
        { h: '复制网址', p: '点工具栏图标 →「复制网址」，当前窗口所有标签页地址一键复制，一行一个。快捷键 Alt + C。' },
        { h: '批量打开', p: '「批量打开」里粘一堆乱七八糟的链接，自动只挑出网址，一次全开成标签页。' },
        { h: '网址收藏夹', p: '「网址库」已经放了几条壁纸站的最新壁纸，点开就看；想收别的页面右键即可。' }
      ],
      adsHead: '顺手推荐',
      adsSub: '自家站点与工具',
      foot: '网址库只存在你的浏览器本地，不上传、不联网。卸载即清空。'
    },
    en: {
      title: 'You are all set!',
      sub: 'Wangpanmao URL Batch Manager is ready — click the toolbar icon to start.',
      start: 'Start using it',
      site: 'See wallpapers',
      steps: [
        { h: 'Copy URLs', p: 'Toolbar icon → "Copy URLs" grabs every tab address in this window, one per line. Shortcut Alt + C.' },
        { h: 'Bulk open', p: 'Paste a messy pile of links into "Bulk Open" — only the URLs are kept and opened as tabs.' },
        { h: 'URL library', p: 'The library already holds a few fresh wallpapers from our site; right-click any page to save more.' }
      ],
      adsHead: 'Also from us',
      adsSub: 'Our sites and tools',
      foot: 'Everything stays in your local browser storage. Nothing is uploaded. Uninstall clears it.'
    }
  };

  function pickLang() {
    /* 支持 ?lang=en / ?lang=zh 强制语言（截图、测试用） */
    try {
      const q = new URLSearchParams(location.search).get('lang');
      if (q === 'en' || q === 'zh') return q;
    } catch (e) { /* ignore */ }
    let ui = '';
    try { ui = chrome.i18n.getUILanguage() || ''; } catch (e) { ui = ''; }
    return /^zh/i.test(ui || navigator.language || 'en') ? 'zh' : 'en';
  }

  const lang = pickLang();
  const T = TEXT[lang];
  const A = ADS[lang];
  const $ = (s) => document.querySelector(s);

  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  document.title = T.title + ' · ' + (lang === 'zh' ? '网盘猫URL批量管理' : 'Wangpanmao URL Batch Manager');

  $('#heroTitle').textContent = T.title;
  $('#heroSub').textContent = T.sub;
  $('#startBtn').textContent = T.start;
  $('#siteBtn').textContent = T.site;
  $('#footNote').textContent = T.foot;

  try {
    $('#verLine').textContent = 'v' + chrome.runtime.getManifest().version;
  } catch (e) {}

  /* 三步上手 */
  const stepsBox = $('#stepsBox');
  T.steps.forEach((s, i) => {
    const d = document.createElement('div');
    d.className = 'step';
    const n = document.createElement('span');
    n.className = 'n';
    n.textContent = String(i + 1);
    const h = document.createElement('h3');
    h.textContent = s.h;
    const p = document.createElement('p');
    p.textContent = s.p;
    d.append(n, h, p);
    stepsBox.appendChild(d);
  });

  /* 广告位 */
  const adsBox = $('#adsBox');
  const head = document.createElement('div');
  head.className = 'adsHead';
  const h2 = document.createElement('h2');
  h2.textContent = T.adsHead;
  const hs = document.createElement('span');
  hs.textContent = T.adsSub;
  head.append(h2, hs);
  adsBox.appendChild(head);

  const banner = document.createElement('a');
  banner.className = 'adBanner';
  banner.href = A.banner.url;
  banner.target = '_blank';
  banner.rel = 'noreferrer';
  const tag = document.createElement('span');
  tag.className = 'tag';
  tag.textContent = A.banner.tag;
  const bh = document.createElement('h3');
  bh.textContent = A.banner.title;
  const bp = document.createElement('p');
  bp.textContent = A.banner.desc;
  const bg = document.createElement('span');
  bg.className = 'go';
  bg.textContent = A.banner.go;
  banner.append(tag, bh, bp, bg);
  adsBox.appendChild(banner);

  const grid = document.createElement('div');
  grid.className = 'adGrid';
  A.cards.forEach((c) => {
    const box = document.createElement(c.url ? 'a' : 'div');
    box.className = 'adCard' + (c.url ? '' : ' plain');
    if (c.url) {
      box.href = c.url;
      box.target = '_blank';
      box.rel = 'noreferrer';
    }
    const ic = document.createElement('div');
    ic.className = 'ic';
    ic.textContent = c.ic || '•';
    const t = document.createElement('h4');
    t.textContent = c.title;
    const p = document.createElement('p');
    p.textContent = c.desc;
    box.append(ic, t, p);
    if (c.url) {
      const u = document.createElement('span');
      u.className = 'u';
      u.textContent = c.url.replace(/^https?:\/\//, '');
      box.appendChild(u);
    }
    grid.appendChild(box);
  });
  adsBox.appendChild(grid);

  /* 按钮 */
  $('#startBtn').addEventListener('click', async () => {
    try {
      await chrome.action.openPopup();
      window.close();
    } catch (e) {
      window.close();
    }
  });
})();
