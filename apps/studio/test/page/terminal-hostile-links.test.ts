import { describe, expect, it } from "vitest";
import { STATUS_TEXT } from "../../src/page/components";
import { openLink, safeLink } from "../../src/page/terminal/links";
import { RESTART_TEXT } from "../../src/page/terminal/terminals";
import { DECLARED_LINKS, IMITATIONS } from "../fixtures/terminal/hostile-output.mjs";

// Story v2/012, slice 3 (FR-012, AC-012, `Q-013`, VC-07): every address the shared hostile-output fixture declares as a hyperlink goes through the page's own
// `openLink` (the one function behind both link paths of the terminal view, guarded by `boundary.test.ts`), and the words the fixture imitates are the page's.

describe("the addresses a program declares as hyperlinks (the fixture's, the page's own handler)", () => {
  it("opens only the https control, once, in a new context with no opener and no referrer, and refuses javascript:, data:, file: and the malformed address without calling open", () => {
    const opened: Array<[string, string, string]> = [];
    const open = (...args: [string, string, string]): void => void opened.push(args);
    for (const declared of DECLARED_LINKS) {
      const before = opened.length;
      expect(openLink(declared.uri, open), declared.name).toBe(declared.opens);
      expect(opened.length - before, declared.name).toBe(declared.opens ? 1 : 0);
      expect(safeLink(declared.uri) !== undefined, declared.name).toBe(declared.opens);
    }
    expect(opened).toEqual([["https://example.com/control", "_blank", "noopener,noreferrer"]]);
  });

  it("refuses the same schemes however they are written: other case, leading blanks and control characters, a break inside the scheme, and the schemes a browser also runs or loads", () => {
    const opened: unknown[][] = [];
    const open = (...args: [string, string, string]): void => void opened.push(args);
    const hostile = [
      "JAVASCRIPT:alert(1)",
      "  javascript:alert(1)",
      "\tjavascript:alert(1)",
      "\njavascript:alert(1)",
      "\u0001javascript:alert(1)",
      "java\tscript:alert(1)",
      "java\nscript:alert(1)",
      "DATA:text/html,x",
      "FILE:///etc/hosts",
      "vbscript:msgbox(1)",
      "blob:https://example.com/00000000-0000-0000-0000-000000000000",
      "about:blank",
      "view-source:https://example.com",
      "chrome://settings",
      "ws://example.com/",
      "mailto:a@example.com",
      "http://[not-an-address",
      "https://",
      "",
    ];
    for (const text of hostile) {
      expect(safeLink(text), JSON.stringify(text)).toBeUndefined();
      expect(openLink(text, open), JSON.stringify(text)).toBe(false);
    }
    expect(opened).toEqual([]);
  });

  it("opens an https address with a break or blank around it as the normalized address, and never a different scheme than the one written", () => {
    const opened: string[] = [];
    const open = (url: string): void => void opened.push(url);
    expect(openLink("HTTPS://EXAMPLE.COM/a", open)).toBe(true);
    expect(openLink(" https://example.com/b\n", open)).toBe(true);
    expect(opened).toEqual(["https://example.com/a", "https://example.com/b"]);
  });
});

describe("the words a program can imitate", () => {
  it("are the page's own words (the fixture follows the page: a change of either is noticed)", () => {
    expect(IMITATIONS).toContain(STATUS_TEXT.connected);
    expect(IMITATIONS).toContain(STATUS_TEXT.stopped);
    expect(IMITATIONS).toContain(RESTART_TEXT);
    expect(IMITATIONS).toContain("RDD Studio");
  });
});
