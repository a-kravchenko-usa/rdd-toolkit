import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { binPath, cleanEnv, exec } from "./process-helpers.js";
import { cleanup, initializedProject, scratch } from "./studio-helpers.js";

// Story v2/005, slice 10 (FR-038, FR-044; AC-049): the Toolkit's commands give the same results on a project that holds Studio's settings file as on one without it. The file
// is Toolkit-owned: `rdd validate` reports nothing for it, and `rdd init`, `rdd adopt` and `rdd update` behave identically.

vi.setConfig({ testTimeout: 120_000 });
afterEach(cleanup);

const SETTINGS = '{\n  "studio": {\n    "theme": "dark"\n  }\n}\n';

async function run(root: string, args: string[]): Promise<{ code: number | null; stdout: string; stderr: string }> {
  const home = scratch("rdd-doc-cmd-home-");
  const result = await exec(binPath, ["--cwd", root, ...args], { env: cleanEnv({ HOME: home, USERPROFILE: home }) });
  return { code: result.code, stdout: result.stdout, stderr: result.stderr };
}

describe("the settings file changes no command's result (AC-049)", () => {
  it("`rdd validate` and `rdd update` (report) on an initialized project are identical with and without `.rdd/local.json`", async () => {
    const without = await initializedProject();
    const withFile = await initializedProject();
    writeFileSync(path.join(withFile, ".rdd", "local.json"), SETTINGS);
    for (const args of [["validate"], ["update"]]) {
      const a = await run(without, args);
      const b = await run(withFile, args);
      // the project root appears in no output; the results must match exactly
      const norm = (text: string, root: string): string => text.split(root).join("<root>");
      expect({ code: b.code, stdout: norm(b.stdout, withFile), stderr: norm(b.stderr, withFile) }, args.join(" ")).toEqual({ code: a.code, stdout: norm(a.stdout, without), stderr: norm(a.stderr, without) });
    }
    expect((await run(withFile, ["validate"])).stdout).not.toMatch(/local\.json/);
  });

  it("`rdd adopt` (report) and `rdd init` on a directory that already holds `.rdd/local.json` behave like on one without it", async () => {
    for (const args of [["adopt"], ["init"]]) {
      // Both directories hold a `.rdd` folder (the only fact the command reports about it); only one holds the settings file.
      const a = mkdtempSync(path.join(os.tmpdir(), "rdd-doc-plain-"));
      const b = mkdtempSync(path.join(os.tmpdir(), "rdd-doc-with-"));
      mkdirSync(path.join(a, ".rdd"));
      mkdirSync(path.join(b, ".rdd"));
      writeFileSync(path.join(b, ".rdd", "local.json"), SETTINGS);
      const plain = await run(a, args);
      const withFile = await run(b, args);
      const norm = (text: string, root: string): string => text.split(root).join("<root>");
      expect({ code: withFile.code, stdout: norm(withFile.stdout, b), stderr: norm(withFile.stderr, b) }, args.join(" ")).toEqual({ code: plain.code, stdout: norm(plain.stdout, a), stderr: norm(plain.stderr, a) });
    }
  });
});
