# AGENTS.md — rss-feed

通用 RSS 订阅仪表盘（Node.js 22+ ESM，纯拉取零服务器架构，GitHub Actions 定时同步并部署至 GitHub Pages）。跨仓库协作、PR 与审查规范见 `../AGENTS.md` 与 [CODING_STANDARDS.md](./CODING_STANDARDS.md)。

## 关键目录与入口

- `config.txt` — 订阅源唯一配置（已移除 FluxSift）
- `instances.txt` — RSSHub 公共实例池
- `scripts/fetch.mjs` / `scripts/bilibili.mjs` / `scripts/render.mjs` — 采集、B站直连、单文件 SPA 渲染
- `dist/` — 构建与同步产物（由 `sync.yml` 自动提交与部署）
- `.github/workflows/` — `sync.yml`、`ci.yml`（Node 22 + `node --check scripts/*.mjs`）、`deep-module-audit.yml`

## 本仓硬约束

- **严禁本机执行抓取脚本**：不要在本机跑 `node scripts/fetch.mjs`（避免污染 `dist/`、触发风控）；本地仅做离线语法检查。
- **不调用 LLM**：本项目为纯 RSS/API 聚合与静态渲染管线。
- **密钥仅核对名称**：涉及 `BILIBILI_COOKIE` 时，严禁读取、打印或提交值。

## 验证命令

```bash
node --check scripts/*.mjs
```
