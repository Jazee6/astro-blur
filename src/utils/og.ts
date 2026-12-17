import {existsSync, readFileSync} from "node:fs";
import {extname, resolve, sep} from "node:path";
import {Renderer} from "takumi-js/node";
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
    ".gif": "image/gif",
};

/**
 * 按平台分组探测系统 CJK 字体，避免引入额外字体包或构建期联网请求；
 * 拉丁字符优先使用 Takumi 内置的 Geist 字体。
 */
const SYSTEM_CJK_FONT_GROUPS: readonly (readonly string[])[] = [
    ["/System/Library/Fonts/PingFang.ttc"],
    ["/System/Library/Fonts/Hiragino Sans GB.ttc"],
    ["/System/Library/Fonts/STHeiti Medium.ttc", "/System/Library/Fonts/STHeiti Light.ttc"],
    [
        "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc",
        "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc",
    ],
    [
        "/usr/share/fonts/noto-cjk/NotoSansCJK-Regular.ttc",
        "/usr/share/fonts/noto-cjk/NotoSansCJK-Bold.ttc",
    ],
    [
        "/usr/share/fonts/truetype/noto/NotoSansSC-Regular.ttf",
        "/usr/share/fonts/truetype/noto/NotoSansSC-Bold.ttf",
    ],
    ["/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc"],
    ["C:\\Windows\\Fonts\\msyh.ttc", "C:\\Windows\\Fonts\\msyhbd.ttc"],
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

/**
 * 解析 Takumi 可解码的站点头像（依次尝试 avatar、manifest 图标、favicon，自动跳过不受支持的格式如 .avif）
 */
export function resolveOgAvatarDataUri(
    config: SiteConfig = siteConfig,
    publicDir: string = resolve(process.cwd(), "public"),
): string | undefined {
    const candidates: string[] = [
        config.avatar,
        ...(config.manifest?.icons?.map(icon => icon.src) ?? []),
        config.favicon,
    ];
    for (const candidate of candidates) {
        const uri = loadPublicImageAsDataUri(candidate, publicDir);
        if (uri) return uri;
    }
    return undefined;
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
        avatarDataUri: resolveOgAvatarDataUri(config),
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
        avatarDataUri: resolveOgAvatarDataUri(config),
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
            font-family: 'Geist', 'PingFang SC', 'Hiragino Sans GB', 'Noto Sans CJK SC', 'Noto Sans SC', 'Microsoft YaHei', ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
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

interface TakumiContext {
    renderer: Renderer;
    cjkFamilies: string[];
}

let takumiPromise: Promise<TakumiContext> | undefined;

function rankCjkFamily(name: string, lang: string): number {
    const lowerLang = lang.toLowerCase();
    const upperName = name.toUpperCase();
    if (lowerLang.startsWith("zh-tw") || lowerLang.startsWith("zh-hk") || lowerLang.startsWith("zh-hant")) {
        if (upperName.includes("TC") || upperName.includes("HK")) return 0;
        if (upperName.includes("SC")) return 1;
    } else if (lowerLang.startsWith("ja")) {
        if (upperName.includes("JP")) return 0;
    } else if (lowerLang.startsWith("ko")) {
        if (upperName.includes("KR")) return 0;
    } else if (upperName.includes("SC") || upperName.includes("GB")) {
        return 0;
    }
    return 2;
}

async function createTakumiContext(): Promise<TakumiContext> {
    const renderer = new Renderer();
    const families = new Set<string>();

    for (const group of SYSTEM_CJK_FONT_GROUPS) {
        const existing = group.filter(filePath => existsSync(filePath));
        if (existing.length === 0) continue;

        for (const filePath of existing) {
            try {
                const registered = await renderer.registerFont(readFileSync(filePath));
                for (const family of registered) {
                    if (family.name && !family.name.startsWith(".")) {
                        families.add(family.name);
                    }
                }
            } catch {
                // 忽略个别损坏或不受支持的字体文件，继续尝试下一组
            }
        }

        if (families.size > 0) {
            break;
        }
    }

    return {
        renderer,
        cjkFamilies: [...families],
    };
}

function getTakumiContext(): Promise<TakumiContext> {
    takumiPromise ??= createTakumiContext();
    return takumiPromise;
}

function buildFontFamilies(cjkFamilies: readonly string[], lang: string): string[] {
    const sortedCjk = [...cjkFamilies].sort((a, b) => rankCjkFamily(a, lang) - rankCjkFamily(b, lang));
    return ["Geist", ...sortedCjk];
}

/**
 * 使用 Takumi（Rust 原生引擎）将 OG 卡片直接渲染为 1200×630 PNG Buffer，无需无头浏览器
 */
export async function renderOgImage(input: OgCardInput): Promise<Buffer> {
    const {renderer, cjkFamilies} = await getTakumiContext();
    const png = await renderer.render(buildOgHtml(input), {
        width: 1200,
        height: 630,
        format: "png",
        lang: input.lang,
        fontFamilies: buildFontFamilies(cjkFamilies, input.lang),
    });
    return Buffer.from(png);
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
