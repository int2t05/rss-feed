# RSS Feed Dashboard

English | [简体中文](README.zh-CN.md)

[![Live Site](https://img.shields.io/badge/Live-GitHub%20Pages-b43e0b?style=flat-square)](https://int2t05.github.io/rss-feed/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green?style=flat-square)](LICENSE)

Universal RSS subscription dashboard: aggregates Bilibili uploaders, YouTube channels, arXiv papers, engineering blogs, GitHub Releases, and news sites into a single static web app. Fetched at :17 and :47 every hour via GitHub Actions and hosted on GitHub Pages — zero servers required.

## Architecture

See [docs/tech.md](docs/tech.md). Pull-only, zero-server architecture:
- Direct RSS/Atom feeds are fetched concurrently (`5` workers).
- Bilibili routes use direct Bilibili API calls (WBI signing + cookie).
- Other RSSHub routes rotate across a public instance pool (`instances.txt`).
- Categories and feeds are driven solely by `config.txt`.
- The frontend (`scripts/render.mjs`) is a single-file SPA with embedded JSON, sidebar categories, list/calendar views, infinite scroll, time filters, search, light/dark theme toggle, and unread markers.

## Categories (7 Categories, 138 Feeds)

| Category | Feeds | Description |
| --- | --- | --- |
| Video | 34 | Bilibili academic/official creators + YouTube tech channels + FluxSift |
| AI News | 20 | AI lab blogs and researcher blogs |
| arXiv | 30 | CS categories + statistics, physics, math, and biology |
| Conferences / Journals | 5 | JMLR / Nature / Science / Science Robotics / Stanford HAI |
| Engineering Blogs | 22 | Engineering blogs and official language blogs |
| Tech Media | 11 | English and Chinese tech media |
| Developer Community | 16 | HN / V2EX / Reddit + `auto-trend` daily feed |

## Deployment

1. Fork this repository (GitHub Actions is free for public repos).
2. Edit `config.txt` to add subscriptions (`[category|Title|#color]` followed by `Name | URL`).
3. Enable **Settings -> Pages -> Source: GitHub Actions** (`sync.yml` deploys `dist/`).
4. Configure optional Actions Secrets:
   - `BILIBILI_COOKIE`: cookie string (including `SESSDATA`) from a logged-in `bilibili.com` session.
   - `FLUXSIFT_FEED_URL`: authenticated FluxSift RSS endpoint if using a private FluxSift instance.
5. Run the `sync` workflow manually once from the **Actions** tab.

## Local Usage

Requires Node.js 22+.

```bash
npm install
node scripts/fetch.mjs   # outputs dist/index.html and dist/state.json
```

## License

[MIT](LICENSE)
