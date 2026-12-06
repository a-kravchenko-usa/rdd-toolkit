import { mkdir, readFile, readdir, rm, symlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { parseManifest, resourceSetIdentity } from "@rdd-toolkit/methodology";
import { Rejection, ToolFailure } from "../src/errors.js";
import { verifyIntegrity } from "../src/integrity.js";
import { parseLedger } from "../src/ledger.js";
import { regenerate } from "../src/regenerate.js";
import type { RegenerateOptions } from "../src/regenerate.js";
import { cleanup, entryOf, makeDistribution, makeTemp, paths, snapshot, storedPathOf, writeResource } from "./helpers.js";
import type { Distribution, Spec } from "./helpers.js";

afterEach(cleanup);

const KINDS = new Map<string, string>([
  ["alpha.md", "template"],
  ["docs/beta.md", "governing"],
  [".hidden/skills/gamma/SKILL.md", "skill"],
  ["empty.md", "template"],
]);

const FILES: ReadonlyArray<[string, string]> = [
  ["alpha.md", "alpha\n"],
  ["docs/beta.md", "beta\r\nwith CRLF\r\n"],
  [".hidden/skills/gamma/SKILL.md", "gamma without a trailing newline"],
  ["empty.md", ""],
];

/** A distribution directory with resource files only: no manifest and no ledger (the pre-version state). */
async function bare(files: ReadonlyArray<[string, string]> = FILES): Promise<Distribution> {
  const d = paths(await makeTemp());
  await mkdir(d.resourceRoot, { recursive: true });
  for (const [name, content] of files) await writeResource(d, name, content);
  return d;
}

function options(d: Distribution, version: string | undefined, kinds: ReadonlyMap<string, string> = new Map()): RegenerateOptions {
  return { resourceRoot: d.resourceRoot, manifestPath: d.manifestPath, ledgerPath: d.ledgerPath, version, kinds };
}

async function text(file: string): Promise<string> {
  return readFile(file, "utf8");
}

async function rejectedWith(promise: Promise<unknown>, ...parts: string[]): Promise<string> {
  try {
    await promise;
  } catch (error) {
    expect(error).toBeInstanceOf(Rejection);
    for (const part of parts) expect((error as Error).message).toContain(part);
    return (error as Error).message;
  }
  throw new Error("expected the request to be rejected");
}

/** Regenerates the pre-version state as version 1.0.0 and returns the distribution. */
async function version1(files: ReadonlyArray<[string, string]> = FILES): Promise<Distribution> {
  const d = await bare(files);
  await regenerate(options(d, "1.0.0", KINDS));
  return d;
}

describe("the first regeneration", () => {
  it("creates the manifest and the ledger from the files and the explicit version", async () => {
    const d = await bare();
    const result = await regenerate(options(d, "1.0.0", KINDS));
    expect(result).toEqual({ version: "1.0.0", resources: 4, manifestWritten: true, ledgerEntryAdded: true });

    const manifest = parseManifest(await text(d.manifestPath));
    expect(manifest.methodologyVersion).toBe("1.0.0");
    expect(manifest.resources.map((r) => [r.path, r.kind])).toEqual([
      [".hidden/skills/gamma/SKILL.md", "skill"],
      ["alpha.md", "template"],
      ["docs/beta.md", "governing"],
      ["empty.md", "template"],
    ]);
    expect(manifest.resources).toEqual(FILES.map(([name, content]) => entryOf({ path: name, kind: KINDS.get(name) as Spec["kind"], content })).sort((a, b) => (a.path < b.path ? -1 : 1)));

    const ledger = parseLedger(await text(d.ledgerPath));
    expect(ledger.versions).toEqual([{ version: "1.0.0", identity: resourceSetIdentity(manifest.resources) }]);
    expect(await verifyIntegrity({ resourceRoot: d.resourceRoot, manifestPath: d.manifestPath, ledgerPath: d.ledgerPath })).toEqual([]);
  });

  it("never changes the resource files and leaves no temporary files", async () => {
    const d = await bare();
    const before = await snapshot(d.resourceRoot);
    await regenerate(options(d, "1.0.0", KINDS));
    expect(await snapshot(d.resourceRoot)).toEqual(before);
    expect((await readdir(path.dirname(d.manifestPath))).sort()).toEqual(["manifest.json", "resources", "version-ledger.json"]);
  });

  it("ignores .DS_Store files", async () => {
    const d = await bare();
    await writeFile(path.join(d.resourceRoot, ".DS_Store"), "x");
    expect((await regenerate(options(d, "1.0.0", KINDS))).resources).toBe(4);
  });
});

describe("regenerating with unchanged resources and the same version", () => {
  it("is byte-identical every time and does not rewrite the files", async () => {
    const d = await version1();
    const manifest = await text(d.manifestPath);
    const ledger = await text(d.ledgerPath);
    const before = await snapshot(path.dirname(d.manifestPath));
    for (let i = 0; i < 3; i++) {
      const result = await regenerate(options(d, "1.0.0"));
      expect(result).toEqual({ version: "1.0.0", resources: 4, manifestWritten: false, ledgerEntryAdded: false });
      expect(await text(d.manifestPath)).toBe(manifest);
      expect(await text(d.ledgerPath)).toBe(ledger);
    }
    expect(await snapshot(path.dirname(d.manifestPath))).toEqual(before);
  });

  it("keeps the kinds of the existing manifest without --kind", async () => {
    const d = await version1();
    const before = parseManifest(await text(d.manifestPath)).resources.map((r) => r.kind);
    await regenerate(options(d, "1.0.0"));
    expect(parseManifest(await text(d.manifestPath)).resources.map((r) => r.kind)).toEqual(before);
  });
});

describe("a new, unrecorded version", () => {
  it("updates the manifest, appends exactly one ledger entry and leaves resource files untouched", async () => {
    const d = await version1();
    const resources = await snapshot(d.resourceRoot);
    const before = parseLedger(await text(d.ledgerPath));
    await writeResource(d, "alpha.md", "alpha, revised\n");
    const revised = await snapshot(d.resourceRoot);
    const result = await regenerate(options(d, "1.1.0"));
    expect(result).toEqual({ version: "1.1.0", resources: 4, manifestWritten: true, ledgerEntryAdded: true });
    expect(await snapshot(d.resourceRoot)).toEqual(revised);
    expect(revised).not.toEqual(resources);

    const manifest = parseManifest(await text(d.manifestPath));
    expect(manifest.methodologyVersion).toBe("1.1.0");
    const ledger = parseLedger(await text(d.ledgerPath));
    expect(ledger.versions.length).toBe(before.versions.length + 1);
    expect(ledger.versions[0]).toEqual(before.versions[0]);
    expect(ledger.versions[1]).toEqual({ version: "1.1.0", identity: resourceSetIdentity(manifest.resources) });
    expect(ledger.versions[1]?.identity).not.toBe(before.versions[0]?.identity);
  });

  it("may denote the same resource set as an earlier version", async () => {
    const d = await version1();
    await regenerate(options(d, "1.0.1"));
    const ledger = parseLedger(await text(d.ledgerPath));
    expect(ledger.versions.map((e) => e.version)).toEqual(["1.0.0", "1.0.1"]);
    expect(ledger.versions[0]?.identity).toBe(ledger.versions[1]?.identity);
    expect(parseManifest(await text(d.manifestPath)).methodologyVersion).toBe("1.0.1");
  });

  it("accepts a lower unrecorded version: only identity is enforced, ordering is the Product Owner's decision", async () => {
    const d = await version1();
    await regenerate(options(d, "2.0.0"));
    await writeResource(d, "alpha.md", "different\n");
    await regenerate(options(d, "1.5.0"));
    expect(parseLedger(await text(d.ledgerPath)).versions.map((e) => e.version)).toEqual(["1.0.0", "1.5.0", "2.0.0"]);
    expect(parseManifest(await text(d.manifestPath)).methodologyVersion).toBe("1.5.0");
  });

  it("accepts a changed resource set only under a new version, adding a resource with its kind", async () => {
    const d = await version1();
    await writeResource(d, "new/added.md", "added\n");
    await regenerate(options(d, "1.2.0", new Map([["new/added.md", "skill"]])));
    const manifest = parseManifest(await text(d.manifestPath));
    expect(manifest.resources.find((r) => r.path === "new/added.md")?.kind).toBe("skill");
    expect(manifest.resources.length).toBe(5);
  });

  it("lets --kind change the kind of an existing resource under a new version", async () => {
    const d = await version1();
    await regenerate(options(d, "1.3.0", new Map([["alpha.md", "governing"]])));
    expect(parseManifest(await text(d.manifestPath)).resources.find((r) => r.path === "alpha.md")?.kind).toBe("governing");
  });
});

describe("the same version after a change is rejected, naming the version and the items, changing nothing", () => {
  async function expectRejectedUnchanged(
    d: Distribution,
    kinds: ReadonlyMap<string, string>,
    mutate: () => Promise<void>,
    ...parts: string[]
  ): Promise<void> {
    await mutate();
    const before = await snapshot(d.base);
    await rejectedWith(regenerate(options(d, "1.0.0", kinds)), "version 1.0.0", ...parts);
    expect(await snapshot(d.base)).toEqual(before);
  }

  it("after a resource was added", async () => {
    const d = await version1();
    await expectRejectedUnchanged(d, new Map([["added.md", "template"]]), () => writeResource(d, "added.md", "x"), "added: added.md");
  });

  it("after a resource was removed", async () => {
    const d = await version1();
    await expectRejectedUnchanged(d, new Map(), () => rm(storedPathOf(d, "alpha.md")), "removed: alpha.md");
  });

  it("after a resource was renamed", async () => {
    const d = await version1();
    await expectRejectedUnchanged(
      d,
      new Map([["alpha-renamed.md", "template"]]),
      async () => {
        await rm(storedPathOf(d, "alpha.md"));
        await writeResource(d, "alpha-renamed.md", "alpha\n");
      },
      "removed: alpha.md",
      "added: alpha-renamed.md",
    );
  });

  it("after a kind change", async () => {
    const d = await version1();
    await expectRejectedUnchanged(d, new Map([["alpha.md", "skill"]]), async () => undefined, "kind-changed: alpha.md");
  });

  it("after a one-byte change", async () => {
    const d = await version1();
    await expectRejectedUnchanged(d, new Map(), () => writeResource(d, "alpha.md", "alphb\n"), "content-changed: alpha.md");
  });

  it("after a change of line endings only", async () => {
    const d = await version1();
    await expectRejectedUnchanged(d, new Map(), () => writeResource(d, "docs/beta.md", "beta\nwith CRLF\n"), "content-changed: docs/beta.md");
  });

  it("reports every kind of change at once", async () => {
    const d = await version1();
    await rm(storedPathOf(d, "empty.md"));
    await writeResource(d, "added.md", "x");
    await writeResource(d, "alpha.md", "changed\n");
    const message = await rejectedWith(
      regenerate(options(d, "1.0.0", new Map([["added.md", "skill"], ["docs/beta.md", "skill"]]))),
      "added: added.md",
      "removed: empty.md",
      "content-changed: alpha.md",
      "kind-changed: docs/beta.md",
    );
    expect(message).toContain("supply a new version");
  });

  it("reusing an older recorded version for a different set is rejected", async () => {
    const d = await version1();
    await writeResource(d, "alpha.md", "second set\n");
    await regenerate(options(d, "2.0.0"));
    await writeResource(d, "alpha.md", "a third set\n");
    const before = await snapshot(d.base);
    await rejectedWith(regenerate(options(d, "1.0.0")), "version 1.0.0", "different resource set");
    expect(await snapshot(d.base)).toEqual(before);
  });

  it("reusing an older recorded version for the same set it denotes is allowed", async () => {
    const d = await version1();
    await writeResource(d, "alpha.md", "second set\n");
    await regenerate(options(d, "2.0.0"));
    await writeResource(d, "alpha.md", "alpha\n");
    await regenerate(options(d, "1.0.0"));
    expect(parseManifest(await text(d.manifestPath)).methodologyVersion).toBe("1.0.0");
    expect(parseLedger(await text(d.ledgerPath)).versions.map((e) => e.version)).toEqual(["1.0.0", "2.0.0"]);
  });

  it("a retry after a rejection behaves like the first attempt", async () => {
    const d = await version1();
    await writeResource(d, "alpha.md", "alphb\n");
    const first = await rejectedWith(regenerate(options(d, "1.0.0")));
    const second = await rejectedWith(regenerate(options(d, "1.0.0")));
    expect(second).toBe(first);
    await regenerate(options(d, "1.0.1"));
    expect(parseManifest(await text(d.manifestPath)).methodologyVersion).toBe("1.0.1");
  });
});

describe("a missing or malformed version is rejected, changing nothing", () => {
  it.each([undefined, "", "1", "1.0", "v1.0.0", "1.0.0-rc.1", "01.0.0", " 1.0.0", "1.0.0\n", "latest"])("%j", async (version) => {
    const d = await bare();
    const before = await snapshot(d.base);
    await rejectedWith(regenerate(options(d, version, KINDS)));
    expect(await snapshot(d.base)).toEqual(before);
  });

  it("is rejected before anything is read, even when the existing files are damaged", async () => {
    const d = await bare();
    await writeFile(d.manifestPath, "{");
    await rejectedWith(regenerate(options(d, undefined, KINDS)), "version is required");
  });
});

describe("an unusable existing state is rejected, changing nothing", () => {
  async function expectRejected(d: Distribution, version: string, kinds: ReadonlyMap<string, string>, ...parts: string[]): Promise<void> {
    const before = await snapshot(d.base);
    await rejectedWith(regenerate(options(d, version, kinds)), ...parts);
    expect(await snapshot(d.base)).toEqual(before);
  }

  it("an invalid manifest", async () => {
    const d = await version1();
    await writeFile(d.manifestPath, "{");
    await expectRejected(d, "1.0.0", new Map(), "existing manifest is invalid");
  });

  it("an empty manifest", async () => {
    const d = await version1();
    await writeFile(d.manifestPath, "");
    await expectRejected(d, "1.1.0", new Map(), "existing manifest is invalid");
  });

  it("an invalid ledger", async () => {
    const d = await version1();
    await writeFile(d.ledgerPath, "nope");
    await expectRejected(d, "1.0.0", new Map(), "existing version ledger is invalid");
  });

  it("a manifest without a ledger", async () => {
    const d = await version1();
    await rm(d.ledgerPath);
    await expectRejected(d, "1.0.0", new Map(), "the manifest exists but the version ledger does not");
  });

  it("a ledger without a manifest", async () => {
    const d = await version1();
    await rm(d.manifestPath);
    await expectRejected(d, "1.0.0", KINDS, "the version ledger exists but the manifest does not");
  });

  it("a manifest and a ledger that disagree: the version was edited by hand", async () => {
    const d = await version1();
    await writeFile(d.manifestPath, (await text(d.manifestPath)).replace('"1.0.0"', '"9.9.9"'));
    await expectRejected(d, "9.9.9", new Map(), "disagree about version 9.9.9");
  });

  it("a manifest and a ledger that disagree: the manifest was edited by hand", async () => {
    const d = await version1();
    await writeFile(d.manifestPath, (await text(d.manifestPath)).replace('"kind": "template"', '"kind": "skill"'));
    await expectRejected(d, "1.1.0", new Map(), "disagree about version 1.0.0");
  });

  it("an unreadable manifest is an operational failure, not a rejection", async () => {
    const d = await version1();
    await rm(d.manifestPath);
    await mkdir(d.manifestPath);
    await expect(regenerate(options(d, "1.0.0", KINDS))).rejects.toBeInstanceOf(ToolFailure);
  });
});

describe("the stored files and the kinds are checked", () => {
  it("a new path needs a --kind", async () => {
    const d = await bare();
    const before = await snapshot(d.base);
    await rejectedWith(regenerate(options(d, "1.0.0", new Map([["alpha.md", "template"]]))), "no kind is known", ".hidden/skills/gamma/SKILL.md");
    expect(await snapshot(d.base)).toEqual(before);
  });

  it("a --kind for a path without a stored file", async () => {
    const d = await bare();
    await rejectedWith(regenerate(options(d, "1.0.0", new Map([...KINDS, ["ghost.md", "skill"]]))), "no stored file", "ghost.md");
  });

  it("a --kind with an unknown kind or an invalid path", async () => {
    const d = await bare();
    await rejectedWith(regenerate(options(d, "1.0.0", new Map([...KINDS, ["alpha.md", "document"]]))), "unknown kind", "document");
    await rejectedWith(regenerate(options(d, "1.0.0", new Map([...KINDS, ["../alpha.md", "skill"]]))), "invalid logical path");
  });

  it("a symbolic link among the resources", async () => {
    const d = await bare();
    await symlink(path.join(d.base, "nowhere"), storedPathOf(d, "link.md"));
    await rejectedWith(regenerate(options(d, "1.0.0", KINDS)), "symbolic link", "link.md");
    expect(await readdir(path.dirname(d.manifestPath))).toEqual(["resources"]);
  });

  it("a stored name that maps to no logical path", async () => {
    const d = await bare();
    await writeFile(path.join(d.resourceRoot, "notes.txt"), "x");
    await rejectedWith(regenerate(options(d, "1.0.0", KINDS)), "no logical path", "notes.txt");
  });

  it("a missing resource directory", async () => {
    const d = paths(await makeTemp());
    await mkdir(path.dirname(d.manifestPath), { recursive: true });
    await rejectedWith(regenerate(options(d, "1.0.0")), "resource directory does not exist");
  });

  it("regenerates an empty resource directory as an empty distribution", async () => {
    const d = await bare([]);
    expect((await regenerate(options(d, "0.1.0"))).resources).toBe(0);
    expect(parseManifest(await text(d.manifestPath)).resources).toEqual([]);
  });
});

describe("it never selects a version", () => {
  it("has no default: the same files without a version change nothing", async () => {
    const d = await makeDistribution([...FILES].map(([name, content]) => ({ path: name, kind: KINDS.get(name) as Spec["kind"], content })));
    const before = await snapshot(d.base);
    await rejectedWith(regenerate(options(d, undefined)));
    expect(await snapshot(d.base)).toEqual(before);
  });
});
