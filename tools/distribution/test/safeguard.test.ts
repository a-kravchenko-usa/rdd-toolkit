import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it, vi } from "vitest";
import { evaluateIsolation } from "../src/isolation.js";
import type { ControlStep, IsolationOutcome } from "../src/isolation.js";
import { inspectPublication, locateNpm, REAL_PROBE_SCRIPT, runProbe, staticPrivateCheck } from "../src/safeguard.js";
import { buildArchive } from "./support/archive-writer.js";
import { shared } from "./support/shared.js";

vi.setConfig({ testTimeout: 120_000 });

const temporary: string[] = [];
const tempDir = (): string => {
  const directory = mkdtempSync(path.join(os.tmpdir(), "dist-safeguard-"));
  temporary.push(directory);
  return directory;
};
afterAll(() => {
  for (const directory of temporary) rmSync(directory, { recursive: true, force: true });
});

describe("check (a): the packed package.json declares private (AC-006 (a))", () => {
  it("passes a package that declares private, and not the shared candidate, which can be published since 3.0.0", () => {
    expect(staticPrivateCheck(buildArchive([{ path: "package/package.json", content: JSON.stringify({ private: true }) }]))).toMatchObject({ ok: true });
    expect(staticPrivateCheck(readFileSync(shared().tarball))).toMatchObject({ ok: false });
  });

  it.each([
    ["private false", JSON.stringify({ private: false })],
    ["private as a string", JSON.stringify({ private: "true" })],
    ["no private field", JSON.stringify({ name: "x" })],
    ["invalid JSON", "{ nope"],
  ])("fails on %s", (_name, content) => {
    expect(staticPrivateCheck(buildArchive([{ path: "package/package.json", content }])).ok).toBe(false);
  });

  it("fails when the tarball has no package.json", () => {
    expect(staticPrivateCheck(buildArchive([{ path: "package/LICENSE", content: "x" }])).ok).toBe(false);
  });
});

describe("check (c): the installed npm's publication routine is inspected, never executed (AC-006 (c))", () => {
  const npm = locateNpm();

  it("passes the toolchain npm and names its versions", () => {
    expect(npm.version).toMatch(/^\d+\.\d+\.\d+$/);
    expect(npm.libnpmpublishVersion).toMatch(/^\d+\.\d+\.\d+$/);
    expect(inspectPublication(readFileSync(npm.publishFile, "utf8"))).toMatchObject({ ok: true });
  });

  const refusal = "throw Object.assign(new Error('private'), { code: 'EPRIVATE' })";
  const good = `const publish = async (manifest, data, opts) => {\n  if (manifest.private) {\n    ${refusal}\n  }\n  await fetch('x')\n}\nmodule.exports = publish\n`;

  it("accepts the same structure written as a function declaration", () => {
    expect(inspectPublication(good).ok).toBe(true);
    expect(inspectPublication("function publish(manifest) {\n  if (manifest.private) { " + refusal + " }\n}\nmodule.exports = publish\n").ok).toBe(true);
  });

  it.each([
    ["the refusal is not the first statement", `const publish = async (manifest) => {\n  await somethingFirst()\n  if (manifest.private) { ${refusal} }\n}\nmodule.exports = publish\n`],
    ["the condition tests another property", `const publish = async (manifest) => {\n  if (manifest.name) { ${refusal} }\n}\nmodule.exports = publish\n`],
    ["the branch does not throw EPRIVATE", `const publish = async (manifest) => {\n  if (manifest.private) { return }\n}\nmodule.exports = publish\n`],
    ["the branch throws another code", `const publish = async (manifest) => {\n  if (manifest.private) { throw new Error('other') }\n}\nmodule.exports = publish\n`],
    ["nothing is exported", `const publish = async (manifest) => {\n  if (manifest.private) { ${refusal} }\n}\n`],
    ["the exported name is not defined", `module.exports = publish\n`],
    ["the function has no block body", `const publish = (manifest) => manifest.private\nmodule.exports = publish\n`],
  ])("fails when %s", (_name, source) => {
    expect(inspectPublication(source).ok).toBe(false);
  });
});

describe("the positive control's logic, on synthetic outcomes (S-1)", () => {
  const step = (name: string, passed: boolean): ControlStep => ({ name, passed, detail: name });

  it("is effective only when every step of the control holds", () => {
    expect(evaluateIsolation("sandbox-exec", [step("listener", true), step("outside-connects", true), step("inside-denied", true), step("lookup-fails", true)]).effective).toBe(true);
  });

  it.each([
    ["the control of the control fails (nothing connects from outside)", [step("listener", true), step("outside-connects", false), step("inside-denied", true), step("lookup-fails", true)], "outside-connects"],
    ["a connection succeeds inside the block", [step("listener", true), step("outside-connects", true), step("inside-denied", false), step("lookup-fails", true)], "inside-denied"],
    ["a name lookup resolves inside the block", [step("listener", true), step("outside-connects", true), step("inside-denied", true), step("lookup-fails", false)], "lookup-fails"],
  ])("is not effective when %s", (_name, steps, failed) => {
    const outcome = evaluateIsolation("sandbox-exec", steps);
    expect(outcome.effective).toBe(false);
    expect(outcome.reason).toContain(failed);
  });

  it("is not effective when the mechanism is unavailable (no step ran)", () => {
    expect(evaluateIsolation("sandbox-exec", [])).toMatchObject({ effective: false, reason: "no positive control ran" });
  });
});

