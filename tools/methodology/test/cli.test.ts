import { execFile } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { parseManifest } from "@rdd-toolkit/methodology";
import { cleanup, makeDistribution, makeTemp, paths, snapshot, storedPathOf, writeResource } from "./helpers.js";
import type { Spec } from "./helpers.js";
import type { Distribution } from "./helpers.js";

afterEach(cleanup);

const cli = path.resolve(import.meta.dirname, "../dist/cli.js");

interface Outcome {
  code: number;
  stdout: string;
  stderr: string;
}

function run(args: readonly string[], env: Record<string, string> = {}): Promise<Outcome> {
  return new Promise((resolve) => {
    execFile(process.execPath, [cli, ...args], { env: { PATH: process.env["PATH"] ?? "", ...env } }, (error, stdout, stderr) => {
      const code = error === null ? 0 : typeof error.code === "number" ? error.code : -1;
      resolve({ code, stdout, stderr });
    });
  });
}

function locations(d: Distribution): string[] {
  return ["--resources", d.resourceRoot, "--manifest", d.manifestPath, "--ledger", d.ledgerPath];
}

const KIND_ARGS = ["--kind", "alpha.md=template", "--kind", "docs/beta.md=governing", "--kind", "empty.md=template"];

async function bare(): Promise<Distribution> {
  const d = paths(await makeTemp());
  await mkdir(d.resourceRoot, { recursive: true });
  await writeResource(d, "alpha.md", "alpha\n");
  await writeResource(d, "docs/beta.md", "beta\r\n");
  await writeResource(d, "empty.md", "");
  return d;
}

function noLocationsIn(outcome: Outcome): void {
  for (const text of [outcome.stdout, outcome.stderr]) {
    expect(text).not.toContain(os.tmpdir());
    expect(text).not.toContain("/private/var");
    expect(text).not.toContain("rdd-methodology-tools-");
  }
}

describe("help and argument errors (exit 2)", () => {
  it("prints the usage on --help, identically every time, to stdout only", async () => {
    const first = await run(["--help"]);
    expect(first.code).toBe(0);
    expect(first.stderr).toBe("");
    expect(first.stdout).toContain("regenerate");
    expect(first.stdout).toContain("--version <MAJOR.MINOR.PATCH>");
    expect(first.stdout).toContain("there is no default");
    expect(await run(["-h"])).toEqual(first);
    expect(await run(["regenerate", "--help"])).toEqual(first);
  });

  it.each([
    ["no command", [], "a command is required"],
    ["an unknown command", ["frobnicate"], 'unknown command: "frobnicate"'],
    ["an unknown option", ["regenerate", "--bump"], "invalid arguments"],
    ["an option without its value", ["regenerate", "--version"], "invalid arguments"],
    ["a malformed --kind", ["regenerate", "--kind", "alpha.md"], "--kind expects <logical-path>=<kind>"],
    ["an empty --kind kind", ["regenerate", "--kind", "alpha.md="], "--kind expects"],
    ["an empty --kind path", ["regenerate", "--kind", "=skill"], "--kind expects"],
    ["an extra argument", ["regenerate", "extra"], 'unexpected argument: "extra"'],
  ])("%s", async (_name, args, message) => {
    const outcome = await run(args);
    expect(outcome.code).toBe(2);
    expect(outcome.stdout).toBe("");
    expect(outcome.stderr).toContain("methodology-tools: error:");
    expect(outcome.stderr).toContain(message);
  });
});

