// 通用 RSS 同步脚本：拉取 feed → rss-parser 解析 → 去重 → 生成单文件仪表盘
// 纯拉取架构：直链源直接 fetch，RSSHub 路由源走实例池轮换，B站路由直连 API
// 类别/源完全由 config.txt 驱动，新增/删除类别只需改 config.txt
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import Parser from 'rss-parser';
import { renderSPA, platformColor } from './render.mjs';
import { fetchBilibiliVideos } from './bilibili.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const DIST = path.join(ROOT, 'dist');
mkdirSync(DIST, { recursive: true });
// 真实浏览器 UA：Reddit 等站点对非浏览器 UA 返回 429
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36';
const parser = new Parser({ timeout: 15000, headers: { 'User-Agent': UA } });

// 读取行式配置，忽略空行与 # 注释；展开 \${VAR} 环境变量（Secret 注入，避免密钥入库）
function readLines(file) {
    return readFileSync(path.join(ROOT, file), 'utf8')
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => l && !l.startsWith('#'))
        .map((l) => l.replace(/\$\{(\w+)\}/g, (_, k) => process.env[k] || ''));
}

// 解析 config.txt：分类头 [id|标题|主题色] + 源行 名称|URL
// 返回 { categories: [{id,title,color}], groups: {id: [源]} }
function parseConfig(file) {
    const lines = readLines(file);
    const categories = [];
    const groups = {};
    let current = null;
    for (const line of lines) {
        if (line.startsWith('[') && line.endsWith(']')) {
            const parts = line.slice(1, -1).split('|').map((s) => s.trim());
            const cat = { id: parts[0], title: parts[1] || parts[0], color: parts[2] || '#6e7681' };
            categories.push(cat);
            current = cat.id;
            groups[current] = [];
            continue;
        }
        if (!current) continue;
        const [name, url] = line.split('|').map((s) => s.trim());
        if (!name || !url) continue;
        groups[current].push({ name, url });
    }
    return { categories, groups };
}

const instances = readLines('instances.txt');
const { categories: CATEGORIES, groups } = parseConfig('config.txt');

// 读取去重状态：{ url: [条目ID...] }
const statePath = path.join(DIST, 'state.json');
let state = {};
try {
    state = JSON.parse(readFileSync(statePath, 'utf8'));
} catch {
    state = {};
}
const newState = { ...state };

// 读取上一次生成页面中内嵌的 DATA.items（按 source 分组），供本轮失败源回退保留历史条目
const prevItemsBySource = new Map();
try {
    const prevHtml = readFileSync(path.join(DIST, 'index.html'), 'utf8');
    const m = prevHtml.match(/const DATA = (\{[\s\S]*?\});\r?\n\(function\(\)/);
    if (m) {
        const prevData = JSON.parse(m[1]);
        for (const it of prevData.items || []) {
            if (!it.source) continue;
            if (!prevItemsBySource.has(it.source)) prevItemsBySource.set(it.source, []);
            prevItemsBySource.get(it.source).push(it);
        }
    }
} catch {
    // 首次构建或解析失败时忽略
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// 限流并发执行，保持结果顺序：最多 concurrency 个 fn 同时运行
async function pmap(items, concurrency, fn) {
    const results = new Array(items.length);
    let next = 0;
    const worker = async () => {
        while (next < items.length) {
            const i = next++;
            results[i] = await fn(items[i]);
        }
    };
    await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, worker));
    return results;
}

// RSSHub 路由源：实例池轮换 fetch，实例间 500ms 冷却避免连续打挂
async function fetchFromRsshub(route) {
    for (const [i, base] of instances.entries()) {
        if (i > 0) await sleep(500);
        const url = base.replace(/\/$/, '') + route;
        try {
            const res = await fetch(url, { signal: AbortSignal.timeout(15000), headers: { 'User-Agent': UA } });
            if (!res.ok) continue;
            const text = await res.text();
            if (text.includes('<rss') || text.includes('<feed') || text.includes('<rdf')) return text;
        } catch {
            // 当前实例失败，尝试下一个
        }
    }
    throw new Error('RSSHub 实例池全部失败');
}

