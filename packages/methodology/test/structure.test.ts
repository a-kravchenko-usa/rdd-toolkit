import { describe, expect, it } from "vitest";
import {
  STRUCTURE_RULES_FORMAT,
  STRUCTURE_RULE_SETS,
  StructureRuleFormatError,
  parseStructureRuleCatalog,
  selectStructureRuleSet,
  structureRuleSetIdentity,
} from "../src/index.js";

function set(entries: unknown, extra: Record<string, unknown> = {}): unknown {
  return { format: 1, methodologyVersion: "9.8.7", entries, ...extra };
}

function refusal(catalog: unknown): string {
  try {
    parseStructureRuleCatalog(catalog);
  } catch (error) {
    expect(error).toBeInstanceOf(StructureRuleFormatError);
    return (error as Error).message;
  }
  throw new Error("the catalog was accepted");
}

describe("structure rule format: the shipped catalog", () => {
  it("parses, and survives a JSON round trip unchanged", () => {
    const parsed = parseStructureRuleCatalog(STRUCTURE_RULE_SETS);
    expect(parsed.length).toBeGreaterThan(0);
    const roundTrip: unknown = JSON.parse(JSON.stringify(STRUCTURE_RULE_SETS));
    expect(roundTrip).toEqual(JSON.parse(JSON.stringify(parseStructureRuleCatalog(roundTrip))));
    expect(roundTrip).toEqual(STRUCTURE_RULE_SETS);
  });

  it("returns a deeply frozen copy", () => {
    const parsed = parseStructureRuleCatalog(STRUCTURE_RULE_SETS);
    expect(Object.isFrozen(parsed)).toBe(true);
    expect(Object.isFrozen(parsed[0])).toBe(true);
    expect(Object.isFrozen(parsed[0]?.entries)).toBe(true);
    expect(parsed).not.toBe(STRUCTURE_RULE_SETS);
  });

  it("holds one rule set per methodology version, in format 1", () => {
    for (const rules of STRUCTURE_RULE_SETS) expect(rules.format).toBe(STRUCTURE_RULES_FORMAT);
    const versions = STRUCTURE_RULE_SETS.map((s) => s.methodologyVersion);
    expect(new Set(versions).size).toBe(versions.length);
  });
});