describe("regenerate", () => {
  it("creates the manifest and the ledger, with deterministic plain output", async () => {
    const d = await bare();
    const outcome = await run(["regenerate", "--version", "1.0.0", ...KIND_ARGS, ...locations(d)]);
    expect(outcome).toEqual({ code: 0, stdout: "methodology version: 1.0.0\nresources: 3\nmanifest: written\nledger: version added\n", stderr: "" });
    expect(parseManifest(await readFile(d.manifestPath, "utf8")).methodologyVersion).toBe("1.0.0");
    noLocationsIn(outcome);
  });

  it("is idempotent for the same version", async () => {
    const d = await bare();
    await run(["regenerate", "--version", "1.0.0", ...KIND_ARGS, ...locations(d)]);
    const before = await snapshot(d.base);
    const again = await run(["regenerate", "--version", "1.0.0", ...locations(d)]);
    expect(again).toEqual({ code: 0, stdout: "methodology version: 1.0.0\nresources: 3\nmanifest: unchanged\nledger: unchanged\n", stderr: "" });
    expect(await snapshot(d.base)).toEqual(before);
  });

  it("accepts the options in any position", async () => {
    const d = await bare();
    const outcome = await run([...locations(d), ...KIND_ARGS, "regenerate", "--version=2.0.0"]);
    expect(outcome.code).toBe(0);
    expect(outcome.stdout).toContain("methodology version: 2.0.0");
  });

  it("rejects the same version after a change, with exit 1 and nothing on stdout", async () => {
    const d = await bare();
    await run(["regenerate", "--version", "1.0.0", ...KIND_ARGS, ...locations(d)]);
    await writeResource(d, "alpha.md", "changed\n");
    const before = await snapshot(d.base);
    const outcome = await run(["regenerate", "--version", "1.0.0", ...locations(d)]);
    expect(outcome.code).toBe(1);
    expect(outcome.stdout).toBe("");
    expect(outcome.stderr).toContain("methodology-tools: rejected:");
    expect(outcome.stderr).toContain("version 1.0.0 already identifies a different resource set");
    expect(outcome.stderr).toContain("content-changed: alpha.md");
    expect(await snapshot(d.base)).toEqual(before);
    noLocationsIn(outcome);
  });

  it("has no default version: running without --version is a rejection that changes nothing", async () => {
    const d = await bare();
    const before = await snapshot(d.base);
    const outcome = await run(["regenerate", ...KIND_ARGS, ...locations(d)]);
    expect(outcome.code).toBe(1);
    expect(outcome.stderr).toContain("a methodology version is required");
    expect(await snapshot(d.base)).toEqual(before);
  });

  it.each(["1", "1.0", "v1.0.0", "1.0.0-rc.1", "01.0.0", ""])("rejects the malformed version %j", async (version) => {
    const d = await bare();
    const outcome = await run(["regenerate", "--version", version, ...KIND_ARGS, ...locations(d)]);
    expect(outcome.code).toBe(1);
    expect(outcome.stderr).toContain("methodology-tools: rejected:");
  });

  it("takes no version from the environment", async () => {
    const d = await bare();
    const before = await snapshot(d.base);
    const outcome = await run(["regenerate", ...KIND_ARGS, ...locations(d)], {
      npm_package_version: "7.7.7",
      METHODOLOGY_VERSION: "7.7.7",
      RDD_METHODOLOGY_VERSION: "7.7.7",
      VERSION: "7.7.7",
    });
    expect(outcome.code).toBe(1);
    expect(await snapshot(d.base)).toEqual(before);
  });

  it("gives the same output whatever the environment, locale and time zone", async () => {
    const results = new Set<string>();
    const environments: Array<Record<string, string>> = [{}, { TZ: "Pacific/Auckland", LANG: "de_DE.UTF-8" }, { TZ: "America/Chicago", LC_ALL: "C" }];
    for (const env of environments) {
      const d = await bare();
      const outcome = await run(["regenerate", "--version", "1.0.0", ...KIND_ARGS, ...locations(d)], env);
      results.add(JSON.stringify([outcome, await readFile(d.manifestPath, "utf8"), await readFile(d.ledgerPath, "utf8")]));
    }
    expect(results.size).toBe(1);
  });

  it("fails with exit 2 when a file cannot be read", async () => {
    const d = await bare();
    await mkdir(d.manifestPath);
    const outcome = await run(["regenerate", "--version", "1.0.0", ...KIND_ARGS, ...locations(d)]);
    expect(outcome.code).toBe(2);
    expect(outcome.stderr).toContain("methodology-tools: error:");
    expect(outcome.stderr).toContain("cannot be read");
    noLocationsIn(outcome);
  });

  it("rejects a distribution that already exists with another version of itself, but accepts a new one", async () => {
    const d = await makeDistribution([{ path: "a.md", kind: "template", content: "a" }], { version: "1.0.0" });
    await writeResource(d, "a.md", "b");
    expect((await run(["regenerate", "--version", "1.0.0", ...locations(d)])).code).toBe(1);
    expect((await run(["regenerate", "--version", "1.0.1", ...locations(d)])).code).toBe(0);
    expect(parseManifest(await readFile(d.manifestPath, "utf8")).methodologyVersion).toBe("1.0.1");
  });
});

const METHOD: readonly Spec[] = [
  { path: ".claude/skills/demo/SKILL.md", kind: "skill", content: "demo skill\n" },
  { path: "AGENTS.md", kind: "template", content: "# template\n" },
  { path: "DEVELOPMENT_METHODOLOGY.md", kind: "governing", content: "core\n" },
];

async function sourceOf(specs: readonly Spec[], extra: ReadonlyArray<readonly [string, string]> = []): Promise<string> {
  const directory = await makeTemp("rdd-cli-source-");
  for (const [name, content] of [...specs.map((s) => [s.path, String(s.content)] as const), ...extra]) {
    await mkdir(path.dirname(path.join(directory, name)), { recursive: true });
    await writeFile(path.join(directory, name), content);
  }
  return directory;
}

