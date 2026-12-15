import { rmSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { createDocuments } from "../src/server/documents/index.js";
import { releasedDocument } from "../src/server/run.js";
import { readVersionStatus } from "../src/server/records.js";
import { initializedProject, madeRoots, write, writeVersion } from "./records-helpers.js";

// Story v2/011, slice 6 (VC-14, plan R-3): what the archive's check costs on a 200-Story project, and how long the stated instant between the check and the write was observed to be.
// Measurements of this machine, printed as `ARCHIVE-MEASUREMENT`; never a bound, and nothing is asserted about their size.

afterEach(() => {
  for (const root of madeRoots().splice(0)) rmSync(root, { recursive: true, force: true });
});

const median = (values: number[]): number => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)]!;
const ms = (value: number): string => `${value.toFixed(1)} ms`;

async function timed(times: number, work: () => Promise<unknown>): Promise<number> {
  const samples: number[] = [];
  for (let i = 0; i < times; i++) {
    const start = performance.now();
    await work();
    samples.push(performance.now() - start);
  }
  return median(samples);
}

describe("the archive's cost (VC-14)", () => {
  it("measures the status reading, open and save with and without the check, and the instant after it", { timeout: 120_000 }, async () => {
    const root = await initializedProject("2.2.0");
    writeVersion(root, 200);
    const small = "knowledge/ongoing/v2/stories/001-s/01-spec.md";
    const large = "knowledge/ongoing/v2/stories/002-s/01-spec.md";
    write(root, small, "# small\n");
    write(root, large, `# large\n${"a line of words\n".repeat(131_000)}`);
    const reading = await timed(7, () => readVersionStatus(root, "knowledge/ongoing/v2"));
    const lines = [`status reading, 200 Stories: median ${ms(reading)}`];
    let checked = 0;
    for (const [label, released] of [["without the check", undefined], ["with the check", (file: string) => releasedDocument(root, file)]] as const) {
      const documents = createDocuments({
        root,
        onFault: () => undefined,
        ...(released === undefined ? {} : { released }),
        hooks: { archive: async (point) => void (point === "after-archive-check" && (checked = performance.now())), tuning: { saveBurst: 1000, savePerSecond: 1000 } },
      });
      try {
        for (const [size, file] of [["8 B", small], ["2 MiB", large]] as const) {
          const open = await timed(5, () => documents.service.open(file));
          let n = 0;
          const windows: number[] = [];
          const save = await timed(5, async () => {
            const now = await documents.service.open(file);
            if (!now.ok) throw new Error(now.reason);
            const outcome = await documents.service.save(file, now.header.version, Buffer.from(`${Buffer.from(now.bytes).toString("utf8")}${String(n++)}\n`));
            expect(outcome.kind).toBe("saved");
            if (released !== undefined) windows.push(performance.now() - checked);
          });
          lines.push(`${label}, ${size}: open median ${ms(open)}, open and save median ${ms(save)}${windows.length === 0 ? "" : `, from the check to the write's end median ${ms(median(windows))}, longest ${ms(Math.max(...windows))}`}`);
        }
      } finally {
        await documents.dispose();
      }
    }
    for (const line of lines) console.log(`ARCHIVE-MEASUREMENT ${line}`);
    expect(lines).toHaveLength(5);
  });
});
