import { describe, expect, it } from "vitest";
import {
  ManifestFormatError,
  RESOURCE_KINDS,
  parseManifest,
  resourceSetIdentity,
  serializeManifest,
  sha256Hex,
} from "../src/index.js";
import type { Manifest, ManifestEntry } from "../src/index.js";

const encoder = new TextEncoder();

function entry(path: string, kind: ManifestEntry["kind"], content: string): ManifestEntry {
  const bytes = encoder.encode(content);
  return { path, kind, size: bytes.length, sha256: sha256Hex(bytes) };
}

function validManifest(): Manifest {
  return {
    methodologyVersion: "2.3.4",
    resources: [entry("a.md", "template", "alpha"), entry("b/c.md", "governing", "gamma"), entry("z.md", "skill", "")],
  };
}

/** The manifest as a plain value that tests can damage before serializing it as JSON. */
function plain(): Record<string, unknown> & { resources: Array<Record<string, unknown>> } {
  return JSON.parse(JSON.stringify(validManifest())) as ReturnType<typeof plain>;
}

function invalid(value: unknown): string {
  try {
    parseManifest(typeof value === "string" ? value : JSON.stringify(value));
  } catch (error) {
    expect(error).toBeInstanceOf(ManifestFormatError);
    return (error as ManifestFormatError).message;
  }
  throw new Error("expected the manifest to be rejected");
}

