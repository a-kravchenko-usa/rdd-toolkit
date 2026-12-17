import { renameSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  changedPaths,
  combineAffected,
  coversPath,
  discoverWorkspaces,
  readExtraReads,
  selectByExtraReads,
} from "../src/workspaces.js";
import { Fixture } from "./fixture.js";

// UT-T1 (Story v3/004, plan §6.5): affected selection by declared extra reads.

let fixture: Fixture | undefined;
afterEach(() => fixture?.cleanup());

function declare(f: Fixture, dir: string, rddTest: unknown): void {
  f.write(
    `${dir}/package.json`,
    JSON.stringify({ name: `@fixture/${path.basename(dir)}`, scripts: { test: "vitest run" }, rddTest }),
  );
}

/** A repository with a `base` branch and two workspaces, one of which declares extra reads. */
function setup(): Fixture {
  fixture = new Fixture();
  fixture.workspace("packages/plain", {});
  declare(fixture, "packages/docs", { extraReads: ["releases/", "apps/cli/src/main.ts"] });
  fixture.write("apps/cli/src/main.ts", "one\n");
  fixture.write("apps/cli/src/other.ts", "one\n");
  fixture.write("releases/ledger.jsonl", "");
  fixture.write("unrelated.txt", "one\n");
  fixture.commit();
  fixture.git("branch", "base");
  return fixture;
}

function selected(f: Fixture): string[] {
  const all = discoverWorkspaces(f.root);
  const declarations = new Map(all.map((w) => [w.dir, readExtraReads(f.root, w.dir)] as const).filter(([, r]) => r.length > 0));
  return [...selectByExtraReads(declarations, changedPaths(f.root, "base"))].sort();
}

describe("affected selection by declared extra reads (UT-T1)", () => {
  it("selects a workspace whose declared exact path changed in a commit after the base", () => {
    const f = setup();
    f.write("apps/cli/src/main.ts", "two\n");
    f.commit("change");
    expect(changedPaths(f.root, "base")).toEqual(["apps/cli/src/main.ts"]);
    expect(selected(f)).toEqual(["packages/docs"]);
  });

  it("selects it for an uncommitted tracked change and for an untracked file under a declared prefix", () => {
    const f = setup();
    f.write("apps/cli/src/main.ts", "uncommitted\n");
    expect(selected(f)).toEqual(["packages/docs"]);
    f.git("checkout", "--", "apps/cli/src/main.ts");
    f.write("releases/presentation-1/manifest.json", "{}");
    expect(changedPaths(f.root, "base")).toEqual(["releases/presentation-1/manifest.json"]);
    expect(selected(f)).toEqual(["packages/docs"]);
  });

  it("counts both sides of an uncommitted rename", () => {
    const f = setup();
    renameSync(path.join(f.root, "releases/ledger.jsonl"), path.join(f.root, "moved.jsonl"));
    f.git("add", "-A");
    expect(changedPaths(f.root, "base")).toEqual(["moved.jsonl", "releases/ledger.jsonl"]);
    expect(selected(f)).toEqual(["packages/docs"]);
  });

  it("selects nothing extra for a change no declaration covers", () => {
    const f = setup();
    f.write("apps/cli/src/other.ts", "two\n");
    f.write("unrelated.txt", "two\n");
    f.write("releasesX/file.txt", "x");
    expect(selected(f)).toEqual([]);
  });

  it("matches an exact path, a path under it, and a directory prefix, and nothing else", () => {
    expect(coversPath("apps/cli/src/main.ts", "apps/cli/src/main.ts")).toBe(true);
    expect(coversPath("apps/cli/src", "apps/cli/src/main.ts")).toBe(true);
    expect(coversPath("apps/cli/src/main.ts", "apps/cli/src/main.tsx")).toBe(false);
    expect(coversPath("releases/", "releases/a/b")).toBe(true);
    expect(coversPath("releases/", "releasesX/a")).toBe(false);
  });

  it("aborts with a message on a malformed declaration", () => {
    const f = setup();
    for (const bad of [true, { extraReads: "releases/" }, { extraReads: [""] }, { extraReads: ["/abs"] }, { extraReads: ["a/../b"] }, { extraReads: ["a\\b"] }, { extraReads: [3] }]) {
      declare(f, "packages/docs", bad);
      expect(() => readExtraReads(f.root, "packages/docs")).toThrow(/Malformed packages\/docs\/package\.json "rddTest\.extraReads"/);
    }
  });

  it("without declarations, the result equals Turborepo's alone", () => {
    const f = setup();
    const all = discoverWorkspaces(f.root);
    expect(readExtraReads(f.root, "packages/plain")).toEqual([]);
    expect(combineAffected(all, ["packages/plain"], []).map((w) => w.dir)).toEqual(["packages/plain"]);
    expect(combineAffected(all, [], ["packages/docs"]).map((w) => w.dir)).toEqual(["packages/docs"]);
    expect(combineAffected(all, ["packages/plain"], ["packages/docs", "packages/plain"]).map((w) => w.dir)).toEqual([
      "packages/docs",
      "packages/plain",
    ]);
  });
});
