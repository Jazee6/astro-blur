# Changelog

本项目的所有显著变更都记录在此文件中。

## [3.0.0] - 2026-12-25

重新设计界面：以中性灰毛玻璃为统一材质，重建信息层级、阅读宽度与对比度。

### 迁移指南

`src/config.ts` 字段、frontmatter 与 URL 均不变；只有自定义过样式的站点需要处理以下改动。

颜色变量由 RGB 三元组（`255 255 255`）改为完整颜色值，使用时不再包裹 `rgb()`，并重命名：

| 2.x 变量 | 3.0 变量 | 工具类示例 |
| --- | --- | --- |
| `--color-back`（页面底色） | `--canvas` | `bg-canvas` |
| `--color-back`（卡片内的凹陷底色） | `--well` | `bg-well` |
| `--color-base` | `--surface`（卡片）、`--overlay`（浮层） | `bg-surface`、`bg-overlay` |
| `--color-primary` | `--foreground` | `text-foreground` |
| `--color-secondary` | `--muted` | `text-muted` |
| `--color-hover` / `--color-active` | `--hover` / `--active` | `bg-hover`、`bg-active` |

- 移除工具类 `blur-global`：卡片用 `glass`，内容会从下方滚过的浮层用 `glass-live`。
- `Badge` 组件改为链接，必填 `href`，不再接受 `icon`。
- `article` 工具类只负责排版，不再与 `base-card` 写在同一元素上。

### Added

- 页面底层的中性灰静态光晕与半透明卡片；只有顶栏与搜索浮层使用实时背景模糊，避免滚动掉帧。
- 导航栏标示当前页。
- 作者卡显示 `authorBio`；小屏首页在列表上方显示作者卡。
- 搜索面板支持方向键选择，并在无结果时给出提示。
- 项目与友链页显示标题和描述；404 页提供返回首页的链接。

### Changed

- 顶栏改为悬浮玻璃条，页脚融入页面背景。
- 整页宽度由 1280px 收窄到 1088px；文章正文填满卡片，独立页面与文章卡片同宽并居中。
- 文章卡片高度自适应，描述与日期弱化，置顶以图钉图标表示。
- 日期改用本地化的中等长度格式，如 `Jul 2, 2024` / `2024年7月2日`。
- 滚动条预留固定槽位并使用透明轨道，长短页面之间切换时版面不再左右跳动。
- 默认头像与图标（`public/identity.svg`）由蓝色字母改为中性灰图形：同一个圆，一半清晰、一半隔着磨砂玻璃。
- OG 图、项目示意图与 README 预览图同步为新的中性灰风格。

### Fixed

- 深色模式次级文字在卡片上的对比度约为 3.2:1，现已达到 WCAG AA。
- 行内代码不再显示反引号，引用块不再自动添加引号，任务列表不再同时显示项目符号与复选框。
- 桌面目录的长标题不再折行。
- 不可点击的日期不再有悬停效果。

## [2.2.0] - 2026-12-17

### Added

- 构建期动态生成 `1200×630` OG 社交分享图（站点默认 `/og.png`、文章 `/og/posts/<slug>.png`、独立页面 `/og/pages/<slug>.png` 及多语言 `/<lang>/...`），采用 Astro Blur 极简浅色毛玻璃卡片风格，由 Rust 原生渲染引擎 `takumi-js` 驱动，内置 Geist 拉丁字体并按平台自动加载系统 CJK 字体；文章与独立页面 frontmatter 支持可选 `image` / `imageAlt` 覆写。
- GEO（生成式引擎优化）支持：自动生成 `/llms.txt`、`/llms-full.txt`（及各语言版本）与单篇文章原始 Markdown 端点 `/posts/<slug>.md`，并在文章页输出 `<link rel="alternate" type="text/markdown">`。
- 全面 SEO 与结构化数据增强：全站统一输出单条 `@id` 关联的 JSON-LD `@graph`（`WebSite`、`Person` + `sameAs`、`BlogPosting`、`BreadcrumbList`、`WebPage`、项目页 `ItemList`）；自动补充 `og:site_name`、`og:locale`、`og:locale:alternate`、`og:image:width/height/alt`、`article:author/tag` 与分页 `rel="prev"` / `rel="next"`。
- 动态生成 `/robots.txt`（默认屏蔽 `/pagefind/`，支持通过 `siteConfig.robots.aiCrawlers` 配置 AI 爬虫策略）与 `/manifest.json`（从 `siteConfig.manifest` 同步生成）。
- 站点地图增强：按配置动态生成多语言 `xhtml:link`，从 git 历史注入 `<lastmod>`，自动排除 `/404/` 与开启内容回退时的重复页面。
- 文章页新增「相关文章」推荐与带 `<time datetime>` 的发布/更新日期；页脚补充可见 RSS 订阅入口；HTTP 社交链接自动附加 `rel="me noopener noreferrer"`。
- 性能与可访问性优化：文章内本地/远程图片自动补全宽高以消除 CLS，首图设 `fetchpriority="high"` 其余懒加载；GFM 任务列表复选框自动注入 `aria-label`。

