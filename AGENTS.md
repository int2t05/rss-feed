# AGENTS.md — rss-feed

通用 RSS 订阅仪表盘（Node.js 22+ ESM，纯拉取零服务器架构，GitHub Actions 定时同步并发布至 GitHub Pages）。

## 关键目录与入口

- `config.txt` — 订阅源唯一配置（`[category|Title|#color]` 与 `Name | URL`）
- `instances.txt` — RSSHub 公共实例池
- `scripts/fetch.mjs` — 同步核心：解析配置 → 分发抓取（B站 / X 镜像 / RSSHub / 直链）→ 去重 → 生成产物
- `scripts/bilibili.mjs` — B站 API 直连（WBI 签名 + Cookie）
- `scripts/render.mjs` — 单文件 SPA 渲染（输出 `dist/index.html` 与 `dist/state.json`）
- `dist/` — 构建与同步产物（`index.html`、`state.json`），由 `sync.yml` 自动提交与部署
- `.github/workflows/sync.yml` — 定时同步与 Pages 部署工作流
- `.github/workflows/ci.yml` — 离线语法检查护栏（Node 22 + `node --check scripts/*.mjs`）
- `.github/workflows/deep-module-audit.yml` — 每周热点文件只读审计

## 红线与安全边界

- **原本地目录保护红线**：严禁触碰原本地目录 `C:\Users\int2t\Desktop\Projects\Personal\rss-feed`（不得在其中执行 `pull`、`edit`、`sync` 或清理操作）；所有自动化改动应在独立干净克隆或临时工作目录中基于新分支完成。
- **严禁本机执行抓取脚本**：禁止在本机运行 `node scripts/fetch.mjs`（避免污染 `dist/`、触发风控或误耗配额）；本地仅做离线语法检查 `node --check scripts/*.mjs`。
- **不调用 LLM**：本项目为纯 RSS/API 聚合与静态渲染管线，不引入也不调用任何 LLM API。
- **密钥仅核对名称**：涉及 `FLUXSIFT_FEED_URL` 与 `BILIBILI_COOKIE` 时，仅允许核对环境变量/Secret 名称是否存在或引用位置是否正确，严禁读取、打印、日志输出或提交其值，亦不得触碰 `.env` 或任何 cookie 文件。
- **分支与 PR 纪律**：禁止直推 `main`、强推或未审合并；所有改动通过临时分支提 PR，目标分支为 `main`。

## 验证命令

```bash
node --check scripts/fetch.mjs
node --check scripts/bilibili.mjs
node --check scripts/render.mjs
```

（CI 中自动对 `scripts/*.mjs` 执行 `node --check`，绝不运行 `fetch.mjs` 或读取 Secrets。）

## 协作规范

- **编码规范**：见 [CODING_STANDARDS.md](./CODING_STANDARDS.md)
- **PR 模板**：见 [.github/pull_request_template.md](./.github/pull_request_template.md)
- **文档与 Issue**：架构与需求文档存放于 `docs/`；改动与架构/配置约束发生偏差时，须在同一 PR 同步更新对应文档。
