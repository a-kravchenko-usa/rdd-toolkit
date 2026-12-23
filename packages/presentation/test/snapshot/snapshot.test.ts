import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { snapshotOf } from "../../src/snapshot/snapshot-of.js";
import { SNAPSHOT_RULES, validateSnapshot } from "../../src/snapshot/validate.js";
import { accepted, base, pairs, refused, withEntries, withLevels } from "../fixtures/snapshot/snapshots.js";

// Story v3/005, Slice 7 (FR-007, FR-008, FR-009 contract part, FR-011, FR-056; AC-006): the rules of the contract `snapshot` 1,
// `snapshotOf`, and the built entry in Node with no DOM.

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

/** Freezes a value and everything in it, so that any write by the code under test throws. */
function frozen<T>(value: T): T {
  if (typeof value === "object" && value !== null) {
    for (const member of Object.values(value)) frozen(member);
    Object.freeze(value);
  }
  return value;
}

describe("the rule list", () => {
  it("names each rule once, with a sentence, and is frozen", () => {
    const ids = SNAPSHOT_RULES.map((rule) => rule.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const rule of SNAPSHOT_RULES) {
      expect(rule.id).toMatch(/^S[123]-[a-z-]+$/);
      expect(rule.text).toMatch(/\.$/);
      expect(Object.isFrozen(rule)).toBe(true);
    }
    expect(Object.isFrozen(SNAPSHOT_RULES)).toBe(true);
  });

  it("has a refusing fixture for every rule, and no fixture for a rule it lacks", () => {
    expect(refused.map(([rule]) => rule)).toEqual(SNAPSHOT_RULES.map((rule) => rule.id));
  });

  it("is written into the contract document, every rule with its sentence", () => {
    const contracts = readFileSync(path.join(root, "CONTRACTS.md"), "utf8");
    for (const rule of SNAPSHOT_RULES) expect(contracts, rule.id).toContain(`| \`${rule.id}\` | ${rule.text.replaceAll("|", "\\|")} |`);
  });
});

describe("accepted snapshots (AC-006)", () => {
  it.each(accepted)("%s", (_name, snapshot) => {
    expect(validateSnapshot(frozen(structuredClone(snapshot)))).toEqual([]);
  });
});

describe("refused snapshots: exactly the rule's own problem (AC-006)", () => {
  it.each(refused)("%s at %s", (rule, at, fixture) => {
    const problems = validateSnapshot(frozen(fixture()));
    expect(problems.map((problem) => [problem.rule, problem.path])).toEqual([[rule, at]]);
    expect(problems[0]?.message).toBe(SNAPSHOT_RULES.find((candidate) => candidate.id === rule)?.text);
  });
});

describe("several faults and hostile values", () => {
  const several = () => ({
    snapshot: 1,
    methodology: { declared: "2.2.0", bundled: "", development: null },
    knowledge: { presence: "present", node: { name: "knowledge", type: "directory", children: [{ name: "b", type: "pipe" }, { name: "a", type: "file", size: Number.NaN }] } },
    records: { type: "records", status: "unsupported" },
  });

  it("reports all of them, in the order of the value", () => {
    expect(validateSnapshot(several()).map((problem) => [problem.rule, problem.path])).toEqual([
      ["S3-bundled", "$.methodology.bundled"],
      ["S1-type", "$.knowledge.node.children[0].type"],
      ["S1-order", "$.knowledge.node.children[1]"],
      ["S1-size", "$.knowledge.node.children[1].size"],
      ["S3-declared-unread", "$.methodology.declared"],
    ]);
  });

  it("gives the same problems each time, and independent of the order an object's keys were written in", () => {
    const { snapshot, methodology, knowledge, records } = several();
    expect(validateSnapshot({ records, knowledge, methodology, snapshot })).toEqual(validateSnapshot(several()));
  });

  it("changes nothing of the value: no repair, no default, no dropped field", () => {
    const value = { ...several(), extra: { kept: true } };
    const before = structuredClone(value);
    validateSnapshot(value);
    expect(value).toEqual(before);
    const incomplete = { snapshot: 1 };
    validateSnapshot(incomplete);
    expect(incomplete).toEqual({ snapshot: 1 });
  });

  it.each([["nothing", undefined], ["a number", 1], ["a string", "snapshot"], ["a boolean", true], ["an array", []]] as const)("refuses %s as no object at all", (_name, value) => {
    expect(validateSnapshot(value).map((problem) => problem.rule)).toEqual(["S1-snapshot"]);
  });

  it("an object with no members is reported member by member", () => {
    expect(validateSnapshot({}).map((problem) => problem.rule)).toEqual(["S1-version", "S3-methodology", "S1-area", "S2-records"]);
  });

  it("ends on a tree that contains itself, at the bound of levels", () => {
    const node: { name: string; type: string; children: unknown[] } = { name: "knowledge", type: "directory", children: [] };
    node.children.push(node);
    expect(validateSnapshot({ ...base(), knowledge: { presence: "present", node } }).map((problem) => problem.rule)).toEqual(["S1-levels"]);
  });

  it("stops at the first entry beyond the bound of entries, wherever in the tree it is", () => {
    const half = withEntries(10_000).knowledge.node?.children;
    const node = { name: "knowledge", type: "directory", children: [{ name: "a", type: "directory", children: half }, { name: "b", type: "directory", children: half }, { name: "c", type: "file" }] };
    expect(validateSnapshot({ ...base(), knowledge: { presence: "present", node } }).map((problem) => problem.rule)).toEqual(["S1-entries"]);
  });

  it("counts levels below the area's node: 32 are accepted and 33 are not", () => {
    expect(validateSnapshot(withLevels(32))).toEqual([]);
    expect(validateSnapshot(withLevels(33)).map((problem) => problem.rule)).toEqual(["S1-levels"]);
  });
});

