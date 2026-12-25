import {copyFile} from "node:fs/promises";
import {existsSync} from "node:fs";
import {fileURLToPath} from "node:url";
import type {AstroIntegration} from "astro";

/**
 * 为每个 `posts/hello/index.html` 额外输出一份 `posts/hello.html`。
 * GitHub Pages 等静态托管据此直接响应不带斜杠的 `/posts/hello`，不会重定向补斜杠；
 * 原有的 `/posts/hello/` 仍可访问，并由 canonical 指向不带斜杠的地址。
 */
export function htmlFiles(): AstroIntegration {
    return {
        name: "html-files",
        hooks: {
            "astro:build:done": async ({dir, pages}) => {
                await Promise.all(pages.map(async ({pathname}) => {
                    const path = pathname.replace(/^\/+|\/+$/g, "");
                    if (!path) return;
                    const base = fileURLToPath(dir) + path;
                    if (!existsSync(`${base}/index.html`) || existsSync(`${base}.html`)) return;
                    await copyFile(`${base}/index.html`, `${base}.html`);
                }));
            },
        },
    };
}
