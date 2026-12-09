import { describe, expect, it } from "vitest";
import { languageOf } from "../src/shared/languages.js";
import { analyzeText } from "../src/server/documents/text.js";

// Story v2/005, slice 4 (FR-002, FR-016, EC-18): the analysis of the bytes a read returned.

const enc = (text: string): Uint8Array => new TextEncoder().encode(text);

describe("analyzeText", () => {
  it("reports valid UTF-8, the byte-order mark and the line-ending style", () => {
    expect(analyzeText(enc("a\nb\n"))).toEqual({ valid: true, bom: false, lineEnding: "lf", faithful: true });
    expect(analyzeText(enc("a\r\nb\r\n"))).toEqual({ valid: true, bom: false, lineEnding: "crlf", faithful: true });
    expect(analyzeText(enc("no newline at all"))).toEqual({ valid: true, bom: false, lineEnding: "none", faithful: true });
    expect(analyzeText(new Uint8Array([0xef, 0xbb, 0xbf, 0x61]))).toEqual({ valid: true, bom: true, lineEnding: "none", faithful: true });
    expect(analyzeText(enc(""))).toEqual({ valid: true, bom: false, lineEnding: "none", faithful: true });
  });

  it("is not faithful (read-only, FR-016) for mixed line endings and for a lone carriage return", () => {
    expect(analyzeText(enc("a\r\nb\nc")).valid && (analyzeText(enc("a\r\nb\nc")) as { faithful: boolean }).faithful).toBe(false);
    expect((analyzeText(enc("a\rb")) as { faithful: boolean }).faithful).toBe(false);
    expect((analyzeText(enc("a\r\n\rb")) as { faithful: boolean }).faithful).toBe(false);
  });

  it("is not text for invalid UTF-8, NUL anywhere, an overlong form and a lone surrogate encoding; U+2028 and unusual characters are text and are not line endings", () => {
    expect(analyzeText(new Uint8Array([0x61, 0xff]))).toEqual({ valid: false });
    expect(analyzeText(new Uint8Array([0x61, 0x00, 0x62]))).toEqual({ valid: false });
    expect(analyzeText(new Uint8Array([0xc0, 0xaf]))).toEqual({ valid: false });
    expect(analyzeText(new Uint8Array([0xed, 0xa0, 0x80]))).toEqual({ valid: false });
    expect(analyzeText(enc("a bé́\u{1F600}"))).toEqual({ valid: true, bom: false, lineEnding: "none", faithful: true });
  });
});

describe("languageOf (the closed table)", () => {
  it("names the language from the extension, case-insensitively, and is plain text otherwise (never a refusal)", () => {
    expect(languageOf("a.md")).toBe("markdown");
    expect(languageOf("a.JSON")).toBe("json");
    expect(languageOf("x.d.ts")).toBe("typescript");
    expect(languageOf("x.tsx")).toBe("tsx");
    expect(languageOf("x.diff")).toBe("diff");
    expect(languageOf("run.sh")).toBe("shell");
    expect(languageOf("Makefile")).toBe("plain");
    expect(languageOf(".gitignore")).toBe("plain");
    expect(languageOf("x.unknown")).toBe("plain");
  });
});
