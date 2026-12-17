import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { ENTRIES, REACT, entryPage, measure, type Entry, type Sizes } from "../src/sizes.js";

// Story v3/005, Slice 23 (FR-059, NFR-004, AC-056): what a consumer's build includes of each entry, recorded in `baselines/sizes.json` and held to the recorded value plus 10 % (a regression guard: a larger
// growth signals a duplicated module). The lightweight entries contain no CodeMirror, Lezer, xterm.js or micromark code; the two library entries are measured separately, and carry it. No browser is launched.

const baselines = JSON.parse(readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "baselines", "sizes.json"), "utf8")) as { tolerance: number; react: Sizes; entries: Record<Entry, Sizes> };
const KEYS = ["js", "jsGzip", "css", "cssGzip"] as const;
const LIBRARY_CODE = /cm-editor|cm-content|micromark|@lezer|lezer|xterm/i;
const LIGHT: readonly Entry[] = ["appearance", "snapshot", "world", "windows", "commands"];

describe("the size of what a consumer's build includes (AC-056)", () => {
  it("has a recorded baseline for every entry and a tolerance of 10 %", () => {
    expect(Object.keys(baselines.entries).sort()).toEqual([...ENTRIES].sort());
    expect(baselines.tolerance).toBe(0.1);
    expect(baselines.react.js).toBeGreaterThan(100_000);
  });

  it.each(ENTRIES)("`./%s` is within 10 % of its recorded size, raw and gzip, script and style", async (entry) => {
    const { sizes } = await measure(entryPage(entry));
    for (const key of KEYS) expect(sizes[key], `${entry} ${key}`).toBeLessThanOrEqual(Math.ceil(baselines.entries[entry][key] * (1 + baselines.tolerance)));
    expect(sizes.js, `${entry} is not empty`).toBeGreaterThan(1_000);
  }, 120_000);

  it.each(ENTRIES)("`./%s` holds library code only if it is one of the two library entries", async (entry) => {
    const { js } = await measure(entryPage(entry));
    const holds = LIBRARY_CODE.test(js);
    expect(holds, entry).toBe(!LIGHT.includes(entry));
  }, 120_000);

  it("measures React alone, the part every drawing entry shares, and the light entries are far below the library ones", async () => {
    const { sizes } = await measure(REACT);
    expect(sizes.js).toBeLessThanOrEqual(Math.ceil(baselines.react.js * (1 + baselines.tolerance)));
    expect(baselines.entries.preview.js).toBeGreaterThan(2 * baselines.entries.world.js);
    expect(baselines.entries.source.js).toBeGreaterThan(2 * baselines.entries.windows.js);
  }, 120_000);
});
