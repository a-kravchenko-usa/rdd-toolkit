/* eslint-disable @typescript-eslint/no-explicit-any -- the tests deliberately build manifests of the wrong shape */
import { describe, expect, it } from "vitest";
import {
  PROJECT_DIRECTORIES,
  PROJECT_MANIFEST_FORMAT_VERSION,
  PROJECT_MANIFEST_PATH,
  ProjectManifestFormatError,
  isIntegrationId,
  isToolkitVersion,
  parseProjectManifest,
  serializeProjectManifest,
} from "../src/index.js";
import type { ProjectManifest } from "../src/index.js";

const SHA = "a".repeat(64);
const SHA2 = "b".repeat(64);

function valid(): ProjectManifest {
  return {
    formatVersion: 1,
    methodologyVersion: "1.0.0",
    toolkitVersion: "0.0.0",
    integrations: [],
    resources: [
      { path: "A.md", kind: "template", size: 3, sha256: SHA },
      { path: "B.md", kind: "governing", size: 0, sha256: SHA2 },
    ],
  };
}

/** Deep copy as plain JSON, so tests can break it freely. */
function raw(): Record<string, any> {
  return JSON.parse(JSON.stringify(valid())) as Record<string, any>;
}

function reason(value: unknown): string {
  try {
    parseProjectManifest(typeof value === "string" ? value : JSON.stringify(value));
  } catch (error) {
    expect(error).toBeInstanceOf(ProjectManifestFormatError);
    return (error as Error).message;
  }
  throw new Error("expected the manifest to be rejected");
}

describe("constants", () => {
  it("equal the approved contract", () => {
    expect(PROJECT_MANIFEST_PATH).toBe(".rdd/manifest.json");
    expect(PROJECT_MANIFEST_FORMAT_VERSION).toBe(1);
    expect([...PROJECT_DIRECTORIES]).toEqual(["knowledge", "knowledge/fundamental", "knowledge/ongoing", ".rdd"]);
  });
});