describe("records are a value or exactly one reason (FR-009)", () => {
  const withStatus = (status: unknown) => {
    const snapshot = structuredClone(base()) as unknown as { records: { versions: Array<{ status: unknown }> } };
    (snapshot.records.versions[0] as { status: unknown }).status = status;
    return validateSnapshot(snapshot).map((problem) => problem.rule);
  };

  it.each([
    ["no reason at all", {}],
    ["two members", { no: "missing", also: "invalid" }],
    ["a reason outside the four", { no: "unsupported" }],
    ["null", null],
    ["a number", 0],
    ["an empty string", ""],
  ])("%s is not a version's status", (_name, value) => {
    expect(withStatus(value)).toEqual(["S2-version-status"]);
  });
});

describe("a Superstory's records (Story v3.1/005, UT-2)", () => {
  const rulesOf = (superstories: unknown) => validateSnapshot({ ...base(), records: { ...base().records, superstories } }).map((problem) => [problem.rule, problem.path.replace("$.records.superstories", "")]);
  const one = (over: object) => [{ path: "knowledge/ongoing/v2/stories/002-harbour", closed: null, parts: [], ...over }];
  const part = (value: unknown) => one({ parts: [{ part: value, status: "Paused" }] });

  it("a snapshot without the new members stays valid, and an empty list of them is one too", () => {
    expect(base().records).not.toHaveProperty("superstories");
    expect(rulesOf(undefined)).toEqual([]);
    expect(rulesOf([])).toEqual([]);
  });

  it.each([null, {}, "x"])("%j is no list of Superstories", (value) => expect(rulesOf(value)).toEqual([["S2-superstories", ""]]));
  it.each([null, 3, {}, { path: 4 }])("%j is no Superstory", (value) => expect(rulesOf([value])).toEqual([["S2-superstories", "[0]"]]));
  it.each([undefined, "2026-1-2", false, { no: "neither" }])("%j is no closure", (closed) => expect(rulesOf(one({ closed }))).toEqual([["S2-closure", "[0].closed"]]));
  it.each([undefined, null, {}, { no: "x" }])("%j are no parts", (parts) => expect(rulesOf(one({ parts }))).toEqual([["S2-parts", "[0].parts"]]));

  it.each([
    [undefined], ["001-moves"], [{ number: "000", name: "a" }], [{ number: "1", name: "a" }], [{ number: "001" }], [{ number: "001", name: "" }], [{ number: "001", name: "a b" }],
    [{ number: "001", name: "a/b" }], [{ number: "001", name: "a".repeat(252) }], [{ number: "001", name: "a", note: "x" }],
  ])("%j names no part", (value) => expect(rulesOf(part(value))).toEqual([["S2-part", "[0].parts[0].part"]]));

  it("accepts the longest name a folder can have", () => expect(rulesOf(part({ number: "001", name: "a".repeat(251) }))).toEqual([]));
});

describe("methodology.development: unknown is not a confirmed false", () => {
  const read = (development: boolean) => ({ type: "records", status: "read", development, versions: [], stories: [] }) as const;
  const versions = { declared: "2.2.0", bundled: "2.2.0" };

  it.each([false, true])("is the records' own fact when they were read (%s)", (development) => {
    const snapshot = snapshotOf(undefined, read(development), versions);
    expect(snapshot.methodology.development).toBe(development);
    expect(validateSnapshot(snapshot)).toEqual([]);
  });

  it.each(["pending", "unsupported", "failed"] as const)("is null for %s records, and both confirmed values are refused", (status) => {
    const snapshot = snapshotOf(undefined, status === "pending" ? "pending" : { type: "records", status }, versions);
    expect(snapshot.methodology.development).toBeNull();
    expect(validateSnapshot(snapshot)).toEqual([]);
    for (const claimed of [false, true]) expect(validateSnapshot({ ...snapshot, methodology: { ...snapshot.methodology, development: claimed } }).map((problem) => problem.rule)).toEqual(["S3-development-unknown"]);
  });

  it.each([false, true])("must equal the records' own fact when they were read (%s)", (development) => {
    const snapshot = snapshotOf(undefined, read(development), versions);
    for (const claimed of [null, !development]) expect(validateSnapshot({ ...snapshot, methodology: { ...snapshot.methodology, development: claimed } }).map((problem) => problem.rule)).toEqual(["S3-development-read"]);
  });
});