// X 源配置：FxEmbed 镜像 RSS/Atom 轮换 + 主机级 429 熔断 + 仅保留账号本人帖子
const X_MIRRORS = new Set(['fixupx.com', 'fxtwitter.com']);
const X_POST_RE = /^https?:\/\/(?:x\.com|twitter\.com|fixupx\.com|fxtwitter\.com)\/([^/?#]+)\/status\/(\d+)/i;
const xRateLimitCount = new Map();
const xBlockedHosts = new Set();

function extractXHandle(url) {
    try {
        const u = new URL(url);
        if (!X_MIRRORS.has(u.hostname.toLowerCase())) return null;
        const seg = u.pathname.split('/').filter(Boolean)[0];
        return seg || null;
    } catch {
        return null;
    }
}

function xFeedUrls(handle) {
    return [
        `https://fxtwitter.com/${handle}/feed.xml`,
        `https://fixupx.com/${handle}/feed.xml`,
        `https://fxtwitter.com/${handle}/feed.atom.xml`,
    ];
}

function normalizeParsedItems(feed) {
    return feed.items
        .map((it) => ({
            title: it.title || '(无标题)',
            link: it.link || '',
            id: it.guid || it.link || it.title,
            pubDate: it.isoDate || it.pubDate || '',
            description: (it.contentSnippet || it.summary || '').slice(0, 200),
        }))
        .filter((it) => {
            const ts = new Date(it.pubDate).getTime();
            return it.pubDate && !isNaN(ts) && ts <= Date.now() + 60000; // 过滤无效与未来条目（60s 容差）
        });
}

// 只保留链接属于该账号的本人帖子（排除转推），并统一为 x.com 永久链接
function keepOwnXPosts(items, handle) {
    const target = handle.toLowerCase();
    const own = [];
    for (const it of items) {
        const m = (it.link || '').match(X_POST_RE);
        if (!m || m[1].toLowerCase() !== target) continue;
        const canonical = `https://x.com/${m[1]}/status/${m[2]}`;
        own.push({ ...it, link: canonical, id: canonical });
    }
    return own;
}

async function fetchXItems(handle) {
    const urls = xFeedUrls(handle);
    for (let round = 0; round < 2; round++) {
        if (round > 0) await sleep(2000);
        let attempted = false;
        for (const url of urls) {
            const host = new URL(url).hostname;
            if (xBlockedHosts.has(host)) continue;
            attempted = true;
            await sleep(500);
            try {
                const res = await fetch(url, { signal: AbortSignal.timeout(15000), headers: { 'User-Agent': UA } });
                if (res.status === 429) {
                    const n = (xRateLimitCount.get(host) || 0) + 1;
                    xRateLimitCount.set(host, n);
                    if (n >= 3) {
                        xBlockedHosts.add(host);
                        console.warn(`[x] ${host} 连续 3 次 429，本轮熔断跳过`);
                    }
                    continue;
                }
                if (!res.ok) continue;
                xRateLimitCount.set(host, 0);
                const xml = await res.text();
                const feed = await parser.parseString(xml);
                const own = keepOwnXPosts(normalizeParsedItems(feed), handle);
                if (own.length > 0) return own;
            } catch {
                // 当前镜像失败，尝试下一个
            }
        }
        if (!attempted) break;
    }
    throw new Error(`X 镜像全部失败 (@${handle})`);
}

// 拉取单个源：四路分发（B站 API / X 镜像 / RSSHub 实例池 / 直链 RSS），返回条目数组
async function fetchItems(source) {
    const biliMatch = source.url.match(/^\/bilibili\/user\/video\/(\w+)/);
    if (biliMatch) return await fetchBilibiliVideos(biliMatch[1]);
    const xHandle = extractXHandle(source.url);
    if (xHandle) return await fetchXItems(xHandle);
    let xml;
    if (source.url.startsWith('/')) {
        xml = await fetchFromRsshub(source.url);
    } else if (source.url.startsWith('http')) {
        // YouTube 限流严格，3 次重试 + 2s 间隔；其他直链源 1 次重试
        const isYoutube = source.url.includes('youtube.com');
        const maxRetry = isYoutube ? 3 : 2;
        for (let attempt = 0; attempt < maxRetry; attempt++) {
            try {
                const res = await fetch(source.url, { signal: AbortSignal.timeout(15000), headers: { 'User-Agent': UA } });
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                xml = await res.text();
                break;
            } catch (e) {
                if (attempt === maxRetry - 1) throw e;
                await sleep(isYoutube ? 2000 : 1000);
            }
        }
    } else {
        throw new Error('URL 必须以 / 或 http 开头');
    }
    const feed = await parser.parseString(xml);
    return normalizeParsedItems(feed);
}

// 逐个拉取并去重，返回带 fresh 标记的结果
async function syncSource(s) {
    let items;
    try {
        items = await fetchItems(s);
    } catch (error) {
        newState[s.url] = state[s.url] || [];
        return { ...s, error: error.message, items: [], fresh: [] };
    }
    const seen = new Set(state[s.url] || []);
    const fresh = items.filter((it) => !seen.has(it.id));
    newState[s.url] = [...new Set([...fresh.map((i) => i.id), ...(state[s.url] || [])])].slice(0, 100);
    return { ...s, items, fresh };
}

// 直链源 5 并发，X 源低并发 2（防触发 FxEmbed 风控），RSSHub/B站源顺序
const allResults = {};
for (const cat of CATEGORIES) {
    const sources = groups[cat.id] || [];
    console.log(`拉取 [${cat.title}] ${sources.length} 源...`);
    const results = new Array(sources.length);
    const directIdx = [], xIdx = [], throttledIdx = [];
    sources.forEach((s, i) => {
        if (extractXHandle(s.url)) xIdx.push(i);
        else if (s.url.startsWith('http')) directIdx.push(i);
        else throttledIdx.push(i);
    });
    // 三组并行：直链 5 并发 + X 源 2 并发 + RSSHub/B站顺序
    await Promise.all([
        pmap(directIdx.map((i) => sources[i]), 5, syncSource).then((rs) => rs.forEach((r, j) => { results[directIdx[j]] = r; })),
        pmap(xIdx.map((i) => sources[i]), 2, syncSource).then((rs) => rs.forEach((r, j) => { results[xIdx[j]] = r; })),
        (async () => { for (const i of throttledIdx) results[i] = await syncSource(sources[i]); })(),
    ]);
    allResults[cat.id] = results;
}

const updated = new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' }) + ' · 每 30 分钟同步';

// 收集全量条目（按时间倒序），供客户端日历筛选与滚动加载
const categories = CATEGORIES.map((cat) => ({ ...cat, sources: allResults[cat.id] }));
const freshIds = new Set();
const allItems = [];
for (const cat of categories) {
    for (const src of cat.sources) {
        if (src.error) {
            // 本轮抓取失败时回退保留上轮成功条目，避免 X/B站等波动源整人消失
            for (const it of prevItemsBySource.get(src.name) || []) {
                if (it.category === cat.id) allItems.push(it);
            }
            continue;
        }
        for (const it of src.items) {
            if (src.fresh.some((f) => f.id === it.id)) freshIds.add(it.id);
            allItems.push({
                id: it.id, title: it.title, link: it.link,
                pubDate: it.pubDate, category: cat.id,
                source: src.name, sourceColor: platformColor(src.url),
                description: it.description || '',
            });
        }
    }
}
allItems.sort((a, b) => new Date(b.pubDate) - new Date(a.pubDate));

const data = {
    updated,
    categories: CATEGORIES.map((c) => ({ id: c.id, title: c.title, color: c.color })),
    sources: categories.flatMap((c) => c.sources.map((s) => ({ name: s.name, url: s.url, category: c.id, error: s.error || null }))),
    freshIds: [...freshIds],
    items: allItems,
};

// 生成单文件 SPA（内嵌 JSON，客户端渲染列表/日历 + 滚动加载）
writeFileSync(path.join(DIST, 'index.html'), renderSPA(data));
writeFileSync(statePath, JSON.stringify(newState, null, 2));

const totalSources = categories.reduce((s, c) => s + c.sources.length, 0);
const errors = categories.reduce((s, c) => s + c.sources.filter((b) => b.error).length, 0);
console.log(`同步完成：${totalSources} 个源，${allItems.length} 条条目，${errors} 个源失败`);