describe("structure rule format: validation", () => {
  it("accepts every member of the vocabulary", () => {
    const catalog = [
      set([
        { name: "a", type: "directory", entries: [{ name: "f.md", type: "file" }], members: { entries: [{ name: "{member}.md", type: "file" }] } },
        { name: "opt", type: "directory", optional: true },
      ]),
    ];
    expect(parseStructureRuleCatalog(catalog)).toHaveLength(1);
  });

  it.each([
    ["not an array", { a: 1 }, "the catalog is not an array"],
    ["a set that is not an object", [1], "ruleSets[0] is not an object"],
    ["an unknown format", [set([], { format: 2 })], "ruleSets[0] has an unsupported format: \"2\""],
    ["a version that is not strict", [set([], { methodologyVersion: "1.0" })], "invalid methodology version"],
    ["a missing field", [{ format: 1, entries: [] }], "is missing \"methodologyVersion\""],
    ["an unknown field on a set", [set([], { extra: 1 })], "unknown field \"extra\""],
    ["entries that are not an array", [set("x")], "ruleSets[0].entries is not an array"],
    ["an entry that is not an object", [set([1])], "ruleSets[0].entries[0] is not an object"],
    ["an invalid type", [set([{ name: "a", type: "link" }])], "has an invalid type"],
    ["an empty name", [set([{ name: "", type: "file" }])], "has an invalid name"],
    ["a name with a separator", [set([{ name: "a/b", type: "file" }])], "not a single path segment"],
    ["a name with a space", [set([{ name: "a b", type: "file" }])], "has an invalid name"],
    ["a dot segment", [set([{ name: "..", type: "directory" }])], "has an invalid name"],
    ["a stray brace", [set([{ name: "a{b", type: "file" }])], "has an invalid name"],
    ["the member token outside a member place", [set([{ name: "{member}.md", type: "file" }])], "outside a member place"],
    [
      "the member token twice",
      [set([{ name: "d", type: "directory", members: { entries: [{ name: "{member}-{member}", type: "file" }] } }])],
      "more than once",
    ],
    ["optional on an entry with entries", [set([{ name: "d", type: "directory", optional: true, entries: [] }])], "optional and also declares"],
    ["optional on an entry with members", [set([{ name: "d", type: "directory", optional: true, members: { entries: [] } }])], "optional and also declares"],
    ["optional that is not true", [set([{ name: "d", type: "directory", optional: false }])], "invalid \"optional\""],
    ["entries on a file", [set([{ name: "f", type: "file", entries: [] }])], "unknown field \"entries\""],
    ["members on a file", [set([{ name: "f", type: "file", members: { entries: [] } }])], "unknown field \"members\""],
    ["an unknown field on a directory", [set([{ name: "d", type: "directory", extra: 1 }])], "unknown field \"extra\""],
    ["members that are not an object", [set([{ name: "d", type: "directory", members: [] }])], "members is not an object"],
    ["members with an unknown field", [set([{ name: "d", type: "directory", members: { entries: [], x: 1 } }])], "unknown field \"x\""],
    ["two names that are equal", [set([{ name: "a", type: "file" }, { name: "a", type: "directory" }])], "names \"a\" twice"],
    ["two names that differ only by case", [set([{ name: "A", type: "file" }, { name: "a", type: "file" }])], "differ only by case"],
    ["two sets for one version", [set([]), set([])], "two rule sets name methodology version"],
  ])("refuses %s", (_title, catalog, reason) => {
    expect(refusal(catalog)).toContain(reason);
  });

  it("scopes the member token to the nearest member place and its descendants", () => {
    const nested = set([
      { name: "a", type: "directory", members: { entries: [{ name: "x", type: "directory", entries: [{ name: "{member}.md", type: "file" }] }] } },
    ]);
    expect(parseStructureRuleCatalog([nested])).toHaveLength(1);
    const outside = set([{ name: "a", type: "directory", entries: [{ name: "{member}", type: "file" }] }]);
    expect(refusal([outside])).toContain("outside a member place");
  });

  it("never names a location or a path in a reason beyond the rule's own names", () => {
    expect(refusal([set([1])])).not.toMatch(/\/Users|\/tmp|node_modules/);
  });
});

describe("structure rule selection and identity", () => {
  const catalog = parseStructureRuleCatalog([
    { format: 1, methodologyVersion: "1.2.3", entries: [] },
    { format: 1, methodologyVersion: "2.0.0", entries: [{ name: "x", type: "file" }] },
  ]);

  it("selects by exact version equality only", () => {
    expect(selectStructureRuleSet(catalog, "2.0.0")?.methodologyVersion).toBe("2.0.0");
    expect(selectStructureRuleSet(catalog, "1.2.3")?.methodologyVersion).toBe("1.2.3");
    for (const other of ["2.0.1", "2.1.0", "9.9.9", "2.0", "2", "", "v2.0.0", " 2.0.0", "2.0.0 ", "02.0.0"]) {
      expect(selectStructureRuleSet(catalog, other), other).toBeUndefined();
    }
  });

  it("is deterministic, independent of input key order, and sensitive to content", () => {
    const a = catalog[1];
    const b = parseStructureRuleCatalog([{ entries: [{ type: "file", name: "x" }], methodologyVersion: "2.0.0", format: 1 }])[0];
    expect(a).toBeDefined();
    expect(b).toBeDefined();
    if (a === undefined || b === undefined) return;
    expect(structureRuleSetIdentity(a)).toBe(structureRuleSetIdentity(b));
    expect(structureRuleSetIdentity(a)).toMatch(/^[0-9a-f]{64}$/);
    const changed = parseStructureRuleCatalog([{ format: 1, methodologyVersion: "2.0.0", entries: [{ name: "y", type: "file" }] }])[0];
    if (changed === undefined) return;
    expect(structureRuleSetIdentity(changed)).not.toBe(structureRuleSetIdentity(a));
    const otherVersion = parseStructureRuleCatalog([{ format: 1, methodologyVersion: "2.0.1", entries: [{ name: "x", type: "file" }] }])[0];
    if (otherVersion === undefined) return;
    expect(structureRuleSetIdentity(otherVersion)).not.toBe(structureRuleSetIdentity(a));
  });
});
