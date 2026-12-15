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
    return rss({
        title: localeConfig.title,
        description: localeConfig.description,
        site: context.site!,
        customData: `<language>${localeConfig.lang}</language>`,
        items: posts.map(({entry: {data}, canonicalId}) => ({
            title: data.title,
            description: data.description,
            link: localizePath(`/posts/${canonicalId}`, locale),
            pubDate: data.pubDate,
        })),
    });
}
