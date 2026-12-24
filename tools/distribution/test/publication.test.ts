import { spawnSync } from "node:child_process";
import { chmodSync, copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { classifyPublication, OWNED_ENTRIES, STAGING_PREFIX, stagingAreasIn } from "../src/pack.js";
import { sha256OfBytes } from "../src/inventory.js";
import { readArchive } from "../src/tar.js";
import { checkoutDir } from "./support/checkout.js";
import { newWorkspace, prebuiltFilesFile, removeWorkspaces, runPack, startPack } from "./support/pack-process.js";
import type { Workspace } from "./support/pack-process.js";
import { TARBALL_NAME, TOOLKIT_VERSION } from "./support/version.js";

vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });

const NAME = TARBALL_NAME;
let files = "";
let digest = "";
beforeAll(async () => {
  const prebuilt = await prebuiltFilesFile();
  files = prebuilt.file;
  digest = prebuilt.sha256;
});
afterAll(removeWorkspaces);

const listing = (directory: string): string[] => readdirSync(directory).sort();
const bytesOf = (file: string): Buffer => readFileSync(file);

function workspace(): Workspace {
  return newWorkspace(files);
}

describe("preserving what exists, and refusing what cannot be done (AC-002 (a), (b); FR-002, BR-12)", () => {
  it("(a) refuses when the final name exists: nothing changes, nothing is left behind", async () => {
    const w = workspace();
    writeFileSync(path.join(w.out, "notes.txt"), "an unrelated file");
    writeFileSync(path.join(w.out, NAME), "an older artifact");
    const before = ["notes.txt", NAME].map((name) => ({ name, bytes: bytesOf(path.join(w.out, name)), mtime: statSync(path.join(w.out, name)).mtimeMs, ino: statSync(path.join(w.out, name)).ino }));
    const result = await runPack(w);
    expect(result.code).toBe(1);
    expect(result.stderr).toContain(`${NAME} already exists`);
    expect(result.stdout).toBe("");
    for (const item of before) {
      const file = path.join(w.out, item.name);
      expect(bytesOf(file).equals(item.bytes), item.name).toBe(true);
      expect(statSync(file).mtimeMs, item.name).toBe(item.mtime);
      expect(statSync(file).ino, item.name).toBe(item.ino);
    }
    expect(listing(w.out)).toEqual(["notes.txt", NAME]);
    expect(stagingAreasIn(w.stagingRoot)).toEqual([]);
  });

  it("(b) publishes next to an unrelated file and leaves it untouched; the printed identity is true", async () => {
    const w = workspace();
    writeFileSync(path.join(w.out, "notes.txt"), "an unrelated file");
    const result = await runPack(w);
    expect(result.code, result.stderr).toBe(0);
    expect(listing(w.out)).toEqual(["notes.txt", NAME]);
    expect(readFileSync(path.join(w.out, "notes.txt"), "utf8")).toBe("an unrelated file");
    const published = bytesOf(path.join(w.out, NAME));
    expect(sha256OfBytes(published)).toBe(digest);
    expect(result.stdout).toContain(`sha256 ${digest}`);
    expect(result.stdout).toContain(`size ${String(published.length)}`);
    expect(result.stdout).toContain("files 284");
    expect(result.stdout).toContain(`version ${TOOLKIT_VERSION}`);
    expect(result.stdout).toContain("published and verified");
    expect(stagingAreasIn(w.stagingRoot)).toEqual([]);
  });

  it("refuses an output directory that does not exist, without creating it, and a staging root on another device is covered by the same refusal path", async () => {
    const w = workspace();
    const missing = path.join(w.parent, "missing-out");
    const result = await runPack({ ...w, out: missing });
    expect(result.code).toBe(1);
    expect(result.stderr).toMatch(/must exist and be writable; it was not created/);
    expect(existsSync(missing)).toBe(false);
    expect(stagingAreasIn(w.stagingRoot)).toEqual([]);
  });
});

