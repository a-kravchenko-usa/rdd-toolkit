import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";
import { drawPage, worldAt } from "./fixtures/both.js";
import { REGISTER } from "./fixtures/parity.js";

// Story v3.2/002, slice 12 (VC-08; FR-001, FR-002, FR-053; AC-001, AC-002): every capability of the specification's inventory is there in BOTH presentations, drawn from the same properties, by the words or
// the control the register names; what a page that stands still cannot show is proved by a test that exists.

const repository = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "..");
const read = (file: string): string => readFileSync(path.join(repository, file), "utf8");
/** What a page says: its markup, for the names of controls, and its text without the marks between. */
const said = (markup: string): string => {
  const plain = markup.replaceAll("&#x27;", "'").replaceAll("&quot;", '"').replaceAll("&amp;", "&");
  return `${plain}\n${plain.replace(/<[^>]*>/g, "")}`;
};

/** The parts that the style sheet leaves out of the Workbench at the width of the register's page, 1440 pixels: what stands only there is not had there. */
const css = readFileSync(path.join(repository, "apps/studio/src/page/workbench/workbench.css"), "utf8");
const LEFT_OUT = [...css.matchAll(/@media \(max-width: ([\d.]+)em\) \{ [^{}]*\.(wb-[a-z]+) \{ display: none; \} \}/g)].filter((match) => Number(match[1]) * 16 >= 1440).map((match) => match[2]!);
const seen = (markup: string): string => LEFT_OUT.reduce((left, name) => left.replace(new RegExp(`<div class="[^"]*\\b${name}\\b[^"]*">.*?</div>`, "gs"), ""), markup);

beforeAll(() => {
  // the world measures words on a canvas, which this environment has not
  (globalThis as { document?: unknown }).document ??= { createElement: () => ({ getContext: () => null }) };
});

describe("the parity register", () => {
  it("does not count what a page of its width leaves out: the versions in the top line", () => {
    expect(LEFT_OUT).toEqual(["wb-versions"]);
    expect(drawPage("workbench")).toContain("Show v1 in Knowledge");
    expect(seen(drawPage("workbench"))).not.toContain("Show v1 in Knowledge");
  });

  it("holds exactly the capabilities P-01 to P-48", () => {
    expect(Object.keys(REGISTER)).toEqual(Array.from({ length: 48 }, (_, at) => `P-${String(at + 1).padStart(2, "0")}`));
  });
});

describe.each(Object.entries(REGISTER))("%s", (_id, row) => {
  it.each(["world", "workbench"] as const)(`${row.name}: is there in the %s`, (mode) => {
    const [words, proofs] = [row[mode], row.proved?.[mode] ?? []];
    expect(words.length + proofs.length, "nothing is claimed for it").toBeGreaterThan(0);
    const page = said(seen(drawPage(mode, row.scene))) + (mode === "world" && row.at !== undefined ? worldAt(row.at) : "");
    for (const word of words) expect(page.includes(word), word).toBe(true);
    for (const [file, title] of proofs) {
      expect(existsSync(path.join(repository, file)), file).toBe(true);
      expect(read(file), file).toContain(title);
    }
  });
});