### Changed

- Mermaid 源代码块迁移至 Mermaid v13 原生无 DOM 构建期渲染，彻底摆脱无头浏览器依赖并显著加快构建速度。
- 统一目录路由尾斜杠（`trailingSlash: 'always'`），RSS 新增 `<atom:link rel="self">` 与文章 `<category>` 标签。
- `LocaleRedirectScript` 对常见搜索引擎与 AI 爬虫跳过客户端自动语言跳转。

### Fixed

- 修复 Twitter Card 元标签误用 `property` 导致未按规范使用 `name` 的问题。
- 修复 404 页面泄露 `canonical`/`hreflang` 与缺少 `<h1>`、分页页错误输出 `hreflang`、内容回退页 `canonical` 未指向默认语言原文及缺少 `noindex, follow` 的问题。
- 修复顶栏语言切换器图标垂直对齐偏差；为暗色 Mermaid 副本 SVG 补充 `aria-hidden="true"` 与 `data-pagefind-ignore`。

### Removed

- 移除 `playwright` 与 `mermaid-isomorphic` 依赖，本地开发与 CI 构建不再需要安装 Chromium/Edge/Chrome。
- 移除静态 `public/manifest.json` 与 `public/og-image.png`，改为构建期动态生成。

## [2.1.0] - 2026-12-15

### Added

- 多语言站点支持：在 `src/config.ts` 配置 `locales` 即可同时以多种语言发布（仅配置一种语言或省略时保持单语言模式）；默认语言无 URL 前缀且内容放在根目录，非默认语言使用 `/<lang>/` 路由前缀与 `<lang>/` 内容子目录，同规范路径自动配对互译。
- 界面文案内置中文与英文，并支持在 `locales[locale].messages` 中覆写文案或注册自定义语言包。
- 导航栏、站点元信息支持按语言配置，友链（`links.json`）与项目（`projects.json`）的 `title`/`description` 支持纯字符串或按语言映射对象。
- 顶栏新增语言切换器（多语言模式自动显示），首次访问根路径 `/` 且无手动选择记录时在客户端按 `navigator.languages` 自动跳转；手动切换后记住选择，深层链接永不跳转。
- 新增可选 `fallbackToDefaultLocale`（默认关闭，各语言严格隔离）：开启后非默认语言下缺失译文的文章与独立页面单向回退展示默认语言版本，顶部显示「暂无译文」提示并标注原文语言，同时进入目标语言的列表、站内搜索与 RSS。
- 搜索（Pagefind 按 `<html lang>` 分库）、RSS（`/rss.xml` 与 `/<lang>/rss.xml`）、标签页与文章时间线均按当前语言独立；互译内容按规范路径共享同一个 Twikoo 评论区且评论界面语言跟随当前语言；页面自动输出 `hreflang`（含 `x-default`）。
- `bun run new <filename> [--lang <locale>]` 支持直接为非默认语言创建文章到 `<lang>/` 子目录。
- 界面文案支持中文与英文，按 `siteConfig.language` 选择（按主语言子标签匹配，如 `zh-CN` 使用中文），不支持的语言回退为英文。
- 文章与独立页面 frontmatter 支持可选 `lang`，声明与当前语言不同的文章语言；BlogPosting 结构化数据输出 `inLanguage`。

### Changed

- 项目页切换为图文卡片布局，支持可选的演示地址（`url`）与源码仓库（`repo`）链接。
- 构建报错、`bun run new` 的提示与浏览器控制台日志改为英文。
- 原先固定为英文的 404、标签、友链、项目页文案改为跟随当前语言。
- 演示配置的 `language` 默认改为 `en`，演示文章改为英文；中文站点请在 `src/config.ts` 中设为 `zh`。

## [2.0.0] - 2026-10-01

全面检查与优化：修复不合法的 HTML 与交互缺陷，精简重复代码，独立页面支持嵌套，主题模式支持跟随系统，动效统一为克制的过渡体系。

### 迁移指南

- `src/config.ts`：`page_size` 改名为 `pageSize`，`twikoo_uri` 改名为 `twikooUri`。
- 独立页面路由由 `[slug]` 改为 `[...slug]`：若有页面与主题保留路径重叠（如 `links.md`、纯数字的 `2.md`），构建会失败并指出文件，需要重命名。
- 旧版本在首次访问时就会写入 `light` / `dark`，因此老读者会保留当时的配色，点击主题按钮切到「跟随系统」即可；新读者默认跟随系统。
- 移除了 `tailwindcss-animate`：如在自定义代码中用到 `animate-in` / `fade-in` 等类，请改用 `animate-fade-in` 或自行定义动画。

