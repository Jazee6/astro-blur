import {describe, expect, test} from "bun:test";
import {mkdtempSync, rmSync, writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {markdownToHtml} from "satteri";
import {createHastImage} from "./hast-image";
import {hastTaskList} from "./hast-task-list";

describe("hastImage & hastTaskList", () => {
    test("首图不设 loading=lazy 且标记 fetchpriority=high，其余图片懒加载并补全本地尺寸", async () => {
        const dir = mkdtempSync(join(tmpdir(), "astro-blur-hast-img-"));
        try {
            writeFileSync(join(dir, "sample.svg"), '<svg viewBox="0 0 64 64"></svg>');
            const md = [
                "![First](/sample.svg)",
                "",
                "![Second](/sample.svg)",
            ].join("\n");

            const {html} = await markdownToHtml(md, {hastPlugins: [createHastImage({publicDir: dir})]});
            const imgs = [...html.matchAll(/<img\b[^>]*>/g)].map(m => m[0]);
            expect(imgs).toHaveLength(2);

            expect(imgs[0]).not.toContain('loading="lazy"');
            expect(imgs[0]).toContain('fetchpriority="high"');
            expect(imgs[0]).toContain('decoding="async"');
            expect(imgs[0]).toContain('width="64"');
            expect(imgs[0]).toContain('height="64"');
            expect(imgs[0]).toContain("data-zoomable");

            expect(imgs[1]).toContain('loading="lazy"');
            expect(imgs[1]).not.toContain('fetchpriority="high"');
            expect(imgs[1]).toContain('width="64"');
            expect(imgs[1]).toContain('height="64"');
        } finally {
            rmSync(dir, {recursive: true, force: true});
        }
    });

    test("为 GFM 任务列表复选框注入对应条目的 aria-label", async () => {
        const md = [
            "- [x] A completed task",
            "- [ ] A pending task",
        ].join("\n");

        const {html} = await markdownToHtml(md, {hastPlugins: [hastTaskList]});
        expect(html).toContain('aria-label="A completed task"');
        expect(html).toContain('aria-label="A pending task"');
    });
});
