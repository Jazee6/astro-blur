# Astro Blur

基于 Astro 的静态博客主题，开箱支持文章、独立页面、友链、项目与站内搜索。

[English](./README.md) | 中文

![Theme Preview](https://blog-cdn.vuiki.com/2024/07/6e7813e44dad9a35be6c42b2c2e4eb53.webp)

## 特性

- **纯静态 Astro** — 无 React/Vue 运行时，内置中性演示内容与本地资源。
- **毛玻璃设计** — 中性灰玻璃卡片叠在柔和的静态光晕上，搭配悬浮顶栏，只使用系统字体。
- **站内搜索** — 集成 [Pagefind](https://pagefind.app/)，索引文章、独立页面、友链与项目。
- **阅读体验** — 响应式布局、代码高亮、构建期 Mermaid 图、可折叠目录与相关文章。
- **SEO、GEO 与 OG** — 统一 JSON-LD、构建期动态 OG 图（[Takumi](https://takumi.kane.tw/)）、`/llms.txt` 与 `.md` 端点、Sitemap、摘要 RSS 与 Web App Manifest。
- **多语言** — 内置中英界面（`zh` / `en`），可选多语言发布（`locales`）、`hreflang` 与单向内容回退。
- **主题模式与动效** — 无闪烁的跟随系统 / 浅色 / 深色模式，搭配克制且尊重「减少动态效果」的过渡。
- **可选评论** — 支持 [Twikoo](https://twikoo.js.org/)，默认关闭。

## 快速开始

环境要求：[Bun](https://bun.sh)。

```shell
npx degit Jazee6/astro-blur#main my-blog
cd my-blog
bun install
bun run dev
```

常用命令：

| 命令 | 说明 |
| --- | --- |
| `bun run dev` | 启动开发服务器 |
| `bun run new <path> [--lang <locale>]` | 在 `src/content/posts/` 下新建文章 |
| `bun run build` | 类型检查、静态构建并生成 Pagefind 索引 |
| `bun run preview` | 本地预览构建产物 |

## 目录结构

```text
src/
├── content/
│   ├── posts/      # 文章（支持子目录、<lang>/ 语言目录与 .md / .mdx）
│   ├── pages/      # 独立页面
│   └── data/       # 友链与项目数据
└── config.ts       # 站点配置
```

## 使用指南

### 外观

所有颜色都是 `src/global.css` 中 `.light` / `.dark` 里的 CSS 变量：`--canvas` 与 `--glow-1..3`（页面底层）、`--surface` / `--line`（玻璃卡片）、`--foreground` / `--muted`（文字）。从 2.x 升级请参考 [CHANGELOG.md](./CHANGELOG.md) 中的变量对照表。

### 配置与评论

在 `src/config.ts` 中配置站点信息、导航、社交链接、分页大小、站点语言、`robots`、`manifest` 与评论：

- **站点语言**：通过 `language` 设置（默认 `en`，支持 `en` 与 `zh` / `zh-CN`，中文站点请改为 `zh`）。配置 `locales` 可启用多语言发布（`/<lang>/` 路由、`<lang>/` 内容目录、可选 `fallbackToDefaultLocale`）。
- **评论**：默认关闭。将 `twikooUri` 设为你的 [Twikoo](https://twikoo.js.org/) 部署地址即可启用（jsDelivr v1.7.19，带 SRI 校验）。

### 新建与编写文章

```shell
bun run new hello-world                # src/content/posts/hello-world.md
bun run new notes/2026/hello           # src/content/posts/notes/2026/hello.md
bun run new notes/hello.mdx            # src/content/posts/notes/hello.mdx
bun run new hello-world --lang zh      # src/content/posts/zh/hello-world.md
```

可选 frontmatter 字段：

```yaml
---
title: Hello
lang: en                # 可选，缺省为当前语言
image: /cover.png       # 可选，覆写自动生成的 OG 图
imageAlt: 封面图说明     # 可选
---
```

> `lang` 仅标注文章自身内容，周边界面保持当前语言。

### 独立页面

`src/content/pages/` 下的 Markdown/MDX 文件直接映射为 URL，支持子目录（如 `pages/docs/guide.md` → `/docs/guide/`）：

```yaml
---
title: About
description: 关于本站   # 可选，缺省使用 title
comments: true         # 可选，默认 false（需配置 twikooUri）
image: /about-og.png   # 可选，覆写自动生成的 OG 图
---
```

路径不可与保留路径冲突（`posts`、`tags`、`links`、`projects`、`og`、`og.png`、`rss.xml`、`robots.txt`、`llms.txt`、`llms-full.txt`、`manifest.json`、`404`、`pagefind`、`_astro`、站点地图、纯数字分页及非默认语言前缀），冲突时会中断构建。

### OG 图、GEO 与 Mermaid

- **OG 图**：构建期通过 `takumi-js` 自动生成 `1200×630` PNG，使用 Geist 与系统 CJK 字体（Linux CI 构建中文站点建议安装 `fonts-noto-cjk`）；可通过 `siteConfig.ogImage` 或 frontmatter `image` 覆写。
- **GEO**：自动生成 `/llms.txt`、`/llms-full.txt` 与文章 `/posts/<slug>.md`（及 `/<lang>/...`）。
- **Mermaid**：源代码块在构建期通过 Mermaid v13 预渲染为亮/暗两套 SVG（零客户端脚本），语法无效时构建会失败。

## 谁在使用 Astro Blur？

- [Hi! Jazee](https://vuiki.com)

欢迎提交 PR 添加你的站点。