describe("serialization", () => {
  it("round-trips to canonical bytes with a final LF", () => {
    const text = serializeProjectManifest(valid());
    expect(text.endsWith("}\n")).toBe(true);
    expect(text.endsWith("\n\n")).toBe(false);
    expect(parseProjectManifest(text)).toEqual(valid());
    expect(serializeProjectManifest(parseProjectManifest(text))).toBe(text);
  });

  it("uses a fixed key order and two-space indentation", () => {
    const text = serializeProjectManifest(valid());
    expect(text.startsWith('{\n  "formatVersion": 1,\n  "methodologyVersion": "1.0.0",\n  "toolkitVersion": "0.0.0",\n  "integrations": [],\n  "resources": [\n')).toBe(true);
    const resource = '    {\n      "path": "A.md",\n      "kind": "template",\n      "size": 3,\n      "sha256": "' + SHA + '"\n    }';
    expect(text).toContain(resource);
  });

  it("is independent of the key order of the input objects", () => {
    const shuffled: ProjectManifest = {
      resources: [{ sha256: SHA, size: 3, kind: "template", path: "A.md" }],
      integrations: [],
      toolkitVersion: "0.0.0",
      methodologyVersion: "1.0.0",
      formatVersion: 1,
    };
    const ordered: ProjectManifest = { ...valid(), resources: [{ path: "A.md", kind: "template", size: 3, sha256: SHA }] };
    expect(serializeProjectManifest(shuffled)).toBe(serializeProjectManifest(ordered));
  });

  it("contains no timestamps, absolute paths or machine data", () => {
    const text = serializeProjectManifest(valid());
    expect(text).not.toMatch(/\d{4}-\d{2}-\d{2}/);
    expect(text).not.toMatch(/"\//);
    expect(text).not.toMatch(/Users|home|localhost/i);
  });

  it("serializes integrations with their own resources", () => {
    const manifest: ProjectManifest = {
      ...valid(),
      integrations: [
        { id: "alpha", resources: [{ path: ".alpha/x.md", kind: "skill", size: 1, sha256: SHA }] },
        { id: "beta-two", resources: [] },
      ],
    };
    const text = serializeProjectManifest(manifest);
    expect(parseProjectManifest(text)).toEqual(manifest);
    expect(text.indexOf('"integrations"')).toBeLessThan(text.indexOf('"resources"'));
  });

  it("refuses to serialize an invalid manifest", () => {
    expect(() => serializeProjectManifest({ ...valid(), toolkitVersion: "x" })).toThrow(ProjectManifestFormatError);
  });
});

describe("parsing", () => {
  it("accepts any valid JSON layout", () => {
    const compact = JSON.stringify(valid());
    const spaced = JSON.stringify(valid(), null, "\t");
    expect(parseProjectManifest(compact)).toEqual(valid());
    expect(parseProjectManifest(spaced)).toEqual(valid());
  });

  it("round-trips a partial manifest: fewer resources than the bundle, and an integration with empty resources (Story 005, FR-010)", () => {
    const partial: ProjectManifest = {
      formatVersion: 1,
      methodologyVersion: "1.0.0",
      toolkitVersion: "0.0.0",
      integrations: [{ id: "agent", resources: [] }],
      resources: [{ path: "B.md", kind: "governing", size: 0, sha256: SHA2 }],
    };
    const text = serializeProjectManifest(partial);
    expect(parseProjectManifest(text)).toEqual(partial);
    expect(serializeProjectManifest(parseProjectManifest(text))).toBe(text);
  });

  it("accepts an empty resource list", () => {
    const manifest = raw();
    manifest["resources"] = [];
    expect(parseProjectManifest(JSON.stringify(manifest)).resources).toEqual([]);
  });

  it("rejects text that is not JSON, or not an object", () => {
    expect(reason("{ nope")).toBe("manifest is not valid JSON");
    expect(reason("")).toBe("manifest is not valid JSON");
    expect(reason("[]")).toBe("manifest is not an object");
    expect(reason("null")).toBe("manifest is not an object");
    expect(reason('"text"')).toBe("manifest is not an object");
    expect(reason("1")).toBe("manifest is not an object");
  });

  it("rejects a missing field at each level", () => {
    for (const key of ["formatVersion", "methodologyVersion", "toolkitVersion", "integrations", "resources"]) {
      const manifest = raw();
      delete manifest[key];
      expect(reason(manifest), key).toContain(key);
    }
    const noPath = raw();
    delete noPath["resources"][0].path;
    expect(reason(noPath)).toBe('resources[0] is missing "path"');
    const noId = raw();
    noId["integrations"] = [{ resources: [] }];
    expect(reason(noId)).toBe('integrations[0] is missing "id"');
    const noResources = raw();
    noResources["integrations"] = [{ id: "alpha" }];
    expect(reason(noResources)).toBe('integrations[0] is missing "resources"');
  });

  it("rejects an unknown field at each level", () => {
    const top = raw();
    top["extra"] = 1;
    expect(reason(top)).toBe('manifest has an unknown field "extra"');
    const resource = raw();
    resource["resources"][1].mode = 420;
    expect(reason(resource)).toBe('resources[1] has an unknown field "mode"');
    const integration = raw();
    integration["integrations"] = [{ id: "alpha", resources: [], extra: true }];
    expect(reason(integration)).toBe('integrations[0] has an unknown field "extra"');
  });

  it("rejects wrong types, naming the field", () => {
    const cases: Array<[(m: Record<string, any>) => void, string]> = [
      [(m) => (m["methodologyVersion"] = 1), "methodologyVersion is not a string"],
      [(m) => (m["toolkitVersion"] = 1), "toolkitVersion is not a string"],
      [(m) => (m["integrations"] = {}), "integrations is not an array"],
      [(m) => (m["resources"] = "none"), "resources is not an array"],
      [(m) => (m["resources"][0] = "A.md"), "resources[0] is not an object"],
      [(m) => (m["resources"][0].size = "3"), "resources[0].size must be a non-negative integer"],
      [(m) => (m["resources"][0].size = -1), "resources[0].size must be a non-negative integer"],
      [(m) => (m["resources"][0].size = 1.5), "resources[0].size must be a non-negative integer"],
      [(m) => (m["resources"][0].path = 7), "resources[0].path is not a valid path: \"7\""],
      [(m) => (m["integrations"] = [3]), "integrations[0] is not an object"],
    ];
    for (const [mutate, expected] of cases) {
      const manifest = raw();
      mutate(manifest);
      expect(reason(manifest)).toBe(expected);
    }
  });

  it("rejects format versions other than 1", () => {
    for (const bad of [0, -1, 1.5, "1", null, true]) {
      const manifest = raw();
      manifest["formatVersion"] = bad;
      expect(reason(manifest), String(bad)).toBe("formatVersion must be a positive integer");
    }
    const newer = raw();
    newer["formatVersion"] = 2;
    expect(reason(newer)).toBe("unsupported format version 2");
    const newerWithOtherShape = { formatVersion: 7, somethingElse: [] };
    expect(reason(newerWithOtherShape)).toBe("unsupported format version 7");
  });

  it("rejects invalid methodology and Toolkit versions", () => {
    for (const bad of ["", "1", "1.0", "01.0.0", "1.0.0-rc1", "v1.0.0", " 1.0.0"]) {
      const manifest = raw();
      manifest["methodologyVersion"] = bad;
      expect(reason(manifest), bad).toContain("methodologyVersion is malformed");
    }
    for (const bad of ["", "1", "1.0", "01.0.0", "1.0.0-", "1.0.0+", "1.0.0-01", "1.0.0-a..b", "v1.0.0", "1.0.0 "]) {
      const manifest = raw();
      manifest["toolkitVersion"] = bad;
      expect(reason(manifest), bad).toContain("toolkitVersion is malformed");
    }
    for (const good of ["0.0.0", "1.2.3", "10.20.30", "1.0.0-alpha.1", "1.0.0-0.3.7", "1.0.0+build.5", "1.0.0-rc.1+sha.abc"]) {
      expect(isToolkitVersion(good), good).toBe(true);
    }
    expect(isToolkitVersion(1)).toBe(false);
  });

  it("rejects invalid resource paths, kinds and checksums", () => {
    for (const bad of ["", "/abs", "../x", "a//b", "a\\b", "a b", "é.md", "_x/y"]) {
      const manifest = raw();
      manifest["resources"][0].path = bad;
      expect(reason(manifest), bad).toContain("resources[0].path is not a valid path");
    }
    const kind = raw();
    kind["resources"][0].kind = "other";
    expect(reason(kind)).toBe('resources[0].kind is not a valid kind: "other"');
    for (const bad of [SHA.toUpperCase(), "a".repeat(63), "a".repeat(65), "g".repeat(64), 5]) {
      const manifest = raw();
      manifest["resources"][0].sha256 = bad;
      expect(reason(manifest)).toBe("resources[0].sha256 must be 64 lowercase hexadecimal characters");
    }
  });

  it("rejects unsorted, duplicate and case-duplicate paths", () => {
    const unsorted = raw();
    unsorted["resources"].reverse();
    expect(reason(unsorted)).toBe('resources is not sorted by path: "A.md" follows "B.md"');
    const duplicate = raw();
    duplicate["resources"][1].path = "A.md";
    expect(reason(duplicate)).toBe('duplicate path: "A.md"');
    const cased = raw();
    cased["resources"][1].path = "a.md";
    expect(reason(cased)).toBe('paths differ only by case: "A.md" and "a.md"');
    const caseDuplicate = raw();
    caseDuplicate["resources"] = [
      { path: "A.md", kind: "template", size: 1, sha256: SHA },
      { path: "Z/a.md", kind: "template", size: 1, sha256: SHA },
      { path: "a.md", kind: "template", size: 1, sha256: SHA },
    ];
    expect(reason(caseDuplicate)).toBe('paths differ only by case: "A.md" and "a.md"');
  });

  it("rejects paths inside the reserved .rdd directory", () => {
    for (const bad of [".rdd/manifest.json", ".rdd/other.md", ".rdd", ".RDD/x"]) {
      const manifest = raw();
      manifest["resources"] = [{ path: bad, kind: "template", size: 1, sha256: SHA }];
      expect(reason(manifest), bad).toContain("is reserved for the Toolkit");
    }
  });

  it("validates integrations: ids, order and cross-array path uniqueness", () => {
    for (const bad of ["", "Alpha", "1a", "a_b", "a--b", "-a", "a-"]) {
      expect(isIntegrationId(bad), bad).toBe(false);
      const manifest = raw();
      manifest["integrations"] = [{ id: bad, resources: [] }];
      expect(reason(manifest), bad).toContain("integrations[0].id is not a valid identifier");
    }
    expect(isIntegrationId("claude-code")).toBe(true);
    expect(isIntegrationId(3)).toBe(false);

    const unsorted = raw();
    unsorted["integrations"] = [
      { id: "beta", resources: [] },
      { id: "alpha", resources: [] },
    ];
    expect(reason(unsorted)).toBe('integrations are not sorted by id: "alpha" follows "beta"');
    const duplicate = raw();
    duplicate["integrations"] = [
      { id: "alpha", resources: [] },
      { id: "alpha", resources: [] },
    ];
    expect(reason(duplicate)).toBe('duplicate integration id: "alpha"');

    const clash = raw();
    clash["integrations"] = [{ id: "alpha", resources: [{ path: "A.md", kind: "skill", size: 1, sha256: SHA }] }];
    expect(reason(clash)).toBe('duplicate path: "A.md"');
    const caseClash = raw();
    caseClash["integrations"] = [{ id: "alpha", resources: [{ path: "a.md", kind: "skill", size: 1, sha256: SHA }] }];
    expect(reason(caseClash)).toBe('paths differ only by case: "A.md" and "a.md"');
    const inside = raw();
    inside["integrations"] = [{ id: "alpha", resources: [{ path: ".rdd/x.md", kind: "skill", size: 1, sha256: SHA }] }];
    expect(reason(inside)).toContain("is reserved for the Toolkit");
    const unsortedInner = raw();
    unsortedInner["integrations"] = [
      {
        id: "alpha",
        resources: [
          { path: "z.md", kind: "skill", size: 1, sha256: SHA },
          { path: "y.md", kind: "skill", size: 1, sha256: SHA },
        ],
      },
    ];
    expect(reason(unsortedInner)).toBe('integrations[0].resources is not sorted by path: "y.md" follows "z.md"');
  });

  it("keeps core resources and integration resources in separate arrays", () => {
    const manifest: ProjectManifest = {
      ...valid(),
      integrations: [{ id: "alpha", resources: [{ path: "alpha.md", kind: "skill", size: 1, sha256: SHA }] }],
    };
    const parsed = parseProjectManifest(serializeProjectManifest(manifest));
    expect(parsed.resources).toEqual(valid().resources);
    expect(parsed.integrations[0]?.resources).toHaveLength(1);
  });

  it("bounds the length of the values it quotes in a reason", () => {
    const manifest = raw();
    manifest["resources"][0].path = "x".repeat(500) + " ";
    expect(reason(manifest).length).toBeLessThan(140);
  });
});
