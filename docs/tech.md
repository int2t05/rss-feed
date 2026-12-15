# TECH · RSS 订阅仪表盘技术架构

## 1. 架构总览

```mermaid
flowchart LR
    A["config.txt 名称|URL"] --> B[GitHub Actions 每小时 :17/:47]
    B --> C{URL 类型}
    C -->|直链 http| D[fetch + rss-parser]
    C -->|RSSHub /路由| E[实例池轮换 fetch + rss-parser]
    D --> F[state.json 去重]
    E --> F
    F --> G[render.mjs 生成 index.html]
    G --> H[git push 回仓库]
    H --> I[GitHub Pages 展示]
    J["auto-trend daily.yml"] --> K["main.py + rss.py"]
    K --> L["docs/feed.xml RSS 2.0"]
    L --> D
```

**纯拉取架构**：消费端只做拉取-解析-去重-渲染，零服务。不部署 RSSHub。

**三路分发**：`fetch.mjs` 按 URL 前缀路由——`/bilibili/user/video/:uid` 走 B站 API 直连（`bilibili.mjs`，WBI 签名，配 `BILIBILI_COOKIE` 后稳定），`/` 开头的其他 RSSHub 路由走实例池轮换，`http` 开头的直链直接 fetch。B站路由独立于实例池，因公共 RSSHub 实例对 B站普遍风控。

**auto-trend RSS 输出**：auto-trend 项目每日生成 Markdown 日报的同时，通过 `scripts/rss.py` 渲染 RSS 2.0 XML（`docs/feed.xml`），GitHub Pages 公网可达。rss-feed 在 config.txt 中将其作为普通直链源拉取，无需特殊代码。

## 2. 核心组件

### 2.1 config.txt — 订阅配置

分类头 `[id|标题|主题色]` + 源行 `名称 | URL`。类别与源完全由此文件驱动，新增/删除类别只需改此文件。

**8 分类 199 源**：

| 分类 | 标题 | 源数 | 说明 |
|---|---|---|---|
| `video` | 视频 | 33 | B站学术/官方 UP + YouTube 科技频道 |
| `ai` | AI 动态 | 20 | AI 实验室博客 + 研究者博客 |
| `arxiv` | arXiv 论文 | 30 | 全 CS 分类 + 统计/物理/数学/生物 |
| `papers` | 会议/期刊 | 5 | JMLR / Nature / Science / Science Robotics / Stanford HAI |
| `tech` | 技术博客 | 22 | 顶级工程博客 + 官方语言博客 |
| `news` | 资讯媒体 | 11 | 中英文科技媒体 |
| `community` | 开发者社区 | 16 | HN/V2EX/Reddit + auto-trend 日报 |
| `x` | X 动态 | 62 | AI 实验室、核心负责人与国内外资深开发者 X 账号（FxEmbed RSS/Atom 镜像低并发拉取） |

### 2.2 instances.txt — RSSHub 实例池

公共实例列表，按成功率排序，RSSHub 路由源失败时轮换。

### 2.3 scripts/fetch.mjs — 同步核心

- 解析 config.txt 的类别与源
- 四路分发：
  - `/bilibili/user/video/:uid` → B站 API 直连（`bilibili.mjs`）
  - `fixupx.com` / `fxtwitter.com` → X 镜像通道（2 并发 + 500ms 间隔 + RSS/Atom 回退 + 429 熔断 + 仅本人帖子）
  - `/` 开头（其他 RSSHub 路由）→ 实例池轮换 fetch + rss-parser
  - `http` 开头 → 直接 fetch + rss-parser（5 并发，2 次重试；YouTube 限流严格，3 次重试 + 2s 间隔）
- 去重 key = URL，新 ID 置前合并保留 100 条
- 失败源保留旧 state，并从上轮 `dist/index.html` 回退保留该源已抓条目，避免页面闪烁清零
- 调 `render.mjs` 生成 HTML + 写 state.json

### 2.4 scripts/render.mjs — 前端渲染

单文件 SPA：`renderSPA(data)` 生成完整 HTML，内嵌 JSON 数据，客户端渲染侧边栏分类 + 卡片式列表 + 日历视图。导出 `renderSPA`/`platformColor`。

**列表视图**：
- 左侧侧边栏：搜索框 + 分类列表（源色点 + 标题 + 条目数徽章 + 失败源⚠徽章）+ 失败源折叠区 + 时间筛选（全部/24h/7天/30天）
- 主区域：头部（当前筛选 + 条目数 + 更新时间 + 视图切换）+ 卡片列表
- 卡片：源色点 + 源名 + 标题（2 行截断）+ 摘要预览 + 时间 + 分类标签 + 未读蓝点
- 24h 内条目 `.fresh` 高亮（左侧色条 + 标题橙色）；新条目 `.unread` 浅蓝背景
- 无限滚动（IntersectionObserver，每批 50 条，400px 预加载）
- 滚动位置记忆：切换分类/搜索后切回恢复 scrollTop

**日历视图**：
- 月历网格（周一到周日，今日橙色高亮、选中日蓝色描边）
- 日期格显示条目数 + 分类色点（最多 5 个）；空格半透明、outside 格可点击跳月
- 点日期下半区显示该日条目卡片；月份导航 ‹/›/今天 + 方向键 ←→ 切月
- 搜索时工具栏显示「搜索: "xxx" 清除」指示

