// 单文件 SPA 渲染：内嵌 JSON 数据 + 客户端侧边栏分类 + 卡片式无限滚动 + 日历视图
// 导出 renderSPA(data) 返回完整 HTML 字符串，fetch.mjs 写入 dist/index.html

// 从 URL 推断平台标签
function platformTag(url) {
    if (url.startsWith('/')) return url.split('/')[1] || 'rsshub';
    try {
        return new URL(url).hostname.replace(/^www\./, '');
    } catch {
        return '';
    }
}

// 平台主题色点（供 fetch.mjs 预计算注入 data.json）
export function platformColor(url) {
    const tag = platformTag(url);
    const map = {
        bilibili: '#fb7299', github: '#8b949e', 'github.com': '#8b949e',
        'github.blog': '#8b949e', 'int2t05.github.io': '#58a6ff',
        zhihu: '#0084ff', juejin: '#1e80ff',
        solidot: '#6e7681', v2ex: '#333', 'v2ex.com': '#333',
        sspai: '#d33a31', 'sspai.com': '#d33a31', anthropic: '#cc785c',
        'blog.cloudflare.com': '#f38020', hackernews: '#ff6600',
        'hnrss.org': '#ff6600', openai: '#10a37f', 'openai.com': '#10a37f',
        deepmind: '#4285f4', 'deepmind.google': '#4285f4',
        huggingface: '#ffd21e', 'huggingface.co': '#ffd21e',
        cnbeta: '#c92127', '36kr': '#4285ca', '36kr.com': '#4285ca',
        'rss.arxiv.org': '#b31b1b', 'machinelearning.apple.com': '#86868b',
        'developer.nvidia.com': '#76b900', 'microsoft.com': '#0078d4',
        'ai.meta.com': '#0668e1', 'aws.amazon.com': '#ff9900',
        'bair.berkeley.edu': '#003262', 'simonwillison.net': '#58a6ff',
        'lilianweng.github.io': '#58a6ff', 'karpathy.github.io': '#58a6ff',
        'jiqizhixin.com': '#0066ff', 'ithome.com': '#c92127',
        'ifanr.com': '#ce1126', 'huxiu.com': '#ff5b5b',
        'techcrunch.com': '#00c853', 'theverge.com': '#e91e63',
        'technologyreview.com': '#c8102e', 'linux.do': '#0066cc',
        'lobste.rs': '#ac2026', 'dev.to': '#0a0a0a', 'tldr.tech': '#000000',
        'react.dev': '#149eca', 'nextjs.org': '#ffffff', 'tailwindcss.com': '#38bdf8',
        'spring.io': '#6db33f', 'blog.rust-lang.org': '#dea584',
        'nodejs.org': '#5fa04e', 'tech.meituan.com': '#ffc300',
        'infoq.cn': '#1c6ad2', kubernetes: '#326ce5',
        'docker.com': '#2496ed', 'hashicorp.com': '#fff8d8',
        'databricks.com': '#ff3621', 'blog.google': '#4285f4',
        'uber.com': '#000000', 'stripe.com': '#635bff', 'discord.com': '#5865f2',
        'go.dev': '#00add8', 'blog.python.org': '#3776ab', 'figma.com': '#f24e1e',
        'fixupx.com': '#1d9bf0', 'fxtwitter.com': '#1d9bf0', 'x.com': '#1d9bf0',
        'shopify.engineering': '#7ab55c', 'postgresql.org': '#336791',
        'qbitai.com': '#1a1a2e', 'feeds.arstechnica.com': '#ff4e00',
        'research.google': '#4285f4', 'latent.space': '#7c3aed',
        'thegradient.pub': '#2266a5', 'aisnakeoil.substack.com': '#ff6719',
        'chiphuyen.com': '#e8590c', 'eugeneyan.com': '#0d7377',
        'aclanthology.org': '#b31b1b', 'jmlr.org': '#4a90d9',
        'nature.com': '#0a0a0a', 'science.org': '#0a6ebd',
        'news.mit.edu': '#8a1b1a', 'hai.stanford.edu': '#8c1515',
        'cacm.acm.org': '#00529b', 'pnas.org': '#0a6ebd',
        'reddit.com': '#ff4500', 'youtube.com': '#ff0000',
    };
    return map[tag] || '#6e7681';
}

const RSS_ICON = '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><circle cx="6" cy="18" r="2.4" fill="currentColor"/><path d="M4.5 11a8.5 8.5 0 0 1 8.5 8.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M4.5 5.5A14 14 0 0 1 18.5 19.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';

