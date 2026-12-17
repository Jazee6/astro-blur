import type {APIRoute} from "astro";
import {getNonDefaultLocales} from "../../../../utils/i18n";
import {getPublishedPosts, resolveLocalizedPosts, type LocalizedPost} from "../../../../utils/posts";
import {buildArticleOgInput, createOgImageResponse} from "../../../../utils/og";

export async function getStaticPaths() {
    const locales = getNonDefaultLocales();
    if (locales.length === 0) return [];
    const allPosts = await getPublishedPosts();
    return locales.flatMap(locale =>
        resolveLocalizedPosts(allPosts, locale).map(post => ({
            params: {lang: locale, slug: post.canonicalId},
            props: {post},
        })),
    );
}

export const GET: APIRoute = (context) => {
    const {post} = context.props as {post: LocalizedPost};
    const {entry, locale, articleLang} = post;
    const input = buildArticleOgInput({
        title: entry.data.title,
        description: entry.data.description,
        tags: entry.data.tags,
        pubDate: entry.data.pubDate,
        locale,
        articleLang,
        site: context.site,
    });
    return createOgImageResponse(input);
};