### Added

- 主题模式支持「跟随系统 / 浅色 / 深色」三态，单按钮循环切换；跟随系统时实时响应系统配色变化，只有手动切换后才持久化。
- 小屏（<md）文章在标题下方显示默认收起的目录。
- 独立页面支持子目录嵌套；frontmatter 新增可选 `description`（缺省使用标题）与 `comments`（默认 false）。
- 独立页面路径与保留路径（文章、标签、友链、项目、订阅源、站点地图、首页分页等）重叠时构建失败，不再静默丢弃。
- Mermaid 渲染依次尝试 Edge、Chrome 与 Playwright 自带的 Chromium，不再强制要求 Edge。
- 页面切换整页交叉淡化（CSS 跨文档 View Transitions，不支持的浏览器照常跳转）。
- 主题切换整页交叉淡化；不支持 View Transitions 时一帧内瞬时换色，不再分批变色。
- 搜索浮层与移动端菜单的打开、关闭均有过渡；移动端目录展开/收起有高度动画（支持 `interpolate-size` 的浏览器）。
- 卡片悬停 ring 渐显，评论加载完成后淡入。

### Changed

- 上一篇/下一篇改为沿文章时间线导航：「上一篇」为更早发布的文章，置顶不再影响导航顺序。
- 配置键统一为驼峰命名：`pageSize`、`twikooUri`。
- 草稿过滤与排序收敛到 `getPublishedPosts()`；图片缩放脚本收敛为 `ImageZoom` 组件；布局组件直接透传 BaseLayout 属性。
- lastModified 插件改为每篇文档只执行一次。
- 以 Tailwind 主题动画 `animate-fade-in` 替代 `tailwindcss-animate` 插件。
- 间距统一使用 flex/grid `gap`，不再使用 `space-x/y-*`。
- 动效统一为两档时长（默认 150ms、`duration-slow` 250ms）与一条缓动曲线，组件不再逐处声明 `duration-150 ease-[ease]`。
- 减少动态效果（`prefers-reduced-motion`）集中处理：关闭平滑滚动、页面切换与位移/缩放/旋转/尺寸类过渡，保留淡入淡出与颜色渐变。

### Fixed

- 移动端菜单的导航链接不再嵌套在 `<button>` 内；TOC 列表不再把 `<div>` 作为 `<ul>` 的直接子元素；主题初始化脚本移入 `<head>`。
- 在评论框等文本域或可编辑区域输入 `/` 不再误打开搜索；快捷键打开搜索时不再把 `/` 输入到搜索框。
- 手动选择的主题与浏览器 `theme-color` 保持一致。
- JSON-LD 转义 `<`，标题中的 `</script>` 不会提前结束脚本。
- 分页当前页标注 `aria-current`，社交图标链接补充可访问名称。
- 标签拒绝 `.` 与 `..`，避免生成越级的标签路径。
- 桌面目录滚动渐变与卡片背景色一致。

### Removed

- 移除未使用的 `menu-item` 样式工具类与 `tailwindcss-animate` 依赖。
- 移除 body、卡片（`base-card`）与页脚上仅用于主题渐变的 `transition-colors`，由整页交叉淡化取代。

## [1.0.0] - 2026-09-06

首个正式发布：主题定位为公开、可复用的 Astro 博客模板，演示内容与资源全部中性化。

### Added

- 为新建文章路径规则（嵌套目录、扩展名补全、越界拒绝、不覆盖）与标签规范化（大小写不敏感身份、首次拼写、计数与排序）新增 Bun 测试回归覆盖；`bun run new` 重构为可导入的纯函数模块，导入不再产生 CLI 副作用。
- 文档头新增 Web App Manifest 链接，manifest 作为中性产品资产指向本地 `public/identity.svg`。
- 头部搜索/主题按钮与搜索输入补充可访问标签，关键脚本增加空值守卫。

### Changed

