import { mkdirSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { skillSource, snapshot, tempDir, write } from "./initialization-helpers.js";
import { PROJECT_MANIFEST_PATH, serializeProjectManifestForTest } from "./initialization-manifest.js";
import { initializeProject, isRddFailure, readProjectManifest } from "../src/index.js";
import type { RddFailure } from "../src/index.js";

const TOOLKIT = "0.0.0";

async function failure(promise: Promise<unknown>): Promise<RddFailure> {
  try {
    await promise;
  } catch (error) {
    expect(isRddFailure(error)).toBe(true);
    return error as RddFailure;
  }
  throw new Error("expected a failure");
}

describe("readProjectManifest (FR-018)", () => {
  it("reports `absent` for an empty directory, a `.rdd` that is a file, and a `.rdd` without a manifest", async () => {
    const empty = tempDir();
    expect(await readProjectManifest(empty)).toEqual({ status: "absent" });

    const file = tempDir();
    write(file, ".rdd", "not a directory");
    expect(await readProjectManifest(file)).toEqual({ status: "absent" });

    const bare = tempDir();
    mkdirSync(path.join(bare, ".rdd"));
    write(bare, ".rdd/other.txt", "x");
    expect(await readProjectManifest(bare)).toEqual({ status: "absent" });
  });

  it("returns the parsed manifest of a valid project, integrations included", async () => {
    const root = tempDir();
    await initializeProject({ root, toolkitVersion: TOOLKIT, integrationSources: [skillSource()] });
    const reading = await readProjectManifest(root);
    if (reading.status !== "valid") throw new Error("expected a valid manifest");
    expect(reading.manifest.formatVersion).toBe(1);
    expect(reading.manifest.integrations.map((i) => i.id)).toEqual(["test-agent"]);
    expect(reading.manifest.integrations[0]?.resources.length).toBeGreaterThan(0);
  });

  it("throws the invalid-manifest failure for every invalid form, naming the cause, and changes nothing", async () => {
    const valid = serializeProjectManifestForTest();
    const cases: Array<[string, (root: string) => void, RegExp]> = [
      ["not JSON", (r) => write(r, PROJECT_MANIFEST_PATH, "{ nope"), /is invalid: /],
      ["an unknown format version", (r) => write(r, PROJECT_MANIFEST_PATH, serializeProjectManifestForTest("1.0.0", { formatVersion: 2 })), /is invalid: /],
      ["an extra key", (r) => write(r, PROJECT_MANIFEST_PATH, serializeProjectManifestForTest("1.0.0", { extra: true })), /is invalid: /],
      ["not UTF-8", (r) => write(r, PROJECT_MANIFEST_PATH, new Uint8Array([0xff, 0xfe, 0x00])), /not valid UTF-8 text/],
      ["larger than 1 MiB", (r) => write(r, PROJECT_MANIFEST_PATH, `${valid}${" ".repeat(1024 * 1024)}`), /larger than 1 MiB/],
      ["a directory", (r) => mkdirSync(path.join(r, ".rdd", "manifest.json"), { recursive: true }), /not a regular file/],
    ];
    for (const [label, arrange, message] of cases) {
      const root = tempDir();
      arrange(root);
      const before = snapshot(root);
      const error = await failure(readProjectManifest(root));
      expect(error.category, label).toBe("operational");
      expect(error.message, label).toMatch(/^existing project manifest ".rdd\/manifest.json" is invalid: /);
      expect(error.message, label).toMatch(message);
      expect(error.message, label).toMatch(/; nothing was changed$/);
      expect(snapshot(root), label).toEqual(before);
    }
  });

  it("never follows a link: a symbolic link at the manifest is invalid and its target is untouched and unread", async () => {
    const root = tempDir();
    const outside = tempDir("rdd-core-init-outside-");
    writeFileSync(path.join(outside, "real.json"), serializeProjectManifestForTest());
    mkdirSync(path.join(root, ".rdd"));
    symlinkSync(path.join(outside, "real.json"), path.join(root, ".rdd", "manifest.json"));
    const before = snapshot(outside);
    const error = await failure(readProjectManifest(root));
    expect(error.message).toMatch(/not a regular file/);
    expect(snapshot(outside)).toEqual(before);

    // A link at `.rdd` itself is not a directory, so there is no manifest to examine.
    const linked = tempDir();
    mkdirSync(path.join(outside, "dir"));
    writeFileSync(path.join(outside, "dir", "manifest.json"), serializeProjectManifestForTest());
    symlinkSync(path.join(outside, "dir"), path.join(linked, ".rdd"));
    expect(await readProjectManifest(linked)).toEqual({ status: "absent" });
  });

  it("is read-only: a valid project and an absent one are byte- and time-identical afterwards", async () => {
    const root = tempDir();
    await initializeProject({ root, toolkitVersion: TOOLKIT });
    const before = snapshot(root);
    await readProjectManifest(root);
    expect(snapshot(root)).toEqual(before);
    const empty = tempDir();
    const emptyBefore = snapshot(empty);
    await readProjectManifest(empty);
    expect(snapshot(empty)).toEqual(emptyBefore);
  });

  it("refuses a root that is not an absolute path as a programming error, and reports an unexaminable root as operational", async () => {
    await expect(readProjectManifest("relative/path")).rejects.toThrow("the project root must be an absolute path");
    const error = await failure(readProjectManifest(path.join(tempDir(), "does-not-exist")));
    expect(error.message).toMatch(/^the project root cannot be examined \(/);
  });
});
