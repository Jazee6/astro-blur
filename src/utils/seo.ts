import {siteConfig, socialLinks, type SiteConfig, type SocialLink} from "../config.ts";
import {getLocaleConfig, localizePath, type I18nConfig} from "./i18n.ts";

export type JsonLdNode = Record<string, unknown>;

export interface BreadcrumbItem {
    name: string;
    url: string;
}

const TRAINING_AI_BOTS = [
    "GPTBot",
    "ClaudeBot",
    "CCBot",
    "Google-Extended",
    "Bytespider",
    "Applebot-Extended",
] as const;

const SEARCH_AI_BOTS = [
    "OAI-SearchBot",
    "PerplexityBot",
    "Claude-SearchBot",
    "ChatGPT-User",
] as const;

/**
 * 将 BCP 47 语言标签转换为 Open Graph 的 og:locale 格式（如 zh-CN -> zh_CN）
 */
export function toOgLocale(lang: string): string {
    const parts = lang.trim().split(/[-_]/).filter(Boolean);
    if (parts.length === 0) return "en";
    if (parts.length === 1) return parts[0].toLowerCase();
    return `${parts[0].toLowerCase()}_${parts[1].toUpperCase()}`;
}

/**
 * 统计正文词数（兼容中英混排：每个 CJK 字符计 1 词，连续拉丁/数字词组计 1 词）
 */
export function countWords(markdown: string | undefined): number {
    if (!markdown) return 0;
    const stripped = markdown
        .replace(/^---[\s\S]*?---\s*/, "")
        .replace(/```[\s\S]*?```/g, " ")
        .replace(/`[^`]*`/g, " ")
        .replace(/!\[[^\]]*]\([^)]*\)/g, " ")
        .replace(/\[([^\]]*)]\([^)]*\)/g, "$1")
        .replace(/<[^>]+>/g, " ");

    const cjkMatches = stripped.match(/[\u4e00-\u9fff\u3400-\u4dbf\u3040-\u30ff\uac00-\ud7af]/g);
    const nonCjk = stripped.replace(/[\u4e00-\u9fff\u3400-\u4dbf\u3040-\u30ff\uac00-\ud7af]/g, " ");
    const wordMatches = nonCjk.match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g);
    return (cjkMatches?.length ?? 0) + (wordMatches?.length ?? 0);
}

/**
 * 合并文章标签与站点关键词（大小写不敏感去重，文章标签优先）
 */
export function mergeKeywords(tags: readonly string[] | undefined, siteKeywords: string): string {
    const seen = new Set<string>();
    const result: string[] = [];
    const add = (raw: string) => {
        const trimmed = raw.trim();
        if (!trimmed) return;
        const lower = trimmed.toLowerCase();
        if (seen.has(lower)) return;
        seen.add(lower);
        result.push(trimmed);
    };
    for (const tag of tags ?? []) add(tag);
    for (const kw of siteKeywords.split(",")) add(kw);
    return result.join(", ");
}

/**
 * 提取可用于 Schema.org Person.sameAs 的外部 HTTP(S) 社交主页链接
 */
export function getSocialSameAs(links: readonly SocialLink[] = socialLinks): string[] {
    return links
        .map(link => link.url.trim())
        .filter(url => /^https?:\/\//i.test(url));
}

/**
 * 判断两个时间戳是否落在同一天（UTC 日期维度，用于决定是否额外展示更新日期）
 */
export function isSameDay(a: Date, b: Date): boolean {
    return a.toISOString().slice(0, 10) === b.toISOString().slice(0, 10);
}

/**
 * 判断图片路径是否为位图格式（适合社交卡片与富媒体，排除 SVG）
 */
export function isRasterImagePath(path: string | undefined): boolean {
    if (!path) return false;
    const clean = path.split(/[?#]/)[0].toLowerCase();
    return !clean.endsWith(".svg");
}

/**
 * 解析页面默认社交分享卡片图（优先页面指定 -> siteConfig.ogImage -> 自动生成的 /og.png）
 */
export function resolveSocialImage(
    pageImage: string | undefined,
    locale: string = siteConfig.language,
    config: Pick<SiteConfig, "ogImage" | "language" | "locales"> = siteConfig,
): string {
    if (pageImage) return pageImage;
    if (config.ogImage) return config.ogImage;
    return localizePath("/og.png", locale, {
        language: config.language,
        title: "",
        description: "",
        keywords: "",
        author: "",
        locales: config.locales,
    });
}

/**
 * 规范化绝对 URL（相对于站点 origin）
 */
export function resolveSiteUrl(pathOrUrl: string, site: string | URL = siteConfig.site): string {
    return new URL(pathOrUrl, site).href;
}

export function getEntityIds(site: string | URL = siteConfig.site) {
    const origin = new URL("/", site).href;
    return {
        websiteId: `${origin}#website`,
        personId: `${origin}#person`,
    };
}

