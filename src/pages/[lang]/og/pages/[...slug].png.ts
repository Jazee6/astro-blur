import type {APIRoute} from "astro";
import {getCollection, type CollectionEntry} from "astro:content";
import {getNonDefaultLocales} from "../../../../utils/i18n";
import {resolveLocalizedPages} from "../../../../utils/pages";
import {buildArticleOgInput, createOgImageResponse} from "../../../../utils/og";

interface PageOgProps {
    page: {
        entry: CollectionEntry<"pages">;
        locale: string;
        canonicalId: string;
        articleLang: string;
    };
}

export async function getStaticPaths() {
    const locales = getNonDefaultLocales();
    if (locales.length === 0) return [];
    const allPages = await getCollection("pages");
    return locales.flatMap(locale =>
        resolveLocalizedPages(allPages, locale).map(page => ({
            params: {lang: locale, slug: page.canonicalId},
            props: {page},
        })),
    );
}

export const GET: APIRoute = (context) => {
    const {page} = context.props as PageOgProps;
    const {entry, locale, articleLang} = page;
    const input = buildArticleOgInput({
        title: entry.data.title,
        description: entry.data.description,
        locale,
        articleLang,
        site: context.site,
    });
    return createOgImageResponse(input);
};