describe("snapshotOf (FR-011)", () => {
  const area = base().knowledge;
  const records = base().records;

  it("places the area and the records as they are given", () => {
    if (records.status === "pending") throw new Error("the base has read records");
    const snapshot = snapshotOf(area, records, { declared: "2.2.0", bundled: "2.2.0" });
    expect(snapshot.knowledge).toBe(area);
    expect(snapshot.records).toBe(records);
    expect(snapshot).toEqual(base());
  });

  it("an observation without the area is an absent area", () => {
    expect(snapshotOf(undefined, "pending", { declared: null, bundled: null })).toEqual({ snapshot: 1, methodology: { declared: null, bundled: null, development: null }, knowledge: { presence: "absent" }, records: { type: "records", status: "pending" } });
  });

  it("names a declared version only with records that were read", () => {
    expect(snapshotOf(area, { type: "records", status: "unsupported" }, { declared: "9.9.9", bundled: "2.2.0" }).methodology.declared).toBeNull();
  });
});

describe("the snapshot pairs (FR-056)", () => {
  it.each(Object.entries(pairs))("%s: both sides are accepted and they differ", (_name, pair) => {
    expect(validateSnapshot(pair.before)).toEqual([]);
    expect(validateSnapshot(pair.after)).toEqual([]);
    expect(pair.after).not.toEqual(pair.before);
  });

  it.each(["entryAdded", "entryRemoved", "entryMoved"] as const)("%s changes the tree alone", (name) => {
    expect(pairs[name].after.records).toEqual(pairs[name].before.records);
    expect(pairs[name].after.knowledge).not.toEqual(pairs[name].before.knowledge);
  });

  it.each(["stageAdvanced", "versionReleased"] as const)("%s changes the records alone", (name) => {
    expect(pairs[name].after.knowledge).toEqual(pairs[name].before.knowledge);
    expect(pairs[name].after.records).not.toEqual(pairs[name].before.records);
  });
});

describe("the built entry", () => {
  const entry = path.join(root, "dist", "snapshot", "index.js");

  it("reaches its own modules and the compiled-in Core, methodology and schemas modules: no React, no other entry, no package", () => {
    const seen = new Set<string>();
    const queue = [entry];
    while (queue.length > 0) {
      const file = queue.shift() as string;
      if (seen.has(file)) continue;
      seen.add(file);
      for (const { fileName } of ts.preProcessFile(readFileSync(file, "utf8"), true, true).importedFiles) {
        expect(fileName, `${path.relative(root, file)} imports ${fileName}`).toMatch(/^\.\.?\//);
        const target = path.resolve(path.dirname(file), fileName);
        expect(existsSync(target)).toBe(true);
        queue.push(target);
      }
    }
    const reached = [...seen].map((file) => path.relative(path.join(root, "dist"), file).split(path.sep).join("/"));
    const allowed = /^(snapshot|internal\/(core|methodology|schemas))\//;
    expect(reached.filter((file) => !allowed.test(file))).toEqual([]);
    expect(reached).toContain("snapshot/validate.js");
    expect(reached).toContain("internal/core/snapshot/derive.js");
  });

  it("exports the contract's values and no other", async () => {
    const built = (await import(pathToFileURL(entry).href)) as Record<string, unknown>;
    expect(Object.keys(built).sort()).toEqual(["SNAPSHOT_RULES", "deriveSnapshot", "snapshotOf", "validateSnapshot"]);
  });

  it("validates and derives in Node with no DOM", () => {
    const script = `
      if (typeof document !== "undefined" || typeof window !== "undefined") throw new Error("this process has a DOM");
      const { deriveSnapshot, validateSnapshot } = await import(${JSON.stringify(pathToFileURL(entry).href)});
      const bytes = new TextEncoder().encode("# Overview\\n");
      const derived = await deriveSnapshot([{ path: "knowledge/fundamental/overview.md", bytes }], { bundledMethodologyVersion: "2.2.0" });
      process.stdout.write(JSON.stringify({ problems: validateSnapshot(derived), derived, refused: validateSnapshot({}).length }));
    `;
    const output = JSON.parse(execFileSync(process.execPath, ["--input-type=module", "-e", script], { encoding: "utf8" })) as unknown;
    expect(output).toEqual({
      problems: [],
      refused: 4,
      derived: {
        snapshot: 1,
        methodology: { declared: null, bundled: "2.2.0", development: null },
        knowledge: { presence: "present", node: { name: "knowledge", type: "directory", children: [{ name: "fundamental", type: "directory", children: [{ name: "overview.md", type: "file", size: 11 }] }] } },
        records: { type: "records", status: "unsupported" },
      },
    });
  });
});
