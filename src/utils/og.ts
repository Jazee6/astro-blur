import {readFileSync} from "node:fs";
import {extname, resolve, sep} from "node:path";
import {chromium, type Browser, type LaunchOptions, type Page} from "playwright";
import {siteConfig, type SiteConfig} from "../config.ts";
import {getLocaleConfig, isMultiLanguage, localizePath, type I18nConfig} from "./i18n.ts";

export interface OgSiteCardInput {
    kind: "site";
    title: string;
    description: string;
    author: string;
    domain: string;
    lang: string;
    localeLabel?: string;
    avatarDataUri?: string;
}

export interface OgArticleCardInput {
    kind: "article";
    title: string;
    description?: string;
    tags?: readonly string[];
    date?: string;
    siteTitle: string;
    author: string;
    domain: string;
    lang: string;
    avatarDataUri?: string;
}

export type OgCardInput = OgSiteCardInput | OgArticleCardInput;

const MIME_BY_EXT: Record<string, string> = {
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".avif": "image/avif",
    ".gif": "image/gif",
};

const BROWSER_CANDIDATES: {name: string; launchOptions: LaunchOptions}[] = [
    {name: "Microsoft Edge", launchOptions: {channel: "msedge", headless: true, args: ["--disable-gpu"]}},
    {name: "Google Chrome", launchOptions: {channel: "chrome", headless: true, args: ["--disable-gpu"]}},
    {name: "Playwright Chromium", launchOptions: {headless: true, args: ["--disable-gpu"]}},
];

