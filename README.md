# Astro Blur

A static blog theme built with Astro — posts, standalone pages, friend links, projects, and site search out of the box.

English | [中文](./README.zh.md)

![Theme Preview](./docs/preview.webp)

## Features

- **Pure Astro & Static** — Zero React/Vue runtime; ships with neutral demo content and local assets.
- **Frosted Glass Design** — Neutral-gray glass surfaces over a soft static glow, a floating header, and system fonts only.
- **Site Search** — [Pagefind](https://pagefind.app/) indexes posts, standalone pages, friend links, and projects.
- **Reading Experience** — Responsive layout, syntax highlighting, build-time Mermaid diagrams, collapsible TOC, and related posts.
- **SEO, GEO & OG** — Unified JSON-LD, build-time dynamic OG images ([Takumi](https://takumi.kane.tw/)), `/llms.txt` & `.md` endpoints, Sitemap, summary-only RSS, and Web App Manifest.
- **Multi-language** — Built-in `en` / `zh` UI with optional multi-language publishing (`locales`), `hreflang`, and one-way fallback.
- **Theme Mode & Motion** — Flash-free system / light / dark modes with restrained, reduced-motion-aware transitions.
- **Optional Comments** — [Twikoo](https://twikoo.js.org/) support, disabled by default.

## Quick Start

Requires [Bun](https://bun.sh).

```shell
npx degit Jazee6/astro-blur#main my-blog
cd my-blog
bun install
bun run dev
```

Common scripts:

| Command | Description |
| --- | --- |
| `bun run dev` | Start dev server |
| `bun run new <path> [--lang <locale>]` | Create a post under `src/content/posts/` |
| `bun run build` | Type-check, build, and generate Pagefind index |
| `bun run preview` | Preview the production build locally |

## Project Structure

```text
src/
├── content/
│   ├── posts/      # Posts (nested dirs, <lang>/ subdirs, .md / .mdx)
│   ├── pages/      # Standalone pages
│   └── data/       # Friend links and projects
└── config.ts       # Site configuration
```

## Guide

### Appearance

All colors are CSS variables in the `.light` / `.dark` blocks of `src/global.css`: `--canvas` and `--glow-1..3` (page backdrop), `--surface` / `--line` (glass cards), `--foreground` / `--muted` (text). Upgrading from 2.x? See the variable mapping in the [v3.0.0 release notes](https://github.com/Jazee6/astro-blur/releases/tag/v3.0.0).

### Configuration & Comments

Edit `src/config.ts` to configure site metadata, navigation, social links, pagination, languages, `robots`, `manifest`, and comments.

- **Site language**: Set `language` (`en` by default; supports `en` and `zh` / `zh-CN`, others fall back to `en`). Add `locales` for multi-language publishing (`/<lang>/` routes, `<lang>/` content subdirs, optional `fallbackToDefaultLocale`).
- **Comments**: Disabled by default. Set `twikooUri` to your [Twikoo](https://twikoo.js.org/) endpoint to enable (jsDelivr v1.7.19 with SRI).

### Writing Posts

```shell
bun run new hello-world                # src/content/posts/hello-world.md
bun run new notes/2026/hello           # src/content/posts/notes/2026/hello.md
bun run new notes/hello.mdx            # src/content/posts/notes/hello.mdx
bun run new hello-world --lang zh      # src/content/posts/zh/hello-world.md
```

Optional frontmatter fields:

```yaml
---
title: 你好
lang: zh                # optional, defaults to active locale
image: /cover.png       # optional, overrides auto-generated OG image
imageAlt: Cover image   # optional
---
```

> `lang` only marks the post content itself; the surrounding UI stays in the active locale.

### Standalone Pages

Markdown/MDX files under `src/content/pages/` map directly to URLs, including subdirectories (`pages/docs/guide.md` → `/docs/guide/`):

```yaml
---
title: About
description: About this site   # optional, defaults to title
comments: true                 # optional, defaults to false (requires twikooUri)
image: /about-og.png           # optional, overrides auto-generated OG image
---
```

Paths must not collide with reserved paths (`posts`, `tags`, `links`, `projects`, `og`, `og.png`, `rss.xml`, `robots.txt`, `llms.txt`, `llms-full.txt`, `manifest.json`, `404`, `pagefind`, `_astro`, sitemap, numeric pagination, or non-default locale prefixes) — conflicts fail the build.

### OG Images, GEO & Mermaid

- **OG images**: Auto-generated at build time (`1200×630` PNG) via `takumi-js` using Geist and system CJK fonts (install `fonts-noto-cjk` on Linux CI for CJK sites). Override with `siteConfig.ogImage` or frontmatter `image`.
- **GEO**: Automatically generates `/llms.txt`, `/llms-full.txt`, and per-post `/posts/<slug>.md` (plus `/<lang>/...`).
- **Mermaid**: Code blocks render at build time into light and dark SVGs via Mermaid v13 (zero client-side JS); invalid diagrams fail the build.

## Showcase

- [Hi! Jazee](https://vuiki.com)

PRs are welcome to add your site.
