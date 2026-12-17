import {describe, expect, test} from "bun:test";
import {getReservedPathConflict} from "./pages";

describe("getReservedPathConflict", () => {
    test("普通与嵌套页面路径不冲突", () => {
        expect(getReservedPathConflict("about")).toBeNull();
        expect(getReservedPathConflict("docs/guide")).toBeNull();
        expect(getReservedPathConflict("2026-plan")).toBeNull();
    });

    test("与主题保留路径冲突（含嵌套与大小写）", () => {
        expect(getReservedPathConflict("links")).not.toBeNull();
        expect(getReservedPathConflict("tags/custom")).not.toBeNull();
        expect(getReservedPathConflict("Posts")).not.toBeNull();
        expect(getReservedPathConflict("rss.xml")).not.toBeNull();
        expect(getReservedPathConflict("llms.txt")).not.toBeNull();
        expect(getReservedPathConflict("llms-full.txt")).not.toBeNull();
        expect(getReservedPathConflict("manifest.json")).not.toBeNull();
        expect(getReservedPathConflict("og")).not.toBeNull();
        expect(getReservedPathConflict("og.png")).not.toBeNull();
    });

    test("纯数字首段与首页分页冲突", () => {
        expect(getReservedPathConflict("2")).not.toBeNull();
        expect(getReservedPathConflict("10/notes")).not.toBeNull();
    });

    test("与站点地图冲突", () => {
        expect(getReservedPathConflict("sitemap-index.xml")).not.toBeNull();
        expect(getReservedPathConflict("sitemap-0.xml")).not.toBeNull();
        expect(getReservedPathConflict("sitemap-guide")).toBeNull();
    });

    test("多语言站点中非默认语言码作为保留路径且子路径同样校验", () => {
        expect(getReservedPathConflict("zh", ["zh"])).not.toBeNull();
        expect(getReservedPathConflict("zh/about", ["zh"])).toBeNull();
        expect(getReservedPathConflict("zh/posts", ["zh"])).not.toBeNull();
        expect(getReservedPathConflict("zh/2", ["zh"])).not.toBeNull();
        expect(getReservedPathConflict("zh/zh", ["zh"])).not.toBeNull();
    });
});
