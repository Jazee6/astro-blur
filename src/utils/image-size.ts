import {openSync, readSync, closeSync, statSync} from "node:fs";
import {join, resolve, sep} from "node:path";

export interface ImageDimensions {
    width: number;
    height: number;
}

const DEFAULT_PUBLIC_DIR = resolve(process.cwd(), "public");
const HEADER_READ_BYTES = 65536;
const MAX_SVG_BYTES = 262144;
const DEFAULT_REMOTE_TIMEOUT_MS = 3000;

const localCache = new Map<string, ImageDimensions | undefined>();
const remoteCache = new Map<string, Promise<ImageDimensions | undefined>>();

function readUint16BE(buf: Uint8Array, offset: number): number {
    return (buf[offset] << 8) | buf[offset + 1];
}

function readUint16LE(buf: Uint8Array, offset: number): number {
    return buf[offset] | (buf[offset + 1] << 8);
}

function readUint24LE(buf: Uint8Array, offset: number): number {
    return buf[offset] | (buf[offset + 1] << 8) | (buf[offset + 2] << 16);
}

function readUint32BE(buf: Uint8Array, offset: number): number {
    return (
        ((buf[offset] << 24) >>> 0)
        + (buf[offset + 1] << 16)
        + (buf[offset + 2] << 8)
        + buf[offset + 3]
    );
}

function ascii(buf: Uint8Array, start: number, length: number): string {
    if (start < 0 || start + length > buf.length) return "";
    let out = "";
    for (let i = start; i < start + length; i++) {
        out += String.fromCharCode(buf[i]);
    }
    return out;
}

function isValidSize(width: number, height: number): boolean {
    return Number.isFinite(width) && Number.isFinite(height) && width > 0 && height > 0;
}

function parsePng(buf: Uint8Array): ImageDimensions | undefined {
    if (buf.length < 24) return undefined;
    if (
        buf[0] !== 0x89 || buf[1] !== 0x50 || buf[2] !== 0x4e || buf[3] !== 0x47
        || buf[4] !== 0x0d || buf[5] !== 0x0a || buf[6] !== 0x1a || buf[7] !== 0x0a
    ) {
        return undefined;
    }
    const width = readUint32BE(buf, 16);
    const height = readUint32BE(buf, 20);
    return isValidSize(width, height) ? {width, height} : undefined;
}

function parseGif(buf: Uint8Array): ImageDimensions | undefined {
    if (buf.length < 10) return undefined;
    const header = ascii(buf, 0, 6);
    if (header !== "GIF87a" && header !== "GIF89a") return undefined;
    const width = readUint16LE(buf, 6);
    const height = readUint16LE(buf, 8);
    return isValidSize(width, height) ? {width, height} : undefined;
}

function parseWebp(buf: Uint8Array): ImageDimensions | undefined {
    if (buf.length < 30) return undefined;
    if (ascii(buf, 0, 4) !== "RIFF" || ascii(buf, 8, 4) !== "WEBP") return undefined;

    const chunk = ascii(buf, 12, 4);
    if (chunk === "VP8X") {
        const width = readUint24LE(buf, 24) + 1;
        const height = readUint24LE(buf, 27) + 1;
        return isValidSize(width, height) ? {width, height} : undefined;
    }
    if (chunk === "VP8L") {
        if (buf[20] !== 0x2f) return undefined;
        const bits =
            buf[21]
            | (buf[22] << 8)
            | (buf[23] << 16)
            | ((buf[24] << 24) >>> 0);
        const width = (bits & 0x3fff) + 1;
        const height = ((bits >>> 14) & 0x3fff) + 1;
        return isValidSize(width, height) ? {width, height} : undefined;
    }
    if (chunk === "VP8 ") {
        if (buf[23] !== 0x9d || buf[24] !== 0x01 || buf[25] !== 0x2a) return undefined;
        const width = readUint16LE(buf, 26) & 0x3fff;
        const height = readUint16LE(buf, 28) & 0x3fff;
        return isValidSize(width, height) ? {width, height} : undefined;
    }
    return undefined;
}

function parseJpeg(buf: Uint8Array): ImageDimensions | undefined {
    if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return undefined;

    let offset = 2;
    while (offset + 4 <= buf.length) {
        while (offset < buf.length && buf[offset] === 0xff) offset++;
        if (offset >= buf.length) break;

        const marker = buf[offset++];
        if (marker === 0xd9 || marker === 0xda) break; // EOI / SOS
        if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue; // standalone

        if (offset + 2 > buf.length) break;
        const length = readUint16BE(buf, offset);
        if (length < 2 || offset + length > buf.length) break;

        const isSof =
            marker >= 0xc0 && marker <= 0xcf
            && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
        if (isSof && length >= 7) {
            const height = readUint16BE(buf, offset + 3);
            const width = readUint16BE(buf, offset + 5);
            return isValidSize(width, height) ? {width, height} : undefined;
        }
        offset += length;
    }
    return undefined;
}

