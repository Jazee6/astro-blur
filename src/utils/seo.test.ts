import {describe, expect, test} from "bun:test";
import {
    buildBaseJsonLdNodes,
    buildBlogPostingNode,
    buildBreadcrumbNode,
    buildProjectsNodes,
    buildRobotsTxt,
    buildWebManifest,
    countWords,
    getSocialSameAs,
    isRasterImagePath,
    isSameDay,
    mergeKeywords,
    resolveSocialImage,
    toOgLocale,
} from "./seo";
import {buildSitemapI18nConfig, shouldIncludeInSitemap} from "./sitemap";

describe("SEO utilities", () => {
    test("toOgLocale 规范化 BCP 47 标签为 Open Graph 格式", () => {
        expect(toOgLocale("zh-CN")).toBe("zh_CN");
        expect(toOgLocale("en-us")).toBe("en_US");
        expect(toOgLocale("en")).toBe("en");
    });

    test("countWords 兼容中英文混排并忽略代码块与标签", () => {
        expect(countWords("Hello world from Astro")).toBe(4);
        expect(countWords("你好世界 Astro 2026")).toBe(6);
        expect(countWords("正文\n```ts\nconst x = 1;\n```\n结束")).toBe(4);
    });

    test("mergeKeywords 合并文章标签与站点关键词并大小写不敏感去重", () => {
        expect(mergeKeywords(["Astro", "SEO"], "astro, blog, theme")).toBe("Astro, SEO, blog, theme");
        expect(mergeKeywords([], "astro, blog")).toBe("astro, blog");
    });

    test("getSocialSameAs 仅保留 HTTP(S) 社交主页链接", () => {
        expect(getSocialSameAs([
            {label: "GitHub", icon: "mdi-github", url: "https://github.com/example"},
            {label: "Email", icon: "mail", url: "mailto:test@example.com"},
        ])).toEqual(["https://github.com/example"]);
    });

    test("isRasterImagePath 与 resolveSocialImage 优先页面图，其次配置项，最后自动回退 /og.png", () => {
        expect(isRasterImagePath("/og.png")).toBe(true);
        expect(isRasterImagePath("/identity.svg")).toBe(false);
        expect(resolveSocialImage("/cover.webp", "en", {ogImage: "/custom.png", language: "en"})).toBe("/cover.webp");
        expect(resolveSocialImage(undefined, "en", {ogImage: "/custom.png", language: "en"})).toBe("/custom.png");
        expect(resolveSocialImage(undefined, "en", {language: "en"})).toBe("/og.png");
        expect(resolveSocialImage(undefined, "zh", {
            language: "en",
            locales: {en: {label: "English"}, zh: {label: "中文"}},
        })).toBe("/zh/og.png");
    });

    test("isSameDay 按日期判断发布与更新是否为同一天", () => {
        expect(isSameDay(new Date("2026-05-01T00:00:00Z"), new Date("2026-05-01T18:30:00Z"))).toBe(true);
        expect(isSameDay(new Date("2026-05-01T00:00:00Z"), new Date("2026-05-02T00:00:00Z"))).toBe(false);
    });
});

