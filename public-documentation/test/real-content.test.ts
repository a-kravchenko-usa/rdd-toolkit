import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { assetInventory, type Placeholder, validate } from "../src/index.js";
import { availabilityProblems, commandsOf, documentedInstall, offersOtherInstall, unpublishedWording } from "../src/availability.js";
import { loadInput, workspace } from "./support/load.js";

// GT-D1 (Story v3/004, plan §6.2): the real content passes the validator, its asset inventory equals the recorded one,
// and the availability guard holds (src/availability.ts, a port of Landing's GT-02; the release tool runs the same module).

const real = loadInput();

describe("the real Documentation (GT-D1)", () => {
  it("passes the validator", () => {
    const started = performance.now();
    expect(validate(real)).toEqual([]);
    // NFR-07: the duration is recorded in the test output, not asserted.
    console.log(`validate on the real content: ${(performance.now() - started).toFixed(0)} ms`);
  });

  it("has the recorded asset inventory: 21 placeholders, VA-01 to VA-21", () => {
    const recorded = JSON.parse(readFileSync(path.join(workspace, "test/fixtures/asset-inventory.json"), "utf8")) as Placeholder[];
    const rows = assetInventory(real);
    expect(rows).toEqual(recorded);
    expect(rows).toHaveLength(21);
    expect(rows.map((row) => row.id).sort()).toEqual(Array.from({ length: 21 }, (_, i) => `VA-${String(i + 1).padStart(2, "0")}`));
  });
});

describe("availability guard (GT-D1, FR-044; port of Landing GT-02)", () => {
  const files = Object.keys(real.files);
  const read = (file: string) => real.files[`content/${file}`] ?? "";

  it("scans the content files", () => {
    expect(files.length).toBeGreaterThanOrEqual(33);
  });

  it("finds no installation command other than the documented one, and no page that calls the Toolkit unpublished", () => {
    expect(files.filter((file) => offersOtherInstall(real.files[file]!))).toEqual([]);
    expect(files.filter((file) => unpublishedWording.test(real.files[file]!))).toEqual([]);
  });

  it.each(["npm install -g rdd-toolkit", "npx rdd-toolkit init", "pnpm add -D rdd-toolkit", "npm i rdd-toolkit", "npx rdd init", "npm install --global rdd-toolkit-cli", "npm install --global rdd-toolkit@next", "npm install --global rdd-toolkit && npx rdd init"])("refuses %s", (command) => {
    expect(offersOtherInstall(command)).toBe(true);
  });

  it.each(["npm install --global rdd-toolkit", "rdd init", "rdd validate .", "Run `npm install --global rdd-toolkit`."])("accepts %s", (text) => {
    expect(offersOtherInstall(text)).toBe(false);
  });

  it.each(["RDD Toolkit has not been published.", "Installation is not yet publicly available."])("recognizes the unpublished wording: %s", (text) => {
    expect(unpublishedWording.test(text)).toBe(true);
  });

  it("Installation shows the documented command", () => {
    expect(commandsOf(read("getting-started/installation.md"))).toContain(documentedInstall);
  });

  it("Migration is documented with its command, and no page calls it experimental", () => {
    expect(read("getting-started/migration.md")).toContain("```agent\n/rdd-migrate\n```");
    // The row that defines the term, which starts with it, stays; a capability row that carries it does not.
    const stated = (file: string) => real.files[file]!.replace(/^\| \*\*Experimental\*\* \|.*$/gm, "");
    expect(files.filter((file) => /\*\*Experimental\*\* \||migration is (currently )?\**experimental|acceptance (with a real agent )?is (unfinished|not complete)/i.test(stated(file)))).toEqual([]);
  });

  it("the guard's one entry point reports nothing on the real content, and a broken restriction when one is added", () => {
    expect(availabilityProblems(real.files)).toEqual([]);
    const page = "content/getting-started/installation.md";
    const broken = { ...real.files, [page]: `${real.files[page]!.replace(documentedInstall, "npx rdd-toolkit init")}\n\nRDD Toolkit has not been published.\n` };
    expect(availabilityProblems(broken)).toEqual([
      `${page}: offers an installation command other than "npm install --global rdd-toolkit"`,
      `${page}: states that the Toolkit is not published`,
      `${page}: does not show the documented installation command`,
    ]);
  });
});