function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// 生成单文件 SPA：侧边栏分类 + 卡片式无限滚动 + 日历视图
export function renderSPA(data) {
    const dataJson = JSON.stringify(data).replace(/<\/script>/g, '<\\/script>');

    return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>RSS 订阅</title>
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(RSS_ICON.replace('currentColor', '%23b43e0b'))}">
<script>(function(){try{var t=localStorage.getItem('rss-feed-theme');if(!t){t=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}document.documentElement.dataset.theme=t;}catch(e){document.documentElement.dataset.theme='light';}})();</script>
<style>
/* 统一冷石板中性灰 + rss-feed 信号橙品牌色（Refactoring UI WCAG AA 校验） */
:root{
  --bg:#f7fbfd;--surface:#ffffff;--surface2:#eef3f6;
  --border:rgba(36,37,51,.09);--border2:rgba(36,37,51,.17);
  --text:#242533;--text2:#4b5060;--muted:#5f6576;--muted2:#5f6576;
  --accent:#b43e0b;--accent-hover:#a12b03;--accent-soft:#fff8eb;--accent-soft-text:#6b1200;--accent-on-solid:#ffffff;
  --blue:#b43e0b;--unread-bg:rgba(180,62,11,.05);
  --font-sans:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",system-ui,sans-serif;
  --font-mono:"JetBrains Mono","SF Mono",Consolas,ui-monospace,monospace;
  --sidebar-w:248px;
  color-scheme:light;
}
html[data-theme="dark"]{
  --bg:#12131e;--surface:#1a1c28;--surface2:#242533;
  --border:rgba(212,222,226,.09);--border2:rgba(212,222,226,.18);
  --text:#f7fbfd;--text2:#b3c0c6;--muted:#939ea9;--muted2:#939ea9;
  --accent:#fec864;--accent-hover:#ffe3a7;--accent-soft:#3b0500;--accent-soft-text:#ffe3a7;--accent-on-solid:#12131e;
  --blue:#fec864;--unread-bg:rgba(254,200,100,.06);
  color-scheme:dark;
}
*{margin:0;padding:0;box-sizing:border-box}
html,body{height:100%;overflow:hidden}
body{font-family:var(--font-sans);background:var(--bg);color:var(--text2);line-height:1.6;font-size:15px;-webkit-font-smoothing:antialiased}
.brand-bar{height:3px;background:var(--accent);flex-shrink:0}
.app{display:flex;height:calc(100vh - 3px)}