describe("sha256Hex", () => {
  it("matches published SHA-256 vectors", () => {
    expect(sha256Hex("")).toBe("e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
    expect(sha256Hex("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    expect(sha256Hex(encoder.encode("abc"))).toBe(sha256Hex("abc"));
  });

  it("hashes bytes, not text: CRLF, a missing trailing newline and a byte-order mark differ", () => {
    const hashes = new Set([
      sha256Hex(encoder.encode("a\nb\n")),
      sha256Hex(encoder.encode("a\r\nb\r\n")),
      sha256Hex(encoder.encode("a\nb")),
      sha256Hex(new Uint8Array([0xef, 0xbb, 0xbf, 0x61])),
      sha256Hex(new Uint8Array([0x61])),
    ]);
    expect(hashes.size).toBe(5);
  });
});

describe("parseManifest and serializeManifest", () => {
  it("round-trips a valid manifest", () => {
    const manifest = validManifest();
    expect(parseManifest(serializeManifest(manifest))).toEqual(manifest);
  });

  it("accepts a manifest without resources", () => {
    const empty: Manifest = { methodologyVersion: "0.0.1", resources: [] };
    expect(parseManifest(serializeManifest(empty))).toEqual(empty);
  });

  it("serializes byte-identically: fixed key order, two-space indentation and a final LF", () => {
    const text = serializeManifest(validManifest());
    expect(text.endsWith("}\n")).toBe(true);
    expect(text.endsWith("\n\n")).toBe(false);
    expect(text.includes("\r")).toBe(false);
    expect(text.startsWith('{\n  "methodologyVersion": "2.3.4",\n  "resources": [\n    {\n      "path": "a.md",\n      "kind": "template",\n      "size": 5,\n      "sha256": "')).toBe(true);
    expect(serializeManifest(validManifest())).toBe(text);
    expect(serializeManifest(parseManifest(text))).toBe(text);
  });

  it("ignores the key order of the object it serializes", () => {
    const reordered = {
      resources: validManifest().resources.map((r) => ({ sha256: r.sha256, size: r.size, kind: r.kind, path: r.path })),
      methodologyVersion: "2.3.4",
    } as Manifest;
    expect(serializeManifest(reordered)).toBe(serializeManifest(validManifest()));
  });

  it("refuses to serialize an invalid manifest", () => {
    expect(() => serializeManifest({ methodologyVersion: "1.0", resources: [] })).toThrow(ManifestFormatError);
    const unsorted = validManifest();
    expect(() => serializeManifest({ ...unsorted, resources: [...unsorted.resources].reverse() })).toThrow(ManifestFormatError);
  });

  it("offers exactly the three approved kinds", () => {
    expect([...RESOURCE_KINDS]).toEqual(["governing", "skill", "template"]);
  });

  describe("rejects", () => {
    it.each([
      ["empty text", ""],
      ["whitespace", "  \n"],
      ["invalid JSON", "{"],
      ["a byte-order mark before the JSON", `\uFEFF${serializeManifest(validManifest())}`],
      ["a JSON null", "null"],
      ["a JSON array", "[]"],
      ["a JSON string", '"x"'],
    ])("%s", (_name, text) => {
      expect(() => parseManifest(text)).toThrow(ManifestFormatError);
    });

    it("a missing methodologyVersion, naming the field", () => {
      const m = plain();
      delete m["methodologyVersion"];
      expect(invalid(m)).toContain("methodologyVersion");
    });

    it("missing resources, naming the field", () => {
      const m: Record<string, unknown> = plain();
      delete m["resources"];
      expect(invalid(m)).toContain("resources");
    });

    it("an unknown top-level field, naming it", () => {
      expect(invalid({ ...plain(), extra: 1 })).toContain("extra");
    });

    it("an unknown entry field, naming it", () => {
      const m = plain();
      (m.resources[0] as Record<string, unknown>)["note"] = "x";
      expect(invalid(m)).toContain("note");
    });

    it.each(["path", "kind", "size", "sha256"])("an entry without %s", (field) => {
      const m = plain();
      delete (m.resources[1] as Record<string, unknown>)[field];
      expect(invalid(m)).toContain(field);
    });

    it("an entry that is not an object", () => {
      const m = plain();
      m.resources[0] = "a.md" as unknown as Record<string, unknown>;
      expect(invalid(m)).toContain("resources[0]");
    });

    it("resources that are not an array", () => {
      expect(invalid({ ...plain(), resources: {} })).toContain("resources");
    });

    it.each([
      ["a number", 1],
      ["null", null],
      ["an object", {}],
    ])("a version that is %s", (_name, version) => {
      const m = plain();
      m["methodologyVersion"] = version;
      expect(invalid(m)).toContain("methodologyVersion");
    });

    it("an empty version, saying so", () => {
      const m = plain();
      m["methodologyVersion"] = "";
      expect(invalid(m)).toMatch(/methodologyVersion is empty/);
    });

    it.each(["1", "1.0", "v1.0.0", "1.0.0-rc.1", "01.0.0", " 1.0.0"])("the malformed version %j, saying so", (version) => {
      const m = plain();
      m["methodologyVersion"] = version;
      expect(invalid(m)).toMatch(/methodologyVersion is malformed/);
    });

    it.each(["../x", "/abs", "a\\b", "", "a b", "é", "a%2Fb", "a\u0000b", "_x"])("the logical path %j, naming the entry", (value) => {
      const m = plain();
      (m.resources[1] as Record<string, unknown>)["path"] = value;
      expect(invalid(m)).toContain("resources[1]");
    });

    it("a path that is not a string", () => {
      const m = plain();
      (m.resources[0] as Record<string, unknown>)["path"] = 5;
      expect(invalid(m)).toContain("resources[0]");
    });

    it.each(["document", "", "Skill", "governing ", 3, null])("the kind %j, naming the path", (kind) => {
      const m = plain();
      (m.resources[1] as Record<string, unknown>)["kind"] = kind;
      const message = invalid(m);
      expect(message).toContain("b/c.md");
      expect(message).toContain("kind");
    });

    it.each([-1, 1.5, "5", null, Number.MAX_SAFE_INTEGER + 1, 1e300])("the size %j, naming the path", (size) => {
      const m = plain();
      (m.resources[1] as Record<string, unknown>)["size"] = size;
      const message = invalid(m);
      expect(message).toContain("b/c.md");
      expect(message).toContain("size");
    });

    it.each(["", "abc", "A".repeat(64), "g".repeat(64), "a".repeat(63), "a".repeat(65), sha256Hex("x").toUpperCase(), 5, null])(
      "the checksum %j, naming the path",
      (sha256) => {
        const m = plain();
        (m.resources[1] as Record<string, unknown>)["sha256"] = sha256;
        const message = invalid(m);
        expect(message).toContain("b/c.md");
        expect(message).toContain("checksum");
      },
    );

    it("a duplicate path, naming it", () => {
      const m = plain();
      m.resources.splice(1, 0, { ...(m.resources[0] as Record<string, unknown>) });
      expect(invalid(m)).toMatch(/duplicate resource path: "a.md"/);
    });

    it("unsorted entries, naming the paths", () => {
      const m = plain();
      m.resources.reverse();
      expect(invalid(m)).toMatch(/not sorted by path/);
    });

    it("sorting by UTF-16 code units: an uppercase path precedes a lowercase one", () => {
      const m: Manifest = { methodologyVersion: "1.0.0", resources: [entry("B.md", "skill", ""), entry("a.md", "skill", "")] };
      expect(parseManifest(serializeManifest(m)).resources.map((r) => r.path)).toEqual(["B.md", "a.md"]);
    });

    it("two paths that differ only by case, naming both", () => {
      const m: Manifest = { methodologyVersion: "1.0.0", resources: [entry("A.md", "skill", ""), entry("a.md", "skill", "")] };
      expect(() => serializeManifest(m)).toThrow(/differ only by case: "A.md" and "a.md"/);
      expect(invalid(JSON.parse(JSON.stringify(m)))).toMatch(/differ only by case/);
    });

    it("messages never contain an absolute file location", () => {
      const m = plain();
      (m.resources[0] as Record<string, unknown>)["path"] = "/Users/someone/secret";
      expect(invalid(m)).not.toMatch(/Users\/someone\/secret$/);
    });
  });
});

describe("resourceSetIdentity", () => {
  const base = validManifest().resources;

  it("is 64 lowercase hex characters and deterministic", () => {
    const identity = resourceSetIdentity(base);
    expect(identity).toMatch(/^[0-9a-f]{64}$/);
    expect(resourceSetIdentity(base)).toBe(identity);
  });

  it("does not depend on the order of the entries", () => {
    expect(resourceSetIdentity([...base].reverse())).toBe(resourceSetIdentity(base));
  });

  it("ignores the methodology version and the sizes", () => {
    const other = validManifest();
    expect(resourceSetIdentity(other.resources)).toBe(resourceSetIdentity(base));
    const resized = base.map((r) => ({ ...r, size: r.size + 1 }));
    expect(resourceSetIdentity(resized)).toBe(resourceSetIdentity(base));
  });

  it("changes when a path changes", () => {
    const renamed = base.map((r, i) => (i === 1 ? { ...r, path: "b/d.md" } : r));
    expect(resourceSetIdentity(renamed)).not.toBe(resourceSetIdentity(base));
  });

  it("changes when a kind changes", () => {
    const rekinded = base.map((r, i) => (i === 1 ? { ...r, kind: "skill" as const } : r));
    expect(resourceSetIdentity(rekinded)).not.toBe(resourceSetIdentity(base));
  });

  it("changes when one byte of content changes, even a line ending only", () => {
    const changed = base.map((r, i) => (i === 0 ? { ...r, sha256: sha256Hex("alphb") } : r));
    expect(resourceSetIdentity(changed)).not.toBe(resourceSetIdentity(base));
    const lf = [entry("x.md", "skill", "a\nb")];
    const crlf = [entry("x.md", "skill", "a\r\nb")];
    expect(resourceSetIdentity(lf)).not.toBe(resourceSetIdentity(crlf));
  });

  it("changes when a resource is added or removed", () => {
    expect(resourceSetIdentity([...base, entry("zz.md", "skill", "x")])).not.toBe(resourceSetIdentity(base));
    expect(resourceSetIdentity(base.slice(1))).not.toBe(resourceSetIdentity(base));
  });

  it("separates fields: moving a character between path and kind changes the identity", () => {
    const one = [{ path: "ab", kind: "skill" as const, sha256: sha256Hex("") }];
    const two = [{ path: "a", kind: "bskill" as unknown as "skill", sha256: sha256Hex("") }];
    expect(resourceSetIdentity(one)).not.toBe(resourceSetIdentity(two));
  });

  it("gives a stable value for the empty set", () => {
    expect(resourceSetIdentity([])).toBe(sha256Hex("rdd-methodology-identity-v1\n"));
  });
});
