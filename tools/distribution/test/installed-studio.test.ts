import { mkdirSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { chmodSync } from "node:fs";
import { afterAll, describe, expect, it, vi } from "vitest";
import { observe } from "../src/harness/util.js";
import { LOOPBACK_SANDBOX_PROFILE, macosLoopbackControl } from "../src/isolation.js";
import { checkInstalledDocuments } from "../src/document-run.js";
import { checkInstalledTerminals } from "../src/terminal-run.js";
import { FSEVENTS_DENYING_PROFILE, checkInstalledObservation, checkInstalledStudio, checkObservedChanges, checkWatchFailure, macosFsEventsDenialControl } from "../src/studio-run.js";
import { ownRoot, removeOwnRoots } from "./support/own-root.js";
import { assertFixturesUnchanged, shared } from "./support/shared.js";

// Story v2/002, slice 6 (FR-032, AC-011, AC-034, AC-040, AC-041): Studio started from the package that the existing offline
// procedure installed, from an unrelated working directory in an initialized project, inside a block that permits loopback only.
// One Node version (the toolchain's) on macOS: the complete platform matrix is the integration Story's, by decision D-11.

vi.setConfig({ testTimeout: 120_000 });
afterAll(() => {
  removeOwnRoots();
  assertFixturesUnchanged();
});

const macIt = process.platform === "darwin" ? it : it.skip;

describe("the loopback-permitting network block (macOS)", () => {
  macIt("is shown effective by its positive control: loopback is permitted for connecting and listening, a non-loopback connection and a name lookup are blocked", async () => {
    const outcome = await macosLoopbackControl();
    expect(outcome.steps.map((step) => [step.name, step.passed])).toEqual([
      ["listener", true],
      ["outside-connects", true],
      ["loopback-connect-permitted", true],
      ["loopback-listen-permitted", true],
      ["non-loopback-blocked", true],
      ["lookup-fails", true],
    ]);
    expect(outcome.effective).toBe(true);
    expect(outcome.mechanism).toBe("sandbox-exec");
  });

  it("allows outbound connections only to loopback, and binds and accepts only on loopback; the tempting form that does not block is not used", () => {
    expect(LOOPBACK_SANDBOX_PROFILE).toBe('(version 1)(allow default)(deny network*)(allow network-outbound (remote ip "localhost:*"))(allow network-inbound (local ip "localhost:*"))(allow network-bind (local ip "localhost:*"))');
    expect(LOOPBACK_SANDBOX_PROFILE).not.toContain("(allow network* ");
  });

  it("is never claimed effective where sandbox-exec does not exist", async () => {
    if (process.platform !== "darwin") expect((await macosLoopbackControl()).effective).toBe(false);
  });
});

describe("Studio from the installed package", () => {
  macIt("starts, serves its page and channel with the session, refuses a second launch, stops on SIGTERM and leaves nothing, with no non-loopback connection and no native add-on of ws loaded", async () => {
    const installation = shared().global;
    const home = ownRoot("studio-home");
    const project = path.join(ownRoot("studio-project"), "project");
    const unrelated = ownRoot("studio-elsewhere");
    mkdirSync(project);
    const environment = { HOME: home, PATH: [path.dirname(process.execPath), "/usr/bin", "/bin"].join(path.delimiter) };
    expect(observe(process.execPath, [installation.script, "--cwd", project, "init"], { cwd: unrelated, env: environment }).exit).toBe(0);
    const block = await macosLoopbackControl();
    const checks = await checkInstalledStudio({ script: installation.script, project, home, unrelatedDirectory: unrelated, block });
    expect(checks.map((check) => check.id)).toEqual([
      "network-block",
      "starts-and-reports",
      "session-established",
      "page-assets-and-identity",
      "refuses-without-credential",
      "channel-hello",
      "second-launch-refused",
      "first-keeps-serving",
      "stops-on-sigterm",
      "channel-closed-normally",
      "state-removed",
      "no-native-add-on-loaded",
      "nothing-outside-the-project",
    ]);
    expect(checks.filter((check) => !check.passed).map((check) => `${check.id}: ${check.detail}`)).toEqual([]);
  });

  macIt("states that no block was shown effective instead of claiming one", async () => {
    const installation = shared().global;
    const home = ownRoot("studio-home");
    const project = path.join(ownRoot("studio-project"), "project");
    const unrelated = ownRoot("studio-elsewhere");
    mkdirSync(project);
    const environment = { HOME: home, PATH: [path.dirname(process.execPath), "/usr/bin", "/bin"].join(path.delimiter) };
    expect(observe(process.execPath, [installation.script, "--cwd", project, "init"], { cwd: unrelated, env: environment }).exit).toBe(0);
    const checks = await checkInstalledStudio({ script: installation.script, project, home, unrelatedDirectory: unrelated, block: { mechanism: "none", effective: false, steps: [], reason: "not available" } });
    expect(checks[0]).toEqual({ id: "network-block", passed: false, detail: "no effective block: not available" });
  });
});

// Story v2/003, slice 6 (FR-031, AC-030, PD-8): Studio's observation of `knowledge/` from the installed package, inside the same block, with
// the real failure of the change notifications produced by a second profile. No browser, no agent, no test seam in the shipped command.

function installedProject(label: string): { installation: ReturnType<typeof shared>["global"]; home: string; project: string; unrelated: string } {
  const installation = shared().global;
  const home = ownRoot(`${label}-home`);
  const project = path.join(ownRoot(`${label}-project`), "project");
  const unrelated = ownRoot(`${label}-elsewhere`);
  mkdirSync(project);
  const environment = { HOME: home, PATH: [path.dirname(process.execPath), "/usr/bin", "/bin"].join(path.delimiter) };
  expect(observe(process.execPath, [installation.script, "--cwd", project, "init"], { cwd: unrelated, env: environment }).exit).toBe(0);
  return { installation, home, project, unrelated };
}

describe("the profile that denies the change notifications (macOS)", () => {
  macIt("adds one denial to the loopback-permitting block and is shown effective by its control: a watch works outside it and under the plain block, fails under it, and loopback and the block still hold", async () => {
    expect(FSEVENTS_DENYING_PROFILE).toBe(`${LOOPBACK_SANDBOX_PROFILE}(deny mach-lookup (global-name "com.apple.FSEvents"))`);
    const outcome = await macosFsEventsDenialControl();
    expect(outcome.steps.map((step) => [step.name, step.passed])).toEqual([
      ["listener", true],
      ["outside-connects", true],
      ["loopback-connect-permitted", true],
      ["loopback-listen-permitted", true],
      ["non-loopback-blocked", true],
      ["lookup-fails", true],
      ["watch-works-outside", true],
      ["watch-works-under-the-plain-block", true],
      ["watch-fails-under-the-denial", true],
    ]);
    expect(outcome.effective).toBe(true);
  });
});

describe("Studio's observation from the installed package", () => {
  macIt("shows the first state of knowledge/ only, a sample of external changes equal to a fresh scan, links and special files as facts, the real loss of the change notifications, nothing printed and a normal stop, with no test seam reachable", async () => {
    const { installation, home, project, unrelated } = installedProject("observation");
    const failureProject = path.join(ownRoot("observation-failure-project"), "project");
    mkdirSync(failureProject);
    const environment = { HOME: home, PATH: [path.dirname(process.execPath), "/usr/bin", "/bin"].join(path.delimiter) };
    expect(observe(process.execPath, [installation.script, "--cwd", failureProject, "init"], { cwd: unrelated, env: environment }).exit).toBe(0);
    const block = await macosLoopbackControl();
    const checks = await checkInstalledObservation({ script: installation.script, project, failureProject, home, unrelatedDirectory: unrelated, block });
    expect(checks.map((check) => check.id)).toEqual([
      "observation-starts",
      "observation-current",
      "observation-first-state",
      "observation-metadata-only",
      "observation-changes-equal-fresh-scan",
      "observation-no-seam-reachable",
      "observation-prints-nothing-and-stops",
      "observation-fsevents-denial-effective",
      "observation-watch-failure-reported",
      "observation-converges-without-notifications",
      "observation-failure-prints-nothing-and-stops",
    ]);
    expect(checks.filter((check) => !check.passed).map((check) => `${check.id}: ${check.detail}`)).toEqual([]);
  });

  macIt("names no environment variable of the test commands anywhere in the installed package: the shipped command reads none of the seams", () => {
    const { installation } = installedProject("seams");
    const root = path.dirname(path.dirname(installation.script));
    const files = (directory: string): string[] => readdirSync(directory, { withFileTypes: true }).flatMap((entry) => (entry.isDirectory() ? files(path.join(directory, entry.name)) : [path.join(directory, entry.name)]));
    const naming = ["bin", "dist", "lib"].flatMap((name) => files(path.join(root, name))).filter((file) => readFileSync(file, "utf8").includes("RDD_FIXTURE"));
    expect(naming.map((file) => path.relative(root, file))).toEqual([]);
  });

  macIt("does not claim a failure it did not see: under the plain block the watch does not fail and the check fails", async () => {
    const { installation, home, project, unrelated } = installedProject("no-denial");
    const block = await macosLoopbackControl();
    const checks = await checkWatchFailure({ script: installation.script, project, home, unrelatedDirectory: unrelated, block }, LOOPBACK_SANDBOX_PROFILE);
    expect(checks.map((check) => [check.id, check.passed])).toEqual([
      ["observation-fsevents-denial-effective", true],
      ["observation-watch-failure-reported", false],
    ]);
    expect(checks[1]?.detail).toContain("never became not-current");
  });

  macIt("states that no block was shown effective instead of claiming one", async () => {
    const { installation, home, project, unrelated } = installedProject("no-block");
    const checks = await checkObservedChanges({ script: installation.script, project, home, unrelatedDirectory: unrelated, block: { mechanism: "none", effective: false, steps: [], reason: "not available" } });
    expect(checks).toEqual([{ id: "observation-network-block", passed: false, detail: "no effective block: not available" }]);
  });
});

// Story v2/004, slice 8 (FR-025, AC-027, plan §7.5; gate PA-1, F-3): Studio's terminals from the installed package. These checks run OUTSIDE
// the network block (a terminal lists its processes with /bin/ps, which macOS refuses to run inside a sandbox-exec block), so they are a second
// run beside the blocked one and make no isolation claim. No browser, no agent, no test seam in the shipped command.

describe("Studio's terminals from the installed package (macOS, outside the network block)", () => {
  const darwinArm64 = process.platform === "darwin" && process.arch === "arm64";
  const terminalIt = darwinArm64 ? it : it.skip;

  terminalIt("claims the capability, opens a login shell in the project, takes input and Ctrl-C and a resize, closes with and without confirmation, finds the helper executable and no seam, and stops leaving nothing", async () => {
    const { installation, home, project, unrelated } = installedProject("terminal");
    const checks = await checkInstalledTerminals({ script: installation.script, project, home, unrelatedDirectory: unrelated });
    expect(checks.map((check) => check.id)).toEqual([
      "terminals-outside-the-network-block",
      "launch-redirect-carries-a-ticket",
      "capability-claimed",
      "login-shell-in-the-canonical-root",
      "input-and-interrupt",
      "resize",
      "close-and-confirmation",
      "native-helper-executable",
      "no-test-seam-in-the-package",
      "stops-ending-every-terminal-and-leaves-nothing",
    ]);
    expect(checks.filter((check) => !check.passed).map((check) => `${check.id}: ${check.detail}`)).toEqual([]);
    // The run says it was not inside the block: no check of it names a network block as effective.
    expect(checks[0]?.detail).toMatch(/without the network block/);
  });

  terminalIt("fails (and says what it saw) when the installed package cannot produce a terminal: the native helper is not executable", async () => {
    const { installation, home, project, unrelated } = installedProject("terminal-negative");
    const copy = path.join(ownRoot("terminal-negative-package"), "package");
    expect(spawnSync("cp", ["-R", installation.packageDirectory, copy]).status).toBe(0);
    const helper = path.join(copy, "lib", "node-pty", "prebuilds", "darwin-arm64", "spawn-helper");
    chmodSync(helper, 0o644);
    const checks = await checkInstalledTerminals({ script: path.join(copy, "bin", "rdd.js"), project, home, unrelatedDirectory: unrelated });
    const failed = checks.filter((check) => !check.passed);
    expect(failed.length).toBeGreaterThan(0);
    expect(checks.every((check) => check.passed)).toBe(false);
  });
});

describe("Studio's documents from the installed package (macOS, inside the network block; Story v2/005, gate PA-1, F-5)", () => {
  macIt("opens, saves, refuses a stale save and a protected name and a link, checks links, remembers the theme, needs the capability, prints nothing, changes only the expected files, stops cleanly and refuses a lost capability", async () => {
    const { installation, home, project, unrelated } = installedProject("documents");
    const block = await macosLoopbackControl();
    const checks = await checkInstalledDocuments({ script: installation.script, project, home, unrelatedDirectory: unrelated, block });
    expect(checks.map((check) => check.id)).toEqual([
      "documents-network-block",
      "documents-open",
      "documents-save",
      "documents-save-keeps-the-mode-and-leaves-no-temporary",
      "documents-conflict-never-overwrites",
      "documents-protected-name-refused",
      "documents-symbolic-link-refused",
      "documents-link-check",
      "documents-theme-remembered",
      "documents-need-the-capability",
      "documents-project-changed-only-where-expected",
      "documents-nothing-printed",
      "documents-stop-is-clean",
      "documents-lost-capability-refused",
    ]);
    expect(checks.filter((check) => !check.passed).map((check) => `${check.id}: ${check.detail}`)).toEqual([]);
    expect(checks[0]?.detail).toMatch(/inside the block/);
  });

  macIt("says that no block was shown effective instead of claiming one", async () => {
    const { installation, home, project, unrelated } = installedProject("documents-noblock");
    const checks = await checkInstalledDocuments({ script: installation.script, project, home, unrelatedDirectory: unrelated });
    expect(checks[0]).toMatchObject({ id: "documents-network-block", passed: false });
  });
});