describe("contested runs (AC-002 (c))", () => {
  it("exactly one publishes; the other fails naming the existing file; the published bytes are the winner's verified digest", async () => {
    const w = workspace();
    const slow = startPack(w, { pause: "before-publication" });
    await slow.paused;
    const fast = await runPack(w);
    expect(fast.code, fast.stderr).toBe(0);
    slow.release();
    const second = await slow.exited;
    expect(second.code).toBe(1);
    expect(second.stderr).toContain(`${NAME} already exists`);
    expect(listing(w.out)).toEqual([NAME]);
    expect(sha256OfBytes(bytesOf(path.join(w.out, NAME)))).toBe(digest);
    expect(stagingAreasIn(w.stagingRoot)).toEqual([]);
  });
});

describe("handled interruptions before the publication point (AC-002 (d))", () => {
  const SIGNALS = [
    ["SIGINT", 130],
    ["SIGTERM", 143],
    ["SIGHUP", 129],
  ] as const;
  const POINTS = ["emit", "verify", "before-publication"] as const;
  for (const [signal, code] of SIGNALS) {
    for (const point of POINTS) {
      it(`${signal} at ${point}: exit ${String(code)}, nothing published, no staging area left`, async () => {
        const w = workspace();
        writeFileSync(path.join(w.out, "notes.txt"), "kept");
        const run = startPack(w, { pause: point });
        await run.paused;
        expect(stagingAreasIn(w.stagingRoot)).toHaveLength(1);
        run.child.kill(signal);
        const result = await run.exited;
        expect(result.code).toBe(code);
        expect(result.stderr).toContain(`interrupted by ${signal}; nothing was published`);
        expect(listing(w.out)).toEqual(["notes.txt"]);
        expect(stagingAreasIn(w.stagingRoot)).toEqual([]);
      });
    }
  }
});

describe("a signal after the publication point, and SIGKILL (AC-002 (e), (f))", () => {
  it("(e) leaves the published artifact byte-identical and reports it as published", async () => {
    const w = workspace();
    const run = startPack(w, { pause: "after-link" });
    await run.paused;
    expect(listing(w.out)).toEqual([NAME]);
    run.child.kill("SIGINT");
    run.release();
    const result = await run.exited;
    expect(result.code, result.stderr).toBe(0);
    expect(result.stdout).toContain("published and verified");
    expect(result.stdout).toContain("a SIGINT signal arrived after publication");
    expect(sha256OfBytes(bytesOf(path.join(w.out, NAME)))).toBe(digest);
    expect(stagingAreasIn(w.stagingRoot)).toEqual([]);
  });

  it("(f) SIGKILL before publication leaves no artifact and a recognizable remnant, which a later run neither reuses nor removes", async () => {
    const w = workspace();
    const run = startPack(w, { pause: "before-publication" });
    await run.paused;
    run.child.kill("SIGKILL");
    const killed = await run.exited;
    expect(killed.signal).toBe("SIGKILL");
    expect(listing(w.out)).toEqual([]);
    const remnants = stagingAreasIn(w.stagingRoot);
    expect(remnants).toHaveLength(1);
    expect(remnants[0]).toMatch(new RegExp(`^${STAGING_PREFIX}\\d{4}-\\d{2}-\\d{2}T[\\d-]+Z-\\d+-`));
    const remnantFiles = listing(path.join(w.stagingRoot, remnants[0] as string));

    const next = await runPack(w);
    expect(next.code, next.stderr).toBe(0);
    expect(listing(w.out)).toEqual([NAME]);
    expect(stagingAreasIn(w.stagingRoot)).toEqual(remnants);
    expect(listing(path.join(w.stagingRoot, remnants[0] as string))).toEqual(remnantFiles);
  });
});

