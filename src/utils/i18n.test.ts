import {describe, expect, test} from "bun:test";
import {
    buildLocaleLinks,
    contentLang,
    getEnabledLocales,
    getLocaleConfig,
    getLocalizedTimeline,
    getMessages,
    getNonDefaultLocales,
    getPostAvailableLocales,
    getPostTranslationLocales,
    isMultiLanguage,
    localizePath,
    matchBrowserLocale,
    parseContentId,
    resolveLocalizedPosts,
    resolveLocalizedText,
    type I18nConfig,
} from "./i18n";
import {getPageAvailableLocales, resolveLocalizedPages} from "./pages";

const singleLangConfig: I18nConfig = {
    language: "en",
    title: "Astro Blur",
    description: "Default desc",
    keywords: "astro",
    author: "Author",
};

const multiLangConfig: I18nConfig = {
    language: "en",
    title: "Astro Blur",
    description: "Default desc",
    keywords: "astro",
    author: "Author",
    locales: {
        en: {
            label: "English",
        },
        zh: {
            label: "中文",
            lang: "zh-CN",
            title: "Astro Blur 中文",
            description: "中文简介",
            messages: {
                links: "朋友们",
                themeButton: {
                    system: "跟随系统",
                    light: "浅色",
                    dark: "深色",
                },
            },
        },
        ja: {
            label: "日本語",
            messages: {
                menu: "メニュー",
            },
        },
    },
};

const fallbackConfig: I18nConfig = {
    ...multiLangConfig,
    fallbackToDefaultLocale: true,
};

describe("i18n config helpers", () => {
    test("单语言配置保持零开销单语言模式", () => {
        expect(isMultiLanguage(singleLangConfig)).toBe(false);
        expect(getEnabledLocales(singleLangConfig)).toEqual(["en"]);
        expect(getNonDefaultLocales(singleLangConfig)).toEqual([]);
    });

    test("多语言配置解析启用语言与元信息覆写", () => {
        expect(isMultiLanguage(multiLangConfig)).toBe(true);
        expect(getEnabledLocales(multiLangConfig)).toEqual(["en", "zh", "ja"]);
        expect(getNonDefaultLocales(multiLangConfig)).toEqual(["zh", "ja"]);

        expect(getLocaleConfig("en", multiLangConfig)).toMatchObject({
            code: "en",
            label: "English",
            lang: "en",
            title: "Astro Blur",
        });
        expect(getLocaleConfig("zh", multiLangConfig)).toMatchObject({
            code: "zh",
            label: "中文",
            lang: "zh-CN",
            title: "Astro Blur 中文",
            description: "中文简介",
            author: "Author",
        });
    });

    test("界面文案支持内置语言与自定义覆写/扩展", () => {
        expect(getMessages("en", multiLangConfig).links).toBe("Links");
        expect(getMessages("zh", multiLangConfig).links).toBe("朋友们");
        expect(getMessages("zh", multiLangConfig).tags).toBe("标签");
        expect(getMessages("zh", multiLangConfig).themeButton.light).toBe("浅色");
        // 未内置的语言回退英文基础包，并应用自定义覆写
        expect(getMessages("ja", multiLangConfig).menu).toBe("メニュー");
        expect(getMessages("ja", multiLangConfig).search).toBe("Search");
    });

    test("contentLang 与当前语言相同时省略", () => {
        expect(contentLang(undefined, "en")).toBeUndefined();
        expect(contentLang("en", "en")).toBeUndefined();
        expect(contentLang("ZH-CN", "zh-cn")).toBeUndefined();
        expect(contentLang("en", "zh-CN")).toBe("en");
    });
});

describe("localizePath & parseContentId", () => {
    test("默认语言无前缀，非默认语言加前缀，目录路由统一补尾斜杠，外部链接原样保留", () => {
        expect(localizePath("/", "en", multiLangConfig)).toBe("/");
        expect(localizePath("/posts/hello", "en", multiLangConfig)).toBe("/posts/hello/");
        expect(localizePath("/posts/hello/", "en", multiLangConfig)).toBe("/posts/hello/");
        expect(localizePath("/about#license", "en", multiLangConfig)).toBe("/about/#license");
        expect(localizePath("/", "zh", multiLangConfig)).toBe("/zh/");
        expect(localizePath("/posts/hello", "zh", multiLangConfig)).toBe("/zh/posts/hello/");
        expect(localizePath("/rss.xml", "zh", multiLangConfig)).toBe("/zh/rss.xml");
        expect(localizePath("https://example.com", "zh", multiLangConfig)).toBe("https://example.com");
    });

    test("解析内容目录 id 为语言与规范 id", () => {
        expect(parseContentId("hello", multiLangConfig)).toEqual({locale: "en", canonicalId: "hello"});
        expect(parseContentId("notes/2026/a", multiLangConfig)).toEqual({locale: "en", canonicalId: "notes/2026/a"});
        expect(parseContentId("zh/hello", multiLangConfig)).toEqual({locale: "zh", canonicalId: "hello"});
        expect(parseContentId("ZH/notes/2026/a", multiLangConfig)).toEqual({locale: "zh", canonicalId: "notes/2026/a"});
        // 单语言模式下 zh/hello 只是普通子目录文章
        expect(parseContentId("zh/hello", singleLangConfig)).toEqual({locale: "en", canonicalId: "zh/hello"});
    });
});

