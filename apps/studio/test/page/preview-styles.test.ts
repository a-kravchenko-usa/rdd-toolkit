import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { contrast } from "../../src/page/terminal/palette.js";
import { paletteOf, type Theme } from "../../src/page/world/index.js";

// Story v3/003, plan §4.3 and §6.2 (BR-007, FR-008, FR-015, NFR-001 to NFR-003; AC-015, AC-021, AC-023): the Preview's stylesheet. It is the one the Product Owner
// approved, shipped byte for byte in a file of its own (the Story's implementation log, D-1) and bundled after `studio.css`. A change to how Preview looks is a
// product decision: it is made by approving a new stylesheet and replacing the fixture with it, never by editing the shipped file to make a test pass.

const read = (relative: string): string => readFileSync(new URL(relative, import.meta.url), "utf8");
const shipped = read("../../src/page/documents/preview.css");
const rules = shipped.replace(/\/\*[\s\S]*?\*\//g, "");

/** The selectors of a selector list, split on the commas that are not inside parentheses. */
function selectorsOf(list: string): string[] {
  const found: string[] = [];
  let depth = 0;
  let current = "";
  for (const character of list) {
    if (character === "(") depth += 1;
    if (character === ")") depth -= 1;
    if (character === "," && depth === 0) {
      found.push(current.trim());
      current = "";
    } else current += character;
  }
  found.push(current.trim());
  return found;
}

describe("the approved Preview stylesheet (BR-007; AC-023)", () => {
  it("is shipped byte for byte as approved", () => {
    expect(readFileSync(new URL("../../src/page/documents/preview.css", import.meta.url)).equals(readFileSync(new URL("./fixtures/approved-preview.css", import.meta.url)))).toBe(true);
  });

  it("is imported by the page directly after studio.css, whose `.preview` rules it completes", () => {
    expect(read("../../src/page/main.tsx")).toContain('import "./studio.css";\nimport "./documents/preview.css";');
  });

  it("follows the existing `.preview` rules in the one built stylesheet", () => {
    const built = read("../../dist/page/assets/studio.css");
    const existing = built.indexOf(".preview{overflow-wrap:anywhere}");
    const approved = built.indexOf("--md-measure");
    expect(existing).toBeGreaterThanOrEqual(0);
    expect(approved).toBeGreaterThan(existing);
  });
});

describe("what the Preview stylesheet may contain (NFR-001, NFR-002; AC-021)", () => {
  it("styles only the inside of a Preview: every selector of every rule is scoped under `.preview`", () => {
    const lists = [...rules.matchAll(/([^{}]+)\{[^{}]*\}/g)].map((match) => (match[1] ?? "").trim());
    expect(lists.length).toBeGreaterThan(50);
    const unscoped = lists.flatMap(selectorsOf).filter((selector) => !/(^|[\s)])\.preview(?![\w-])/.test(selector));
    expect(unscoped).toEqual([]);
  });

  it("recognizes a selector that is not scoped", () => {
    expect(selectorsOf(":is(h1, h2) .x, .preview p").filter((selector) => !/(^|[\s)])\.preview(?![\w-])/.test(selector))).toEqual([":is(h1, h2) .x"]);
  });

  it.each(["url(", "@import", "@font-face", "data:", "http://", "https://", "<svg", "expression("])("contains no %s", (forbidden) => {
    expect(rules.toLowerCase()).not.toContain(forbidden);
  });

  it("has no at-rule at all", () => {
    expect(rules).not.toContain("@");
  });
});

/** `color-mix(in srgb, over percent%, under)` for two opaque colors. */
function mix(over: string, percent: number, under: string): string {
  const channels = (hex: string): number[] => [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));
  const [a, b] = [channels(over), channels(under)];
  return `#${a.map((value, index) => Math.round(value * (percent / 100) + (b[index] ?? 0) * (1 - percent / 100)).toString(16).padStart(2, "0")).join("")}`;
}

function percentage(name: string): number {
  const found = new RegExp(`${name}:\\s*([0-9.]+)%;`).exec(rules)?.[1];
  if (found === undefined) throw new Error(`the stylesheet declares no ${name}`);
  return Number(found);
}

describe("contrast of the approved colors on the document's own tokens (NFR-003; AC-015)", () => {
  for (const theme of ["light", "dark"] as const satisfies readonly Theme[]) {
    const d = paletteOf(theme, undefined, "summer").chrome.document;
    const completed = mix(d.bodyText, 100 - percentage("--md-mute"), d.bodyBackground);
    const outline = mix(d.bodyText, percentage("--md-outline-strength"), d.bodyBackground);

    it.each([
      ["body text", d.bodyText, d.bodyBackground],
      ["a completed task's text", completed, d.bodyBackground],
      ["outcome words and list markers", d.muted, d.bodyBackground],
      ["link text", d.accent, d.bodyBackground],
      ["inline code and code blocks", d.bodyText, d.codeBackground],
    ])(`${theme}: %s is at least 4.5 to 1`, (_name, color, background) => {
      expect(contrast(color, background)).toBeGreaterThanOrEqual(4.5);
    });

    it.each([
      ["the outline of an unchecked box", outline, d.bodyBackground],
      ["a checked box against the page", d.accent, d.bodyBackground],
      ["the check mark on a checked box", d.bodyBackground, d.accent],
      ["the focus outline", d.accent, d.bodyBackground],
    ])(`${theme}: %s is at least 3 to 1`, (_name, color, background) => {
      expect(contrast(color, background)).toBeGreaterThanOrEqual(3);
    });
  }
});