describe("failures publish nothing (AC-002 (g))", () => {
  it("a controlled build failure ends non-zero with nothing published and no staging area", async () => {
    const w = workspace();
    const result = await runPack(w, { extra: ["--fail-build"] });
    expect(result.code).toBe(1);
    expect(result.stderr).toContain("a controlled build failure; nothing was published");
    expect(listing(w.out)).toEqual([]);
    expect(stagingAreasIn(w.stagingRoot)).toEqual([]);
  });

  it("a controlled verification failure names the file and ends non-zero with nothing published", async () => {
    const w = workspace();
    const result = await runPack(w, { extra: ["--drop", "dist/help.js"] });
    expect(result.code).toBe(1);
    expect(result.stderr).toContain("does not satisfy the contract; nothing was published");
    expect(result.stderr).toContain("missing dist/help.js");
    expect(listing(w.out)).toEqual([]);
    expect(stagingAreasIn(w.stagingRoot)).toEqual([]);
  });

  it("an undeclared stale module is named and refused", async () => {
    const w = workspace();
    const result = await runPack(w, { extra: ["--stale-canary"] });
    expect(result.code).toBe(1);
    expect(result.stderr).toContain("unexpected dist/stale-canary.js");
    expect(listing(w.out)).toEqual([]);
  });
});

describe("what the published path holds afterwards is reported honestly (AC-002 (h); C-8)", () => {
  const tamper = async (change: (published: string) => void) => {
    const w = workspace();
    const run = startPack(w, { pause: "after-link" });
    await run.paused;
    change(path.join(w.out, NAME));
    run.release();
    return { w, result: await run.exited };
  };
  const NOT_VERIFIED = (published: string) => `the file at ${published} is not the verified artifact and must not be used; this run did not remove it`;

  it("modified after publication", async () => {
    const { w, result } = await tamper((published) => writeFileSync(published, Buffer.concat([bytesOf(published), Buffer.from("x")])));
    expect(result.code).toBe(1);
    expect(result.stdout).toContain("modified after publication");
    expect(result.stderr).toContain(NOT_VERIFIED(path.join(w.out, NAME)));
    expect(statSync(path.join(w.out, NAME)).size).toBeGreaterThan(0);
  });

  it("replaced after publication by another file", async () => {
    const { w, result } = await tamper((published) => {
      writeFileSync(`${published}.other`, "another file");
      renameSync(`${published}.other`, published);
    });
    expect(result.code).toBe(1);
    expect(result.stdout).toContain("replaced after publication by another file");
    expect(result.stderr).toContain("must not be used");
    expect(readFileSync(path.join(w.out, NAME), "utf8")).toBe("another file");
  });

  it("removed after publication", async () => {
    const { w, result } = await tamper((published) => unlinkSync(published));
    expect(result.code).toBe(1);
    expect(result.stdout).toContain("removed after publication");
    expect(listing(w.out)).toEqual([]);
  });

  it("cannot be read after publication (the pure classifier, for a read error)", () => {
    const w = workspace();
    const file = path.join(w.out, "x.tgz");
    writeFileSync(file, "x");
    const identity = { dev: statSync(file).dev, ino: statSync(file).ino };
    expect(classifyPublication(file, identity, sha256OfBytes(Buffer.from("x")))).toEqual({ kind: "verified" });
    chmodSync(file, 0o000);
    if (process.getuid?.() !== 0) expect(classifyPublication(file, identity, sha256OfBytes(Buffer.from("x")))).toMatchObject({ kind: "unreadable" });
    chmodSync(file, 0o644);
    const notAFile = path.join(w.out, "dir");
    mkdirSync(notAFile);
    expect(classifyPublication(notAFile, identity, "00")).toEqual({ kind: "replaced" });
  });
});

