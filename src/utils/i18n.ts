import {siteConfig, type LocaleConfig, type LocalizedText, type SiteConfig} from "../config.ts";

const en = {
    menu: "Menu",
    search: "Search",
    searchPlaceholder: "Search...",
    searchNoResults: "No results found.",
    switchLanguage: "Switch language",
    themeToggle: "Switch theme mode",
    // 按钮在 system → light → dark 之间循环，每种模式对应一整句，不拼接片段
    themeButton: {
        system: "Theme: system. Switch to light",
        light: "Theme: light. Switch to dark",
        dark: "Theme: dark. Switch to system",
    },
    toc: "Contents",
    previousPost: "← Previous",
    nextPost: "Next →",
    previousPage: "Previous page",
    nextPage: "Next page",
    commentsLoading: "Loading comments",
    commentsUnavailable: "Comments are unavailable",
    pageNotFound: "Page Not Found",
    links: "Links",
    linksDescription: "Friend links",
    projects: "Projects",
    projectsDescription: "Projects and open-source works",
    projectRepo: "Repository",
    tags: "Tags",
    tagsDescription: "All tags",
    noTags: "No tags yet.",
    allTags: "← All Tags",
    tagTitle: (tag: string) => `Tag: ${tag}`,
    tagDescription: (tag: string) => `Posts tagged with "${tag}"`,
    pageTitle: (page: number) => `Page ${page}`,
    publishedOn: "Published",
    updatedOn: "Updated",
    relatedPosts: "Related Posts",
    mainNav: "Main navigation",
    postNav: "Post navigation",
    pagination: "Pagination",
    home: "Home",
    rssFeed: "RSS Feed",
    fallbackNotice: (defaultLabel: string) => `Not yet translated into this language. Showing the ${defaultLabel} version.`,
};

export type Messages = typeof en;

const zh: Messages = {
    menu: "菜单",
    search: "搜索",
    searchPlaceholder: "搜索...",
    searchNoResults: "没有找到相关内容。",
    switchLanguage: "切换语言",
    themeToggle: "切换主题模式",
    themeButton: {
        system: "主题：跟随系统，点击切换为浅色",
        light: "主题：浅色，点击切换为深色",
        dark: "主题：深色，点击切换为跟随系统",
    },
    toc: "目录",
    previousPost: "← 上一篇",
    nextPost: "下一篇 →",
    previousPage: "上一页",
    nextPage: "下一页",
    commentsLoading: "评论加载中",
    commentsUnavailable: "评论暂不可用",
    pageNotFound: "页面不存在",
    links: "友链",
    linksDescription: "友情链接",
    projects: "项目",
    projectsDescription: "项目与开源作品",
    projectRepo: "源码仓库",
    tags: "标签",
    tagsDescription: "全部标签",
    noTags: "还没有标签。",
    allTags: "← 全部标签",
    tagTitle: (tag: string) => `标签：${tag}`,
    tagDescription: (tag: string) => `标签为「${tag}」的文章`,
    pageTitle: (page: number) => `第 ${page} 页`,
    publishedOn: "发布于",
    updatedOn: "更新于",
    relatedPosts: "相关文章",
    mainNav: "主导航",
    postNav: "文章导航",
    pagination: "分页导航",
    home: "首页",
    rssFeed: "RSS 订阅",
    fallbackNotice: (defaultLabel: string) => `当前语言暂无译文，正在显示${defaultLabel}版本。`,
};

const builtinMessages: Record<string, Messages> = {en, zh};

export type I18nConfig = Pick<
    SiteConfig,
    "language" | "title" | "description" | "keywords" | "author" | "authorBio" | "locales" | "fallbackToDefaultLocale"
>;

export interface ResolvedLocale {
    code: string;
    label: string;
    lang: string;
    title: string;
    description: string;
    keywords: string;
    author: string;
    authorBio?: string;
}

/**
 * 默认语言（URL 无前缀、内容位于根目录）
 */
