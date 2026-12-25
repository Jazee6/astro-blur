import type {Messages} from "./utils/i18n.ts";

export type LocalizedText = string | Record<string, string>;

export interface LocaleConfig {
    /** 语言切换器中展示的语言名称，如 "English"、"中文" */
    label: string
    /** 可选的 HTML lang 属性值（默认使用 locale 键名，如将 "zh" 标为 "zh-CN"） */
    lang?: string
    /** 可选的按语言覆写站点元信息 */
    title?: string
    description?: string
    keywords?: string
    author?: string
    authorBio?: string
    /** 可选的界面文案覆写或自定义语言包 */
    messages?: Partial<Messages>
}

export interface RobotsConfig {
    /** 额外禁止抓取的路径（默认已包含 /pagefind/） */
    disallow?: string[]
    /** 针对 AI 爬虫的策略配置 */
    aiCrawlers?: {
        /** 是否拦截常见大模型训练爬虫（GPTBot、ClaudeBot、CCBot、Google-Extended 等），默认 false */
        blockTraining?: boolean
        /** 是否显式放行 AI 搜索引用爬虫（OAI-SearchBot、PerplexityBot、Claude-SearchBot 等），默认 true */
        allowSearch?: boolean
    }
}

export interface ManifestConfig {
    shortName?: string
    backgroundColor?: string
    themeColor?: string
    icons?: {
        src: string
        sizes: string
        type: string
    }[]
    relatedApplications?: {
        platform: string
        url: string
    }[]
}

export const siteConfig: SiteConfig = {
    title: "Astro Blur",
    language: "en",
    description: "A static blog theme built with Astro. Powered by Astro Blog Theme Blur.",
    keywords: "Astro, blog, theme, Astro Blog Theme Blur",
    author: "Astro Blur",
    authorBio: "A quiet place for notes on design and the web.",
    avatar: "/identity.svg",
    favicon: "/identity.svg",
    site: "https://example.com",

    pageSize: 10,

    // 多语言示例（取消注释即可启用；仅保留一种语言或省略时保持单语言模式）：
    // locales: {
    //     en: {
    //         label: "English",
    //     },
    //     zh: {
    //         label: "中文",
    //         lang: "zh-CN",
    //         description: "基于 Astro 构建的静态博客主题。",
    //     },
    // },
    // fallbackToDefaultLocale: false,
}

export const navBarConfig: NavBarConfig = {
    links: [
        {
            name: 'Projects',
            url: '/projects'
        },
        {
            name: 'Links',
            url: '/links'
        },
        {
            name: 'About',
            url: '/about'
        }
    ]
}

export const socialLinks: SocialLink[] = [
    // https://icon-sets.iconify.design/material-symbols/
    {
        label: 'GitHub',
        icon: 'mdi-github',
        url: 'https://github.com/Jazee6/astro-blur'
    }
]

export interface SiteConfig {
    title: string
    language: string
    description: string
    keywords: string
    author: string
    authorBio?: string
    avatar: string
    /** 可选：覆写全站默认社交分享卡片图；省略时在构建期自动生成 /og.png */
    ogImage?: string
    favicon: string
    site: string

    pageSize: number
    twikooUri?: string     // https://twikoo.js.org/

    locales?: Record<string, LocaleConfig>
    fallbackToDefaultLocale?: boolean
    robots?: RobotsConfig
    manifest?: ManifestConfig
}

export interface NavBarConfig {
    links: {
        name: LocalizedText
        url: string
        target?: string
    }[]
}

export interface SocialLink {
    label: LocalizedText
    icon: string
    url: string
}
