import {siteConfig, socialLinks, type SiteConfig, type SocialLink} from "../config.ts";
import {
    getEnabledLocales,
    getLocaleConfig,
    getMessages,
    isMultiLanguage,
    localizePath,
    resolveLocalizedText,
    type I18nConfig,
} from "./i18n.ts";

export interface GeoPostInput {
    canonicalId: string;
    title: string;
    description: string;
    pubDate: Date;
    lastModified?: string;
    tags: readonly string[];
    articleLang: string;
    body?: string;
}

export interface GeoPageInput {
    canonicalId: string;
    title: string;
    description?: string;
    body?: string;
}

export interface GeoProjectInput {
    title: string;
    description: string;
    url?: string;
    repo?: string;
}

function toAbsolute(path: string, site: string | URL): string {
    return new URL(path, site).href;
}

/**
 * 生成文章的纯 Markdown 文档路径（/posts/<slug>.md 或 /<lang>/posts/<slug>.md）
 */
export function getPostMarkdownPath(canonicalId: string, locale: string, config: I18nConfig = siteConfig): string {
    return localizePath(`/posts/${canonicalId}.md`, locale, config);
}

/**
 * 为单篇文章生成面向 LLM / AI Agent 的高信噪比纯 Markdown 文档
 */
export function buildPostMarkdownDocument(params: {
    post: GeoPostInput;
    locale: string;
    site?: string | URL;
    config?: I18nConfig;
}): string {
    const config = params.config ?? siteConfig;
    const site = params.site ?? siteConfig.site;
    const localeConfig = getLocaleConfig(params.locale, config);
    const {post} = params;
    const postUrl = toAbsolute(localizePath(`/posts/${post.canonicalId}`, params.locale, config), site);

    const metaLines = [
        `# ${post.title}`,
        "",
        `> ${post.description}`,
        "",
        `- **URL**: ${postUrl}`,
        `- **Author**: ${localeConfig.author}`,
        `- **Published**: ${post.pubDate.toISOString().slice(0, 10)}`,
    ];

    if (post.lastModified) {
        metaLines.push(`- **Updated**: ${post.lastModified.slice(0, 10)}`);
    }
    if (post.tags.length > 0) {
        metaLines.push(`- **Tags**: ${post.tags.join(", ")}`);
    }
    metaLines.push(`- **Language**: ${post.articleLang}`);

    const body = (post.body ?? "").trim();
    return body ? `${metaLines.join("\n")}\n\n---\n\n${body}\n` : `${metaLines.join("\n")}\n`;
}

/**
 * 生成符合 llmstxt.org 规范的 llms.txt 索引文档
 */
