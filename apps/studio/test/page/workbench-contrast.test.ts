import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { basePalette as base } from "@rdd-toolkit/presentation/appearance";
import { describe, expect, it } from "vitest";
import { lookOf, mixesOf, type Mix } from "../../src/page/workbench/look.js";

// Story v3.2/002, slice 11 (VC-10; FR-050; AC-043): the pairs of colors that the Workbench draws, in both themes: text at least 4.5 to 1, state marks, focus outlines and the borders by which a control is
// known at least 3 to 1. What the world's own components draw has its own tests. A control that is switched off is pale; its reason is said in full strength beside it.

type Rgb = readonly [number, number, number];
const rgb = (color: string): Rgb => {
  const hex = /^#([0-9a-f]{6})$/i.exec(color)?.[1];
  const parts = hex === undefined ? /^rgba?\(([^)]*)\)$/.exec(color)?.[1]?.split(",").slice(0, 3).map(Number) : [0, 2, 4].map((at) => Number.parseInt(hex.slice(at, at + 2), 16));
  if (parts === undefined || parts.length !== 3) throw new Error(`unreadable color ${color}`);
  return parts as unknown as Rgb;
};
const blend = (first: Rgb, share: number, second: Rgb): Rgb => first.map((channel, at) => channel * share + second[at]! * (1 - share)) as unknown as Rgb;
const mixed = ({ first, share, second }: Mix): Rgb => blend(rgb(first), share / 100, rgb(second));
const luminance = (color: Rgb): number => color.map((c) => c / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((sum, c, at) => sum + c * [0.2126, 0.7152, 0.0722][at]!, 0);
const contrast = (a: Rgb, b: Rgb): number => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
};
const css = readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "src", "page", "workbench", "workbench.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

describe.each(["light", "dark"] as const)("the colors of the Workbench in %s", (theme) => {
  const chrome = lookOf(theme);
  const doc = chrome.document;
  const { ground, hover } = mixesOf(theme);
  const [body, tinted, chosen, code, frame] = [rgb(doc.bodyBackground), mixed(hover), rgb(doc.controlHover), rgb(doc.codeBackground), rgb(doc.frameBackground)];
  const [text, muted, accent] = [rgb(doc.bodyText), rgb(doc.muted), rgb(doc.accent)];
  const [ok, warn, stopped] = [rgb(base[`status-ok-${theme}`]), rgb(base[`status-warn-${theme}`]), rgb(base[`status-stopped-${theme}`])];

  it("text is at least 4.5 to 1 on whatever is behind it", () => {
    const pairs: Array<readonly [string, Rgb, Rgb]> = [
      ...[body, tinted, chosen, code, mixed(ground)].map((behind, at) => [`text on ${["the body", "a row under the pointer", "the chosen row", "code", "the ground"][at]!}`, text, behind] as const),
      ["quiet text on the body", muted, body],
      ...[body, tinted, chosen].flatMap((behind) => [["a suggestion", accent, behind], ["what waits", warn, behind], ["what is not known or open", stopped, behind], ["an added file", ok, behind]] as const),
      ["a filled button", body, text], ["a dangerous button", body, stopped], ["the number of changes", body, accent], ["a menu", rgb(doc.titleText), frame], ["a mark in a menu", accent, frame],
      ["a pressed key", rgb(doc.activeControlText), rgb(doc.activeControlBackground)], ["a key", rgb(doc.controlText), rgb(doc.controlBackground)], ["a title", rgb(doc.titleText), rgb(doc.titleBackground)],
    ];
    for (const [name, front, behind] of pairs) expect(contrast(front, behind), name).toBeGreaterThanOrEqual(4.5);
    // on a tinted row quiet words take the color of the text
    expect(css).toMatch(/\.wb-row:is\(:hover, \[aria-selected="true"\]\) \{ --muted: var\(--foreground\); \}/);
  });

  it("marks of a stage, focus outlines and the borders that make a control are at least 3 to 1", () => {
    const opacity = (selector: string): number => Number(new RegExp(`${selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")} \\{[^}]*opacity: ([\\d.]+)`).exec(css)?.[1] ?? "1");
    const marks = { ".wb-mark .l": muted, '.wb-mark:is([data-mark="none"], [data-mark="skipped"]) .l': muted, '.wb-mark[data-mark="completed"]': muted };
    for (const [selector, color] of Object.entries(marks)) expect(contrast(blend(color, opacity(selector), body), body), selector).toBeGreaterThanOrEqual(3);
    for (const color of [accent, warn, stopped, ok]) expect(contrast(color, body)).toBeGreaterThanOrEqual(3);
    for (const behind of [body, chosen, mixed(ground), frame, code]) expect(contrast(text, behind), "a focus outline").toBeGreaterThanOrEqual(3);
    expect(contrast(accent, body), "the outline of the chosen row and of a field").toBeGreaterThanOrEqual(3);
    expect(contrast(muted, body), "the border of a button and of a field").toBeGreaterThanOrEqual(3);
    expect(contrast(rgb(chrome.cloud?.stroke ?? doc.frameBorder), mixed(ground)), "the dashes round Open terminal").toBeGreaterThanOrEqual(3);
  });
});

describe("the style sheet of the Workbench", () => {
  it("moves nothing: it states no animation and no transition", () => {
    expect(css).not.toMatch(/\b(animation|transition|@keyframes)\b/);
  });
});
