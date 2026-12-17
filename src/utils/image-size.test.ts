import {describe, expect, test} from "bun:test";
import {mkdtempSync, rmSync, writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {getPublicImageDimensions, getRemoteImageDimensions, parseImageDimensions} from "./image-size";

function box(type: string, payload: Uint8Array): Uint8Array {
    const out = new Uint8Array(8 + payload.length);
    const dv = new DataView(out.buffer);
    dv.setUint32(0, out.length, false);
    for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
    out.set(payload, 8);
    return out;
}

function concat(...parts: Uint8Array[]): Uint8Array {
    const total = parts.reduce((sum, p) => sum + p.length, 0);
    const out = new Uint8Array(total);
    let offset = 0;
    for (const p of parts) {
        out.set(p, offset);
        offset += p.length;
    }
    return out;
}

describe("parseImageDimensions", () => {
    test("解析 PNG 宽高", () => {
        const buf = new Uint8Array(24);
        buf.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
        const dv = new DataView(buf.buffer);
        dv.setUint32(16, 640, false);
        dv.setUint32(20, 480, false);
        expect(parseImageDimensions(buf)).toEqual({width: 640, height: 480});
    });

    test("解析 GIF 宽高", () => {
        const buf = new Uint8Array(10);
        buf.set(Buffer.from("GIF89a"));
        const dv = new DataView(buf.buffer);
        dv.setUint16(6, 320, true);
        dv.setUint16(8, 240, true);
        expect(parseImageDimensions(buf)).toEqual({width: 320, height: 240});
    });

    test("解析 JPEG SOF0 宽高", () => {
        const buf = new Uint8Array([
            0xff, 0xd8,
            0xff, 0xe0, 0x00, 0x04, 0x00, 0x00,
            0xff, 0xc0, 0x00, 0x0b, 0x08,
            0x02, 0xd0, // height 720
            0x05, 0x00, // width 1280
            0x03, 0x01, 0x11, 0x00,
        ]);
        expect(parseImageDimensions(buf)).toEqual({width: 1280, height: 720});
    });

    test("解析 WebP VP8X / VP8L / VP8 宽高", () => {
        const vp8x = new Uint8Array(30);
        vp8x.set(Buffer.from("RIFF"), 0);
        vp8x.set(Buffer.from("WEBP"), 8);
        vp8x.set(Buffer.from("VP8X"), 12);
        // width - 1 = 1279 (0x0004ff), height - 1 = 716 (0x0002cc)
        vp8x.set([0xff, 0x04, 0x00], 24);
        vp8x.set([0xcc, 0x02, 0x00], 27);
        expect(parseImageDimensions(vp8x)).toEqual({width: 1280, height: 717});

        const vp8l = new Uint8Array(30);
        vp8l.set(Buffer.from("RIFF"), 0);
        vp8l.set(Buffer.from("WEBP"), 8);
        vp8l.set(Buffer.from("VP8L"), 12);
        vp8l[20] = 0x2f;
        const bits = (511) | (255 << 14); // 512 x 256
        vp8l[21] = bits & 0xff;
        vp8l[22] = (bits >>> 8) & 0xff;
        vp8l[23] = (bits >>> 16) & 0xff;
        vp8l[24] = (bits >>> 24) & 0xff;
        expect(parseImageDimensions(vp8l)).toEqual({width: 512, height: 256});

        const vp8 = new Uint8Array(30);
        vp8.set(Buffer.from("RIFF"), 0);
        vp8.set(Buffer.from("WEBP"), 8);
        vp8.set(Buffer.from("VP8 "), 12);
        vp8.set([0x9d, 0x01, 0x2a], 23);
        const dv = new DataView(vp8.buffer);
        dv.setUint16(26, 800, true);
        dv.setUint16(28, 600, true);
        expect(parseImageDimensions(vp8)).toEqual({width: 800, height: 600});
    });

    test("解析 AVIF ispe 与 irot 旋转", () => {
        const ftyp = box("ftyp", Buffer.from("avif\0\0\0\0mif1avif"));
        const ispePayload = new Uint8Array(12);
        const dv = new DataView(ispePayload.buffer);
        dv.setUint32(4, 1600, false);
        dv.setUint32(8, 900, false);
        const ipco = box("ipco", box("ispe", ispePayload));
        const iprp = box("iprp", ipco);
        const meta = box("meta", concat(new Uint8Array(4), iprp));
        expect(parseImageDimensions(concat(ftyp, meta))).toEqual({width: 1600, height: 900});

        const ipcoRotated = box("ipco", concat(box("ispe", ispePayload), box("irot", new Uint8Array([1]))));
        const metaRotated = box("meta", concat(new Uint8Array(4), box("iprp", ipcoRotated)));
        expect(parseImageDimensions(concat(ftyp, metaRotated))).toEqual({width: 900, height: 1600});
    });

    test("解析 SVG 显式宽高与 viewBox 回退", () => {
        expect(parseImageDimensions(Buffer.from('<svg width="200px" height="100px"></svg>')))
            .toEqual({width: 200, height: 100});
        expect(parseImageDimensions(Buffer.from('<svg viewBox="0 0 1280 720"></svg>')))
            .toEqual({width: 1280, height: 720});
        expect(parseImageDimensions(Buffer.from('<svg width="100%" viewBox="0 0 64 64"></svg>')))
            .toEqual({width: 64, height: 64});
    });
});

describe("getPublicImageDimensions & getRemoteImageDimensions", () => {
    test("读取 public/ 下的静态图片并拒绝目录穿越", () => {
        const dir = mkdtempSync(join(tmpdir(), "astro-blur-img-"));
        try {
            writeFileSync(join(dir, "sample.svg"), '<svg viewBox="0 0 64 64"></svg>');
            expect(getPublicImageDimensions("/sample.svg", dir)).toEqual({width: 64, height: 64});
            expect(getPublicImageDimensions("/../package.json", dir)).toBeUndefined();
            expect(getPublicImageDimensions("https://example.com/a.png", dir)).toBeUndefined();
        } finally {
            rmSync(dir, {recursive: true, force: true});
        }
    });

    test("远程探测正常返回尺寸并在异常时静默返回 undefined", async () => {
        const png = new Uint8Array(24);
        png.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
        const dv = new DataView(png.buffer);
        dv.setUint32(16, 1024, false);
        dv.setUint32(20, 512, false);

        const okFetch = (async () => new Response(png, {status: 206})) as unknown as typeof fetch;
        expect(await getRemoteImageDimensions("https://example.com/demo.png", {fetchImpl: okFetch}))
            .toEqual({width: 1024, height: 512});

        const failFetch = (async () => {
            throw new Error("offline");
        }) as unknown as typeof fetch;
        expect(await getRemoteImageDimensions("https://example.com/offline.png", {fetchImpl: failFetch}))
            .toBeUndefined();
    });
});