describe("JSON-LD builders", () => {
    test("buildBaseJsonLdNodes 通过 @id 关联 WebSite 与 Person 并写入 sameAs", () => {
        const nodes = buildBaseJsonLdNodes(
            "en",
            "https://example.com",
            {
                language: "en",
                title: "My Blog",
                description: "Desc",
                keywords: "blog",
                author: "Alice",
                authorBio: "Developer",
                avatar: "/avatar.png",
                site: "https://example.com",
            },
            [
                {label: "GitHub", icon: "gh", url: "https://github.com/alice"},
                {label: "Mail", icon: "mail", url: "mailto:alice@example.com"},
            ],
        );

        expect(nodes).toHaveLength(2);
        expect(nodes[0]).toMatchObject({
            "@type": "WebSite",
            "@id": "https://example.com/#website",
            publisher: {"@id": "https://example.com/#person"},
        });
        expect(nodes[1]).toMatchObject({
            "@type": "Person",
            "@id": "https://example.com/#person",
            name: "Alice",
            description: "Developer",
            sameAs: ["https://github.com/alice"],
        });
    });

    test("buildBlogPostingNode 包含主实体、图片、关键词、字数与 @id 引用", () => {
        const node = buildBlogPostingNode({
            url: "https://example.com/posts/hello/",
            headline: "Hello",
            description: "Desc",
            datePublished: new Date("2026-01-01T00:00:00Z"),
            dateModified: "2026-01-02T00:00:00Z",
            inLanguage: "en",
            image: "/og-image.png",
            tags: ["Astro", "SEO"],
            wordCount: 420,
            site: "https://example.com",
        });

        expect(node).toMatchObject({
            "@type": "BlogPosting",
            "@id": "https://example.com/posts/hello/#article",
            mainEntityOfPage: {"@type": "WebPage", "@id": "https://example.com/posts/hello/"},
            author: {"@id": "https://example.com/#person"},
            publisher: {"@id": "https://example.com/#person"},
            isPartOf: {"@id": "https://example.com/#website"},
            image: "https://example.com/og-image.png",
            keywords: ["Astro", "SEO"],
            wordCount: 420,
        });
    });

    test("buildProjectsNodes 与 buildBreadcrumbNode 生成合法结构化节点", () => {
        const [page, list] = buildProjectsNodes({
            url: "https://example.com/projects/",
            name: "Projects",
            description: "Works",
            inLanguage: "en",
            site: "https://example.com",
            projects: [
                {title: "Tool", description: "CLI tool", url: "https://tool.dev", repo: "https://github.com/a/tool"},
            ],
        });
        expect(page["@type"]).toBe("CollectionPage");
        expect(list["@type"]).toBe("ItemList");

        const bc = buildBreadcrumbNode([
            {name: "Home", url: "https://example.com/"},
            {name: "Projects", url: "https://example.com/projects/"},
        ]);
        expect(bc["@type"]).toBe("BreadcrumbList");
        expect((bc.itemListElement as unknown[]).length).toBe(2);
    });
});

describe("robots.txt, manifest & sitemap helpers", () => {
    test("buildRobotsTxt 默认屏蔽 /pagefind/ 并支持 AI 训练爬虫开关", () => {
        const defaultTxt = buildRobotsTxt("https://example.com", {});
        expect(defaultTxt).toContain("Disallow: /pagefind/");
        expect(defaultTxt).toContain("Sitemap: https://example.com/sitemap-index.xml");
        expect(defaultTxt).not.toContain("GPTBot");

        const strictTxt = buildRobotsTxt("https://example.com", {
            robots: {aiCrawlers: {blockTraining: true, allowSearch: true}},
        });
        expect(strictTxt).toContain("User-agent: OAI-SearchBot");
        expect(strictTxt).toContain("User-agent: GPTBot");
        expect(strictTxt).toContain("Disallow: /");
    });

    test("buildWebManifest 同步站点配置并支持自定义图标", () => {
        const manifest = buildWebManifest({
            title: "Vuiki",
            language: "zh",
            description: "Jazee 的个人博客",
            keywords: "blog",
            author: "Jazee",
            avatar: "/avatar.avif",
            favicon: "/favicon.svg",
            site: "https://vuiki.com",
            pageSize: 10,
            manifest: {
                shortName: "Jazee's Blog",
                icons: [{src: "/pwa.webp", sizes: "256x256", type: "image/webp"}],
            },
        });
        expect(manifest).toMatchObject({
            name: "Vuiki",
            short_name: "Jazee's Blog",
            description: "Jazee 的个人博客",
            icons: [{src: "/pwa.webp", sizes: "256x256", type: "image/webp"}],
        });
    });

    test("sitemap i18n 与排除规则正确处理多语言、404 与回退重复页", () => {
        expect(buildSitemapI18nConfig({
            language: "en",
            title: "T",
            description: "D",
            keywords: "K",
            author: "A",
        })).toBeUndefined();

        expect(buildSitemapI18nConfig({
            language: "zh",
            title: "T",
            description: "D",
            keywords: "K",
            author: "A",
            locales: {
                zh: {label: "中文", lang: "zh-CN"},
                en: {label: "English", lang: "en"},
            },
        })).toEqual({
            defaultLocale: "zh",
            locales: {zh: "zh-CN", en: "en"},
        });

        const excluded = new Set(["/en/posts/only-zh/"]);
        expect(shouldIncludeInSitemap("https://example.com/404/", excluded)).toBe(false);
        expect(shouldIncludeInSitemap("https://example.com/en/posts/only-zh/", excluded)).toBe(false);
        expect(shouldIncludeInSitemap("https://example.com/posts/only-zh/", excluded)).toBe(true);
    });
});
