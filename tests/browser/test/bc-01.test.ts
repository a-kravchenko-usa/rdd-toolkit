import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { ENGINES, NOW, withPage, type Engine } from "../src/browser.js";
import { layoutDifferences, type Layout } from "../src/layout.js";
import { descendants, leftBehind } from "../src/processes.js";
import { launchStudio } from "../src/studio.js";
import { measureStudioStates } from "../src/studio-states.js";

// BC-01 (Story v3/005, plan §8.3): Studio's layout against the baseline captured before the visual foundation moved. The baseline is
// per engine, and was taken on macOS with the system fonts. It is rewritten only on purpose, with RDD_BC01_WRITE=1, and a change that
// moves anything is a finding, not a reason to rewrite it.

const directory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "baselines");
const write = process.env["RDD_BC01_WRITE"] === "1";

const VIEWPORTS = [
  { width: 1280, height: 800 },
  { width: 800, height: 600 },
] as const;

interface Baseline {
  readonly engine: Engine;
  readonly now: string;
  readonly viewports: Readonly<Record<string, Readonly<Record<string, Layout>>>>;
}

const baselineFile = (engine: Engine): string => path.join(directory, `bc-01.${engine}.json`);

async function measure(engine: Engine, viewport: { width: number; height: number }): Promise<Record<string, Layout>> {
  const studio = await launchStudio();
  try {
    return await withPage(engine, { viewport, now: NOW }, async (page, recording) => {
      const states = await measureStudioStates(page, studio);
      expect(await recording.violations(), "policy violations").toEqual([]);
      expect(recording.pageErrors, "uncaught errors").toEqual([]);
      expect(recording.consoleErrors, "console errors").toEqual([]);
      const host = new URL(studio.origin).host;
      expect([...recording.origins].sort(), "origins contacted").toEqual([`http://${host}`, `ws://${host}`]);
      return states;
    });
  } finally {
    await studio.close();
  }
}

const before = descendants();
afterEach(async () => {
  expect(await leftBehind(before), "processes left behind").toEqual([]);
});

describe("BC-01: Studio's layout equals its baseline", () => {
  for (const engine of ENGINES) {
    const recorded: Record<string, Record<string, Layout>> = {};

    for (const viewport of VIEWPORTS) {
      const size = `${String(viewport.width)}x${String(viewport.height)}`;

      it(`${engine} at ${size}: every state, within 0.5 px and in the same paint order`, async () => {
        const states = await measure(engine, viewport);
        expect(Object.keys(states)).toEqual(["ongoing", "version", "stories", "story", "story, entry focused", "document window", "terminal cloud"]);
        if (write) {
          recorded[size] = states;
          if (Object.keys(recorded).length === VIEWPORTS.length) {
            const baseline: Baseline = { engine, now: NOW.toISOString(), viewports: recorded };
            writeFileSync(baselineFile(engine), `${JSON.stringify(baseline, null, 1)}\n`);
          }
          return;
        }
        expect(existsSync(baselineFile(engine)), "the baseline exists").toBe(true);
        const baseline = JSON.parse(readFileSync(baselineFile(engine), "utf8")) as Baseline;
        const expected = baseline.viewports[size];
        expect(expected, "the baseline has this viewport").toBeDefined();
        const differences = Object.entries(expected ?? {}).flatMap(([state, layout]) => layoutDifferences(layout, states[state] ?? { boxes: {}, order: [] }).map((difference) => `${state}: ${difference}`));
        expect(differences).toEqual([]);
      });
    }
  }
});

describe("the baselines cover what BC-01 names", () => {
  it.skipIf(write).each(ENGINES)("%s: world layer, chips, notes, entries list, pills, windows and clouds, at both sizes", (engine) => {
    const baseline = JSON.parse(readFileSync(baselineFile(engine), "utf8")) as Baseline;
    expect(Object.keys(baseline.viewports)).toEqual(["1280x800", "800x600"]);
    for (const states of Object.values(baseline.viewports)) {
      const names = new Set(Object.values(states).flatMap((layout) => Object.keys(layout.boxes).map((name) => name.replace(/ \d+$/, ""))));
      for (const role of ["world layer", "world drawing", "chips", "chip", "notes", "entries list", "focused entry", "release pill", "actions pill", "launcher object", "window", "cloud button", "cloud", "cloud close"]) expect([...names], role).toContain(role);
    }
  });
});

describe("the comparison itself", () => {
  const layout: Layout = { boxes: { "window 1": { x: 10, y: 20, width: 300, height: 200 }, "cloud 1": { x: 0, y: 0, width: 50, height: 40 } }, order: ["cloud 1", "window 1"] };
  const box = layout.boxes["window 1"] as Layout["boxes"][string];

  it("accepts a box half a pixel away and reports one further", () => {
    expect(layoutDifferences(layout, { ...layout, boxes: { ...layout.boxes, "window 1": { ...box, x: 10.5 } } })).toEqual([]);
    expect(layoutDifferences(layout, { ...layout, boxes: { ...layout.boxes, "window 1": { ...box, x: 10.51 } } })).toEqual(["window 1: x 10 is now 10.51"]);
  });

  it("reports a missing element, an extra one and a changed paint order", () => {
    expect(layoutDifferences(layout, { boxes: { "cloud 1": layout.boxes["cloud 1"] as typeof box }, order: ["cloud 1"] })).toEqual(["window 1: missing"]);
    expect(layoutDifferences(layout, { boxes: { ...layout.boxes, "chip 1": box }, order: [...layout.order, "chip 1"] })).toEqual(["chip 1: not in the baseline"]);
    expect(layoutDifferences(layout, { ...layout, order: ["window 1", "cloud 1"] })).toEqual(["paint order: cloud 1, window 1 is now window 1, cloud 1"]);
  });

  it("runs on the machine family the baselines were taken on", () => {
    expect(execFileSync("uname", { encoding: "utf8" }).trim()).toBe("Darwin");
  });
});