export function getDefaultLocale(config: I18nConfig = siteConfig): string {
    return config.language;
}

/**
 * 站点启用的全部语言列表（默认语言排在最前）
 */
export function getEnabledLocales(config: I18nConfig = siteConfig): string[] {
    const defaultLocale = config.language;
    const keys = config.locales ? Object.keys(config.locales) : [];
    const seen = new Set<string>([defaultLocale]);
    const result = [defaultLocale];
    for (const key of keys) {
        if (!seen.has(key)) {
            seen.add(key);
            result.push(key);
        }
    }
    return result;
}

/**
 * 非默认语言列表（对应 `/<lang>/` 路由前缀与 `<lang>/` 内容子目录）
 */
export function getNonDefaultLocales(config: I18nConfig = siteConfig): string[] {
    const defaultLocale = config.language;
    return getEnabledLocales(config).filter(l => l !== defaultLocale);
}

/**
 * 当前站点是否处于多语言模式（启用 2 种及以上语言）
 */
export function isMultiLanguage(config: I18nConfig = siteConfig): boolean {
    return getEnabledLocales(config).length > 1;
}

/**
 * 解析指定语言的站点元信息与展示标签
 */
export function getLocaleConfig(locale: string, config: I18nConfig = siteConfig): ResolvedLocale {
    const overrides: LocaleConfig | undefined = config.locales?.[locale];
    return {
        code: locale,
        label: overrides?.label ?? locale,
        lang: overrides?.lang ?? locale,
        title: overrides?.title ?? config.title,
        description: overrides?.description ?? config.description,
        keywords: overrides?.keywords ?? config.keywords,
        author: overrides?.author ?? config.author,
        authorBio: overrides?.authorBio ?? config.authorBio,
    };
}

/**
 * 获取指定语言对应的界面文案：先按内置语言包匹配（支持主语言子标签，如 zh-CN → zh），
 * 再合并站点所有者在 locales[locale].messages 中声明的自定义覆写。
 */
export function getMessages(locale: string = siteConfig.language, config: I18nConfig = siteConfig): Messages {
    const lower = locale.toLowerCase();
    const base = builtinMessages[lower] ?? builtinMessages[lower.split("-")[0]] ?? en;
    const custom = config.locales?.[locale]?.messages;
    if (!custom) return base;
    return {
        ...base,
        ...custom,
        themeButton: {
            ...base.themeButton,
            ...custom.themeButton,
        },
    };
}

/**
 * 默认语言对应的界面文案（向后兼容便捷导出）
 */
export const t: Messages = getMessages(siteConfig.language);

/**
 * 内容的 lang 属性：与当前语言相同时省略，交由 <html lang> 继承
 */
export function contentLang(
    articleLang: string | undefined,
    currentLang: string = getLocaleConfig(siteConfig.language).lang,
): string | undefined {
    if (!articleLang) return undefined;
    return articleLang.toLowerCase() !== currentLang.toLowerCase() ? articleLang : undefined;
}

