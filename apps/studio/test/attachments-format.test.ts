import { describe, expect, it } from "vitest";
import { SNIFF_BYTES, extensionOf, sniff } from "../src/server/attachments/format.js";
import { gif, jpeg, png, webp } from "./attachments-helpers.js";

// Story v2.1/011, slice 2 (FR-004, AC-004): the format is judged from the first bytes only.
describe("which image formats are taken", () => {
  it("takes PNG, JPEG, GIF (both versions) and WebP by their first bytes, with the extension of each", () => {
    expect(sniff(png())).toBe("png");
    expect(sniff(jpeg())).toBe("jpeg");
    expect(sniff(gif())).toBe("gif");
    expect(sniff(Buffer.concat([Buffer.from("GIF87a"), Buffer.alloc(10)]))).toBe("gif");
    expect(sniff(webp())).toBe("webp");
    expect([png(), jpeg(), gif(), webp()].map((bytes) => extensionOf(sniff(bytes) ?? "png"))).toEqual(["png", "jpg", "gif", "webp"]);
  });

  it("takes the shortest valid beginnings and refuses the same bytes cut short, and empty input", () => {
    expect(sniff(png(8))).toBe("png");
    expect(sniff(png().subarray(0, 7))).toBeUndefined();
    expect(sniff(jpeg(3))).toBe("jpeg");
    expect(sniff(jpeg().subarray(0, 2))).toBeUndefined();
    expect(sniff(gif(6))).toBe("gif");
    expect(sniff(gif().subarray(0, 5))).toBeUndefined();
    expect(sniff(webp(SNIFF_BYTES))).toBe("webp");
    expect(sniff(webp().subarray(0, SNIFF_BYTES - 1))).toBeUndefined();
    expect(sniff(new Uint8Array(0))).toBeUndefined();
  });

  it("refuses SVG, BMP, TIFF, HEIC, PDF, text and a RIFF file that is not WebP, whatever the name or type", () => {
    const samples: Array<[string, Buffer]> = [
      ["svg", Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>')],
      ["bmp", Buffer.concat([Buffer.from("BM"), Buffer.alloc(30)])],
      ["tiff-le", Buffer.concat([Buffer.from([0x49, 0x49, 0x2a, 0x00]), Buffer.alloc(30)])],
      ["tiff-be", Buffer.concat([Buffer.from([0x4d, 0x4d, 0x00, 0x2a]), Buffer.alloc(30)])],
      ["heic", Buffer.concat([Buffer.alloc(4), Buffer.from("ftypheic"), Buffer.alloc(20)])],
      ["pdf", Buffer.from("%PDF-1.7\n")],
      ["text", Buffer.from("hello, this is not an image at all")],
      ["wav", Buffer.concat([Buffer.from("RIFF"), Buffer.alloc(4), Buffer.from("WAVE"), Buffer.alloc(8)])],
    ];
    for (const [name, bytes] of samples) expect(sniff(bytes), name).toBeUndefined();
  });

  it("looks at nothing but the bytes: a PNG signature after other bytes is not a PNG", () => {
    expect(sniff(Buffer.concat([Buffer.from("x"), png()]))).toBeUndefined();
  });
});
