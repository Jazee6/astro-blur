import type {APIRoute} from "astro";
import {getDefaultLocale} from "../../../utils/i18n";
import {getLocalizedPosts, type LocalizedPost} from "../../../utils/posts";
import {buildArticleOgInput, createOgImageResponse} from "../../../utils/og";

export async function getStaticPaths() {
    const posts = await getLocalizedPosts(getDefaultLocale());
    return posts.map(post => ({
        params: {slug: post.canonicalId},
        props: {post},
    }));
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