/* 侧边栏 */
.sidebar{position:relative;width:var(--sidebar-w);flex-shrink:0;border-right:1px solid var(--border);background:var(--surface);display:flex;flex-direction:column;overflow:hidden;transition:transform .25s ease}
.rail-resizer{position:absolute;top:0;right:0;bottom:0;width:8px;cursor:col-resize;z-index:10;touch-action:none}
.rail-resizer::after{content:"";position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:3px;height:36px;border-radius:99px;background:var(--border2);opacity:0;transition:opacity .15s,background .15s}
.rail-resizer:hover::after,.rail-resizer.is-dragging::after{opacity:1;background:var(--accent)}
body.is-resizing-rail{cursor:col-resize;user-select:none}
.sidebar-header{padding:14px 16px;border-bottom:1px solid var(--border);display:flex;align-items:center;gap:10px;flex-shrink:0}
.sidebar-header .logo{width:18px;height:18px;color:var(--accent);flex-shrink:0}
.sidebar-header h1{font-size:15px;font-weight:600;color:var(--text);letter-spacing:-.01em}
.search-wrap{padding:12px 12px 8px;flex-shrink:0}
#search{width:100%;height:34px;padding:0 10px;background:var(--bg);border:1px solid var(--border2);border-radius:8px;color:var(--text);font-size:13px;font-family:inherit;outline:none;transition:border-color .15s}
#search::placeholder{color:var(--muted)}
#search:focus-visible{border-color:var(--accent)}
.cat-list{flex:1;overflow-y:auto;padding:4px 8px}
.cat-item{display:flex;align-items:center;gap:8px;padding:7px 10px;width:100%;background:none;border:none;border-radius:8px;cursor:pointer;color:var(--text2);font-size:13px;transition:background .12s,color .12s;text-align:left;font-family:inherit}
.cat-item:hover{background:var(--surface2);color:var(--text)}
.cat-item:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}
.cat-item.active{background:var(--accent-soft);color:var(--accent-soft-text);font-weight:600}
.cat-item .dot{width:8px;height:8px;border-radius:50%;flex-shrink:0}
.cat-item .label{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cat-item .count{font-family:var(--font-mono);font-size:12px;color:var(--muted);font-variant-numeric:tabular-nums;flex-shrink:0}
.cat-item.active .count{color:var(--accent-soft-text)}
.cat-item .err-badge{font-size:11px;color:var(--accent);flex-shrink:0;margin-left:2px;font-weight:600}
.failed-sources{border-top:1px solid var(--border);padding:8px 12px;flex-shrink:0;max-height:180px;overflow-y:auto;display:none}
.failed-sources.show{display:block}
.failed-sources summary{font-size:12px;color:var(--accent);cursor:pointer;user-select:none;padding:2px 0;font-weight:500}
.failed-sources ul{list-style:none;margin-top:6px}
.failed-sources li{font-size:12px;color:var(--muted);padding:2px 0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.failed-sources li .err-src{color:var(--text2)}
.failed-sources li .err-msg{color:var(--accent);margin-left:4px}
.time-filter{padding:10px 12px;border-top:1px solid var(--border);display:flex;gap:6px;flex-shrink:0;flex-wrap:wrap}
.time-filter button{flex:1;padding:5px 8px;background:var(--bg);border:1px solid var(--border);border-radius:6px;color:var(--text2);font-size:12px;font-weight:500;cursor:pointer;transition:background .12s,color .12s,border-color .12s;font-family:inherit}
.time-filter button:hover{border-color:var(--border2);color:var(--text)}
.time-filter button:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}
.time-filter button.active{background:var(--accent);color:var(--accent-on-solid);border-color:var(--accent);font-weight:600}
.time-filter button:disabled{opacity:.45;cursor:not-allowed}

/* 内容区 */
.content{flex:1;display:flex;flex-direction:column;overflow:hidden;min-width:0;background:var(--bg)}
.content-header{padding:12px 24px;border-bottom:1px solid var(--border);background:var(--surface);display:flex;align-items:center;gap:12px;flex-shrink:0}
.menu-toggle{display:none;background:none;border:none;color:var(--text2);font-size:18px;cursor:pointer;padding:4px 6px;border-radius:6px}
.content-header h2{font-size:16px;font-weight:600;color:var(--text);letter-spacing:-.01em}
.content-header .updated{font-family:var(--font-mono);font-size:12px;color:var(--muted);margin-left:auto;font-variant-numeric:tabular-nums}
.theme-toggle{display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;background:var(--bg);border:1px solid var(--border);border-radius:8px;color:var(--text2);cursor:pointer;flex-shrink:0}
.theme-toggle:hover{border-color:var(--border2);color:var(--text)}
.theme-toggle svg{width:15px;height:15px;display:block}
.card-list{flex:1;overflow-y:auto;padding:12px 24px 32px}
.card{display:block;max-width:none;padding:12px 16px;margin-bottom:6px;background:var(--surface);border:1px solid var(--border);border-radius:10px;text-decoration:none;color:inherit;transition:border-color .12s,background .12s}
.card:hover{border-color:var(--border2);background:var(--surface)}
.card.fresh{border-left:3px solid var(--accent);padding-left:14px}
.card.unread{background:var(--surface)}
.card-row1{display:flex;align-items:baseline;gap:8px;margin-bottom:4px}
.card-row1 .dot{width:7px;height:7px;border-radius:50%;flex-shrink:0;align-self:center}
.card-row1 .src{font-size:12px;color:var(--muted);flex-shrink:0;font-weight:500;display:flex;align-items:center;gap:5px}
.card-row1 .self-badge{font-size:11px;color:var(--accent-soft-text);background:var(--accent-soft);padding:1px 6px;border-radius:9999px;font-weight:600;line-height:1.4}
.card-row1 .title{color:var(--text);font-size:15px;font-weight:500;line-height:1.45;flex:1;min-width:0;max-width:none;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.card:hover .title{color:var(--accent)}
.card.fresh .title{color:var(--text);font-weight:600}
.card:hover.fresh .title{color:var(--accent)}
.card-desc{font-size:13px;color:var(--text2);padding-left:15px;margin-top:2px;max-width:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.card-row2{font-family:var(--font-mono);font-size:12px;color:var(--muted);padding-left:15px;display:flex;gap:8px;align-items:center;margin-top:4px;font-variant-numeric:tabular-nums}
.card-row2 .cat-tag{font-family:var(--font-sans);padding:1px 8px;background:var(--surface2);color:var(--text2);border-radius:9999px;font-size:11px;font-weight:500}
.card-row2 .unread-dot{width:6px;height:6px;border-radius:50%;background:var(--accent);flex-shrink:0}
.sentinel{height:1px;min-height:1px}
.empty{padding:64px 20px;text-align:center;color:var(--muted);font-size:14px}

/* 视图切换 */
.view-toggle{display:flex;gap:2px;background:var(--bg);border:1px solid var(--border);border-radius:8px;padding:2px;flex-shrink:0}
.view-toggle button{background:none;border:none;color:var(--text2);font-size:12px;font-weight:500;padding:4px 10px;border-radius:6px;cursor:pointer;transition:background .12s,color .12s;font-family:inherit}
.view-toggle button:hover{color:var(--text)}
.view-toggle button:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}
.view-toggle button.active{background:var(--surface);color:var(--text);font-weight:600;box-shadow:0 1px 2px rgba(18,19,30,.08)}

/* 视图面板 */
.view-pane{flex:1;display:flex;flex-direction:column;overflow:hidden}
.view-pane.hidden{display:none}

/* 日历视图 */
.cal-wrap{flex:1;display:flex;flex-direction:column;overflow:hidden}
.cal-toolbar{display:flex;align-items:center;gap:8px;padding:12px 24px;border-bottom:1px solid var(--border);background:var(--surface);flex-shrink:0}
.cal-toolbar button{background:var(--bg);border:1px solid var(--border);color:var(--text2);font-size:12px;font-weight:500;padding:4px 10px;border-radius:6px;cursor:pointer;font-family:inherit}
.cal-toolbar button:hover{border-color:var(--border2);color:var(--text)}
.cal-toolbar button:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}
.cal-toolbar .cal-month-label{font-family:var(--font-mono);font-size:14px;font-weight:600;color:var(--text);margin:0 auto}
.cal-search-hint{font-size:12px;color:var(--muted);margin-left:8px}
.cal-search-hint button{background:none;border:none;color:var(--accent);cursor:pointer;font-size:12px;padding:0;font-family:inherit}
.cal-grid-wrap{padding:16px 24px;border-bottom:1px solid var(--border);flex-shrink:0;overflow-x:auto}
.cal-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;max-width:960px;margin:0 auto}
.cal-dow{text-align:center;font-size:12px;color:var(--muted);padding:4px 0;font-weight:500}
.cal-day{aspect-ratio:1;background:var(--surface);border:1px solid var(--border);border-radius:8px;padding:4px 6px;cursor:pointer;display:flex;flex-direction:column;gap:2px;transition:background .12s,border-color .12s;overflow:hidden;font-family:inherit;text-align:left}
.cal-day:hover{border-color:var(--border2);background:var(--surface2)}
.cal-day:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}
.cal-day.outside{opacity:.4}
.cal-day.today{border-color:var(--accent)}
.cal-day.sel{background:var(--accent-soft);border-color:var(--accent)}
.cal-day.empty{cursor:default}
.cal-day.empty:hover{background:var(--surface);border-color:var(--border)}
.cal-dnum{font-family:var(--font-mono);font-size:12px;color:var(--text);font-weight:500}
.cal-day.today .cal-dnum{color:var(--accent);font-weight:700}
.cal-count{font-family:var(--font-mono);font-size:11px;color:var(--muted);font-variant-numeric:tabular-nums}
.cal-dots{display:flex;gap:2px;flex-wrap:wrap;margin-top:auto}
.cal-dots span{width:5px;height:5px;border-radius:50%}
.cal-day-section{flex:1;display:flex;flex-direction:column;overflow:hidden}
.cal-day-label{padding:10px 24px;border-bottom:1px solid var(--border);font-size:13px;font-weight:500;color:var(--text2);flex-shrink:0}
.cal-day-list{flex:1;overflow-y:auto;padding:12px 24px 32px}
@media(max-width:860px){
  .content-header{padding:10px 14px}
  .card-list,.cal-day-list{padding:10px 12px 24px}
  .cal-grid{max-width:none;gap:4px}
  .cal-day{padding:3px 4px}
  .cal-dots span{width:3px;height:3px}
  .cal-grid-wrap{padding:10px 12px}
  .cal-toolbar{padding:10px 12px;gap:4px}
}

