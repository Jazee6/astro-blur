import {describe, expect, test} from "bun:test";
import {siteConfig} from "../config";
import {parseImageDimensions} from "./image-size";
import {
    buildArticleOgInput,
    buildOgHtml,
    buildSiteOgInput,
    escapeHtml,
    getArticleTitleFontSize,
    getPageOgPath,
    getPostOgPath,
    getSiteOgPath,
    loadPublicImageAsDataUri,
    renderOgImage,
    resolveOgAvatarDataUri,
} from "./og";

describe("OG image helpers & renderer", () => {
    test("路径生成遵循默认语言无前缀、非默认语言加前缀规则", () => {
        const cfg = {
            language: "zh",
            title: "Vuiki",
            description: "Desc",
            keywords: "k",
            author: "Jazee",
            locales: {zh: {label: "中文"}, en: {label: "English"}},
        };
        expect(getSiteOgPath("zh", cfg)).toBe("/og.png");
        expect(getSiteOgPath("en", cfg)).toBe("/en/og.png");
        expect(getPostOgPath("hello", "zh", cfg)).toBe("/og/posts/hello.png");
        expect(getPostOgPath("hello", "en", cfg)).toBe("/en/og/posts/hello.png");
        expect(getPageOgPath("about", "zh", cfg)).toBe("/og/pages/about.png");
        expect(getPageOgPath("about", "en", cfg)).toBe("/en/og/pages/about.png");
    });

    test("HTML 转义与自适应标题字号安全正确", () => {
        expect(escapeHtml(`<script>"&'</script>`)).toBe("&lt;script&gt;&quot;&amp;&#39;&lt;/script&gt;");
        expect(getArticleTitleFontSize("Example Post")).toBe(56);
        expect(getArticleTitleFontSize("Building a Serverless Chat Application on Cloudflare")).toBe(40);
        expect(getArticleTitleFontSize("每个聊天都是独立服务器，怎么在 Cloudflare 免费方案上搓一个类 Telegram 聊天应用")).toBe(40);
    });

    test("loadPublicImageAsDataUri 读取本地头像并拒绝目录穿越，不支持的格式自动回退", () => {
        const uri = loadPublicImageAsDataUri(siteConfig.favicon);
        expect(uri?.startsWith("data:image/svg+xml;base64,")).toBe(true);
        expect(loadPublicImageAsDataUri("/../package.json")).toBeUndefined();
        expect(loadPublicImageAsDataUri("/avatar.avif")).toBeUndefined();

        const fallbackUri = resolveOgAvatarDataUri({
            ...siteConfig,
            avatar: "/avatar.avif",
            manifest: {icons: [{src: siteConfig.favicon, sizes: "any", type: "image/svg+xml"}]},
        });
        expect(fallbackUri?.startsWith("data:image/svg+xml;base64,")).toBe(true);
    });

    test("buildOgHtml 生成安全转义的站点卡片与文章卡片 HTML", () => {
        const demoConfig = {
            title: "Astro Blur",
            language: "en",
            description: "Demo blog",
            keywords: "astro",
            author: "Author",
            avatar: siteConfig.avatar,
            favicon: siteConfig.favicon,
            site: "https://example.com",
            pageSize: 10,
        };
        const siteHtml = buildOgHtml(buildSiteOgInput("en", "https://example.com", demoConfig));
        expect(siteHtml).toContain("Astro Blur");
        expect(siteHtml).toContain("example.com");

        const articleHtml = buildOgHtml(buildArticleOgInput({
            title: "Hello <World>",
            description: "Summary text",
            tags: ["Astro", "SEO", "GEO", "Extra"],
            pubDate: new Date("2026-01-01T00:00:00Z"),
            locale: "en",
            site: "https://example.com",
            config: demoConfig,
        }));
        expect(articleHtml).toContain("Hello &lt;World&gt;");
        expect(articleHtml).toContain("#Astro");
        expect(articleHtml).toContain("#GEO");
        expect(articleHtml).not.toContain("#Extra");
        expect(articleHtml).toContain("2026-01-01");
    });

    test("renderOgImage 渲染出合法的 1200x630 PNG 图片", async () => {
        const png = await renderOgImage(buildArticleOgInput({
            title: "Example Post",
            description: "A comprehensive tour of Markdown syntax.",
            tags: ["Markdown", "Example"],
            pubDate: new Date("2024-07-02T00:00:00Z"),
            locale: "en",
            site: "https://example.com",
        }));
        expect(parseImageDimensions(new Uint8Array(png))).toEqual({width: 1200, height: 630});
    }, 30_000);
});
