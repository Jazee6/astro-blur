import {execFileSync} from "node:child_process";
import {readdirSync, readFileSync, type Dirent} from "node:fs";
import {join, relative} from "node:path";
import {siteConfig} from "../config.ts";
import {
    getDefaultLocale,
    getEnabledLocales,
    getLocaleConfig,
    isMultiLanguage,
    localizePath,
    parseContentId,
    type I18nConfig,
} from "./i18n.ts";

const gitModCache = new Map<string, string>();

/**
 * 获取文件最后一次 git 提交的 ISO 时间（与 mdast-modified-time 保持一致）
 */
export function getGitLastModified(filepath: string): string | undefined {
    if (gitModCache.has(filepath)) {
        return gitModCache.get(filepath);
    }
    try {
        const result = execFileSync("git", ["log", "-1", "--pretty=format:%cI", "--", filepath], {
            stdio: ["ignore", "pipe", "ignore"],
        });
        const dateStr = result.toString().trim();
        if (dateStr) {
            gitModCache.set(filepath, dateStr);
            return dateStr;
        }
    } catch {
        // git 不可用或文件未提交时忽略
    }
    return undefined;
}

function walkMarkdownFiles(dir: string): string[] {
    const results: string[] = [];
    let entries: Dirent[];
    try {
        entries = readdirSync(dir, {withFileTypes: true});
    } catch {
        return results;
    }
    for (const entry of entries) {
        const full = join(dir, entry.name);
        if (entry.isDirectory()) {
            results.push(...walkMarkdownFiles(full));
        } else if (/\.(md|mdx)$/i.test(entry.name)) {
            results.push(full);
        }
    }
    return results;
}

function isDraftFrontmatter(filepath: string): boolean {
    try {
        const content = readFileSync(filepath, "utf8");
        const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
        if (!match) return false;
        return /^\s*isDraft\s*:\s*true\s*$/m.test(match[1]);
    } catch {
        return false;
    }
}

export interface SitemapMetadata {
    /** 站点路径 -> ISO lastmod 时间 */
    lastModByPath: Map<string, string>;
    /** 应从 sitemap 排除的路径（如开启内容回退后生成的重复回退页） */
    excludedPaths: Set<string>;
}

/**
 * 扫描内容目录，为 sitemap 生成文章/独立页面的 lastmod 映射与需排除的回退重复路径
 */
export function buildSitemapMetadata(
    contentBaseDir: string = join(process.cwd(), "src/content"),
    config: I18nConfig = siteConfig,
): SitemapMetadata {
    const lastModByPath = new Map<string, string>();
    const excludedPaths = new Set<string>();
    const defaultLocale = getDefaultLocale(config);
    const nonDefaultLocales = getEnabledLocales(config).filter(l => l !== defaultLocale);

    const scanCollection = (subdir: "posts" | "pages", routePrefix: string) => {
        const dir = join(contentBaseDir, subdir);
        const files = walkMarkdownFiles(dir);
        const presentByLocale = new Map<string, Set<string>>();

        for (const filepath of files) {
            if (subdir === "posts" && isDraftFrontmatter(filepath)) continue;
            const rel = relative(dir, filepath).replace(/\\/g, "/").replace(/\.(md|mdx)$/i, "");
            const id = rel.toLowerCase();
            const parsed = parseContentId(id, config);

            let set = presentByLocale.get(parsed.locale);
            if (!set) {
                set = new Set();
                presentByLocale.set(parsed.locale, set);
            }
            set.add(parsed.canonicalId);

            const path = localizePath(`${routePrefix}/${parsed.canonicalId}`, parsed.locale, config);
            const lastMod = getGitLastModified(filepath);
            if (lastMod) {
                lastModByPath.set(path, lastMod);
            }
        }

        if (config.fallbackToDefaultLocale && nonDefaultLocales.length > 0) {
            const defaultIds = presentByLocale.get(defaultLocale) ?? new Set<string>();
            for (const locale of nonDefaultLocales) {
                const localeIds = presentByLocale.get(locale) ?? new Set<string>();
                for (const canonicalId of defaultIds) {
                    if (!localeIds.has(canonicalId)) {
                        excludedPaths.add(localizePath(`${routePrefix}/${canonicalId}`, locale, config));
                    }
                }
            }
        }
    };

    scanCollection("posts", "/posts");
    scanCollection("pages", "");

    return {lastModByPath, excludedPaths};
}

/**
 * 根据 siteConfig 生成 @astrojs/sitemap 的 i18n 配置（单语言模式返回 undefined）
 */
export function buildSitemapI18nConfig(
    config: I18nConfig = siteConfig,
): {defaultLocale: string; locales: Record<string, string>} | undefined {
    if (!isMultiLanguage(config)) return undefined;
    const locales: Record<string, string> = {};
    for (const code of getEnabledLocales(config)) {
        locales[code] = getLocaleConfig(code, config).lang;
    }
    return {
        defaultLocale: getDefaultLocale(config),
        locales,
    };
}

export function shouldIncludeInSitemap(
    pageUrl: string,
    excludedPaths: ReadonlySet<string>,
    site: string | URL = siteConfig.site,
): boolean {
    let pathname: string;
    try {
        pathname = new URL(pageUrl, site).pathname;
    } catch {
        return true;
    }
    if (pathname === "/404/" || pathname === "/404" || pathname === "/404.html") {
        return false;
    }
    if (excludedPaths.has(pathname)) {
        return false;
    }
    return true;
}