describe("verify --source", () => {
  it("exits 0 for an identical source, with the same fixed output every time", async () => {
    const d = await makeDistribution(METHOD);
    const source = await sourceOf(METHOD);
    const expected = { code: 0, stdout: "0 source files outside the methodology layout were not compared\nresult: no differences\n", stderr: "" };
    expect(await run(["verify", "--source", source, ...locations(d)])).toEqual(expected);
    expect(await run([...locations(d), "verify", "--source", source])).toEqual(expected);
  });

  it("exits 1 and prints each difference by category and path", async () => {
    const d = await makeDistribution(METHOD);
    const source = await sourceOf([METHOD[1] as Spec, { ...(METHOD[2] as Spec), content: "changed\n" }], [["NEW_METHODOLOGY.md", "x"]]);
    const before = [await snapshot(d.base), await snapshot(source)];
    const outcome = await run(["verify", "--source", source, ...locations(d)]);
    expect(outcome.code).toBe(1);
    expect(outcome.stderr).toBe("");
    expect(outcome.stdout).toBe(
      "missing NEW_METHODOLOGY.md\nextra .claude/skills/demo/SKILL.md\ndifferent DEVELOPMENT_METHODOLOGY.md\n0 source files outside the methodology layout were not compared\nresult: 3 differences\n",
    );
    expect([await snapshot(d.base), await snapshot(source)]).toEqual(before);
    noLocationsIn(outcome);
  });

  it("reports a manifest mismatch", async () => {
    const d = await makeDistribution(METHOD);
    await writeFile(storedPathOf(d, "AGENTS.md"), "# template!\n");
    const outcome = await run(["verify", "--source", await sourceOf(METHOD), ...locations(d)]);
    expect(outcome.code).toBe(1);
    expect(outcome.stdout).toContain("manifest: AGENTS.md: the size differs from the manifest");
    expect(outcome.stdout).toContain("different AGENTS.md");
  });

  it("compares content only before a version exists, and says so", async () => {
    const d = await makeDistribution(METHOD, { manifest: false, ledger: false });
    const outcome = await run(["verify", "--source", await sourceOf(METHOD), ...locations(d)]);
    expect(outcome).toEqual({
      code: 0,
      stdout: "manifest: absent (pre-version state); content compared only\n0 source files outside the methodology layout were not compared\nresult: no differences\n",
      stderr: "",
    });
  });

  it("refuses the distributed copy as the source (exit 2)", async () => {
    const d = await makeDistribution(METHOD);
    const outcome = await run(["verify", "--source", d.resourceRoot, ...locations(d)]);
    expect(outcome.code).toBe(2);
    expect(outcome.stderr).toContain("lies inside it");
    noLocationsIn(outcome);
  });

  it.each([
    ["no mode", ["verify"], "exactly one of --source"],
    ["both modes", ["verify", "--source", "x", "--development-copy"], "exactly one of --source"],
    ["--include-templates with --source", ["verify", "--source", "x", "--include-templates"], "only valid with --development-copy"],
    ["--repository with --source", ["verify", "--source", "x", "--repository", "y"], "only valid with --development-copy"],
    ["--version", ["verify", "--source", "x", "--version", "1.0.0"], "option --version is not valid for verify"],
    ["--kind", ["verify", "--source", "x", "--kind", "a=skill"], "option --kind is not valid for verify"],
    ["--source on regenerate", ["regenerate", "--source", "x"], "option --source is not valid for regenerate"],
  ])("rejects %s as an argument error (exit 2)", async (_name, args, message) => {
    const outcome = await run(args);
    expect(outcome.code).toBe(2);
    expect(outcome.stderr).toContain(message);
  });
});

describe("verify --development-copy (always isolated with --repository in tests)", () => {
  it("is informational: exit 0 with differences, templates not compared by default", async () => {
    const d = await makeDistribution(METHOD);
    const copy = await sourceOf([{ ...(METHOD[0] as Spec), content: "newer\n" }, { ...(METHOD[1] as Spec), content: "own\n" }, METHOD[2] as Spec]);
    const outcome = await run(["verify", "--development-copy", "--repository", copy, ...locations(d)]);
    expect(outcome).toEqual({
      code: 0,
      stdout:
        "different .claude/skills/demo/SKILL.md\nnot-compared AGENTS.md (template)\n0 source files outside the methodology layout were not compared\nresult: 1 difference (informational)\n",
      stderr: "",
    });
    const included = await run(["verify", "--development-copy", "--include-templates", "--repository", copy, ...locations(d)]);
    expect(included.code).toBe(0);
    expect(included.stdout).toContain("different AGENTS.md");
    expect(included.stdout).not.toContain("not-compared");
  });

  it("requires a manifest (exit 2)", async () => {
    const d = await makeDistribution(METHOD, { manifest: false, ledger: false });
    const outcome = await run(["verify", "--development-copy", "--repository", await sourceOf(METHOD), ...locations(d)]);
    expect(outcome.code).toBe(2);
    expect(outcome.stderr).toContain("requires a manifest");
  });

  it("modifies nothing", async () => {
    const d = await makeDistribution(METHOD);
    const copy = await sourceOf(METHOD, [["x_METHODOLOGY.md", "x"]]);
    const before = [await snapshot(d.base), await snapshot(copy)];
    await run(["verify", "--development-copy", "--include-templates", "--repository", copy, ...locations(d)]);
    expect([await snapshot(d.base), await snapshot(copy)]).toEqual(before);
  });
});
