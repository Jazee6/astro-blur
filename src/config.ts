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
    /** 可选的界面文案覆写或自定义语言包 */
    messages?: Partial<Messages>
}

export const siteConfig: SiteConfig = {
    title: "Vuiki",
    language: "zh",
    description: "Jazee 的个人博客，基于 Astro Blog Theme Blur 构建。",
    keywords: "Jazee, Vuiki, 博客, 个人博客, Astro, Astro Blog Theme Blur",
    author: "Jazee",
    avatar: "/avatar.avif",
    favicon: "/favicon.svg",
    site: "https://vuiki.com",

    pageSize: 10,

    locales: {
        zh: {
            label: "中文",
            lang: "zh-CN",
        },
        en: {
            label: "English",
            lang: "en",
            description: "Jazee's personal blog. Powered by Astro Blog Theme Blur.",
            keywords: "Jazee, Vuiki, blog, personal blog, Astro, Astro Blog Theme Blur",
        },
    },
    fallbackToDefaultLocale: false,
}

export const navBarConfig: NavBarConfig = {
    links: [
        {
            name: {
                zh: '项目',
                en: 'Projects',
            },
            url: '/projects'
        },
        {
            name: {
                zh: '友链',
                en: 'Links',
            },
            url: '/links'
        },
        {
            name: {
                zh: '关于',
                en: 'About',
            },
            url: '/about'
        }
    ]
}

export const socialLinks: SocialLink[] = [
    // https://icon-sets.iconify.design/material-symbols/
    {
        label: 'GitHub',
        icon: 'mdi-github',
        url: 'https://github.com/Jazee6'
    },
    {
        label: {
            zh: '邮箱',
            en: 'Email',
        },
        icon: 'material-symbols:mail-rounded',
        url: 'mailto:jazee@vuiki.com'
    }
]

export interface SiteConfig {
    title: string
    language: string
    description: string
    keywords: string
    author: string
    avatar: string
    favicon: string
    site: string

    pageSize: number
    twikooUri?: string     // https://twikoo.js.org/

    locales?: Record<string, LocaleConfig>
    fallbackToDefaultLocale?: boolean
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