/* 移动端 */
.menu-overlay{display:none;position:fixed;inset:0;background:rgba(18,19,30,.45);z-index:40}
@media(max-width:860px){
  .sidebar{position:fixed;left:0;top:3px;bottom:0;z-index:50;transform:translateX(-100%)}
  .rail-resizer{display:none}
  .sidebar.open{transform:translateX(0)}
  .menu-toggle{display:block}
  .menu-overlay.show{display:block}
}
</style>
</head>
<body>
<div class="brand-bar" aria-hidden="true"></div>
<div class="app">
<aside class="sidebar" id="sidebar" aria-label="分类导航">
  <div class="sidebar-header">
    <span class="logo">${RSS_ICON}</span>
    <h1>RSS 订阅</h1>
  </div>
  <div class="search-wrap">
    <input id="search" placeholder="搜索标题、源名" type="search" aria-label="搜索条目">
  </div>
  <nav class="cat-list" id="cat-list" aria-label="分类列表"></nav>
  <details class="failed-sources" id="failed-sources">
    <summary></summary>
    <ul id="failed-list"></ul>
  </details>
  <div class="time-filter" id="time-filter" role="group" aria-label="时间筛选">
    <button data-time="all" class="active" type="button">全部</button>
    <button data-time="today" type="button">24h</button>
    <button data-time="week" type="button">7天</button>
    <button data-time="month" type="button">30天</button>
  </div>
</aside>
<div class="menu-overlay" id="overlay"></div>
<main class="content">
  <div class="content-header">
    <button class="menu-toggle" id="menu-toggle" aria-label="切换菜单">☰</button>
    <h2 id="header-title">全部</h2>
    <span class="updated" id="updated"></span>
    <div class="view-toggle" id="view-toggle" role="group" aria-label="视图切换">
      <button data-view="list" class="active" type="button">列表</button>
      <button data-view="calendar" type="button">日历</button>
    </div>
    <button class="theme-toggle" id="theme-toggle" type="button" aria-label="切换主题" title="切换主题"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg></button>
  </div>
  <div class="view-pane" id="list-pane">
    <div class="card-list" id="list"></div>
  </div>
  <div class="view-pane hidden" id="cal-pane">
    <div class="cal-wrap" id="cal-wrap">
      <div class="cal-toolbar">
        <button id="cal-prev" type="button" aria-label="上一月">‹</button>
        <span class="cal-month-label" id="cal-month-label"></span>
        <span class="cal-search-hint" id="cal-search-hint" style="display:none"></span>
        <button id="cal-next" type="button" aria-label="下一月">›</button>
        <button id="cal-today" type="button">今天</button>
      </div>
      <div class="cal-grid-wrap">
        <div class="cal-grid" id="cal-grid" role="grid" aria-label="日历"></div>
      </div>
      <div class="cal-day-section">
        <div class="cal-day-label" id="cal-day-label">点击日期查看条目</div>
        <div class="cal-day-list" id="cal-day-list"></div>
      </div>
    </div>
  </div>
