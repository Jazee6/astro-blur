import {describe, expect, test} from "bun:test";
import {markdownToHtml} from "satteri";
import {hastLink} from "./hast-link";

async function hrefOf(url: string) {
    const {html} = await markdownToHtml(`[link](${url})`, {hastPlugins: [hastLink]});
    return html.match(/href="([^"]*)"/)?.[1];
}

describe("hastLink", () => {
    test("去掉站内链接的结尾斜杠，并保留查询参数与锚点", async () => {
        expect(await hrefOf("/posts/hello/")).toBe("/posts/hello");
        expect(await hrefOf("/posts/hello/#intro")).toBe("/posts/hello#intro");
        expect(await hrefOf("/posts/hello/?a=1#intro")).toBe("/posts/hello?a=1#intro");
    });

    test("根路径、文件、外链、锚点与相对链接保持原样", async () => {
        for (const url of [
            "/",
            "/#intro",
            "/about",
            "/rss.xml",
            "//example.com/a/",
            "https://example.com/a/",
            "mailto:hi@example.com",
            "#intro",
            "./hello/",
        ]) {
            expect(await hrefOf(url)).toBe(url);
        }
    });
});