function parseIsobmff(buf: Uint8Array): ImageDimensions | undefined {
    if (buf.length < 16 || ascii(buf, 4, 4) !== "ftyp") return undefined;
    const majorBrand = ascii(buf, 8, 4);
    const knownBrands = new Set(["avif", "avis", "mif1", "msf1", "heic", "heix", "hevc", "hevx"]);
    let matchedBrand = knownBrands.has(majorBrand);
    const ftypSize = readUint32BE(buf, 0);
    if (!matchedBrand && ftypSize >= 16) {
        const end = Math.min(ftypSize, buf.length);
        for (let pos = 16; pos + 4 <= end; pos += 4) {
            if (knownBrands.has(ascii(buf, pos, 4))) {
                matchedBrand = true;
                break;
            }
        }
    }
    if (!matchedBrand) return undefined;

    const sizes: ImageDimensions[] = [];
    let rotated = false;

    const walk = (start: number, end: number) => {
        let pos = start;
        while (pos + 8 <= end) {
            let size = readUint32BE(buf, pos);
            const type = ascii(buf, pos + 4, 4);
            let headerSize = 8;
            if (size === 1) {
                if (pos + 16 > end) break;
                const high = readUint32BE(buf, pos + 8);
                const low = readUint32BE(buf, pos + 12);
                size = high * 0x100000000 + low;
                headerSize = 16;
            } else if (size === 0) {
                size = end - pos;
            }
            if (size < headerSize || pos + size > end) {
                // 允许被截断的容器盒继续向内解析已有字节（如 64KB Range 响应）
                if (type === "meta" || type === "iprp" || type === "ipco") {
                    const childStart = pos + headerSize + (type === "meta" ? 4 : 0);
                    if (childStart < end) walk(childStart, end);
                }
                break;
            }

            const boxEnd = pos + size;
            if (type === "meta") {
                walk(pos + headerSize + 4, boxEnd);
            } else if (type === "iprp" || type === "ipco") {
                walk(pos + headerSize, boxEnd);
            } else if (type === "ispe" && size >= headerSize + 12) {
                const width = readUint32BE(buf, pos + headerSize + 4);
                const height = readUint32BE(buf, pos + headerSize + 8);
                if (isValidSize(width, height)) {
                    sizes.push({width, height});
                }
            } else if (type === "irot" && size >= headerSize + 1) {
                const angle = buf[pos + headerSize] & 0x03;
                if (angle === 1 || angle === 3) {
                    rotated = true;
                }
            }

            pos = boxEnd;
        }
    };

    walk(0, buf.length);
    if (sizes.length === 0) return undefined;

    // 部分 AVIF 同时包含缩略图与主图的 ispe，选取面积最大的作为主图尺寸
    const primary = sizes.reduce((best, cur) =>
        cur.width * cur.height > best.width * best.height ? cur : best,
    );
    return rotated ? {width: primary.height, height: primary.width} : primary;
}

function parseSvgLength(raw: string | undefined): number | undefined {
    if (!raw) return undefined;
    const trimmed = raw.trim();
    if (trimmed.endsWith("%")) return undefined;
    const match = trimmed.match(/^([0-9]+(?:\.[0-9]+)?)(?:px)?$/i);
    if (!match) return undefined;
    const value = Math.round(Number(match[1]));
    return value > 0 ? value : undefined;
}

function parseSvg(buf: Uint8Array): ImageDimensions | undefined {
    const text = new TextDecoder("utf-8", {fatal: false}).decode(buf);
    const svgMatch = text.match(/<svg\b([^>]*)>/i);
    if (!svgMatch) return undefined;
    const attrs = svgMatch[1];

    const widthAttr = attrs.match(/\bwidth\s*=\s*["']([^"']+)["']/i)?.[1];
    const heightAttr = attrs.match(/\bheight\s*=\s*["']([^"']+)["']/i)?.[1];
    const width = parseSvgLength(widthAttr);
    const height = parseSvgLength(heightAttr);
    if (width && height) return {width, height};

    const viewBox = attrs.match(/\bviewBox\s*=\s*["']([^"']+)["']/i)?.[1];
    if (viewBox) {
        const parts = viewBox.trim().split(/[\s,]+/).map(Number);
        if (parts.length === 4 && isValidSize(parts[2], parts[3])) {
            const vbWidth = Math.round(parts[2]);
            const vbHeight = Math.round(parts[3]);
            if (width && !height) {
                return {width, height: Math.round((width * vbHeight) / vbWidth)};
            }
            if (height && !width) {
                return {width: Math.round((height * vbWidth) / vbHeight), height};
            }
            return {width: vbWidth, height: vbHeight};
        }
    }
    return undefined;
}