</main>
</div>
<script>
const DATA = ${dataJson};
(function(){const b=document.getElementById('theme-toggle');if(b)b.addEventListener('click',function(){const n=document.documentElement.dataset.theme==='dark'?'light':'dark';localStorage.setItem('rss-feed-theme',n);document.documentElement.dataset.theme=n;});})();
const BATCH = 50;
const FRESH_SET = new Set(DATA.freshIds || []);
// 分类查表：渲染时按 id 取标题/主题色，模块级常量避免每次渲染重建
const CAT_NAMES = {}; for (const c of DATA.categories) CAT_NAMES[c.id] = c.title;
const CAT_COLOR = {}; for (const c of DATA.categories) CAT_COLOR[c.id] = c.color;
// 自建源：auto-trend（int2t05.github.io），前端标「自建」徽章
const SELF_BUILT = new Set(DATA.sources.filter(s => /int2t05\\.github\\.io\\/auto-trend/.test(s.url)).map(s => s.name));
const READ_KEY = 'rss-read-ids';
const READ_MAX = 2000;

// 已读状态：localStorage 持久化，点击卡片标记已读
let readSet = new Set();
try { readSet = new Set(JSON.parse(localStorage.getItem(READ_KEY) || '[]')); } catch {}
function markRead(id) {
    if (readSet.has(id)) return;
    readSet.add(id);
    if (readSet.size > READ_MAX) { const arr = [...readSet].slice(-READ_MAX); readSet = new Set(arr); }
    try { localStorage.setItem(READ_KEY, JSON.stringify([...readSet])); } catch {}
}

let state = { cat: 'all', time: 'all', search: '', shown: BATCH, view: 'list', calMonth: new Date(), calDay: new Date(), scrollPositions: {} };
const $ = id => document.getElementById(id);
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}

// 时间工具
function pad(n){return n<10?'0'+n:n}
function fmtTime(d){const dt=new Date(d);if(isNaN(dt))return'';return pad(dt.getHours())+':'+pad(dt.getMinutes())}
function fmtDate(d){const dt=new Date(d);if(isNaN(dt))return'';return pad(dt.getMonth()+1)+'-'+pad(dt.getDate())+' '+pad(dt.getHours())+':'+pad(dt.getMinutes())}
function dayKey(d){const dt=new Date(d);if(isNaN(dt))return'';return dt.getFullYear()+'-'+pad(dt.getMonth()+1)+'-'+pad(dt.getDate())}

// 时间范围过滤
function inTimeRange(d,range){
  if(range==='all')return true;
  const ts=new Date(d).getTime();if(isNaN(ts))return false;
  const now=Date.now();
  if(range==='today')return now-ts<86400000;
  if(range==='week')return now-ts<604800000;
  if(range==='month')return now-ts<2592000000;
  return true;
}

// 过滤条目
function filtered(){
  let items=DATA.items;
  if(state.cat!=='all')items=items.filter(it=>it.category===state.cat);
  if(state.search){const q=state.search.toLowerCase();items=items.filter(it=>it.title.toLowerCase().includes(q)||it.source.toLowerCase().includes(q))}
  items=items.filter(it=>inTimeRange(it.pubDate,state.time));
  return items;
}

// 渲染侧边栏分类列表 + 失败源折叠区
function renderSidebar(){
  const counts={all:DATA.items.length};
  const errCounts={all:0};
  for(const c of DATA.categories){counts[c.id]=0;errCounts[c.id]=0}
  for(const it of DATA.items)if(counts[it.category]!==undefined)counts[it.category]++;
  for(const s of DATA.sources)if(s.error&&errCounts[s.category]!==undefined)errCounts[s.category]++;

  let html='<button class="cat-item'+(state.cat==='all'?' active':'')+'" data-cat="all" type="button"'+(state.cat==='all'?' aria-current="true"':'')+'><span class="dot" style="background:var(--accent)"></span><span class="label">全部</span><span class="count">'+counts.all+'</span></button>';
  for(const c of DATA.categories){
    const errBadge=errCounts[c.id]>0?'<span class="err-badge" title="'+errCounts[c.id]+' 个源失败">异常 '+errCounts[c.id]+'</span>':'';
    html+='<button class="cat-item'+(state.cat===c.id?' active':'')+'" data-cat="'+c.id+'" type="button"'+(state.cat===c.id?' aria-current="true"':'')+'><span class="dot" style="background:'+esc(c.color)+'"></span><span class="label">'+esc(c.title)+'</span><span class="count">'+(counts[c.id]||0)+'</span>'+errBadge+'</button>';
  }
  $('cat-list').innerHTML=html;
  $('cat-list').querySelectorAll('.cat-item').forEach(el=>{
    el.addEventListener('click',()=>{
      const prev=state.cat;
      saveScroll(prev);
      state.cat=el.dataset.cat;state.shown=BATCH;render();
      location.hash=state.cat==='all'?'':state.cat;
      closeSidebar();
    });
  });

  // 失败源折叠区
  const failed=DATA.sources.filter(s=>s.error);
  const fs=$('failed-sources');
  if(failed.length){
    fs.classList.add('show');
    fs.querySelector('summary').textContent=failed.length+' 个源失败';
    $('failed-list').innerHTML=failed.map(s=>'<li><span class="err-src">'+esc(s.name)+'</span><span class="err-msg">'+esc(s.error.slice(0,60))+'</span></li>').join('');
  }else{
    fs.classList.remove('show');
  }
}