describe("resolveLocalizedText & matchBrowserLocale", () => {
    test("支持纯字符串与按语言映射并优雅回退", () => {
        expect(resolveLocalizedText("Plain", "zh", multiLangConfig)).toBe("Plain");
        expect(resolveLocalizedText({en: "Hello", zh: "你好"}, "zh", multiLangConfig)).toBe("你好");
        expect(resolveLocalizedText({en: "Hello", zh: "你好"}, "ja", multiLangConfig)).toBe("Hello");
        expect(resolveLocalizedText({fr: "Bonjour"}, "zh", multiLangConfig)).toBe("Bonjour");
    });

    test("浏览器语言匹配先精确后主语言子标签，无匹配回退默认语言", () => {
        const enabled = ["en", "zh", "zh-TW"];
        expect(matchBrowserLocale(["zh-TW", "en-US"], enabled, "en")).toBe("zh-TW");
        expect(matchBrowserLocale(["zh-CN", "en-US"], enabled, "en")).toBe("zh");
        expect(matchBrowserLocale(["fr-FR", "de"], enabled, "en")).toBe("en");
        expect(matchBrowserLocale([], enabled, "en")).toBe("en");
    });

    test("buildLocaleLinks 无译文时跳转目标语言首页且不标为译文", () => {
        const links = buildLocaleLinks("/posts/only-en", ["en"], multiLangConfig);
        expect(links).toEqual([
            {locale: "en", lang: "en", label: "English", href: "/posts/only-en/", isTranslation: true},
            {locale: "zh", lang: "zh-CN", label: "中文", href: "/zh/", isTranslation: false},
            {locale: "ja", lang: "ja", label: "日本語", href: "/ja/", isTranslation: false},
        ]);
    });
});

describe("resolveLocalizedPosts & resolveLocalizedPages", () => {
    const samplePosts = [
        {id: "hello", data: {pubDate: new Date("2026-01-02"), pinned: false}},
        {id: "only-en", data: {pubDate: new Date("2026-01-03"), pinned: true}},
        {id: "zh/hello", data: {pubDate: new Date("2026-01-02"), pinned: false}},
        {id: "zh/only-zh", data: {pubDate: new Date("2026-01-04"), pinned: false}},
    ];

    test("严格隔离模式下各语言只展示自身文章", () => {
        const enPosts = resolveLocalizedPosts(samplePosts, "en", multiLangConfig);
        expect(enPosts.map(p => p.canonicalId)).toEqual(["only-en", "hello"]);
        expect(enPosts.every(p => !p.isFallback)).toBe(true);

        const zhPosts = resolveLocalizedPosts(samplePosts, "zh", multiLangConfig);
        expect(zhPosts.map(p => p.canonicalId)).toEqual(["only-zh", "hello"]);
        expect(zhPosts.every(p => !p.isFallback)).toBe(true);

        expect(getPostAvailableLocales(samplePosts, "hello", multiLangConfig)).toEqual(["en", "zh"]);
        expect(getPostAvailableLocales(samplePosts, "only-en", multiLangConfig)).toEqual(["en"]);
    });

    test("开启内容回退时单向回退到默认语言并标注原文语言", () => {
        // 默认语言不受反向影响（不包含 only-zh）
        const enPosts = resolveLocalizedPosts(samplePosts, "en", fallbackConfig);
        expect(enPosts.map(p => p.canonicalId)).toEqual(["only-en", "hello"]);

        // 中文缺失 only-en 时回退到英文原文
        const zhPosts = resolveLocalizedPosts(samplePosts, "zh", fallbackConfig);
        expect(zhPosts.map(p => `${p.canonicalId}:${p.isFallback}:${p.articleLang}`)).toEqual([
            "only-en:true:en",
            "only-zh:false:zh-CN",
            "hello:false:zh-CN",
        ]);

        // 时间线按发布日期升序且不受置顶影响
        const timeline = getLocalizedTimeline(zhPosts);
        expect(timeline.map(p => p.canonicalId)).toEqual(["hello", "only-en", "only-zh"]);

        expect(getPostAvailableLocales(samplePosts, "only-en", fallbackConfig)).toEqual(["en", "zh", "ja"]);
        expect(getPostTranslationLocales(samplePosts, "only-en", fallbackConfig)).toEqual(["en"]);
        expect(getPostAvailableLocales(samplePosts, "only-zh", fallbackConfig)).toEqual(["zh"]);

        // 区分语言切换可用语言与真实译文（回退页或非首页分页不输出 hreflang）
        const fallbackLinks = buildLocaleLinks("/posts/only-en", ["en", "zh"], fallbackConfig, ["en"]);
        expect(fallbackLinks).toEqual([
            {locale: "en", lang: "en", label: "English", href: "/posts/only-en/", isTranslation: true},
            {locale: "zh", lang: "zh-CN", label: "中文", href: "/zh/posts/only-en/", isTranslation: false},
            {locale: "ja", lang: "ja", label: "日本語", href: "/ja/", isTranslation: false},
        ]);
    });

    test("独立页面同样支持严格隔离与单向默认语言回退", () => {
        const samplePages = [
            {id: "about", data: {}},
            {id: "zh/about", data: {}},
            {id: "uses", data: {}},
        ];

        const strictZh = resolveLocalizedPages(samplePages, "zh", multiLangConfig);
        expect(strictZh.map(p => p.canonicalId)).toEqual(["about"]);
        expect(getPageAvailableLocales(samplePages, "uses", multiLangConfig)).toEqual(["en"]);

        const fallbackZh = resolveLocalizedPages(samplePages, "zh", fallbackConfig);
        expect(fallbackZh.map(p => `${p.canonicalId}:${p.isFallback}`)).toEqual(["about:false", "uses:true"]);
        expect(getPageAvailableLocales(samplePages, "uses", fallbackConfig)).toEqual(["en", "zh", "ja"]);
    });
});