- 升级依赖组合：astro 7.3.1、@astrojs/markdown-satteri 0.4.0、@astrojs/mdx 8.0.0、@astrojs/sitemap 3.7.4、@iconify-json/material-symbols 1.2.90、Tailwind CSS 4.3.3（vite 插件与 typography 0.5.20）、astro-icon 1.2.0；统一使用 caret 语义化版本范围，以 bun.lock 作为可复现锁定；pagefind 与 Tailwind 插件归入 dependencies，仅用于校验的 @astrojs/check 与 TypeScript 归入 devDependencies；移除直接的 mermaid 依赖（仅 mermaid-isomorphic 需要，保留其必需的 playwright peer）。
- 演示身份中性化：站点配置、manifest、友链、项目与示例内容不再包含个人身份信息，头像/图标/PWA 图标统一为本地字母渐变 SVG（`public/identity.svg`），示例文章图片改为本地资源；保留指向实际上游仓库的链接。
- RSS 条目仅输出发布元数据、description 摘要与原文链接，不再包含原始 Markdown 全文，MD 与 MDX 一致处理；条目顺序与站点其他列表一致（置顶优先，再按日期降序）。
- Twikoo 评论改为可选：默认不启用；启用时从 jsDelivr 以固定版本 1.7.19（带 SRI 与 crossorigin）加载官方 UMD 构建，加载或初始化失败时以「评论暂不可用」替代永久骨架并记录实际错误。
- 标签改为大小写不敏感身份：展示保留首次出现时的拼写，URL 使用规范化标识，避免 Markdown/markdown 这类重复。
- `bun run new` 支持安全的相对嵌套路径（自动创建目录、必要时补 .md、扩展名归一化为小写以匹配内容加载器、拒绝绝对路径/空段/点段跳转/越界/不支持的扩展名、绝不覆盖），用法提示更新为 Bun。
- 搜索结果改用 DOM API 构建，URL 与标题不再拼接进 HTML 字符串，保留 Pagefind 生成的高亮摘要。
- 重写中英文 README：准确描述搜索范围（文章/页面/友链/项目）、标签规则、分页与 manifest，以「纯 Astro 组件、无 React/Vue 运行时」替代误导性的「100% 原生」，并记录 Bun 命令、安全嵌套新建文章用法、配置、可选 Twikoo、Edge 要求与中性默认值。

### Fixed

- Header 不再依赖 BaseLayout 内联脚本的全局词法 `theme` 变量，主题状态经由 documentElement class/localStorage 显式传递，保留首帧无闪烁初始化，存储不可用时回退系统偏好。
- 友链页保留 links.json 声明顺序，移除构建期随机打乱。
- 合并重复的 `astro:content` 导入，移除文章标题 h1 上的无效 id。

### Removed

- 移除未实现的 `twikoo_visitors` 访问量徽章。
- 移除 About 页默认 CC BY-NC 内容许可声明。
- 移除 `getDesc` 恒等函数及调用点。
- 删除内部工作流文档 `AGENTS.md` 与 `docs/agents/**`（保留 `CONTEXT.md` 与 `docs/adr/**`）。

## [0.9.2] - 2026-09-06

### Added

- Markdown/MDX 新增 Mermaid 图支持：构建期生成亮色与暗色 SVG，随站点主题即时切换，无效图表会阻止构建。
- 示例文章新增带可访问标题和描述的 Mermaid 流程图。
- 使用 Bun 测试覆盖 Mermaid 双主题渲染、错误处理、唯一 ID 与可访问元数据。

### Changed

- 中英文 README 的快速开始命令统一改用 Bun，并注明 Mermaid 构建所需的 Microsoft Edge。

## [0.9.1] - 2026-08-22

### Changed

- 目录（TOC）从超宽屏右侧叠加层改为左侧栏样式：文章页复用 `MainLayout` 的左侧 aside 渲染目录卡片，替代原有的个人资料卡片，覆盖 ≥md 所有断点；保留激活区间指示条、区间自动滚动与上下渐变提示。
- 页面顶部间距由 `mt-20` 调整为 `mt-18`。

### Fixed

- 亮色主题下代码块背景色与白色卡片混同，现改用 `back` 底色区分。
- 文章内容列增加 `min-w-0`，修复目录移入侧栏后文章区域溢出问题。

### Removed

- 移除窄屏吸顶条「当前标题」语义（详见 `CONTEXT.md`）。

## [0.9.0] - 2026-08-21

### Added

- 新增 `Toc.astro` 目录组件：超宽屏（≥1824px）在文章右侧渲染 sticky 目录，带激活区间指示条、区间自动滚动与上下渐变提示（详见 `CONTEXT.md` 中的「激活区间」定义）。
- 移动端头部菜单改为点击式下拉，支持 `aria-expanded`、点击外部关闭与 Esc 关闭。

### Changed

- Markdown 渲染管线迁移到 Sätteri（Astro v7 默认管线）：`remarkModifiedTime` 与 `RehypeImage` 移植为 `mdast-modified-time.ts` / `hast-image.ts`，`lastModified` 语义不变（取自最后一次触及文件的 git 提交时间）。见 ADR-0001。
- 升级依赖：astro 6.4.4 → 7.2.4、@astrojs/mdx 6.0.2 → 7.0.7 等；移除 `@astrojs/markdown-remark` 与 `@astrojs/tailwind`。

### Fixed

- 带 hash 到达文章页时，图片加载导致布局变化后定位漂移，现在 `load` 后重新对齐一次。
- 头部移动端菜单由 hover 触发改为点击触发，修复触屏设备难以唤起的问题。
