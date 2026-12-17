import {getCollection} from 'astro:content';
import type {CollectionEntry} from 'astro:content';
import {
    getLocalizedTimeline,
    getPostAvailableLocales,
    getPostTranslationLocales,
    resolveLocalizedPosts,
    type LocalizedContentItem,
} from "./i18n.ts";
import {sortPosts} from "./index.ts";
import {normalizeTag} from "./tags.ts";

export type LocalizedPost = LocalizedContentItem<CollectionEntry<'posts'>>;

export {getLocalizedTimeline, getPostAvailableLocales, getPostTranslationLocales, resolveLocalizedPosts};

/**
 * 已发布文章（列表顺序：置顶优先，再按日期降序）。
 * 开发环境包含草稿，生产构建排除 isDraft 文章。
 */
export async function getPublishedPosts(): Promise<CollectionEntry<'posts'>[]> {
    const posts = await getCollection('posts', ({data}) => import.meta.env.DEV || data.isDraft !== true);
    return sortPosts(posts);
}

/**
 * 获取指定语言下应展示的已发布文章列表（置顶优先，再按日期降序）
 */
export async function getLocalizedPosts(locale: string): Promise<LocalizedPost[]> {
    const posts = await getPublishedPosts();
    return resolveLocalizedPosts(posts, locale);
}

/**
 * 按共同标签数量计算同一语言下的相关文章（排除自身，按匹配标签数降序、发布日期降序）
 */
export function getRelatedPosts(
    current: LocalizedPost,
    posts: readonly LocalizedPost[],
    limit: number = 3,
): LocalizedPost[] {
    const currentTags = new Set(current.entry.data.tags.map(normalizeTag));
    if (currentTags.size === 0 || limit <= 0) return [];

    return posts
        .filter(candidate => candidate.canonicalId !== current.canonicalId)
        .map(candidate => {
            let shared = 0;
            for (const tag of candidate.entry.data.tags) {
                if (currentTags.has(normalizeTag(tag))) shared++;
            }
            return {candidate, shared};
        })
        .filter(item => item.shared > 0)
        .sort((a, b) =>
            b.shared - a.shared
            || b.candidate.entry.data.pubDate.valueOf() - a.candidate.entry.data.pubDate.valueOf()
            || a.candidate.canonicalId.localeCompare(b.candidate.canonicalId),
        )
        .slice(0, limit)
        .map(item => item.candidate);
}