**交互**：
- 已读状态：localStorage 持久化，点击卡片标记已读，新条目（freshIds）显示未读
- 搜索防抖（180ms），匹配标题与源名
- 键盘可达：分类项/日期均为 `<button>`，`/` 聚焦搜索，Esc 关闭侧边栏
- 暗色/浅色自适应（浅色 `--accent` 满足 WCAG AA 对比度）
- 移动端：侧边栏抽屉式 + 左滑关闭，日历色点缩到 3px

### 2.5 state.json — 去重状态

`{ url: [条目ID...] }`，仓库内提交持久化。

### 2.6 .github/workflows/sync.yml — 定时任务

定时拉取 → 提交产物并上传 Pages artifact → 独立 deploy job 发布。`sync` job 负责拉取、提交和上传，`deploy` job 通过 `needs: sync` 等待 artifact 完成后再部署；注入 `BILIBILI_COOKIE` Secret。

## 3. 通用 RSS 解析

用 `rss-parser`（RSSHub 同款 `rss-parser@3.13.0`），支持：

- RSS 2.0 / Atom / RDF 三种格式
- gzip / deflate / brotli 压缩
- Dublin Core `dc:date`
- CDATA 与实体转义

解析字段：`{ title, link, id(=guid 或 link), pubDate, description(≤200字) }`。

**为何不用自写正则**：CDATA vs 实体转义、dc:date、压缩均已由 rss-parser 处理，对齐 RSSHub 实现更稳。

## 4. 去重设计

- key：源 URL（通用唯一）
- value：条目 ID 数组（`guid` 优先，fallback `link` 末段）
- 新条目 ID 置前，`[...new Set([...fresh, ...old])].slice(0, 100)`
- 源失败：`newState[key] = state[key] || []`（保留旧）

## 5. auto-trend RSS 接入

auto-trend 项目（`https://github.com/int2t05/auto-trend`）每日通过 GitHub Actions 生成 GitHub Trending + RSS 热点的 LLM 分析日报。

**RSS 输出流程**：
1. `scripts/rss.py` 的 `render_rss_feed(daily_dir)` 扫描 `docs/daily/*.md` 生成 RSS 2.0 XML（每份日报一条 item）
2. 标题为「GitHub Trending 日报 · YYYY-MM-DD」，description 取自日报的趋势观察
3. `scripts/main.py` 在生成 Markdown 日报后重建 `docs/feed.xml` 并与日报一并提交
4. GitHub Pages 公网可达：`https://int2t05.github.io/auto-trend/feed.xml`

**rss-feed 侧**：config.txt 中 community 分类下配置为普通直链源，fetch.mjs 当作普通 RSS 2.0 处理，无需特殊代码。

## 6. X 动态接入

`config.txt` 中 `x` 分类维护 62 个 AI 实验室、核心负责人与国内外资深开发者 X 账号。`fetch.mjs` 通过 `fxtwitter.com` / `fixupx.com` 的 RSS 与 Atom 镜像低并发（2 并发 + 500ms 间隔）抓取，主机连续 3 次 429 自动本轮熔断跳过；拉取后按账号名剔除转推，并将链接与去重 ID 统一规范为 `https://x.com/<handle>/status/<id>`；单轮失败时自动回退保留上轮成功条目。

## 7. 部署

- 公开仓库 + GitHub Pages（main / root）
- 上传与部署使用独立 job；这规避 `deploy-pages` 在同一 job 紧跟 artifact 上传时的间歇性查询竞态。
- Actions：`cron: "17,47 * * * *"` + `workflow_dispatch`，每半小时运行并避开整点；GitHub 高负载时仍可能延迟或跳过。

## 8. 依赖

- `rss-parser@^3.13.0`（唯一运行时依赖）
- Node 22+（fetch、`import.meta.dirname`、`AbortSignal.timeout`）

## 9. 文件结构

```
rss-feed/
├── config.txt              # 订阅列表（7 分类 138 源，唯一配置源）
├── instances.txt           # RSSHub 实例池
├── package.json            # rss-parser 依赖
├── dist/                   # 生成产物（GitHub Pages 源）
│   ├── index.html          # 单文件 SPA（内嵌 JSON）
│   └── state.json          # 去重状态
├── .gitignore
├── LICENSE                 # MIT
├── README.md
├── docs/
│   ├── prd.md              # 产品需求
│   ├── tech.md             # 技术架构
│   └── research/           # 调研归档
└── scripts/
    ├── fetch.mjs           # 同步核心（三路分发）
    ├── bilibili.mjs        # B站 API 直连（WBI 签名）
    └── render.mjs          # 前端渲染（侧边栏 + 卡片 + 日历 + 无限滚动 + 搜索）
```

## 10. 风险与缓解

| 风险 | 缓解 |
|---|---|
| RSSHub 公共实例限流/挂 | 实例池轮换 + 失败保留旧 state |
| Actions cron 延迟 | 架构硬约束，向用户明示近实时 |
| B站 API 风控 | 配 BILIBILI_COOKIE + 3 次重试 |
| auto-trend feed 不可达 | 源失败保留旧 state，不影响其他源 |
| X 镜像偶发 404/500/429 | 2 并发 + 500ms 间隔 + RSS/Atom 镜像回退 + 主机级 429 熔断；失败保留旧 state |
