import {defineConfig} from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import icon from "astro-icon";
import {satteri} from '@astrojs/markdown-satteri';
import {mdastModifiedTime} from "./src/utils/mdast-modified-time";
import {hastImage} from "./src/utils/hast-image";
import {hastLink} from "./src/utils/hast-link";
import {hastTaskList} from "./src/utils/hast-task-list";
import {hastMermaid} from "./src/utils/hast-mermaid";
import {htmlFiles} from "./src/utils/html-files";
import {siteConfig} from "./src/config";
import {
    buildSitemapI18nConfig,
    buildSitemapMetadata,
    shouldIncludeInSitemap,
} from "./src/utils/sitemap";

import tailwindcss from '@tailwindcss/vite';

const sitemapMeta = buildSitemapMetadata();
const sitemapI18n = buildSitemapI18nConfig();

// https://astro.build/config
export default defineConfig({
    site: siteConfig.site,
    trailingSlash: 'never',
    integrations: [
        mdx(),
        sitemap({
            ...(sitemapI18n ? {i18n: sitemapI18n} : {}),
            filter: (page) => shouldIncludeInSitemap(page, sitemapMeta.excludedPaths),
            serialize: (item) => {
                try {
                    const pathname = new URL(item.url).pathname;
                    const lastmod = sitemapMeta.lastModByPath.get(pathname);
                    if (lastmod) {
                        item.lastmod = lastmod;
                    }
                } catch {
                    // keep item as-is
                }
                return item;
            },
        }),
        icon(),
        htmlFiles(),
    ],
    markdown: {
        syntaxHighlight: {
            type: "shiki",
            excludeLangs: ["mermaid"],
        },
        shikiConfig: {
            themes: {
                light: 'github-light-high-contrast',
                dark: 'github-dark-high-contrast'
            }
        },
        processor: satteri({
            mdastPlugins: [mdastModifiedTime],
            hastPlugins: [hastImage, hastLink, hastTaskList, hastMermaid],
        }),
    },
    devToolbar: {
        enabled: false
    },
    vite: {
        plugins: [tailwindcss()]
    },
});