/**
 * 构建全站基础 JSON-LD 节点（WebSite + Person，通过 @id 互相关联）
 */
export function buildBaseJsonLdNodes(
    locale: string,
    site: string | URL = siteConfig.site,
    config: I18nConfig & Pick<SiteConfig, "avatar" | "site"> = siteConfig,
    links: readonly SocialLink[] = socialLinks,
): JsonLdNode[] {
    const localeConfig = getLocaleConfig(locale, config);
    const {websiteId, personId} = getEntityIds(site);
    const sameAs = getSocialSameAs(links);

    const person: JsonLdNode = {
        "@type": "Person",
        "@id": personId,
        name: localeConfig.author,
        url: new URL("/", site).href,
        image: resolveSiteUrl(config.avatar, site),
    };
    if (localeConfig.authorBio) {
        person.description = localeConfig.authorBio;
    }
    if (sameAs.length > 0) {
        person.sameAs = sameAs;
    }

    const website: JsonLdNode = {
        "@type": "WebSite",
        "@id": websiteId,
        name: localeConfig.title,
        description: localeConfig.description,
        url: new URL(localizePath("/", locale, config), site).href,
        inLanguage: localeConfig.lang,
        publisher: {"@id": personId},
    };

    return [website, person];
}

export function buildBreadcrumbNode(items: readonly BreadcrumbItem[]): JsonLdNode {
    return {
        "@type": "BreadcrumbList",
        itemListElement: items.map((item, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: item.name,
            item: item.url,
        })),
    };
}

export function buildWebPageNode(params: {
    type?: "WebPage" | "AboutPage" | "CollectionPage" | "ProfilePage";
    url: string;
    name: string;
    description: string;
    inLanguage: string;
    site?: string | URL;
}): JsonLdNode {
    const {websiteId} = getEntityIds(params.site);
    return {
        "@type": params.type ?? "WebPage",
        "@id": `${params.url}#webpage`,
        url: params.url,
        name: params.name,
        description: params.description,
        inLanguage: params.inLanguage,
        isPartOf: {"@id": websiteId},
    };
}

export function buildBlogPostingNode(params: {
    url: string;
    headline: string;
    description: string;
    datePublished: Date;
    dateModified?: string;
    inLanguage: string;
    image?: string;
    tags?: readonly string[];
    wordCount?: number;
    site?: string | URL;
}): JsonLdNode {
    const site = params.site ?? siteConfig.site;
    const {websiteId, personId} = getEntityIds(site);
    const node: JsonLdNode = {
        "@type": "BlogPosting",
        "@id": `${params.url}#article`,
        mainEntityOfPage: {
            "@type": "WebPage",
            "@id": params.url,
        },
        headline: params.headline,
        description: params.description,
        datePublished: params.datePublished.toISOString(),
        author: {"@id": personId},
        publisher: {"@id": personId},
        isPartOf: {"@id": websiteId},
        url: params.url,
        inLanguage: params.inLanguage,
    };

    if (params.dateModified) {
        node.dateModified = params.dateModified;
    }
    if (params.image) {
        node.image = resolveSiteUrl(params.image, site);
    }
    if (params.tags && params.tags.length > 0) {
        node.keywords = params.tags;
    }
    if (params.wordCount && params.wordCount > 0) {
        node.wordCount = params.wordCount;
    }

    return node;
}

