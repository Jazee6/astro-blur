import fs from "node:fs";
import path from "node:path";
import {siteConfig} from "../config.ts";
import {getEnabledLocales, type I18nConfig} from "./i18n.ts";

export const POSTS_DIR = "src/content/posts";

const SUPPORTED_EXTENSIONS = [".md", ".mdx"];

export class PostPathError extends Error {
}

export interface CreatePostOptions {
    lang?: string;
    config?: I18nConfig;
}

/**
 * 解析并校验文章路径：
 * - 允许 posts 目录下的安全相对嵌套路径；
 * - 没有扩展名时补 `.md`，有扩展名时只接受 md/mdx；
 * - 拒绝绝对路径、空路径段、`.`/`..` 跳转以及任何逃逸出 posts 根目录的结果。
 */
export function resolvePostPath(input: string, root: string = POSTS_DIR): string {
    if (typeof input !== "string" || input.trim().length === 0) {
        throw new PostPathError("Post path must not be empty");
    }
    if (path.isAbsolute(input)) {
        throw new PostPathError(`Post path must be relative: ${input}`);
    }

    const segments = input.split(/[\\/]/);
    for (const segment of segments) {
        if (segment === "") {
            throw new PostPathError(`Post path contains an empty segment: ${input}`);
        }
        if (segment === "." || segment === "..") {
            throw new PostPathError(`Post path must not contain "." or ".." segments: ${input}`);
        }
    }

    const fileName = segments[segments.length - 1];
    const extension = path.extname(fileName).toLowerCase();
    if (extension && !SUPPORTED_EXTENSIONS.includes(extension)) {
        throw new PostPathError(`Unsupported post extension "${extension}", expected ${SUPPORTED_EXTENSIONS.join(" or ")}`);
    }
    // 归一化为小写扩展名：内容加载器的 glob 模式 **/*.{md,mdx} 区分大小写，
    // 保留大写扩展名（如 hello.MD）创建的文件会被静默忽略
    segments[segments.length - 1] = extension
        ? fileName.replace(/\.[^.]+$/, extension)
        : `${fileName}.md`;

    const rootPath = path.resolve(root);
    const fullPath = path.resolve(rootPath, segments.join("/"));
    if (fullPath !== rootPath && !fullPath.startsWith(rootPath + path.sep)) {
        throw new PostPathError(`Post path escapes the posts directory: ${input}`);
    }
    return fullPath;
}

function getDateString(): string {
    const today = new Date()
    const year = today.getFullYear()
    const month = String(today.getMonth() + 1).padStart(2, "0")
    const day = String(today.getDate()).padStart(2, "0")
    return `${year}-${month}-${day}`
}

/**
 * 解析命令行参数：`bun run new <filename> [--lang <locale>]`
 */
export function parseCliArgs(argv: string[]): {input?: string; lang?: string} {
    let input: string | undefined;
    let lang: string | undefined;

    for (let i = 0; i < argv.length; i++) {
        const arg = argv[i];
        if (arg === "--lang" || arg === "-l") {
            const next = argv[i + 1];
            if (!next || next.startsWith("-")) {
                throw new PostPathError(`Missing value for ${arg}`);
            }
            lang = next;
            i++;
        } else if (arg.startsWith("--lang=")) {
            const value = arg.slice("--lang=".length);
            if (!value) {
                throw new PostPathError("Missing value for --lang");
            }
            lang = value;
        } else if (arg.startsWith("-")) {
            throw new PostPathError(`Unknown option: ${arg}`);
        } else if (!input) {
            input = arg;
        } else {
            throw new PostPathError(`Unexpected extra argument: ${arg}`);
        }
    }

    return {input, lang};
}

/**
 * 创建文章（含父目录）；目标已存在时抛出 PostPathError，绝不覆盖。
 * 指定非默认语言 `lang` 时，自动写入 `<lang>/` 子目录。
 */
export function createPost(
    input: string,
    root: string = POSTS_DIR,
    options: CreatePostOptions = {},
): string {
    const config = options.config ?? siteConfig;
    let targetInput = input;

    if (options.lang) {
        const enabled = getEnabledLocales(config);
        const matched = enabled.find(l => l.toLowerCase() === options.lang!.toLowerCase());
        if (!matched) {
            throw new PostPathError(
                `Locale "${options.lang}" is not enabled in siteConfig (enabled: ${enabled.join(", ")})`,
            );
        }
        if (matched !== config.language) {
            // 校验原始路径后再拼接语言子目录，防止空路径或绝对路径被前缀掩盖
            resolvePostPath(input, root);
            targetInput = `${matched}/${input}`;
        }
    }

    const fullPath = resolvePostPath(targetInput, root);
    if (fs.existsSync(fullPath)) {
        throw new PostPathError(`Post already exists: ${fullPath}`);
    }
    const title = path.basename(fullPath).replace(/\.(md|mdx)$/i, "");
    const yamlTitle = JSON.stringify(title)
    const content = `---
title: ${yamlTitle}
description: ${yamlTitle}
pubDate: ${getDateString()}
tags: []
---
`
    fs.mkdirSync(path.dirname(fullPath), {recursive: true});
    fs.writeFileSync(fullPath, content);
    return fullPath;
}

/**
 * CLI 入口。仅由 scripts/new-post.js 显式调用，导入本模块不产生副作用。
 */
export function runCli(argv: string[] = process.argv.slice(2)): void {
    try {
        const {input, lang} = parseCliArgs(argv);
        if (!input) {
            console.error(`Error: No filename argument provided
Usage: bun run new <filename> [--lang <locale>]
  bun run new hello-world
  bun run new notes/2026/hello           # nested paths create their directories; .md is added when there is no extension
  bun run new hello-world --lang zh      # creates posts/zh/hello-world.md for a non-default locale`)
            process.exit(1);
        }

        const created = createPost(input, POSTS_DIR, {lang});
        console.log(`Post ${created} created`);
    } catch (error) {
        if (error instanceof PostPathError) {
            console.error(`Error: ${error.message}`)
            process.exit(1);
        }
        throw error;
    }
}