/**
 * 从图片文件头字节解析自然宽高（支持 PNG、GIF、WebP、JPEG、AVIF/HEIF、SVG）。
 */
export function parseImageDimensions(buf: Uint8Array): ImageDimensions | undefined {
    return (
        parsePng(buf)
        ?? parseWebp(buf)
        ?? parseGif(buf)
        ?? parseJpeg(buf)
        ?? parseIsobmff(buf)
        ?? parseSvg(buf)
    );
}

/**
 * 读取 public/ 下本地静态图片的自然尺寸（零网络、带内存缓存）。
 */
export function getPublicImageDimensions(
    src: string,
    publicDir: string = DEFAULT_PUBLIC_DIR,
): ImageDimensions | undefined {
    if (!src.startsWith("/") || src.startsWith("//")) return undefined;

    const cleanPath = src.split(/[?#]/, 1)[0];
    let decoded: string;
    try {
        decoded = decodeURIComponent(cleanPath);
    } catch {
        return undefined;
    }

    const baseDir = resolve(publicDir);
    const fullPath = resolve(join(baseDir, decoded.replace(/^\/+/, "")));
    if (fullPath !== baseDir && !fullPath.startsWith(baseDir + sep)) {
        return undefined;
    }

    if (localCache.has(fullPath)) {
        return localCache.get(fullPath);
    }

    let result: ImageDimensions | undefined;
    try {
        const st = statSync(fullPath);
        if (st.isFile() && st.size > 0) {
            const isSvg = fullPath.toLowerCase().endsWith(".svg");
            const readLen = Math.min(st.size, isSvg ? MAX_SVG_BYTES : HEADER_READ_BYTES);
            const buffer = new Uint8Array(readLen);
            const fd = openSync(fullPath, "r");
            try {
                const bytesRead = readSync(fd, buffer, 0, readLen, 0);
                result = parseImageDimensions(buffer.subarray(0, bytesRead));
            } finally {
                closeSync(fd);
            }
        }
    } catch {
        result = undefined;
    }

    localCache.set(fullPath, result);
    return result;
}

async function readPartialBody(
    response: Response,
    maxBytes: number,
): Promise<Uint8Array | undefined> {
    if (!response.body) {
        const arrayBuf = await response.arrayBuffer();
        return new Uint8Array(arrayBuf, 0, Math.min(arrayBuf.byteLength, maxBytes));
    }

    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;

    try {
        while (total < maxBytes) {
            const {done, value} = await reader.read();
            if (done || !value) break;
            const remaining = maxBytes - total;
            const slice = value.byteLength > remaining ? value.subarray(0, remaining) : value;
            chunks.push(slice);
            total += slice.byteLength;
            if (total >= maxBytes) {
                await reader.cancel().catch(() => {});
                break;
            }
        }
    } finally {
        reader.releaseLock();
    }

    if (total === 0) return undefined;
    const out = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
        out.set(chunk, offset);
        offset += chunk.byteLength;
    }
    return out;
}

/**
 * 构建期探测远程图片自然尺寸：仅通过 Range 请求拉取文件头（默认 3s 超时），
 * 带按 URL 的内存去重缓存；离线、超时或不可解析时静默返回 undefined，不阻塞构建。
 */
export function getRemoteImageDimensions(
    src: string,
    options?: {timeoutMs?: number; fetchImpl?: typeof fetch; bypassCache?: boolean},
): Promise<ImageDimensions | undefined> {
    if (!/^https?:\/\//i.test(src)) return Promise.resolve(undefined);

    const bypass = Boolean(options?.bypassCache || options?.fetchImpl);
    if (!bypass && remoteCache.has(src)) {
        return remoteCache.get(src)!;
    }

    const fetchFn = options?.fetchImpl ?? fetch;
    const timeoutMs = options?.timeoutMs ?? DEFAULT_REMOTE_TIMEOUT_MS;

    const promise = (async () => {
        try {
            const response = await fetchFn(src, {
                headers: {Range: `bytes=0-${HEADER_READ_BYTES - 1}`},
                signal: AbortSignal.timeout(timeoutMs),
            });
            if (!response.ok) return undefined;
            const buf = await readPartialBody(response, HEADER_READ_BYTES);
            return buf ? parseImageDimensions(buf) : undefined;
        } catch {
            return undefined;
        }
    })();

    if (!bypass) {
        remoteCache.set(src, promise);
    }
    return promise;
}