export function buildLlmsTxt(params: {
    locale: string;
    posts: readonly GeoPostInput[];
    pages: readonly GeoPageInput[];
    projects: readonly GeoProjectInput[];
    site?: string | URL;
    config?: I18nConfig & Pick<SiteConfig, "site">;
    links?: readonly SocialLink[];
}): string {
    const config = params.config ?? siteConfig;
    const site = params.site ?? config.site;
    const localeConfig = getLocaleConfig(params.locale, config);
    const t = getMessages(params.locale, config);
    const links = params.links ?? socialLinks;

    const lines: string[] = [
        `# ${localeConfig.title}`,
        "",
        `> ${localeConfig.description}`,
        "",
        `- **Author**: ${localeConfig.author}${localeConfig.authorBio ? ` — ${localeConfig.authorBio}` : ""}`,
        `- **Home**: ${toAbsolute(localizePath("/", params.locale, config), site)}`,
        `- **Language**: ${localeConfig.lang}`,
        `- **RSS**: ${toAbsolute(localizePath("/rss.xml", params.locale, config), site)}`,
        `- **Sitemap**: ${toAbsolute("/sitemap-index.xml", site)}`,
    ];

    const httpSocials = links.filter(l => /^https?:\/\//i.test(l.url));
    if (httpSocials.length > 0) {
        const rendered = httpSocials
            .map(l => `[${resolveLocalizedText(l.label, params.locale, config)}](${l.url})`)
            .join(", ");
        lines.push(`- **Profiles**: ${rendered}`);
    }

    if (isMultiLanguage(config)) {
        const otherLocales = getEnabledLocales(config).filter(l => l !== params.locale);
        if (otherLocales.length > 0) {
            const localeLinks = otherLocales
                .map(l => `[${getLocaleConfig(l, config).label}](${toAbsolute(localizePath("/llms.txt", l, config), site)})`)
                .join(", ");
            lines.push(`- **Other Languages**: ${localeLinks}`);
        }
    }

    // Pages section
    lines.push("", "## Pages", "");
    for (const page of params.pages) {
        const url = toAbsolute(localizePath(`/${page.canonicalId}`, params.locale, config), site);
        const desc = page.description && page.description !== page.title ? `: ${page.description}` : "";
        lines.push(`- [${page.title}](${url})${desc}`);
    }
    lines.push(`- [${t.projects}](${toAbsolute(localizePath("/projects", params.locale, config), site)}): ${t.projectsDescription}`);
    lines.push(`- [${t.links}](${toAbsolute(localizePath("/links", params.locale, config), site)}): ${t.linksDescription}`);
    lines.push(`- [${t.tags}](${toAbsolute(localizePath("/tags", params.locale, config), site)}): ${t.tagsDescription}`);

    // Posts section
    if (params.posts.length > 0) {
        lines.push("", "## Posts", "");
        for (const post of params.posts) {
            const htmlUrl = toAbsolute(localizePath(`/posts/${post.canonicalId}`, params.locale, config), site);
            const mdUrl = toAbsolute(getPostMarkdownPath(post.canonicalId, params.locale, config), site);
            const date = post.pubDate.toISOString().slice(0, 10);
            const tags = post.tags.length > 0 ? ` [${post.tags.join(", ")}]` : "";
            lines.push(`- [${post.title}](${htmlUrl}) ([Markdown](${mdUrl})): ${post.description} (${date}${tags})`);
        }
    }

    // Projects summary
    if (params.projects.length > 0) {
        lines.push("", "## Projects", "");
        for (const project of params.projects) {
            const primary = project.url ?? project.repo ?? "";
            const repoNote = project.url && project.repo ? ` ([Repo](${project.repo}))` : "";
            lines.push(`- [${project.title}](${primary})${repoNote}: ${project.description}`);
        }
    }

    // Optional full corpus section
    lines.push(
        "",
        "## Optional",
        "",
        `- [Full Markdown Corpus](${toAbsolute(localizePath("/llms-full.txt", params.locale, config), site)}): Complete Markdown content of all posts and pages in this language.`,
    );

    return lines.join("\n") + "\n";
}

/**
 * 生成 llms-full.txt 全量 Markdown 语料（供 AI 助手单次拉取全站知识）
 */
export function buildLlmsFullTxt(params: {
    locale: string;
    posts: readonly GeoPostInput[];
    pages: readonly GeoPageInput[];
    projects: readonly GeoProjectInput[];
    site?: string | URL;
    config?: I18nConfig & Pick<SiteConfig, "site">;
    links?: readonly SocialLink[];
}): string {
    const config = params.config ?? siteConfig;
    const site = params.site ?? config.site;
    const localeConfig = getLocaleConfig(params.locale, config);

    const sections: string[] = [
        `# ${localeConfig.title}`,
        "",
        `> ${localeConfig.description}`,
        "",
        `Author: ${localeConfig.author}`,
        `Site: ${toAbsolute(localizePath("/", params.locale, config), site)}`,
        `Language: ${localeConfig.lang}`,
    ];

    if (params.pages.length > 0) {
        sections.push("", "---", "", "## Pages");
        for (const page of params.pages) {
            const url = toAbsolute(localizePath(`/${page.canonicalId}`, params.locale, config), site);
            sections.push(
                "",
                `### ${page.title}`,
                `URL: ${url}`,
                "",
                (page.body ?? page.description ?? "").trim(),
            );
        }
    }

    if (params.projects.length > 0) {
        sections.push("", "---", "", "## Projects", "");
        for (const project of params.projects) {
            const parts = [project.url, project.repo && project.repo !== project.url ? `Repo: ${project.repo}` : undefined].filter(Boolean);
            sections.push(`- **${project.title}**: ${project.description} (${parts.join(" | ")})`);
        }
    }

    if (params.posts.length > 0) {
        sections.push("", "---", "", "## Posts");
        for (const post of params.posts) {
            sections.push(
                "",
                "---",
                "",
                buildPostMarkdownDocument({
                    post,
                    locale: params.locale,
                    site,
                    config,
                }).trim(),
            );
        }
    }

    return sections.join("\n") + "\n";
}
