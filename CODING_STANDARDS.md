# CODING_STANDARDS.md — rss-feed

## 模块与结构

- **ESM 与 Node 22+**：全部脚本位于 `scripts/`，使用 `.mjs` 后缀与标准 ES Modules 语法，保持零构建步骤。
- **职责单一**：
  - `scripts/fetch.mjs` 负责配置解析、并发调度、去重与流程编排；
  - `scripts/bilibili.mjs` 负责 B站 API 协议与签名；
  - `scripts/render.mjs` 负责将状态渲染为单文件静态 SPA。
- **配置驱动**：新增或调整订阅源只修改 `config.txt` / `instances.txt`，不在脚本中硬编码具体源地址或私有凭证。
- **浅改优先**：最小化变更范围，保留既有错误处理与重试机制，不引入无依据的抽象层或额外依赖。

## 安全与隐私

- 严禁在代码、日志、测试或 PR 描述中硬编码、打印或提交 Cookie、Token、私密订阅 URL（包括 `BILIBILI_COOKIE`、`FLUXSIFT_FEED_URL` 的实际值）。
- 外部 RSS/HTML 内容在嵌入单文件 SPA 时须维持现有转义与安全边界，防止 XSS 或破坏内嵌 JSON。

## 代码风格与注释

- 使用清晰、语义化的变量与函数名。
- 默认使用简洁中文注释说明模块职责、关键协议/风控约束与边界条件，避免复述显而易见的代码。
- 涉及异步抓取时须保持合理的并发上限与超时控制，避免对镜像源或上游站点造成冲击。

## 测试与验证

- 任何对 `scripts/*.mjs` 的修改，提交前必须通过 `node --check scripts/*.mjs`。
- 禁止在本地或 PR CI 中执行 `node scripts/fetch.mjs` 发起真实网络抓取或依赖 Secrets。
- 涉及渲染逻辑改动时，须在 PR 中说明离线验证方式或静态产物检查证据。

## Git 与 PR 规范

- 禁止直推 `main`；使用独立分支（如 `feat/...`、`fix/...`、`chore/...`）发起 PR。
- PR 正文按 [.github/pull_request_template.md](./.github/pull_request_template.md) 填写 `Summary`、`Evidence`、`Merge Danger`。