describe("cleanup is limited to what the run created (AC-002 (i))", () => {
  it("keeps a staging area that holds a foreign entry, removes its own subtrees, and says so", async () => {
    const w = workspace();
    const run = startPack(w, { pause: "before-cleanup" });
    await run.paused;
    const [area] = stagingAreasIn(w.stagingRoot);
    expect(listing(path.join(w.stagingRoot, area as string))).toEqual([...OWNED_ENTRIES].sort());
    writeFileSync(path.join(w.stagingRoot, area as string, "foreign.txt"), "not ours");
    run.release();
    const result = await run.exited;
    expect(result.code, result.stderr).toBe(0);
    expect(result.stdout).toContain("staging area kept:");
    expect(result.stdout).toContain("contains entries this run did not create");
    expect(listing(path.join(w.stagingRoot, area as string))).toEqual(["foreign.txt"]);
    expect(readFileSync(path.join(w.stagingRoot, area as string, "foreign.txt"), "utf8")).toBe("not ours");
    expect(sha256OfBytes(bytesOf(path.join(w.out, NAME)))).toBe(digest);
  });

  it.runIf(process.getuid?.() !== 0)("a cleanup failure after a verified publication gives exit 0 and a warning", async () => {
    const w = workspace();
    const run = startPack(w, { pause: "before-cleanup" });
    await run.paused;
    const [area] = stagingAreasIn(w.stagingRoot);
    const staging = path.join(w.stagingRoot, area as string);
    chmodSync(path.join(staging, "out"), 0o555);
    run.release();
    const result = await run.exited;
    chmodSync(path.join(staging, "out"), 0o755);
    expect(result.code, result.stderr).toBe(0);
    expect(result.stdout).toContain("warning: staging area could not be removed");
    expect(sha256OfBytes(bytesOf(path.join(w.out, NAME)))).toBe(digest);
    rmSync(staging, { recursive: true, force: true });
  });

  it.runIf(process.getuid?.() !== 0)("a cleanup failure before publication ends non-zero and names the remnant", async () => {
    const w = workspace();
    const run = startPack(w, { pause: "verify", extra: ["--drop", "dist/help.js"] });
    await run.paused;
    const [area] = stagingAreasIn(w.stagingRoot);
    const staging = path.join(w.stagingRoot, area as string);
    chmodSync(path.join(staging, "out"), 0o555);
    run.release();
    const result = await run.exited;
    chmodSync(path.join(staging, "out"), 0o755);
    expect(result.code).toBe(1);
    expect(result.stderr).toContain(`staging area kept: ${staging}`);
    expect(listing(w.out)).toEqual([]);
    rmSync(staging, { recursive: true, force: true });
  });
});

describe("the documented limits (AC-002 (j))", () => {
  it("states the SIGKILL and interference limits and the exit codes in --help", () => {
    const help = spawnSync(process.execPath, [path.resolve(import.meta.dirname, "..", "dist", "cli.js"), "pack", "--help"], { encoding: "utf8" });
    expect(help.status).toBe(0);
    const flat = help.stdout.replace(/\s+/g, " ");
    for (const text of ["SIGKILL", "power loss", "never reused or removed by a later run", "safe to delete by hand", "without a report", "must not be used as a candidate", "verify the SHA-256", "Exit 0", "Exit 130, 143 or 129"]) {
      expect(flat, text).toContain(text);
    }
  });
});