export function buildProjectsNodes(params: {
    url: string;
    name: string;
    description: string;
    inLanguage: string;
    projects: readonly {
        title: string;
        description: string;
        url?: string;
        repo?: string;
        image?: string;
    }[];
    site?: string | URL;
}): JsonLdNode[] {
    const site = params.site ?? siteConfig.site;
    const {personId} = getEntityIds(site);
    const listId = `${params.url}#projects`;

    const webPage: JsonLdNode = {
        ...buildWebPageNode({
            type: "CollectionPage",
            url: params.url,
            name: params.name,
            description: params.description,
            inLanguage: params.inLanguage,
            site,
        }),
        mainEntity: {"@id": listId},
    };

    const itemList: JsonLdNode = {
        "@type": "ItemList",
        "@id": listId,
        name: params.name,
        itemListElement: params.projects.map((project, index) => {
            const item: JsonLdNode = {
                "@type": project.repo ? "SoftwareSourceCode" : "CreativeWork",
                name: project.title,
                description: project.description,
                url: project.url ?? project.repo,
                author: {"@id": personId},
            };
            if (project.repo) {
                item.codeRepository = project.repo;
            }
            if (project.image) {
                item.image = resolveSiteUrl(project.image, site);
            }
            return {
                "@type": "ListItem",
                position: index + 1,
                item,
            };
        }),
    };

    return [webPage, itemList];
}

/**
 * 生成 robots.txt 内容：默认屏蔽 /pagefind/，支持按配置控制 AI 训练/搜索爬虫
 */
export function buildRobotsTxt(
    site: string | URL = siteConfig.site,
    config: Pick<SiteConfig, "robots"> = siteConfig,
): string {
    const disallows = Array.from(new Set(["/pagefind/", ...(config.robots?.disallow ?? [])]));
    const blocks: string[] = [];

    const defaultLines = [
        "User-agent: *",
        "Allow: /",
        ...disallows.map(path => `Disallow: ${path}`),
    ];
    blocks.push(defaultLines.join("\n"));

    const aiConfig = config.robots?.aiCrawlers;
    if (aiConfig?.allowSearch !== false && aiConfig?.blockTraining) {
        blocks.push([
            ...SEARCH_AI_BOTS.map(bot => `User-agent: ${bot}`),
            "Allow: /",
            ...disallows.map(path => `Disallow: ${path}`),
        ].join("\n"));
    }

    if (aiConfig?.blockTraining) {
        blocks.push([
            ...TRAINING_AI_BOTS.map(bot => `User-agent: ${bot}`),
            "Disallow: /",
        ].join("\n"));
    }

    blocks.push(`Sitemap: ${new URL("sitemap-index.xml", site).href}`);
    return blocks.join("\n\n") + "\n";
}

/**
 * 动态生成 Web App Manifest（与 siteConfig 保持同步）
 */
export function buildWebManifest(config: SiteConfig = siteConfig): Record<string, unknown> {
    const custom = config.manifest;
    const defaultIconType = config.favicon.toLowerCase().endsWith(".svg") ? "image/svg+xml" : "image/png";
    const manifest: Record<string, unknown> = {
        name: config.title,
        short_name: custom?.shortName ?? config.title,
        start_url: ".",
        display: "standalone",
        background_color: custom?.backgroundColor ?? "#f5f5f5",
        theme_color: custom?.themeColor ?? "#f5f5f5",
        description: config.description,
        icons: custom?.icons ?? [
            {
                src: config.favicon,
                sizes: defaultIconType === "image/svg+xml" ? "any" : "512x512",
                type: defaultIconType,
            },
        ],
    };

    if (custom?.relatedApplications && custom.relatedApplications.length > 0) {
        manifest.related_applications = custom.relatedApplications;
    }

    return manifest;
}
