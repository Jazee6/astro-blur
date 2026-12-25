import rss from '@astrojs/rss';
import type {APIContext} from 'astro';
import {getLocaleConfig, localizePath} from "./i18n.ts";
import {getLocalizedPosts} from "./posts.ts";

/**
 * 为指定站点语言生成 RSS 响应。
 * RSS 条目仅包含发布元数据、description 摘要与原文链接，不输出文章全文。
 */
export async function createRssResponse(context: APIContext, locale: string) {
    const localeConfig = getLocaleConfig(locale);
    const posts = await getLocalizedPosts(locale);
    const feedUrl = new URL(localizePath('/rss.xml', locale), context.site!).href;
    return rss({
        title: localeConfig.title,
        description: localeConfig.description,
        site: context.site!,
        trailingSlash: false,
        xmlns: {
            atom: 'http://www.w3.org/2005/Atom',
        },
        customData: [
            `<language>${localeConfig.lang}</language>`,
            `<atom:link href="${feedUrl}" rel="self" type="application/rss+xml" />`,
        ].join(''),
        items: posts.map(({entry: {data}, canonicalId}) => ({
            title: data.title,
            description: data.description,
            link: localizePath(`/posts/${canonicalId}`, locale),
            pubDate: data.pubDate,
            categories: data.tags,
        })),
    });
}