// 渲染卡片列表（无限滚动）
let scrollObserver=null;
function renderList(){
  const items=filtered();
  const catTitle=state.cat==='all'?'全部':(DATA.categories.find(c=>c.id===state.cat)||{}).title||'全部';
  const timeLabel={all:'',today:'24h · ',week:'7天 · ',month:'30天 · '}[state.time];
  $('header-title').textContent=timeLabel+catTitle+' · '+items.length+' 条';
  $('updated').textContent=DATA.items.length+' 条 · '+DATA.updated;

  if(items.length===0){$('list').innerHTML='<div class="empty">无匹配条目</div>';return}
  const visible=items.slice(0,state.shown);
  const now=Date.now();
  let html='';
  for(const it of visible){
    const isFresh=(now-new Date(it.pubDate).getTime())<86400000;
    const isUnread=FRESH_SET.has(it.id)&&!readSet.has(it.id);
    const t=new Date(it.pubDate);
    const timeStr=now-t.getTime()<86400000?fmtTime(it.pubDate):fmtDate(it.pubDate);
    const cls=['card'];
    if(isFresh)cls.push('fresh');
    if(isUnread)cls.push('unread');
    const desc=it.description?'<div class="card-desc">'+esc(it.description)+'</div>':'';
    html+='<a class="'+cls.join(' ')+'" href="'+esc(it.link)+'" target="_blank" rel="noopener" data-id="'+esc(it.id)+'">'+
      '<div class="card-row1"><span class="dot" style="background:'+(it.sourceColor||'#6e7681')+'"></span><span class="src">'+esc(it.source)+(SELF_BUILT.has(it.source)?'<span class="self-badge">自建</span>':'')+'</span><span class="title">'+esc(it.title)+'</span></div>'+
      desc+
      '<div class="card-row2"><span>'+timeStr+'</span>'+(isUnread?'<span class="unread-dot" title="未读"></span>':'')+(CAT_NAMES[it.category]?'<span class="cat-tag">'+esc(CAT_NAMES[it.category])+'</span>':'')+'</div></a>';
  }
  if(state.shown<items.length)html+='<div class="sentinel" id="sentinel"></div>';
  $('list').innerHTML=html;

  // 点击标记已读
  $('list').querySelectorAll('.card[data-id]').forEach(el=>{
    el.addEventListener('click',()=>markRead(el.dataset.id));
  });

  // 无限滚动：观察哨兵元素
  if(scrollObserver)scrollObserver.disconnect();
  const sentinel=$('sentinel');
  if(sentinel){
    scrollObserver=new IntersectionObserver(entries=>{
      if(entries[0].isIntersecting){state.shown+=BATCH;renderList()}
    },{root:$('list'),rootMargin:'400px'});
    scrollObserver.observe(sentinel);
  }
}

// 日历视图：按天聚合计数 + 选中日期条目列表
function calFiltered(){
  let items=DATA.items;
  if(state.cat!=='all')items=items.filter(it=>it.category===state.cat);
  if(state.search){const q=state.search.toLowerCase();items=items.filter(it=>it.title.toLowerCase().includes(q)||it.source.toLowerCase().includes(q))}
  return items;
}

