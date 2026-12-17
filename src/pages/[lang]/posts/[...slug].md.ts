import type {APIRoute} from "astro";
import {getNonDefaultLocales} from "../../../utils/i18n";
import {getPublishedPosts, resolveLocalizedPosts, type LocalizedPost} from "../../../utils/posts";
import {createPostMarkdownResponse} from "../../../utils/geo-response";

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
    return createPostMarkdownResponse(context, (context.props as {post: LocalizedPost}).post);
};
