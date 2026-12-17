import {siteConfig} from "../config.ts";
import {
    getEnabledLocales,
    getLocaleConfig,
    getNonDefaultLocales,
    parseContentId,
    type I18nConfig,
} from "./i18n.ts";

/**
 * 主题自身占用的顶层路径段；独立页面不得使用
 */
const RESERVED_SEGMENTS = new Set([
    "posts",
    "tags",
    "links",
    "projects",
    "og",
    "og.png",
    "rss.xml",
    "robots.txt",
    "llms.txt",
    "llms-full.txt",
    "manifest.json",
    "404",
    "pagefind",
    "_astro",
]);

function checkSegmentConflict(segment: string, nonDefaultLocales: readonly string[]): string | null {
    const lower = segment.toLowerCase();
    if (RESERVED_SEGMENTS.has(lower)) {
        return `"/${lower}" is reserved by the theme`;
    }
    if (/^\d+$/.test(lower)) {
        return `the numeric path "/${lower}" collides with home page pagination`;
    }
    if (/^sitemap-(index|\d+)\.xml$/.test(lower)) {
        return `"/${lower}" collides with the sitemap`;
    }
    const matchedLocale = nonDefaultLocales.find(l => l.toLowerCase() === lower);
    if (matchedLocale) {
        return `"/${matchedLocale}" is reserved for the "${matchedLocale}" locale`;
    }
    return null;
}

/**
 * 返回独立页面路径与保留路径冲突的原因；无冲突时返回 null。
 * - 纯数字的首段与首页分页（/2、/3 …）冲突；
 * - sitemap-index.xml / sitemap-N.xml 与站点地图冲突；
 * - 多语言站点中，非默认语言码作为顶层段保留给该语言子目录（不能直接命名为 `<lang>.md`，
 *   且 `<lang>/` 下的子路径同样不得与保留路径冲突）。
 */
export function getReservedPathConflict(
    pageId: string,
    nonDefaultLocales: readonly string[] = getNonDefaultLocales(),
): string | null {
    const segments = pageId.split("/");
    const first = segments[0];
    const firstLower = first.toLowerCase();
    const matchedLocale = nonDefaultLocales.find(l => l.toLowerCase() === firstLower);

    if (matchedLocale) {
        if (segments.length === 1) {
            return `"/${matchedLocale}" is reserved for the "${matchedLocale}" locale`;
        }
        return checkSegmentConflict(segments[1], nonDefaultLocales);
    }

    return checkSegmentConflict(first, nonDefaultLocales);
}

/**
 * 按目标语言解析独立页面集合（支持严格隔离与单向默认语言回退）
 */
export function resolveLocalizedPages<T extends {id: string; filePath?: string; data: {lang?: string}}>(
    pages: T[],
    locale: string,
    config: I18nConfig = siteConfig,
): Array<{
    entry: T;
    locale: string;
    canonicalId: string;
    sourceLocale: string;
    isFallback: boolean;
    articleLang: string;
}> {
    const defaultLocale = config.language;
    const nonDefaultLocales = getNonDefaultLocales(config);
    const byLocale = new Map<string, Map<string, T>>();

    for (const entry of pages) {
        const conflict = getReservedPathConflict(entry.id, nonDefaultLocales);
        if (conflict) {
            throw new Error(`Invalid page path ${entry.filePath ?? entry.id}: ${conflict}. Rename the file.`);
        }
        const parsed = parseContentId(entry.id, config);
        let map = byLocale.get(parsed.locale);
        if (!map) {
            map = new Map();
            byLocale.set(parsed.locale, map);
        }
        map.set(parsed.canonicalId, entry);
    }

    const result: Array<{
        entry: T;
        locale: string;
        canonicalId: string;
        sourceLocale: string;
        isFallback: boolean;
        articleLang: string;
    }> = [];

    const directMap = byLocale.get(locale) ?? new Map<string, T>();
    const directLang = getLocaleConfig(locale, config).lang;
    for (const [canonicalId, entry] of directMap) {
        result.push({
            entry,
            locale,
            canonicalId,
            sourceLocale: locale,
            isFallback: false,
            articleLang: entry.data.lang ?? directLang,
        });
    }

    if (locale !== defaultLocale && config.fallbackToDefaultLocale) {
        const defaultMap = byLocale.get(defaultLocale) ?? new Map<string, T>();
        const defaultLang = getLocaleConfig(defaultLocale, config).lang;
        for (const [canonicalId, entry] of defaultMap) {
            if (directMap.has(canonicalId)) continue;
            result.push({
                entry,
                locale,
                canonicalId,
                sourceLocale: defaultLocale,
                isFallback: true,
                articleLang: entry.data.lang ?? defaultLang,
            });
        }
    }

    return result;
}

/**
 * 返回指定规范独立页面在站点启用的哪些语言下存在真实译文（不含内容回退副本，用于 hreflang 互链）
 */
export function getPageTranslationLocales<T extends {id: string}>(
    pages: T[],
    canonicalId: string,
    config: I18nConfig = siteConfig,
): string[] {
    const present = new Set<string>();
    for (const entry of pages) {
        const parsed = parseContentId(entry.id, config);
        if (parsed.canonicalId === canonicalId) {
            present.add(parsed.locale);
        }
    }
    return getEnabledLocales(config).filter(locale => present.has(locale));
}

/**
 * 返回指定规范独立页面在站点启用的哪些语言下存在可访问页面
 */
export function getPageAvailableLocales<T extends {id: string}>(
    pages: T[],
    canonicalId: string,
    config: I18nConfig = siteConfig,
): string[] {
    const present = new Set<string>();
    for (const entry of pages) {
        const parsed = parseContentId(entry.id, config);
        if (parsed.canonicalId === canonicalId) {
            present.add(parsed.locale);
        }
    }
    const defaultLocale = config.language;
    const hasDefault = present.has(defaultLocale);
    return getEnabledLocales(config).filter(
        locale => present.has(locale) || (Boolean(config.fallbackToDefaultLocale) && hasDefault && locale !== defaultLocale),
    );
}
