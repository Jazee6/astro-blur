import {defineHastPlugin} from "satteri";
import {getPublicImageDimensions, getRemoteImageDimensions} from "./image-size.ts";

const IMAGE_INDEX_KEY = "hastImageIndex";

function hasExplicitDimension(value: unknown): boolean {
    return value !== undefined && value !== null && value !== "";
}

/**
 * 正文图片处理：
 * - 为所有正文图片添加缩放标记（medium-zoom）与异步解码；
 * - 首图不延迟加载并标记 fetchpriority="high"（避免首屏 LCP 延迟），其余图片保持 loading="lazy"；
 * - 缺省宽高时自动补全本地 public/ 或远程图片的自然尺寸，防止加载引发 CLS。
 */
export function createHastImage(options?: {publicDir?: string}) {
    return defineHastPlugin({
        name: "hast-image",
        before(_root, context) {
            context.data[IMAGE_INDEX_KEY] = 0;
        },
        element: {
            filter: ["img"],
            async visit(node, context) {
                const index = Number(context.data[IMAGE_INDEX_KEY] ?? 0);
                context.data[IMAGE_INDEX_KEY] = index + 1;

                if (node.properties.decoding === undefined) {
                    context.setProperty(node, "decoding", "async");
                }

                if (index === 0) {
                    if (node.properties.fetchpriority === undefined && node.properties.fetchPriority === undefined) {
                        context.setProperty(node, "fetchpriority", "high");
                    }
                } else if (node.properties.loading === undefined) {
                    context.setProperty(node, "loading", "lazy");
                }

                context.setProperty(node, "dataZoomable", "");

                const hasWidth = hasExplicitDimension(node.properties.width);
                const hasHeight = hasExplicitDimension(node.properties.height);
                const src = typeof node.properties.src === "string" ? node.properties.src : "";

                if ((!hasWidth || !hasHeight) && src) {
                    const dims = src.startsWith("/") && !src.startsWith("//")
                        ? getPublicImageDimensions(src, options?.publicDir)
                        : /^https?:\/\//i.test(src)
                            ? await getRemoteImageDimensions(src)
                            : undefined;
                    if (dims) {
                        if (!hasWidth) context.setProperty(node, "width", dims.width);
                        if (!hasHeight) context.setProperty(node, "height", dims.height);
                    }
                }
            },
        },
    });
}

export const hastImage = createHastImage();
