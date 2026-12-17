import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DARK, LIGHT, contrast } from "../../src/page/terminal/palette";
import { pastelIsometric, terminalStyleOf } from "@rdd-toolkit/presentation/foundation";

// Story v2/010 (FR-024, AC-024), the Porthole cloud: the contrast of its text and controls, and of the letter's conversation rows, in both themes. The colours are read from the stylesheets,
// and each rule is held to the colour it names, so that a changed colour or a changed rule is measured again. Thresholds as for the terminal palettes: 4.5 to 1 for text, 3 to 1 for what is
// not text (a key's mark, a focus ring) and for the 16 standard terminal colours.

const sheet = (name: string): string => readFileSync(new URL(`../../src/page/${name}`, import.meta.url), "utf8");
const world = sheet("../../../../packages/presentation/src/foundation/world.css");
const styles = sheet("../../../../packages/presentation/src/windows/windows.css") + sheet("studio.css") + world;
const paper = sheet("../../../../packages/presentation/src/commands/paper.css");

/** The declarations of every rule written with exactly this selector at the start of a line, one after another. */
function rule(css: string, selector: string): string {
  const found = css.split("\n").filter((line) => line.startsWith(`${selector} {`));
  expect(found, `the rule ${selector}`).not.toHaveLength(0);
  return found.map((line) => line.slice(selector.length)).join(" ");
}

/** The Porthole's own colours in one theme. */
function tokens(theme: "light" | "dark"): (name: string) => string {
  const start = world.indexOf(`[data-porthole][data-scheme="${theme}"] {`);
  expect(start).toBeGreaterThan(-1);
  const block = world.slice(start, world.indexOf("}", start));
  return (name) => {
    const value = new RegExp(`--ct-${name}: (#[0-9a-fA-F]{6});`).exec(block)?.[1];
    expect(value, `--ct-${name} (${theme})`).toBeDefined();
    return value as string;
  };
}

/** The cloud's fill runs from one colour to the other: what stands on it is measured against both. */
const FILL = ["top", "bottom"] as const;

interface Pair { what: string; selector: string; property: "color" | "background" | "outline"; token: string; on: readonly string[]; least: 3 | 4.5 }

const PAIRS: readonly Pair[] = [
  { what: "the header's words", selector: ".ct-head", property: "color", token: "ink", on: [...FILL, "surface"], least: 4.5 },
  { what: "where the terminal stands", selector: ".ct-where", property: "color", token: "muted", on: FILL, least: 4.5 },
  { what: "the watermark", selector: ".ct-mark", property: "color", token: "muted", on: FILL, least: 4.5 },
  { what: "the effort's words", selector: ".ct-effort", property: "color", token: "muted", on: ["surface-2"], least: 4.5 },
  { what: "the effort's value", selector: ".ct-effort b", property: "color", token: "ink", on: ["surface-2"], least: 4.5 },
  { what: "Change", selector: ".ct-effort button", property: "color", token: "ink", on: ["surface"], least: 4.5 },
  { what: "Change, pointed at", selector: ".ct-effort button:hover", property: "color", token: "accent", on: ["surface"], least: 4.5 },
  { what: "what to do after Change", selector: ".ct-hint", property: "color", token: "ink", on: ["surface-2"], least: 4.5 },
  { what: "the closing question", selector: "[data-porthole] .ct-body .terminal-confirm", property: "color", token: "ink", on: ["surface"], least: 4.5 },
  { what: "End the program and close", selector: "[data-porthole] .ct-body .terminal-confirm button:first-of-type", property: "color", token: "close-ink", on: ["close"], least: 4.5 },
  { what: "the wrapped cloud's words", selector: "[data-porthole] .ct-wrapped", property: "color", token: "ink", on: [...FILL, "screen"], least: 4.5 },
  { what: "the wrapped cloud's label", selector: ".ct-wrapped-head small", property: "color", token: "muted", on: FILL, least: 4.5 },
  { what: "the close key's mark", selector: "[data-porthole] .ct-keys .ct-close", property: "color", token: "close-ink", on: ["close"], least: 3 },
  { what: "the wrap key's mark", selector: "[data-porthole] .ct-keys .ct-key-wrap", property: "color", token: "wrap-ink", on: ["wrap"], least: 3 },
  { what: "the unwrap mark", selector: "[data-porthole] .ct-unwrap", property: "color", token: "wrap-ink", on: ["wrap"], least: 3 },
  { what: "a key's focus ring", selector: "[data-porthole] button:focus-visible", property: "outline", token: "accent", on: FILL, least: 3 },
];

describe("the Porthole cloud's contrast (AC-024)", () => {
  for (const theme of ["light", "dark"] as const) {
    it(`gives its text and controls in the ${theme} theme enough contrast`, () => {
      const colour = tokens(theme);
      for (const pair of PAIRS) {
        expect(rule(styles, pair.selector), pair.what).toMatch(new RegExp(`(?<![-\\w])${pair.property}: [^;]*var\\(--ct-${pair.token}\\)`));
        for (const on of pair.on) expect(contrast(colour(pair.token), colour(on)), `${theme}: ${pair.what}, ${pair.token} on ${on}`).toBeGreaterThanOrEqual(pair.least);
      }
      // the terminal's focus, shown on the screen's own edge
      expect(rule(styles, "[data-porthole] .ct-body:focus-within")).toContain("var(--ct-accent)");
      expect(contrast(colour("accent"), colour("screen"))).toBeGreaterThanOrEqual(3);
    });

    it(`gives the terminal's own text on the ${theme} screen enough contrast`, () => {
      const colour = tokens(theme);
      expect(rule(styles, "[data-porthole] .ct-body")).toContain("background: var(--ct-screen)");
      const foreground = terminalStyleOf(pastelIsometric.chrome[theme]).foreground;
      expect(contrast(foreground, colour("screen")), `${theme} foreground`).toBeGreaterThanOrEqual(4.5);
      (theme === "light" ? LIGHT : DARK).ansi.forEach((ansi, index) => expect(contrast(ansi, colour("screen")), `${theme} colour ${String(index)} ${ansi}`).toBeGreaterThanOrEqual(3));
    });

    it(`gives the letter's conversation rows in the ${theme} theme enough contrast`, () => {
      const doc = pastelIsometric.chrome[theme].document;
      expect(rule(paper, ".paper-row")).toContain("background: var(--paper-control)");
      const rows = [
        { selector: ".paper-row-text", value: doc.muted, name: "--paper-muted" },
        { selector: ".paper-row-text b", value: doc.bodyText, name: "--paper-text" },
        { selector: ".paper-row-text em", value: doc.accent, name: "--paper-accent" },
        { selector: ".paper-row-go", value: doc.accent, name: "--paper-accent" },
      ];
      for (const row of rows) {
        expect(rule(paper, row.selector)).toContain(`color: var(${row.name})`);
        expect(contrast(row.value, doc.bodyBackground), `${theme} ${row.selector}`).toBeGreaterThanOrEqual(4.5);
      }
    });
  }
});