function ensureDirectoryTrailingSlash(path: string): string {
    const suffixIndex = path.search(/[?#]/);
    const pathname = suffixIndex === -1 ? path : path.slice(0, suffixIndex);
    const suffix = suffixIndex === -1 ? "" : path.slice(suffixIndex);
    if (pathname.endsWith("/")) return path;
    const lastSegment = pathname.slice(pathname.lastIndexOf("/") + 1);
    // 带扩展名的文件端点（如 /rss.xml、/robots.txt）不补尾斜杠
    if (lastSegment.includes(".")) return path;
    return `${pathname}/${suffix}`;
}

/**
 * 将规范路径（如 `/`、`/posts/hello`、`/rss.xml`）转换为指定语言的完整路径；
 * 默认语言不加前缀，非默认语言加 `/<locale>` 前缀，目录路由统一补齐尾斜杠以匹配静态托管并避免重定向。
 * 外部链接原样返回。
 */
export function localizePath(
    canonicalPath: string,
    locale: string,
    config: I18nConfig = siteConfig,
): string {
    if (/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(canonicalPath) || canonicalPath.startsWith("//")) {
        return canonicalPath;
    }
    const normalized = ensureDirectoryTrailingSlash(
        canonicalPath.startsWith("/") ? canonicalPath : `/${canonicalPath}`,
    );
    if (locale === config.language) {
        return normalized;
    }
    if (normalized === "/") {
        return `/${locale}/`;
    }
    return `/${locale}${normalized}`;
}

/**
 * 解析内容集合的 id（如 `hello`、`zh/hello`、`zh/notes/a`）：
 * 若首段匹配某个非默认语言码且后续仍有路径段，则归属该非默认语言并剥离前缀；
 * 否则归属默认语言，canonicalId 为原始 id。
 */
export function parseContentId(
    id: string,
    config: I18nConfig = siteConfig,
): {locale: string; canonicalId: string} {
    const segments = id.split("/");
    if (segments.length >= 2) {
        const firstLower = segments[0].toLowerCase();
        const matched = getNonDefaultLocales(config).find(l => l.toLowerCase() === firstLower);
        if (matched) {
            return {
                locale: matched,
                canonicalId: segments.slice(1).join("/"),
            };
        }
    }
    return {
        locale: config.language,
        canonicalId: id,
    };
}

/**
 * 解析纯字符串或按语言映射的文案字段；缺失时依次回退主语言子标签、默认语言及首个可用值。
 */
export function resolveLocalizedText(
    value: LocalizedText,
    locale: string,
    config: I18nConfig = siteConfig,
): string {
    if (typeof value === "string") return value;

    const candidates = [
        locale,
        locale.split("-")[0],
        config.language,
        config.language.split("-")[0],
    ];
    for (const key of candidates) {
        if (key in value && value[key] !== undefined) {
            return value[key];
        }
    }
    const lowerMap = new Map(Object.entries(value).map(([k, v]) => [k.toLowerCase(), v]));
    for (const key of candidates) {
        const found = lowerMap.get(key.toLowerCase());
        if (found !== undefined) return found;
    }
    return Object.values(value)[0] ?? "";
}

/**
 * 按浏览器语言偏好列表（navigator.languages）匹配启用的站点语言。
 * 依次尝试精确匹配与主语言子标签匹配，无匹配时返回默认语言。
 */
export function matchBrowserLocale(
    browserLanguages: readonly string[],
    enabledLocales: readonly string[],
    defaultLocale: string,
): string {
    const exactMap = new Map(enabledLocales.map(l => [l.toLowerCase(), l]));
    const primaryMap = new Map<string, string>();
    for (const l of enabledLocales) {
        const primary = l.toLowerCase().split("-")[0];
        if (!primaryMap.has(primary)) primaryMap.set(primary, l);
    }

    for (const raw of browserLanguages) {
        if (!raw) continue;
        const lower = raw.toLowerCase();
        const exact = exactMap.get(lower);
        if (exact) return exact;
        const primary = primaryMap.get(lower.split("-")[0]);
        if (primary) return primary;
    }
    return defaultLocale;
}

export interface AlternateLink {
    locale: string;
    lang: string;
    label: string;
    href: string;
    /** 目标语言是否存在对应译文（用于输出 hreflang 标签） */
    isTranslation: boolean;
}

/**
 * 为语言切换器与 hreflang 生成各启用语言的跳转链接。
 * - availableLocales 缺省表示所有语言均有对应页面（如首页、标签页、友链、项目）；
 * - 若目标语言不在 availableLocales 中，切换链接指向目标语言首页，且不输出 hreflang；
 * - 可选传入 translationLocales 区分「真实译文」与「回退页 / 非首页分页」，只有真实译文才输出 hreflang。
 */
export function buildLocaleLinks(
    canonicalPath: string,
    availableLocales?: readonly string[],
    config: I18nConfig = siteConfig,
    translationLocales?: readonly string[],
): AlternateLink[] {
    const enabled = getEnabledLocales(config);
    const availableSet = availableLocales ? new Set(availableLocales) : null;
    const translationSet = translationLocales ? new Set(translationLocales) : null;
    return enabled.map((locale) => {
        const localeConfig = getLocaleConfig(locale, config);
        const isAvailable = availableSet === null || availableSet.has(locale);
        const isTranslation = translationSet !== null ? translationSet.has(locale) : isAvailable;
        return {
            locale,
            lang: localeConfig.lang,
            label: localeConfig.label,
            href: localizePath(isAvailable ? canonicalPath : "/", locale, config),
            isTranslation,
        };
    });
}

export interface LocalizedContentItem<T> {
    entry: T;
    /** 当前渲染所属语言 */
    locale: string;
    /** 去掉语言前缀后的规范 id（如 `hello`、`notes/a`） */
    canonicalId: string;
    /** 实际内容文件所属语言（回退时为默认语言） */
    sourceLocale: string;
    /** 是否通过单向内容回退展示默认语言原文 */
    isFallback: boolean;
    /** 内容自身文字的语言（frontmatter `lang`，缺省为 sourceLocale 的 HTML lang） */
    articleLang: string;
}

/**
 * 将已发布文章按目标语言解析（纯函数，便于测试）：
 * - 严格隔离模式：仅包含该语言下的文章；
 * - 开启内容回退（fallbackToDefaultLocale）：非默认语言缺失译文时单向回退到默认语言。
 */
export function resolveLocalizedPosts<T extends {id: string; data: {pubDate: Date; pinned?: boolean; lang?: string}}>(
    posts: T[],
    locale: string,
    config: I18nConfig = siteConfig,
): LocalizedContentItem<T>[] {
    const defaultLocale = config.language;
    const byLocale = new Map<string, Map<string, T>>();

    for (const entry of posts) {
        const parsed = parseContentId(entry.id, config);
        let map = byLocale.get(parsed.locale);
        if (!map) {
            map = new Map();
            byLocale.set(parsed.locale, map);
        }
        map.set(parsed.canonicalId, entry);
    }

    const result: LocalizedContentItem<T>[] = [];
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

    return result.sort((a, b) => {
        if (Boolean(a.entry.data.pinned) !== Boolean(b.entry.data.pinned)) {
            return a.entry.data.pinned ? -1 : 1;
        }
        return b.entry.data.pubDate.valueOf() - a.entry.data.pubDate.valueOf()
            || a.canonicalId.localeCompare(b.canonicalId);
    });
}

/**
 * 指定语言内的文章时间线（按发布日期升序，同日按规范 id 排序，不受置顶影响）
 */
export function getLocalizedTimeline<T extends {canonicalId: string; entry: {data: {pubDate: Date}}}>(
    posts: T[],
): T[] {
    return [...posts].sort((a, b) =>
        a.entry.data.pubDate.valueOf() - b.entry.data.pubDate.valueOf()
        || a.canonicalId.localeCompare(b.canonicalId));
}

/**
 * 返回指定规范文章在站点启用的哪些语言下存在真实译文（不含内容回退副本，用于 hreflang 互链）
 */
export function getPostTranslationLocales<T extends {id: string}>(
    posts: T[],
    canonicalId: string,
    config: I18nConfig = siteConfig,
): string[] {
    const present = new Set<string>();
    for (const entry of posts) {
        const parsed = parseContentId(entry.id, config);
        if (parsed.canonicalId === canonicalId) {
            present.add(parsed.locale);
        }
    }
    return getEnabledLocales(config).filter(locale => present.has(locale));
}

/**
 * 返回指定规范文章在站点启用的哪些语言下存在可访问页面（含开启回退后的单向回退）
 */
export function getPostAvailableLocales<T extends {id: string}>(
    posts: T[],
    canonicalId: string,
    config: I18nConfig = siteConfig,
): string[] {
    const present = new Set<string>();
    for (const entry of posts) {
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

