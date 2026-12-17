import type {APIContext} from "astro";
import {getCollection} from "astro:content";
import {resolveLocalizedText} from "./i18n.ts";
import {resolveLocalizedPages} from "./pages.ts";
import {getLocalizedPosts, type LocalizedPost} from "./posts.ts";
import {getGitLastModified} from "./sitemap.ts";
import {
    buildLlmsFullTxt,
    buildLlmsTxt,
    buildPostMarkdownDocument,
    type GeoPageInput,
    type GeoPostInput,
    type GeoProjectInput,
} from "./geo.ts";

async function loadLocaleGeoCorpus(locale: string): Promise<{
    posts: GeoPostInput[];
    pages: GeoPageInput[];
    projects: GeoProjectInput[];
}> {
    const [localizedPosts, allPages, allProjects] = await Promise.all([
        getLocalizedPosts(locale),
        getCollection("pages"),
        getCollection("projects"),
    ]);

    const posts: GeoPostInput[] = localizedPosts.map(({entry, canonicalId, articleLang}) => ({
        canonicalId,
        title: entry.data.title,
        description: entry.data.description,
        pubDate: entry.data.pubDate,
        lastModified: entry.filePath ? getGitLastModified(entry.filePath) : undefined,
        tags: entry.data.tags,
        articleLang,
        body: entry.body,
    }));

    const pages: GeoPageInput[] = resolveLocalizedPages(allPages, locale).map(({entry, canonicalId}) => ({
        canonicalId,
        title: entry.data.title,
        description: entry.data.description,
        body: entry.body,
    }));

    const projects: GeoProjectInput[] = [...allProjects]
        .sort((a, b) => Number(b.id) - Number(a.id))
        .map(({data}) => ({
            title: resolveLocalizedText(data.title, locale),
            description: resolveLocalizedText(data.description, locale),
            url: data.url,
            repo: data.repo,
        }));

    return {posts, pages, projects};
}

export async function createLlmsTxtResponse(context: APIContext, locale: string): Promise<Response> {
    const corpus = await loadLocaleGeoCorpus(locale);
    const content = buildLlmsTxt({
        locale,
        ...corpus,
        site: context.site,
    });
    return new Response(content, {
        headers: {
            "Content-Type": "text/plain; charset=utf-8",
        },
    });
}

export async function createLlmsFullTxtResponse(context: APIContext, locale: string): Promise<Response> {
    const corpus = await loadLocaleGeoCorpus(locale);
    const content = buildLlmsFullTxt({
        locale,
        ...corpus,
        site: context.site,
    });
    return new Response(content, {
        headers: {
            "Content-Type": "text/plain; charset=utf-8",
        },
    });
}

export function createPostMarkdownResponse(context: APIContext, post: LocalizedPost): Response {
    const {entry, locale, canonicalId, articleLang} = post;
    const content = buildPostMarkdownDocument({
        locale,
        site: context.site,
        post: {
            canonicalId,
            title: entry.data.title,
            description: entry.data.description,
            pubDate: entry.data.pubDate,
            lastModified: entry.filePath ? getGitLastModified(entry.filePath) : undefined,
            tags: entry.data.tags,
            articleLang,
            body: entry.body,
        },
    });
    return new Response(content, {
        headers: {
            "Content-Type": "text/markdown; charset=utf-8",
        },
    });
}
