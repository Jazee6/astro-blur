import {defineHastPlugin} from "satteri";
import {stripTrailingSlash} from "./i18n.ts";

/**
 * 正文站内链接统一去掉结尾斜杠，与全站 URL 形式保持一致；外链、锚点与相对链接保持原样。
 */
export const hastLink = defineHastPlugin({
    name: "hast-link",
    element: {
        filter: ["a"],
        visit(node, context) {
            const {href} = node.properties;
            if (typeof href !== "string" || !href.startsWith("/") || href.startsWith("//")) return;

            const normalized = stripTrailingSlash(href);
            if (normalized !== href) context.setProperty(node, "href", normalized);
        },
    },
});
