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
    title: "Astro Blur",
    language: "en",
    description: "A static blog theme built with Astro. Powered by Astro Blog Theme Blur.",
    keywords: "Astro, blog, theme, Astro Blog Theme Blur",
    author: "Astro Blur",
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
    label: string
    icon: string
    url: string
}