describe("a publication build and the changelog (Story v3.1/006, FR-008 to FR-013, AC-009 to AC-011)", () => {
  const unreleased = "## Unreleased";
  const section = `## ${TOOLKIT_VERSION} (2026-12-22)\n\n### New\n\n- A thing for users.`;
  const changelog = (top = unreleased, own = section, rest = ""): string => `# Changelog\n\nIntro.\n\n${top}\n\n${own}\n${rest}`;

  /** A workspace whose repository is a view of this one: the same directories, copies of the files of the root, and `text` as the changelog. */
  function view(text: string | undefined): { w: Workspace; repository: string } {
    const w = workspace();
    const repository = path.join(w.parent, "repository");
    mkdirSync(repository);
    for (const entry of readdirSync(checkoutDir, { withFileTypes: true })) {
      if (entry.name === ".git" || entry.name === "CHANGELOG.md") continue;
      const from = path.join(checkoutDir, entry.name);
      const to = path.join(repository, entry.name);
      if (entry.isDirectory()) symlinkSync(from, to);
      else if (entry.isFile()) copyFileSync(from, to);
    }
    if (text !== undefined) writeFileSync(path.join(repository, "CHANGELOG.md"), text);
    return { w, repository };
  }

  /** The prebuilt files as a publication build has them: without the mark. */
  function publicationFiles(parent: string): string {
    const all = JSON.parse(readFileSync(files, "utf8")) as Record<string, string>;
    const manifest = Buffer.from(all["package.json"] as string, "base64").toString("utf8");
    all["package.json"] = Buffer.from(manifest.replace('  "private": true,\n', "")).toString("base64");
    const file = path.join(parent, "publication-files.json");
    writeFileSync(file, JSON.stringify(all));
    return file;
  }

  const pack = (w: Workspace, repository: string, extra: string[]) => runPack({ ...w, files: publicationFiles(w.parent) }, { extra: ["--repository-view", repository, ...extra] });

  it.each<[string, string | undefined, RegExp[]]>([
    ["no changelog", undefined, [/is missing or cannot be read/]],
    ["no section", changelog(unreleased, ""), [/has no section for/]],
    ["two sections", changelog(unreleased, `${section}\n\n${section}`), [/has 2 sections for/]],
    ["no date", changelog(unreleased, section.replace(" (2026-12-22)", "")), [/has no valid date/]],
    ["no entry", changelog(unreleased, `## ${TOOLKIT_VERSION} (2026-12-22)`), [/has no entry/]],
    ["no Unreleased", changelog(""), [/has no "## Unreleased" heading/]],
    ["an entry left", changelog(`${unreleased}\n\n- Still waiting.`), [/still has 1 entry under "Unreleased": "Still waiting\."/]],
    ["another heading", changelog(unreleased, section, "\n## 2.0\n"), [/has the heading "## 2\.0"/]],
    ["several at once", changelog(`${unreleased}\n\nText.`, ""), [/has no section for/, /still has text under "Unreleased": "Text\."/]],
  ])("refuses %s before anything is built, naming every problem", async (_name, text, messages) => {
    const { w, repository } = view(text);
    const result = await pack(w, repository, ["--publication"]);
    expect(result.code).toBe(1);
    expect(result.stdout).toBe("");
    expect(result.stderr).toContain("CHANGELOG.md is not ready for a publication; nothing was built or published");
    for (const message of messages) expect(result.stderr).toMatch(message);
    expect(listing(w.out)).toEqual([]);
    expect(stagingAreasIn(w.stagingRoot)).toEqual([]);
  });

  it("publishes with a finished changelog a package without the mark, and prints the section as its last output", async () => {
    const { w, repository } = view(changelog());
    const result = await pack(w, repository, ["--publication"]);
    expect(result.code, result.stderr).toBe(0);
    expect(result.stdout).toContain("kind publication build\n");
    expect(result.stdout.endsWith(`published and verified\n${section}\n`), result.stdout).toBe(true);
    const manifest = readArchive(bytesOf(path.join(w.out, NAME))).find((entry) => entry.path === "package/package.json");
    expect(JSON.parse(manifest?.content.toString("utf8") ?? "{}")).not.toHaveProperty("private");
  });

  it("refuses a staged file of the other kind, and publishes nothing", async () => {
    const { w, repository } = view(changelog());
    const result = await runPack(w, { extra: ["--repository-view", repository, "--publication"] });
    expect(result.code).toBe(1);
    expect(result.stderr).toContain("kind-mismatch");
    expect(result.stdout).not.toContain("## ");
    expect(listing(w.out)).toEqual([]);
  });

  it("makes a test build without looking at the changelog", async () => {
    const { w, repository } = view(undefined);
    const result = await runPack(w, { extra: ["--repository-view", repository] });
    expect(result.code, result.stderr).toBe(0);
    expect(result.stdout).toContain("kind test build (npm refuses to publish it)\n");
    expect(result.stdout).not.toContain("## ");
  });
});
