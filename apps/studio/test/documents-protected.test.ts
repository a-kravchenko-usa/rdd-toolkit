import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { PROTECTED_RULES, isProtected, isProtectedName } from "../src/server/documents/protected.js";

// Story v2/005, slice 4 (FR-006, OQ-4, D-4; AC-007): every rule of the closed list, in several letter cases and at several depths. The tests READ the
// declaration, so the list, the tests and the disclosure cannot drift. The guard is by NAME, not by content.

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const CASES: Record<number, string[]> = {
  1: [".env", ".env.local", ".env.example", ".env.production", ".env."],
  2: ["server.pem", "a.key", "store.p12", "x.pfx", "x.jks", "x.keystore", "x.p8", "x.ppk", "id_rsa", "id_rsa.pub", "id_dsa", "id_ecdsa", "id_ed25519", "id_ed25519.pub"],
  3: [".npmrc", ".netrc", ".pypirc", ".git-credentials", ".htpasswd"],
  4: [".ssh", ".aws", ".gnupg"],
  5: [".rdd"],
  6: [".git", ".hg", ".svn", ".bzr"],
};

const variants = (name: string): string[] => [name, name.toUpperCase(), name.replace(/^(.)(.*)$/, (_m, a: string, b: string) => `${a}${b.toUpperCase()}`)];

describe("the declaration (FR-006)", () => {
  it("has exactly the six rules of the specification, and every case below belongs to a rule", () => {
    expect(PROTECTED_RULES.map((rule) => rule.rule)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(Object.keys(CASES).map(Number)).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it("is declared once: the version-control names and the credential names appear in `protected.ts` and in no other server source", () => {
    const sources = ["src/server/documents/service.ts", "src/server/documents/paths.ts", "src/server/documents/connection.ts", "src/server/documents/protocol.ts", "src/server/documents/index.ts", "src/server/documents/text.ts", "src/server/channel.ts"];
    for (const file of sources) {
      const code = readFileSync(path.join(root, file), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
      expect(code, file).not.toMatch(/\.git\b|\.hg\b|\.svn\b|\.bzr\b|\.ssh\b|\.aws\b|\.gnupg\b|\.npmrc|\.netrc|\.pypirc|\.htpasswd|id_rsa|id_ed25519/);
    }
  });
});

describe("each rule, in several letter cases, at several depths and as any component (AC-007)", () => {
  for (const [rule, names] of Object.entries(CASES)) {
    it(`rule ${rule}: ${names.join(", ")}`, () => {
      for (const name of names) {
        for (const spelled of variants(name)) {
          expect(isProtectedName(spelled), spelled).toBe(true);
          for (const segments of [[spelled], ["knowledge", spelled], ["a", "b", "c", spelled], [spelled, "inner.md"], ["knowledge", spelled, "x", "y.md"]]) {
            expect(isProtected(segments), segments.join("/")).toBe(true);
          }
        }
      }
    });
  }

  it("the directory rules protect everything beneath: `.ssh/config`, `.rdd/manifest.json`, `.git/HEAD`, `sub/.git` as a file, `.hg/store/data`", () => {
    for (const segments of [[".ssh", "config"], [".rdd", "manifest.json"], [".git", "HEAD"], ["sub", ".git"], [".hg", "store", "data"], ["x", ".aws", "credentials"], ["keys", "a.pem"]]) expect(isProtected(segments)).toBe(true);
  });

  it("names off the list are not protected: `.gitignore`, `.gitattributes`, `config.json`, `envelope.md`, `environment.md`, `.environment`, `key.md`, `.sshd`, a Knowledge document", () => {
    for (const name of [".gitignore", ".gitattributes", ".github", "config.json", "envelope.md", "environment.md", ".environment", "key.md", "monkey", ".sshd", "pem", "README.md", "id_rsa_notes_are_not_a_prefix_match"]) {
      // `id_rsa...` IS a prefix match by rule 2 ("a name beginning with id_rsa"): it is protected; the others are not.
      expect(isProtectedName(name), name).toBe(name.startsWith("id_rsa"));
    }
    expect(isProtected(["knowledge", "ongoing", "v2", "01-spec.md"])).toBe(false);
  });

  it("the classification is by name alone: it needs no filesystem and gives the same answer whether or not the path exists", () => {
    expect(isProtected(["does", "not", "exist", ".env"])).toBe(true);
    expect(isProtected(["does", "not", "exist", "notes.md"])).toBe(false);
  });

  it("a save temporary's name is protected for every content access, wherever it is (SG-2)", () => {
    expect(isProtected(["knowledge", ".rdd-save-0123456789abcdef.tmp"])).toBe(true);
    expect(isProtected([".rdd-save-0123456789abcdef.tmp"])).toBe(true);
    expect(isProtected(["knowledge", ".rdd-save-0123456789abcde.tmp"])).toBe(false);
  });
});