export function escapeHtml(text: string): string {
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

/**
 * 估算标题视觉宽度（CJK 字符按 1.8 倍计），用于自适应标题字号
 */
export function estimateTitleWeight(title: string): number {
    let weight = 0;
    for (const ch of title) {
        weight += /[\u3000-\u9fff\uac00-\ud7af\uff00-\uffef]/.test(ch) ? 1.8 : 1;
    }
    return weight;
}

export function getArticleTitleFontSize(title: string): number {
    const weight = estimateTitleWeight(title);
    if (weight <= 28) return 56;
    if (weight <= 48) return 48;
    return 40;
}

/**
 * 将 public/ 下的本地头像转为 data URI，便于离线截图渲染
 */
export function loadPublicImageAsDataUri(
    assetPath: string,
    publicDir: string = resolve(process.cwd(), "public"),
): string | undefined {
    if (!assetPath) return undefined;
    if (/^data:/i.test(assetPath)) return assetPath;
    if (!assetPath.startsWith("/") || assetPath.startsWith("//")) return undefined;

    const clean = assetPath.split(/[?#]/)[0].replace(/^\/+/, "");
    const baseDir = resolve(publicDir);
    const target = resolve(baseDir, clean);
    if (target !== baseDir && !target.startsWith(`${baseDir}${sep}`)) {
        return undefined;
    }

    const mime = MIME_BY_EXT[extname(target).toLowerCase()];
    if (!mime) return undefined;

    try {
        const buf = readFileSync(target);
        return `data:${mime};base64,${buf.toString("base64")}`;
    } catch {
        return undefined;
    }
}

export function getSiteOgPath(locale: string, config: I18nConfig = siteConfig): string {
    return localizePath("/og.png", locale, config);
}

export function getPostOgPath(canonicalId: string, locale: string, config: I18nConfig = siteConfig): string {
    return localizePath(`/og/posts/${canonicalId}.png`, locale, config);
}

export function getPageOgPath(canonicalId: string, locale: string, config: I18nConfig = siteConfig): string {
    return localizePath(`/og/pages/${canonicalId}.png`, locale, config);
}

function getDomainLabel(site: string | URL): string {
    try {
        return new URL(site).host;
    } catch {
        return String(site);
    }
}

export function buildSiteOgInput(
    locale: string,
    site: string | URL = siteConfig.site,
    config: SiteConfig = siteConfig,
): OgSiteCardInput {
    const localeConfig = getLocaleConfig(locale, config);
    return {
        kind: "site",
        title: localeConfig.title,
        description: localeConfig.description,
        author: localeConfig.author,
        domain: getDomainLabel(site),
        lang: localeConfig.lang,
        localeLabel: isMultiLanguage(config) ? localeConfig.label : undefined,
        avatarDataUri: loadPublicImageAsDataUri(config.avatar),
    };
}

export function buildArticleOgInput(params: {
    title: string;
    description?: string;
    tags?: readonly string[];
    pubDate?: Date;
    locale: string;
    articleLang?: string;
    site?: string | URL;
    config?: SiteConfig;
}): OgArticleCardInput {
    const config = params.config ?? siteConfig;
    const site = params.site ?? config.site;
    const localeConfig = getLocaleConfig(params.locale, config);
    const desc = params.description && params.description.trim() !== params.title.trim()
        ? params.description.trim()
        : undefined;

    return {
        kind: "article",
        title: params.title,
        description: desc,
        tags: params.tags?.slice(0, 3),
        date: params.pubDate ? params.pubDate.toISOString().slice(0, 10) : undefined,
        siteTitle: localeConfig.title,
        author: localeConfig.author,
        domain: getDomainLabel(site),
        lang: params.articleLang ?? localeConfig.lang,
        avatarDataUri: loadPublicImageAsDataUri(config.avatar),
    };
}

/**
 * 渲染 Astro Blur 极简浅色毛玻璃卡片 HTML（1200×630）
 */
export function buildOgHtml(input: OgCardInput): string {
    const baseStyles = `
        * { box-sizing: border-box; margin: 0; padding: 0; }
        html, body {
            width: 1200px;
            height: 630px;
            overflow: hidden;
            background: #f5f5f5;
            color: #0a0a0a;
            font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Hiragino Sans GB', 'Noto Sans CJK SC', 'Noto Sans SC', 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
            -webkit-font-smoothing: antialiased;
        }
        .canvas {
            position: relative;
            width: 1200px;
            height: 630px;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 46px;
            background: #f5f5f5;
        }
        .orb {
            position: absolute;
            border-radius: 9999px;
            filter: blur(88px);
            pointer-events: none;
        }
        .orb-1 {
            width: 560px;
            height: 560px;
            top: -190px;
            right: -90px;
            background: radial-gradient(circle, rgba(147, 197, 253, 0.36) 0%, rgba(196, 181, 253, 0.14) 55%, transparent 75%);
        }
        .orb-2 {
            width: 500px;
            height: 500px;
            bottom: -210px;
            left: -80px;
            background: radial-gradient(circle, rgba(165, 243, 252, 0.34) 0%, rgba(229, 229, 229, 0.25) 55%, transparent 75%);
        }
        .card {
            position: relative;
            z-index: 1;
            width: 100%;
            height: 100%;
            border-radius: 28px;
            background: rgba(255, 255, 255, 0.84);
            backdrop-filter: blur(24px) saturate(180%);
            -webkit-backdrop-filter: blur(24px) saturate(180%);
            border: 1px solid rgba(10, 10, 10, 0.06);
            box-shadow: 0 24px 60px rgba(10, 10, 10, 0.055), 0 2px 8px rgba(10, 10, 10, 0.03);
            padding: 52px 60px;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
        }
        .top-row {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 16px;
            min-height: 38px;
        }
        .badges {
            display: flex;
            align-items: center;
            gap: 10px;
            flex-wrap: nowrap;
            overflow: hidden;
        }
        .badge {
            display: inline-flex;
            align-items: center;
            padding: 7px 15px;
            border-radius: 12px;
            background: #f5f5f5;
            color: #262626;
            font-size: 19px;
            font-weight: 600;
            line-height: 1.2;
            white-space: nowrap;
        }
        .meta-text {
            color: #737373;
            font-size: 20px;
            font-weight: 500;
            font-variant-numeric: tabular-nums;
            white-space: nowrap;
        }
        .footer {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 24px;
            padding-top: 26px;
            border-top: 1px solid rgba(10, 10, 10, 0.06);
        }
        .identity {
            display: flex;
            align-items: center;
            gap: 14px;
            min-width: 0;
        }
        .avatar-sm {
            width: 44px;
            height: 44px;
            border-radius: 9999px;
            object-fit: cover;
            flex-shrink: 0;
            border: 1px solid rgba(10, 10, 10, 0.08);
        }
        .site-name {
            font-size: 22px;
            font-weight: 700;
            color: #0a0a0a;
            letter-spacing: -0.01em;
        }
        .sep {
            color: #d4d4d4;
            font-size: 20px;
        }
        .author-name {
            font-size: 20px;
            font-weight: 500;
            color: #737373;
        }
        .domain {
            font-size: 20px;
            font-weight: 500;
            color: #737373;
            letter-spacing: 0.01em;
        }
    `;

    if (input.kind === "site") {
        const avatarBlock = input.avatarDataUri
            ? `<img class="avatar-lg" src="${input.avatarDataUri}" alt="" />`
            : "";
        const localeBadge = input.localeLabel
            ? `<span class="badge">${escapeHtml(input.localeLabel)}</span>`
            : "";

        return `<!doctype html>
<html lang="${escapeHtml(input.lang)}">
<head>
<meta charset="utf-8" />
<style>
${baseStyles}
.hero {
    display: flex;
    align-items: center;
    gap: 44px;
    margin: auto 0;
}
.avatar-lg {
    width: 148px;
    height: 148px;
    border-radius: 9999px;
    object-fit: cover;
    flex-shrink: 0;
    border: 1px solid rgba(10, 10, 10, 0.08);
    box-shadow: 0 12px 32px rgba(10, 10, 10, 0.08);
}
.hero-text {
    display: flex;
    flex-direction: column;
    gap: 16px;
    min-width: 0;
}
.title {
    font-size: 72px;
    font-weight: 800;
    line-height: 1.08;
    letter-spacing: -0.03em;
    color: #0a0a0a;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
}
.desc {
    font-size: 27px;
    font-weight: 400;
    line-height: 1.48;
    color: #525252;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
}
</style>
</head>
<body>
  <div class="canvas">
    <div class="orb orb-1"></div>
    <div class="orb orb-2"></div>
    <div class="card">
      ${localeBadge ? `<div class="top-row"><div></div>${localeBadge}</div>` : ""}
      <div class="hero">
        ${avatarBlock}
        <div class="hero-text">
          <div class="title">${escapeHtml(input.title)}</div>
          <div class="desc">${escapeHtml(input.description)}</div>
        </div>
      </div>
      <div class="footer">
        <div class="identity">
          <span class="site-name">${escapeHtml(input.author)}</span>
        </div>
        <span class="domain">${escapeHtml(input.domain)}</span>
      </div>
    </div>
  </div>
</body>
</html>`;
    }

    const titleFontSize = getArticleTitleFontSize(input.title);
    const tagsHtml = (input.tags ?? [])
        .map(tag => `<span class="badge">#${escapeHtml(tag)}</span>`)
        .join("");
    const dateHtml = input.date ? `<span class="meta-text">${escapeHtml(input.date)}</span>` : "";
    const descHtml = input.description
        ? `<p class="desc">${escapeHtml(input.description)}</p>`
        : "";
    const avatarSm = input.avatarDataUri
        ? `<img class="avatar-sm" src="${input.avatarDataUri}" alt="" />`
        : "";
    const showAuthor = input.author.trim().toLowerCase() !== input.siteTitle.trim().toLowerCase();

    const hasTopRow = Boolean(tagsHtml || dateHtml);
    return `<!doctype html>
<html lang="${escapeHtml(input.lang)}">
<head>
<meta charset="utf-8" />
<style>
${baseStyles}
.article-body {
    display: flex;
    flex-direction: column;
    gap: 20px;
    margin: auto 0;
    padding: 8px 0;
}
.title {
    font-size: ${titleFontSize}px;
    font-weight: 800;
    line-height: 1.24;
    letter-spacing: -0.025em;
    color: #0a0a0a;
    display: -webkit-box;
    -webkit-line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
    word-break: break-word;
}
.desc {
    font-size: 24px;
    font-weight: 400;
    line-height: 1.55;
    color: #525252;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
}
</style>
</head>
<body>
  <div class="canvas">
    <div class="orb orb-1"></div>
    <div class="orb orb-2"></div>
    <div class="card">
      ${hasTopRow ? `<div class="top-row"><div class="badges">${tagsHtml}</div>${dateHtml}</div>` : ""}
      <div class="article-body">
        <h1 class="title">${escapeHtml(input.title)}</h1>
        ${descHtml}
      </div>
      <div class="footer">
        <div class="identity">
          ${avatarSm}
          <span class="site-name">${escapeHtml(input.siteTitle)}</span>
          ${showAuthor ? `<span class="sep">·</span><span class="author-name">${escapeHtml(input.author)}</span>` : ""}
        </div>
        <span class="domain">${escapeHtml(input.domain)}</span>
      </div>
    </div>
  </div>
</body>
</html>`;
}

let browserPromise: Promise<Browser> | undefined;
let sharedPage: Page | undefined;
let renderQueue: Promise<unknown> = Promise.resolve();
let inFlight = 0;
let idleCloseTimer: ReturnType<typeof setTimeout> | undefined;

async function launchBrowser(): Promise<Browser> {
    const failures: string[] = [];
    for (const {name, launchOptions} of BROWSER_CANDIDATES) {
        try {
            return await chromium.launch(launchOptions);
        } catch (error) {
            failures.push(`${name}: ${error instanceof Error ? error.message.split("\n")[0] : String(error)}`);
        }
    }
    throw new Error([
        "Rendering OG images needs a Chromium-based browser: install Microsoft Edge or Google Chrome,",
        "or run `bunx playwright install chromium`.",
        ...failures,
    ].join("\n"));
}

async function getSharedPage(): Promise<Page> {
    if (sharedPage && !sharedPage.isClosed()) {
        return sharedPage;
    }
    browserPromise ??= launchBrowser();
    const browser = await browserPromise;
    sharedPage = await browser.newPage({
        viewport: {width: 1200, height: 630},
        deviceScaleFactor: 1,
    });
    return sharedPage;
}

export async function closeOgBrowser(): Promise<void> {
    if (idleCloseTimer) {
        clearTimeout(idleCloseTimer);
        idleCloseTimer = undefined;
    }
    const page = sharedPage;
    const pendingBrowser = browserPromise;
    sharedPage = undefined;
    browserPromise = undefined;

    if (page && !page.isClosed()) {
        await page.close().catch(() => {});
    }
    if (pendingBrowser) {
        const browser = await pendingBrowser.catch(() => undefined);
        await browser?.close().catch(() => {});
    }
}

function scheduleIdleClose() {
    if (idleCloseTimer) clearTimeout(idleCloseTimer);
    idleCloseTimer = setTimeout(() => {
        if (inFlight === 0) {
            void closeOgBrowser();
        }
    }, 200);
    idleCloseTimer.unref?.();
}

/**
 * 复用单个无头浏览器页面，将 OG 卡片渲染为 1200×630 PNG Buffer
 */
export function renderOgImage(input: OgCardInput): Promise<Buffer> {
    inFlight++;
    if (idleCloseTimer) {
        clearTimeout(idleCloseTimer);
        idleCloseTimer = undefined;
    }

    const job = renderQueue.then(async () => {
        try {
            const page = await getSharedPage();
            await page.setContent(buildOgHtml(input), {waitUntil: "load"});
            const png = await page.screenshot({type: "png"});
            return Buffer.from(png);
        } finally {
            inFlight--;
            if (inFlight === 0) {
                scheduleIdleClose();
            }
        }
    });

    renderQueue = job.catch(() => {});
    return job;
}

export async function createOgImageResponse(input: OgCardInput): Promise<Response> {
    const png = await renderOgImage(input);
    return new Response(new Uint8Array(png), {
        headers: {
            "Content-Type": "image/png",
            "Cache-Control": "public, max-age=31536000, immutable",
        },
    });
}