function renderCalendar(){
  const items=calFiltered();
  const month=state.calMonth;
  const y=month.getFullYear(),m=month.getMonth();
  const byDay={};
  for(const it of items){const k=dayKey(it.pubDate);if(!k)continue;(byDay[k]||(byDay[k]=[])).push(it)}
  $('cal-month-label').textContent=y+'年'+(m+1)+'月';
  // 搜索状态指示
  const hint=$('cal-search-hint');
  if(state.search){
    hint.style.display='inline';
    hint.innerHTML='搜索: "'+esc(state.search)+'" <button type="button" id="cal-clear-search">清除</button>';
    $('cal-clear-search').addEventListener('click',()=>{$('search').value='';state.search='';renderCalendar();renderSidebar();});
  }else{hint.style.display='none'}
  const startOff=(new Date(y,m,1).getDay()+6)%7;
  const gridStart=new Date(y,m,1-startOff);
  const todayK=dayKey(new Date());
  const selK=state.calDay?dayKey(state.calDay):'';
  let html='';
  for(const w of ['一','二','三','四','五','六','日'])html+='<div class="cal-dow">'+w+'</div>';
  for(let i=0;i<42;i++){
    const d=new Date(gridStart.getFullYear(),gridStart.getMonth(),gridStart.getDate()+i);
    const k=dayKey(d);
    const dayItems=byDay[k]||[];
    const colors=[...new Set(dayItems.map(it=>CAT_COLOR[it.category]).filter(Boolean))].slice(0,5);
    let cls='cal-day';
    if(d.getMonth()!==m)cls+=' outside';
    if(k===todayK)cls+=' today';
    if(k===selK)cls+=' sel';
    if(!dayItems.length)cls+=' empty';
    html+='<button class="'+cls+'" data-day="'+k+'" type="button"'+(k===selK?' aria-current="true"':'')+'><div class="cal-dnum">'+d.getDate()+'</div>'+
      (dayItems.length?'<div class="cal-count">'+dayItems.length+'</div>':'')+
      (colors.length?'<div class="cal-dots">'+colors.map(c=>'<span style="background:'+c+'"></span>').join('')+'</div>':'')+
      '</button>';
  }
  $('cal-grid').innerHTML=html;
  $('cal-grid').querySelectorAll('.cal-day').forEach(el=>{
    el.addEventListener('click',()=>{
      if(el.classList.contains('empty'))return;
      const dayDate=new Date(el.dataset.day+'T00:00:00');
      // 点击 outside 日期自动跳转到对应月份
      if(el.classList.contains('outside')){
        state.calMonth=new Date(dayDate.getFullYear(),dayDate.getMonth(),1);
      }
      state.calDay=dayDate;
      renderCalendar();
    });
    el.addEventListener('keydown',e=>{
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        e.preventDefault();
        const dir=e.key==='ArrowLeft'?-1:1;
        state.calMonth=new Date(state.calMonth.getFullYear(),state.calMonth.getMonth()+dir,1);
        renderCalendar();
      }
    });
  });
  renderDayList();
}

function renderDayList(){
  if(!state.calDay){$('cal-day-label').textContent='点击日期查看条目';$('cal-day-list').innerHTML='';return}
  const k=dayKey(state.calDay);
  const items=calFiltered().filter(it=>dayKey(it.pubDate)===k);
  const d=state.calDay;
  $('cal-day-label').textContent=d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())+' · '+items.length+' 条';
  if(!items.length){$('cal-day-list').innerHTML='<div class="empty">该日无条目</div>';return}
  const now=Date.now();
  let html='';
  for(const it of items){
    const isFresh=(now-new Date(it.pubDate).getTime())<86400000;
    const isUnread=FRESH_SET.has(it.id)&&!readSet.has(it.id);
    const t=new Date(it.pubDate);
    const cls=['card'];
    if(isFresh)cls.push('fresh');
    if(isUnread)cls.push('unread');
    html+='<a class="'+cls.join(' ')+'" href="'+esc(it.link)+'" target="_blank" rel="noopener" data-id="'+esc(it.id)+'">'+
      '<div class="card-row1"><span class="dot" style="background:'+(it.sourceColor||'#6e7681')+'"></span><span class="src">'+esc(it.source)+(SELF_BUILT.has(it.source)?'<span class="self-badge">自建</span>':'')+'</span><span class="title">'+esc(it.title)+'</span></div>'+
      '<div class="card-row2"><span>'+pad(t.getHours())+':'+pad(t.getMinutes())+'</span>'+(isUnread?'<span class="unread-dot" title="未读"></span>':'')+(CAT_NAMES[it.category]?'<span class="cat-tag">'+esc(CAT_NAMES[it.category])+'</span>':'')+'</div></a>';
  }
  $('cal-day-list').innerHTML=html;
  $('cal-day-list').querySelectorAll('.card[data-id]').forEach(el=>{
    el.addEventListener('click',()=>markRead(el.dataset.id));
  });
}

// 滚动位置记忆
function saveScroll(cat){
  const list=$('list');
  if(list&&state.view==='list')state.scrollPositions[cat]=list.scrollTop;
}
function restoreScroll(){
  if(state.view!=='list')return;
  const pos=state.scrollPositions[state.cat];
  if(pos!==undefined){
    requestAnimationFrame(()=>{const list=$('list');if(list)list.scrollTop=pos;});
  }
}

function render(){
  document.querySelectorAll('.cat-item').forEach(el=>{el.classList.toggle('active',el.dataset.cat===state.cat);if(el.dataset.cat===state.cat)el.setAttribute('aria-current','true');else el.removeAttribute('aria-current')});
  document.querySelectorAll('.time-filter button').forEach(b=>b.classList.toggle('active',b.dataset.time===state.time));
  document.querySelectorAll('.view-toggle button').forEach(b=>b.classList.toggle('active',b.dataset.view===state.view));
  // 时间筛选在日历视图下禁用而非隐藏
  const tf=$('time-filter');
  const inCal=state.view==='calendar';
  tf.querySelectorAll('button').forEach(b=>{b.disabled=inCal});
  if(inCal){
    const listPane=$('list-pane'),calPane=$('cal-pane');
    listPane.classList.add('hidden');calPane.classList.remove('hidden');
    const catTitle=state.cat==='all'?'全部':(DATA.categories.find(c=>c.id===state.cat)||{}).title||'全部';
    $('header-title').textContent=catTitle+' · '+calFiltered().length+' 条';
    $('updated').textContent=DATA.items.length+' 条 · '+DATA.updated;
    renderCalendar();
  }else{
    const listPane=$('list-pane'),calPane=$('cal-pane');
    calPane.classList.add('hidden');listPane.classList.remove('hidden');
    renderList();
    restoreScroll();
  }
}

