import type {APIRoute} from "astro";
import {getDefaultLocale} from "../../utils/i18n";
import {getLocalizedPosts, type LocalizedPost} from "../../utils/posts";
import {createPostMarkdownResponse} from "../../utils/geo-response";

export async function getStaticPaths() {
    const posts = await getLocalizedPosts(getDefaultLocale());
    return posts.map(post => ({
        params: {slug: post.canonicalId},
        props: {post},
    }));
}

export const GET: APIRoute = (context) => {
    return createPostMarkdownResponse(context, (context.props as {post: LocalizedPost}).post);
};