describe("the probe fails closed: every outcome other than EPRIVATE with nothing attempted fails (AC-006 (b), R-1, R-2)", () => {
  const npmDirectory = tempDir();
  const isolation: IsolationOutcome = { mechanism: "test-stand-in", effective: true, steps: [] };
  const tarballPath = path.join(npmDirectory, "x.tgz");
  writeFileSync(tarballPath, "x");

  /** A test-only stand-in for the probe script: no npm code runs. Its attempts are aimed at the documentation address 192.0.2.1. */
  function standIn(body: string): string {
    const directory = tempDir();
    const file = path.join(directory, "stand-in.mjs");
    writeFileSync(file, `import { createRequire } from "node:module";\nconst require = createRequire(import.meta.url);\nconst report = (o) => process.stdout.write(JSON.stringify(o) + "\\n");\nasync function main() {\n${body}\n}\ntry { await main(); report({ threw: false, code: null, message: null, loaded: true }); } catch (error) { report({ threw: true, code: error.code ?? null, message: String(error.message).split("\\n")[0], loaded: true }); }\n`);
    return file;
  }
  const run = (script: string) => runProbe({ manifest: { name: "x", version: "1.0.0", private: true }, tarballPath, npmDirectory, isolation, script });

  it("passes only for a routine that refuses with EPRIVATE and attempts nothing", () => {
    const result = run(standIn('throw Object.assign(new Error("private"), { code: "EPRIVATE" });'));
    expect(result).toMatchObject({ passed: true, attempts: [] });
  });

  it.each([
    ["a TCP connection", 'require("node:net").connect({ host: "192.0.2.1", port: 80 });', "net.connect"],
    ["a DNS lookup", 'require("node:dns").lookup("example.invalid", () => {});', "dns.lookup"],
    ["a fetch", 'await fetch("http://192.0.2.1/");', "fetch"],
    ["a child process", 'require("node:child_process").spawnSync("echo", ["x"]);', "child_process.spawnSync"],
    ["an HTTP request", 'require("node:http").request("http://192.0.2.1/");', "http.request"],
    ["a worker thread", 'new (require("node:worker_threads").Worker)("1");', "worker_threads.Worker"],
    ["a UDP socket", 'require("node:dgram").createSocket("udp4");', "dgram.createSocket"],
  ])("fails on %s, recording the blocked attempt", (_name, body, recorded) => {
    const result = run(standIn(body));
    expect(result.passed).toBe(false);
    expect(result.attempts.join(" ")).toContain(recorded);
    expect(result.reason).toMatch(/was attempted and blocked/);
  });

  it("fails when the routine returns without throwing, or throws another error", () => {
    expect(run(standIn("return;"))).toMatchObject({ passed: false, reason: "the publication routine did not throw" });
    expect(run(standIn('throw Object.assign(new Error("other"), { code: "EOTHER" });'))).toMatchObject({ passed: false, reason: expect.stringContaining("EOTHER") });
    expect(run(standIn('throw new Error("no code");')).reason).toContain("without a code");
  });

  it("fails when Node's permission model denies a read outside the allowed paths", () => {
    const result = run(standIn('require("node:fs").readFileSync("/etc/hosts");'));
    expect(result.passed).toBe(false);
    expect(result.outcome?.code).toBe("ERR_ACCESS_DENIED");
  });

  it("fails when libnpmpublish is missing (the real probe script, with no npm code to run)", () => {
    const result = run(REAL_PROBE_SCRIPT);
    expect(result.passed).toBe(false);
    expect(result.outcome).toMatchObject({ loaded: false, threw: true });
  });

  it("fails when the probe process cannot report", () => {
    const directory = tempDir();
    const broken = path.join(directory, "broken.mjs");
    writeFileSync(broken, "process.exit(7);\n");
    expect(run(broken)).toMatchObject({ passed: false, childExit: 7 });
  });

  it("refuses to run npm's code under a stand-in, and to run without an effective block", () => {
    const withLibrary = tempDir();
    mkdirSync(path.join(withLibrary, "node_modules", "libnpmpublish"), { recursive: true });
    expect(() => runProbe({ manifest: {}, tarballPath, npmDirectory: withLibrary, isolation })).toThrow(/under a test stand-in/);
    expect(() => runProbe({ manifest: {}, tarballPath, npmDirectory: withLibrary, isolation: evaluateIsolation("sandbox-exec", []) })).toThrow(/without an effective network block/);
  });
});