// 移动端侧边栏
function closeSidebar(){$('sidebar').classList.remove('open');$('overlay').classList.remove('show')}
function toggleSidebar(){$('sidebar').classList.toggle('open');$('overlay').classList.toggle('show')}

// 搜索防抖
let searchTimer=null;
$('search').addEventListener('input',e=>{
  clearTimeout(searchTimer);
  searchTimer=setTimeout(()=>{
    state.search=e.target.value;state.shown=BATCH;
    if(state.view==='calendar')renderCalendar();else renderList();
  },180);
});
document.querySelectorAll('.time-filter button').forEach(b=>{
  b.addEventListener('click',()=>{if(b.disabled)return;saveScroll(state.cat);state.time=b.dataset.time;state.shown=BATCH;render()});
});
document.querySelectorAll('.view-toggle button').forEach(b=>{
  b.addEventListener('click',()=>{saveScroll(state.cat);state.view=b.dataset.view;render()});
});
$('cal-prev').addEventListener('click',()=>{state.calMonth=new Date(state.calMonth.getFullYear(),state.calMonth.getMonth()-1,1);renderCalendar()});
$('cal-next').addEventListener('click',()=>{state.calMonth=new Date(state.calMonth.getFullYear(),state.calMonth.getMonth()+1,1);renderCalendar()});
$('cal-today').addEventListener('click',()=>{state.calMonth=new Date();state.calDay=new Date();renderCalendar()});
$('menu-toggle').addEventListener('click',toggleSidebar);
$('overlay').addEventListener('click',closeSidebar);

// 键盘快捷键：/ 聚焦搜索，Esc 关闭侧边栏
document.addEventListener('keydown',e=>{
  if(e.key==='/'&&e.target.tagName!=='INPUT'&&e.target.tagName!=='TEXTAREA'){
    e.preventDefault();$('search').focus();
  }
  if(e.key==='Escape')closeSidebar();
});

// 移动端左滑关闭侧边栏
let touchStartX=0;
$('overlay').addEventListener('touchstart',e=>{touchStartX=e.touches[0].clientX});
$('overlay').addEventListener('touchend',e=>{
  if(touchStartX-e.changedTouches[0].clientX>50)closeSidebar();
});

const hashCat=location.hash.slice(1);
if(hashCat&&DATA.categories.some(c=>c.id===hashCat))state.cat=hashCat;
renderSidebar();
render();

// 侧边栏拖拽调宽：双击恢复默认，宽度写入 localStorage
(function setupSidebarResize(){
  const sidebar=$('sidebar');
  if(!sidebar)return;
  const root=document.documentElement;
  const MIN=180,MAX=380,DEF=248,KEY='rf-sidebar-w';
  const clamp=v=>Math.max(MIN,Math.min(MAX,Math.round(v)));
  const apply=v=>root.style.setProperty('--sidebar-w',clamp(v)+'px');
  try{
    const saved=Number(localStorage.getItem(KEY));
    if(saved>=MIN&&saved<=MAX)apply(saved);
  }catch{}
  const handle=document.createElement('div');
  handle.className='rail-resizer';
  handle.setAttribute('role','separator');
  handle.setAttribute('aria-orientation','vertical');
  handle.title='拖动调整宽度，双击恢复默认';
  sidebar.appendChild(handle);
  handle.addEventListener('dblclick',()=>{
    apply(DEF);
    try{localStorage.removeItem(KEY)}catch{}
  });
  handle.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    e.preventDefault();
    const startX=e.clientX,startW=sidebar.getBoundingClientRect().width;
    handle.classList.add('is-dragging');
    document.body.classList.add('is-resizing-rail');
    handle.setPointerCapture(e.pointerId);
    const onMove=ev=>apply(startW+(ev.clientX-startX));
    const onUp=()=>{
      handle.classList.remove('is-dragging');
      document.body.classList.remove('is-resizing-rail');
      handle.removeEventListener('pointermove',onMove);
      handle.removeEventListener('pointerup',onUp);
      handle.removeEventListener('pointercancel',onUp);
      try{localStorage.setItem(KEY,String(Math.round(sidebar.getBoundingClientRect().width)))}catch{}
    };
    handle.addEventListener('pointermove',onMove);
    handle.addEventListener('pointerup',onUp);
    handle.addEventListener('pointercancel',onUp);
  });
})();
</script>
</body>
</html>`;
}
