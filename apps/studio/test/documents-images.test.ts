import { describe, expect, it } from "vitest";
import { checkImage } from "../src/server/documents/images.js";
import { DEFAULT_DOCUMENT_LIMITS } from "../src/server/documents/limits.js";
import { GIF, JPEG, SVG, WEBP_LOSSLESS, WEBP_LOSSY } from "./image-fixtures.js";
import { SIGNATURE, chunk, header, png } from "./png-fixtures.js";

// Story v2.4/005, UT-4 (FR-004; spec section 10, PC-2; AC-002, AC-010, AC-016): the structural checks of the five formats, on whole and on damaged files. They
// decode no picture data, so what they prove is that a required part or the end is there, and for PNG that each chunk matches its checksum.

const MAX = DEFAULT_DOCUMENT_LIMITS.maxImagePixels;
const check = (bytes: Uint8Array, maxPixels: number = MAX) => checkImage(bytes, maxPixels);
const unsupported = { ok: false, reason: "unsupported-format" };

const RASTER: ReadonlyArray<readonly [string, string, Buffer]> = [
  ["a PNG", "png", png(24, 16)],
  ["a JPEG", "jpeg", JPEG],
  ["a GIF", "gif", GIF],
  ["a lossy WebP", "webp", WEBP_LOSSY],
  ["a lossless WebP", "webp", WEBP_LOSSLESS],
];

describe("whole files (FR-004, AC-002)", () => {
  it.each(RASTER)("takes %s by its content", (_name, format, bytes) => {
    expect(check(bytes)).toEqual({ ok: true, format });
  });

  it.each(RASTER)("takes %s with bytes after its end", (_name, format, bytes) => {
    expect(check(Buffer.concat([bytes, Buffer.from("trailing")]))).toEqual({ ok: true, format });
  });

  it("takes an SVG after a byte-order mark, an XML declaration, comments and a document type, or with nothing before the root", () => {
    expect(check(SVG)).toEqual({ ok: true, format: "svg" });
    for (const text of ["<svg/>", "\uFEFF<svg xmlns='x'></svg>", "\n  <!-- a -->\n<!--b-->\n<svg\nwidth='1'/>", '<?xml version="1.0"?><!DOCTYPE svg [ <!ENTITY a "]>"> <!-- ] --> ]><svg>']) expect(check(Buffer.from(text)), text).toEqual({ ok: true, format: "svg" });
  });
});

describe("files that are not one of the five formats, or not whole", () => {
  it("refuses text, whatever it is called, and an empty file (AC-002)", () => {
    for (const text of ["", "plain text named picture.png", "# Markdown", '{"svg": true}']) expect(check(Buffer.from(text)), text).toEqual(unsupported);
  });

  it.each(RASTER)("refuses %s cut short anywhere", (_name, _format, bytes) => {
    for (let length = 0; length < bytes.length; length++) expect(check(bytes.subarray(0, length)).ok, `the first ${String(length)} of ${String(bytes.length)} bytes`).toBe(false);
  });

  it("refuses a PNG whose chunk does not match its checksum, that lacks a header first, picture data or an end", () => {
    const parts = (...chunks: Buffer[]) => Buffer.concat([SIGNATURE, ...chunks]);
    const data = chunk("IDAT", Buffer.from([1, 2, 3]));
    const end = chunk("IEND", Buffer.alloc(0));
    expect(check(parts(header(2, 2), data, end))).toEqual({ ok: true, format: "png" });
    expect(check(parts(header(2, 2), chunk("IDAT", Buffer.from([1, 2, 3]), 7), end))).toEqual(unsupported);
    const flipped = Buffer.from(png(24, 16));
    flipped[flipped.length - 20] = (flipped[flipped.length - 20] ?? 0) ^ 0xff;
    expect(check(flipped)).toEqual(unsupported);
    expect(check(parts(data, header(2, 2), end))).toEqual(unsupported);
    expect(check(parts(header(2, 2), end))).toEqual(unsupported);
    expect(check(parts(header(2, 2), data))).toEqual(unsupported);
    expect(check(parts(header(0, 2), data, end))).toEqual(unsupported);
  });

  it("refuses a JPEG with no frame header or no image data, and a GIF with no image", () => {
    expect(check(Buffer.from([0xff, 0xd8, 0xff, 0xda, 0x00, 0x02, 0x00, 0xff, 0xd9]))).toEqual(unsupported);
    expect(check(Buffer.from([0xff, 0xd8, 0xff, 0xd9]))).toEqual(unsupported);
    expect(check(Buffer.concat([GIF.subarray(0, 19), Buffer.from([0x3b])]))).toEqual(unsupported);
  });

  it("refuses markup whose first element is not svg, and an SVG that is not UTF-8", () => {
    for (const text of ["<html><svg/></html>", "<svgx>", "<SVG>", "<!-- unfinished <svg>", "<!DOCTYPE svg [ <svg>", '<?xml-stylesheet href="a.css"?><svg/>', "text <svg/>"]) expect(check(Buffer.from(text)), text).toEqual(unsupported);
    expect(check(Buffer.concat([Buffer.from("<svg>"), Buffer.from([0xc3, 0x28]), Buffer.from("</svg>")]))).toEqual(unsupported);
    expect(check(Buffer.from("\uFEFF<svg/>", "utf16le"))).toEqual(unsupported);
  });
});

describe("the pixel bound (AC-016)", () => {
  it.each(RASTER)("refuses %s of more pixels than the bound as too large, and takes it at the bound", (_name, format, bytes) => {
    const pixels = format === "gif" ? 1 : 24 * 16;
    expect(check(bytes, pixels)).toEqual({ ok: true, format });
    expect(check(bytes, pixels - 1)).toEqual({ ok: false, reason: "too-large" });
  });

  it("refuses a PNG of 20,000 by 20,000 pixels, and gives an SVG no pixel limit", () => {
    expect(check(png(20_000))).toEqual({ ok: false, reason: "too-large" });
    expect(check(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="100000" height="100000"/>'))).toEqual({ ok: true, format: "svg" });
  });
});

describe("a long hostile file is judged in linear time", () => {
  it("reads a 10 MiB file of comments, of chunks and of segments quickly", () => {
    const size = DEFAULT_DOCUMENT_LIMITS.maxImageBytes;
    const comments = Buffer.from("<!-- x -->".repeat(Math.floor(size / 10)));
    const unfinished = Buffer.from("<!--".repeat(Math.floor(size / 4)));
    const emptyChunks = Buffer.concat([SIGNATURE, header(1, 1), Buffer.alloc(size - 64, chunk("zzZz", Buffer.alloc(0)))]);
    const fills = Buffer.concat([Buffer.from([0xff, 0xd8]), Buffer.alloc(size, 0xff)]);
    const started = performance.now();
    for (const bytes of [comments, unfinished, emptyChunks, fills]) expect(check(bytes).ok).toBe(false);
    expect(performance.now() - started).toBeLessThan(5_000);
  });
});
