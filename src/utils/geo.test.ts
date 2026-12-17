import {describe, expect, test} from "bun:test";
import {buildLlmsFullTxt, buildLlmsTxt, buildPostMarkdownDocument, getPostMarkdownPath} from "./geo";
import type {I18nConfig} from "./i18n";

const testConfig: I18nConfig & {site: string} = {
    language: "zh",
    title: "Vuiki",
    description: "测试博客",
    keywords: "blog",
    author: "Jazee",
    authorBio: "全栈开发者",
    site: "https://example.com",
    locales: {
        zh: {label: "中文", lang: "zh-CN"},
        en: {label: "English", lang: "en", description: "Test Blog"},
    },
};

const samplePosts = [
    {
        canonicalId: "hello",
        title: "你好世界",
        description: "第一篇文章",
        pubDate: new Date("2026-01-10T00:00:00Z"),
        lastModified: "2026-01-12T08:00:00Z",
        tags: ["Astro", "GEO"],
        articleLang: "zh-CN",
        body: "## 小节\n\n这是正文内容。",
    },
];

describe("GEO generators", () => {
    test("getPostMarkdownPath 生成对应语言的 .md 路径", () => {
        expect(getPostMarkdownPath("hello", "zh", testConfig)).toBe("/posts/hello.md");
        expect(getPostMarkdownPath("hello", "en", testConfig)).toBe("/en/posts/hello.md");
    });

    test("buildPostMarkdownDocument 输出结构化元数据与原始 Markdown 正文", () => {
        const md = buildPostMarkdownDocument({
            post: samplePosts[0],
            locale: "zh",
            site: "https://example.com",
            config: testConfig,
        });
        expect(md).toContain("# 你好世界");
        expect(md).toContain("> 第一篇文章");
        expect(md).toContain("- **URL**: https://example.com/posts/hello/");
        expect(md).toContain("- **Published**: 2026-01-10");
        expect(md).toContain("- **Updated**: 2026-01-12");
        expect(md).toContain("- **Tags**: Astro, GEO");
        expect(md).toContain("## 小节\n\n这是正文内容。");
    });

    test("buildLlmsTxt 生成符合 llmstxt.org 结构的索引并链接其他语言与 Markdown", () => {
        const txt = buildLlmsTxt({
            locale: "zh",
            posts: samplePosts,
            pages: [{canonicalId: "about", title: "关于", description: "关于本站"}],
            projects: [{title: "Astro Blur", description: "博客主题", url: "https://example.com", repo: "https://github.com/a/b"}],
            site: "https://example.com",
            config: testConfig,
            links: [{label: "GitHub", icon: "gh", url: "https://github.com/a"}],
        });

        expect(txt).toContain("# Vuiki");
        expect(txt).toContain("> 测试博客");
        expect(txt).toContain("[English](https://example.com/en/llms.txt)");
        expect(txt).toContain("[你好世界](https://example.com/posts/hello/) ([Markdown](https://example.com/posts/hello.md))");
        expect(txt).toContain("[Full Markdown Corpus](https://example.com/llms-full.txt)");
    });

    test("buildLlmsFullTxt 包含页面、项目与完整文章正文", () => {
        const full = buildLlmsFullTxt({
            locale: "zh",
            posts: samplePosts,
            pages: [{canonicalId: "about", title: "关于", body: "关于我"}],
            projects: [{title: "Astro Blur", description: "博客主题", repo: "https://github.com/a/b"}],
            site: "https://example.com",
            config: testConfig,
        });
        expect(full).toContain("### 关于");
        expect(full).toContain("关于我");
        expect(full).toContain("这是正文内容。");
    });
});
