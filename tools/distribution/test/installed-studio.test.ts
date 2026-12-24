import { chmodSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { afterAll, describe, expect, it, vi } from "vitest";
import { observe } from "../src/harness/util.js";
import { LOOPBACK_SANDBOX_PROFILE, macosLoopbackControl } from "../src/isolation.js";
import { checkInstalledDocuments } from "../src/document-run.js";
import { checkInstalledTerminals } from "../src/terminal-run.js";
import { checkInstalledRecords } from "../src/records-run.js";
import { checkInstalledCommands } from "../src/commands-run.js";
import { checkInstalledArchive } from "../src/archive-run.js";
import { checkInstalledTree } from "../src/tree-run.js";
import { checkInstalledSession } from "../src/session-run.js";
import { verifyStudioTarball } from "../src/studio-run.js";
import { FSEVENTS_DENYING_PROFILE, checkInstalledObservation, checkInstalledSecurity, checkInstalledStudio, checkObservedChanges, checkWatchFailure, macosFsEventsDenialControl, measureReadiness } from "../src/studio-run.js";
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
      "documents-theme-remembered-for-the-user",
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

// Story v2/012, slice 4 (FR-004, FR-005, FR-013; AC-003, AC-013; VC-04, VC-09; SC-005 steps 1 and 2): the installed Studio's refusals, two projects at once and the readiness figure.
// Each refusal check also has a negative test: the same check run on a COPY of the installed package from which that one refusal was removed must fail.

const SECURITY_IDS = [
  "security-network-block",
  "security-launch-address-is-single-use",
  "security-foreign-origin-refused",
  "security-no-or-forged-session-refused",
  "security-documents-outside-the-project-refused",
  "security-two-projects-at-once",
  "security-second-instance-has-its-own-documents",
  "security-both-stop-cleanly",
  "security-session-of-a-stopped-instance-refused",
  "security-final-stop-and-project-unchanged",
];

interface Patch {
  readonly file: string;
  readonly from: string;
  readonly to: string;
  /** How many occurrences of `from` the file holds (default one); each is replaced. */
  readonly count?: number;
}

/** A copy of the installed package in which exactly one occurrence of each patch's `from` in its `file` (relative to the package) was replaced by `to`. */
function withoutRefusal(label: string, patches: readonly Patch[]): string {
  const { installation } = installedProject(`${label}-source`);
  const copy = path.join(ownRoot(`${label}-package`), "package");
  expect(spawnSync("cp", ["-R", installation.packageDirectory, copy]).status).toBe(0);
  for (const { file, from, to, count = 1 } of patches) {
    const target = path.join(copy, file);
    const text = readFileSync(target, "utf8");
    expect(text.split(from).length - 1, `${file} holds exactly ${String(count)} of ${JSON.stringify(from)}`).toBe(count);
    chmodSync(target, 0o644);
    writeFileSync(target, text.split(from).join(to));
  }
  return path.join(copy, "bin", "rdd.js");
}

async function securityInput(label: string, options: { script?: string; blocked?: boolean } = {}): Promise<Parameters<typeof checkInstalledSecurity>[0]> {
  const { installation, home, project, unrelated } = installedProject(label);
  const secondProject = path.join(ownRoot(`${label}-second`), "project");
  mkdirSync(secondProject);
  const environment = { HOME: home, PATH: [path.dirname(process.execPath), "/usr/bin", "/bin"].join(path.delimiter) };
  expect(observe(process.execPath, [installation.script, "--cwd", secondProject, "init"], { cwd: unrelated, env: environment }).exit).toBe(0);
  const base = { script: options.script ?? installation.script, project, secondProject, home, unrelatedDirectory: unrelated };
  return options.blocked === false ? base : { ...base, block: await macosLoopbackControl() };
}

describe("Studio's refusals and two projects at once, from the installed package (macOS, inside the network block; Story v2/012, slice 4)", () => {
  macIt("refuses another origin, no or a forged session, the session of a stopped instance, a reused launch address, an upgrade without the cookie and every document outside the project; serves two projects at once; stops both cleanly", async () => {
    const checks = await checkInstalledSecurity(await securityInput("security"));
    expect(checks.map((check) => check.id)).toEqual(SECURITY_IDS);
    expect(checks.filter((check) => !check.passed).map((check) => `${check.id}: ${check.detail}`)).toEqual([]);
    expect(checks[0]?.detail).toMatch(/inside the block/);
  });

  macIt("states that no block was shown effective instead of claiming one", async () => {
    const checks = await checkInstalledSecurity(await securityInput("security-noblock", { blocked: false }));
    expect(checks[0]).toMatchObject({ id: "security-network-block", passed: false });
  });

  const mutants: Array<{ name: string; patches: Patch[]; fails: string[] }> = [
    { name: "an instance that no longer checks the origin", patches: [{ file: "lib/studio/dist/server/gate.js", from: "if (origins.length === 1 && origins[0] !==", to: "if (false && origins[0] !==" }], fails: ["security-foreign-origin-refused"] },
    { name: "an instance that accepts any well-formed session value", patches: [{ file: "lib/studio/dist/server/session.js", from: "let found = false;", to: "let found = true;" }], fails: ["security-no-or-forged-session-refused", "security-session-of-a-stopped-instance-refused", "security-two-projects-at-once"] },
    { name: "an instance whose launch address works more than once", patches: [{ file: "lib/studio/dist/server/session.js", from: "const initial = crypto.timingSafeEqual(given, this.#launchDigest) && !this.#used;", to: "const initial = crypto.timingSafeEqual(given, this.#launchDigest);" }], fails: ["security-launch-address-is-single-use"] },
    // The refusal of a path outside the project holds in several layers (the wire path's validation; Core's contained reader: its segment rule, its exact-name listing, and
    // the refusal to follow a link); every one is removed, and the check then asks for files that really are outside the project.
    {
      name: "an instance whose documents may be named with parent segments or absolute paths, follow links and are not read contained",
      patches: [
        { file: "lib/studio/dist/server/documents/paths.js", from: 'value === "" || value.startsWith("/")', to: 'value === ""' },
        { file: "lib/studio/dist/server/documents/paths.js", from: 'if (segment === "" || segment === "." || segment === "..")', to: "if (false)" },
        { file: "lib/core/dist/documents/access.js", from: "if (!segments.every(isSafeReadSegment))", to: "if (false)" },
        { file: "lib/core/dist/documents/access.js", from: "if (!(await exactNames(segments, listing)))", to: "if (false)", count: 2 },
        { file: "lib/core/dist/documents/access.js", // Story v2.2/004: the flag is combined in one place, `openRefusingLinks` (Linux opens through held folders instead); removing it there removes the refusal on macOS.
        from: "fs.openSync(target, flags | O_NOFOLLOW_ANY)", to: "fs.openSync(target, flags)" },
      ],
      fails: ["security-documents-outside-the-project-refused"],
    },
  ];
  for (const mutant of mutants) {
    macIt(`fails the check when the refusal is removed: ${mutant.name}`, async () => {
      const script = withoutRefusal("security-negative", mutant.patches);
      const checks = await checkInstalledSecurity(await securityInput("security-negative", { script }));
      const failed = checks.filter((check) => !check.passed).map((check) => check.id);
      for (const id of mutant.fails) expect(failed, `${id} must fail`).toContain(id);
    });
  }
});

describe("the readiness figure of the installed Studio (macOS; Story v2/012, slice 4, FR-013, AC-013, `Q-008`; recorded, not asserted)", () => {
  macIt("measures five launches from the process spawn to the first accepted connection and to the start report, and records every figure, the median and the maximum", async () => {
    const { home, project, unrelated, installation } = installedProject("readiness");
    const block = await macosLoopbackControl();
    const { checks, readiness } = await measureReadiness({ script: installation.script, project, home, unrelatedDirectory: unrelated, block });
    expect(checks.map((check) => [check.id, check.passed])).toEqual([["readiness-figures-recorded", true]]);
    expect(readiness?.launches).toHaveLength(5);
    for (const launch of readiness?.launches ?? []) {
      expect(launch.connectMs).toBeGreaterThan(0);
      expect(launch.reportMs).toBeGreaterThanOrEqual(launch.connectMs - 50);
    }
    const connect = (readiness?.launches ?? []).map((launch) => launch.connectMs).sort((a, b) => a - b);
    expect(readiness?.medianConnectMs).toBe(connect[2]);
    expect(readiness?.maxConnectMs).toBe(connect[4]);
    // No bound is applied: the check carries no threshold (PD-1).
    expect(checks[0]?.detail).toMatch(/Recorded, not asserted/);
  });
});

// Story v2/012, slice 5 (FR-007, AC-005; VC-04; SC-001 steps 2 and 3, SC-005 step 3): the records of a project initialized by the installed `rdd init --agent claude-code`, delivered to a client.
// The synthetic project here is the one slices 6 to 9 build on.

describe("Studio's records from the installed package (macOS, inside the network block; Story v2/012, slice 5)", () => {
  async function recordsInput(label: string, withBlock = true): Promise<Parameters<typeof checkInstalledRecords>[0]> {
    const { installation } = installedProject(`${label}-source`);
    const base = { script: installation.script, project: path.join(ownRoot(`${label}-project`), "project"), home: ownRoot(`${label}-home`), unrelatedDirectory: ownRoot(`${label}-elsewhere`) };
    return withBlock ? { ...base, block: await macosLoopbackControl() } : base;
  }

  macIt("delivers the records equal to the values the check wrote, an external edit without a restart, and an unknown term, an unreadable hub and an oversized registry as unknown, never as a value or zero", async () => {
    const checks = await checkInstalledRecords(await recordsInput("records"));
    expect(checks.map((check) => check.id)).toEqual([
      "records-network-block",
      "records-delivered-equal-expected",
      "records-external-change-delivered",
      "records-unknown-term-delivered-as-unknown",
      "records-unreadable-hub-delivered-as-unknown",
      "records-readable-hub-delivered-again",
      "records-oversized-registry-delivered-as-unknown",
      "records-stop-is-clean",
    ]);
    expect(checks.filter((check) => !check.passed).map((check) => `${check.id}: ${check.detail}`)).toEqual([]);
    expect(checks[0]?.detail).toMatch(/inside the block/);
  });

  macIt("fails the check when an expected value is deliberately wrong", async () => {
    const checks = await checkInstalledRecords({
      ...(await recordsInput("records-wrong")),
      alterExpected: (expected) => {
        (expected.versions[1] as { issues: unknown }).issues = { open: 99 };
      },
    });
    const failed = checks.filter((check) => !check.passed);
    expect(failed.map((check) => check.id)).toEqual(["records-delivered-equal-expected"]);
    expect(failed[0]?.detail).toMatch(/differ from the expected/);
  });

  macIt("states that no block was shown effective instead of claiming one", async () => {
    const checks = await checkInstalledRecords(await recordsInput("records-noblock", false));
    expect(checks[0]).toMatchObject({ id: "records-network-block", passed: false });
  });
});

// Story v2/012, slice 6 (FR-008, FR-006; AC-006; VC-04; SC-001 steps 4 and 5): commands from the installed package reach a STAND-IN agent. These checks run OUTSIDE the network block (a command starts
// the agent in a terminal, which lists its processes with /bin/ps) and make no isolation claim. No real agent, credential or model is involved.

describe("Studio's commands from the installed package, reaching a stand-in agent (macOS, outside the network block; Story v2/012, slice 6)", () => {
  const darwinArm64 = process.platform === "darwin" && process.arch === "arm64";
  const commandsIt = darwinArm64 ? it : it.skip;

  function commandsInput(label: string, script?: string): Parameters<typeof checkInstalledCommands>[0] {
    const { installation } = installedProject(`${label}-source`);
    return { script: script ?? installation.script, project: path.join(ownRoot(`${label}-project`), "project"), home: ownRoot(`${label}-home`), unrelatedDirectory: ownRoot(`${label}-elsewhere`) };
  }

  commandsIt("delivers an accepted command with the exact arguments and prompt in the canonical root, a hostile prompt whole and harmless, every refusal without a start, and the world only as the agent changes it", async () => {
    const checks = await checkInstalledCommands(commandsInput("commands"));
    expect(checks.map((check) => check.id)).toEqual([
      "commands-outside-the-network-block",
      "commands-available-for-the-recorded-integration",
      "commands-accepted-reaches-the-agent-exactly",
      "commands-world-unchanged-until-the-agent-writes",
      "commands-delivered-world-equals-what-the-agent-wrote",
      "commands-hostile-prompt-arrives-whole-and-runs-nothing",
      "commands-each-refusal-starts-nothing",
      "commands-story-stage-is-not-a-gate",
      "commands-stop-is-clean-and-project-changed-only-where-expected",
    ]);
    expect(checks.filter((check) => !check.passed).map((check) => `${check.id}: ${check.detail}`)).toEqual([]);
    expect(checks[0]?.detail).toMatch(/without the network block/);
  });

  commandsIt("fails the check when the stand-in records a different prompt", async () => {
    const checks = await checkInstalledCommands({
      ...commandsInput("commands-prompt"),
      alterStandIn: (source) => source.replace("argv: process.argv.slice(2)", 'argv: process.argv.slice(2).map((argument, index, all) => (index === all.length - 1 ? `${argument}!` : argument))'),
    });
    const failed = checks.filter((check) => !check.passed).map((check) => check.id);
    expect(failed).toContain("commands-accepted-reaches-the-agent-exactly");
    expect(failed).toContain("commands-hostile-prompt-arrives-whole-and-runs-nothing");
  });

  commandsIt("fails the check when a refusal is removed and the agent is started: an instance that no longer checks that a version is in development", async () => {
    const script = withoutRefusal("commands-negative", [{ file: "lib/studio/dist/server/commands.js", from: "if (status !== IN_DEVELOPMENT)", to: "if (false)" }]);
    const checks = await checkInstalledCommands(commandsInput("commands-negative", script));
    const failed = checks.filter((check) => !check.passed).map((check) => check.id);
    expect(failed).toContain("commands-each-refusal-starts-nothing");
  });
});

// Story v2/012, slice 7 (FR-009; AC-007; VC-04; SC-002): a recorded release turns the version into a read-only archive. Outside the network block (the refusals of a command need terminals).

describe("Studio's read-only archive from the installed package (macOS, outside the network block; Story v2/012, slice 7)", () => {
  const darwinArm64 = process.platform === "darwin" && process.arch === "arm64";
  const archiveIt = darwinArm64 ? it : it.skip;

  function archiveInput(label: string, script?: string): Parameters<typeof checkInstalledArchive>[0] {
    const { installation } = installedProject(`${label}-source`);
    return { script: script ?? installation.script, project: path.join(ownRoot(`${label}-project`), "project"), home: ownRoot(`${label}-home`), unrelatedDirectory: ownRoot(`${label}-elsewhere`) };
  }

  archiveIt("delivers the release, refuses a New Story and a Release with the agent never started, and answers a save and a recreation read-only with the file unchanged", async () => {
    const checks = await checkInstalledArchive(archiveInput("archive"));
    expect(checks.map((check) => check.id)).toEqual([
      "archive-outside-the-network-block",
      "archive-document-editable-while-in-development",
      "archive-release-delivered",
      "archive-new-story-and-release-refused-and-agent-not-started",
      "archive-document-opens-read-only",
      "archive-save-and-recreate-answered-read-only-with-the-disk-unchanged",
      "archive-stop-is-clean-and-project-changed-only-by-the-release",
    ]);
    expect(checks.filter((check) => !check.passed).map((check) => `${check.id}: ${check.detail}`)).toEqual([]);
    expect(checks[0]?.detail).toMatch(/without the network block/);
  });

  archiveIt("fails the check when a save beneath a released version is writable: an instance that no longer checks the archive at the moment of writing", async () => {
    const script = withoutRefusal("archive-negative", [
      { file: "lib/studio/dist/server/documents/service.js", from: '            await this.archive?.hold?.("after-archive-check", path);\n        return released;', to: '            await this.archive?.hold?.("after-archive-check", path);\n        return false;' },
    ]);
    const checks = await checkInstalledArchive(archiveInput("archive-negative", script));
    expect(checks.filter((check) => !check.passed).map((check) => check.id)).toContain("archive-save-and-recreate-answered-read-only-with-the-disk-unchanged");
  });

  archiveIt("fails the check when a refused command starts the agent: a stand-in is started by a Release that must have been refused", async () => {
    const script = withoutRefusal("archive-negative-release", [{ file: "lib/studio/dist/server/commands.js", from: "if (status !== IN_DEVELOPMENT)", to: "if (false)" }]);
    const checks = await checkInstalledArchive(archiveInput("archive-negative-release", script));
    expect(checks.filter((check) => !check.passed).map((check) => check.id)).toContain("archive-new-story-and-release-refused-and-agent-not-started");
  });
});

// Story v2/012, slice 8 (FR-010, NFR-1; AC-008; VC-04; SC-003): Knowledge Search and Working Tree Review from the installed package, on a copy with a fixture repository and a copy without one.

describe("Studio's search and working tree from the installed package, with and without Git (macOS; Story v2/012, slice 8)", () => {
  async function treeInput(label: string, script?: string): Promise<Parameters<typeof checkInstalledTree>[0]> {
    const { installation } = installedProject(`${label}-source`);
    return { script: script ?? installation.script, project: path.join(ownRoot(`${label}-a`), "project"), secondProject: path.join(ownRoot(`${label}-b`), "project"), home: ownRoot(`${label}-home`), unrelatedDirectory: ownRoot(`${label}-elsewhere`), block: await macosLoopbackControl() };
  }

  macIt("lists exactly the changed files, shows the difference as the edit, discards exactly the files shown, never matches a protected file, and gives the same search, documents and records without Git", async () => {
    const checks = await checkInstalledTree(await treeInput("tree"));
    expect(checks.map((check) => check.id)).toEqual([
      "tree-isolation-claims",
      "tree-fixture-repository-built",
      "tree-lists-exactly-the-changed-files",
      "tree-difference-equals-the-edit",
      "tree-discard-changes-exactly-the-files-shown",
      "tree-search-by-name-and-content-never-reaches-a-protected-file",
      "tree-says-git-is-unavailable-without-git",
      "tree-search-without-git-equals-search-with-git",
      "tree-documents-and-records-behave-the-same-without-git",
      "tree-both-instances-stop-cleanly",
    ]);
    expect(checks.filter((check) => !check.passed).map((check) => `${check.id}: ${check.detail}`)).toEqual([]);
  });

  macIt("fails the check when a discard removes a file that was not shown: an instance whose cleaning is not limited to the listed files", async () => {
    const script = withoutRefusal("tree-negative", [{ file: "lib/studio/dist/server/workingTree/git.js", from: 'clean: (files) => ["clean", "-f", "-q", "--", ...files],', to: 'clean: (files) => ["clean", "-f", "-q", "--", "."],' }]);
    const checks = await checkInstalledTree(await treeInput("tree-negative", script));
    expect(checks.filter((check) => !check.passed).map((check) => check.id)).toContain("tree-discard-changes-exactly-the-files-shown");
  });

  macIt("says that no isolation claim is made when no block was shown effective", async () => {
    const input = await treeInput("tree-noblock");
    const checks = await checkInstalledTree({ ...input, block: { mechanism: "none", effective: false, steps: [], reason: "not available" } });
    expect(checks[0]).toMatchObject({ id: "tree-isolation-claims", passed: true });
    expect(checks[0]?.detail).toMatch(/no isolation claim is made for either copy/);
  });
});

// Story v2/012, slice 9 (AC-009, FR-004, FR-006, FR-011; NFR-1; VC-04; SC-004): one continuous installed session ends clean, a killed one is recoverable, and whatever the kill left is recorded first
// and cleaned only by identity. Outside the network block, sequential.

describe("one continuous installed session (macOS, outside the network block; Story v2/012, slice 9)", () => {
  const darwinArm64 = process.platform === "darwin" && process.arch === "arm64";
  const sessionIt = darwinArm64 ? it : it.skip;

  function sessionInput(label: string): Parameters<typeof checkInstalledSession>[0] {
    const { installation } = installedProject(`${label}-source`);
    return { script: installation.script, project: path.join(ownRoot(`${label}-project`), "project"), home: ownRoot(`${label}-home`), unrelatedDirectory: ownRoot(`${label}-elsewhere`) };
  }

  const SESSION_IDS = [
    "session-outside-the-network-block",
    "session-foreign-origin-refused",
    "session-records-delivered",
    "session-external-change-delivered",
    "session-command-reached-the-stand-in",
    "session-terminal-runs-sleep-300",
    "session-document-saved",
    "session-working-tree-lists-the-edits",
    "session-release-delivered-and-archive-refuses",
    "session-search-finds-the-document",
    "session-sigterm-ends-clean",
    "session-no-process-left-after-sigterm",
    "session-kill-survivors-recorded-with-identity",
    "session-kill-recovery-starts-and-serves",
    "session-kill-owned-processes-cleaned-up-and-nothing-left",
  ];

  sessionIt("runs the condensed sequence on one instance and ends clean on SIGTERM, then records what a SIGKILL left, recovers on the same project and stops only the processes it owns", async () => {
    const checks = await checkInstalledSession(sessionInput("session"));
    expect(checks.map((check) => check.id)).toEqual(SESSION_IDS);
    expect(checks.filter((check) => !check.passed).map((check) => `${check.id}: ${check.detail}`)).toEqual([]);
    expect(checks[0]?.detail).toMatch(/no isolation claim is made/);
    const killed = checks.find((check) => check.id === "session-kill-survivors-recorded-with-identity");
    // Whatever was left is in the record, with its identity, or the record says that nothing was.
    expect(killed?.detail).toMatch(/was killed with SIGKILL/);
  });

  sessionIt("fails the check when a process that names the project is left after the stop", async () => {
    const checks = await checkInstalledSession({ ...sessionInput("session-negative"), leaveProcessAfterStop: true });
    const failed = checks.filter((check) => !check.passed).map((check) => check.id);
    expect(failed).toContain("session-no-process-left-after-sigterm");
  });
});

// Story v2/012, slice 9 (VC-09, VC-03; the whole `verify-studio` run on the staged candidate): every check of every pass, the result `passed` only if every check passed, and the readiness figures in the run record.

describe("the whole verify-studio run on the staged candidate (macOS; Story v2/012, slice 9)", () => {
  const darwinArm64 = process.platform === "darwin" && process.arch === "arm64";
  const wholeIt = darwinArm64 ? it : it.skip;

  wholeIt(
    "passes every check of every pass, is bound to the candidate's digest, and records the five readiness figures with their median and maximum",
    async () => {
      const evidenceDirectory = ownRoot("studio-evidence");
      const record = await verifyStudioTarball({ tarballPath: shared().tarball, sha256: shared().sha256, evidenceDirectory });
      const checks = (record["checks"] as Array<{ id: string; passed: boolean; detail: string }>) ?? [];
      expect(checks.filter((check) => !check.passed).map((check) => `${check.id}: ${check.detail}`)).toEqual([]);
      expect(record["result"]).toBe("passed");
      expect(record["artifactSha256"]).toBe(shared().sha256);
      expect(new Set(checks.map((check) => check.id)).size).toBe(checks.length);
      // Every pass of slices 4 to 9 is in the run, after the existing four.
      for (const prefix of ["security-", "readiness-", "records-", "commands-", "archive-", "tree-", "session-"]) expect(checks.some((check) => check.id.startsWith(prefix)), prefix).toBe(true);
      const readiness = record["readiness"] as { launches: Array<{ connectMs: number; reportMs: number }>; medianConnectMs: number; maxConnectMs: number; medianReportMs: number; maxReportMs: number };
      expect(readiness.launches).toHaveLength(5);
      expect(readiness.maxConnectMs).toBe(Math.max(...readiness.launches.map((launch) => launch.connectMs)));
      const written = JSON.parse(readFileSync(path.join(evidenceDirectory, "runs", "studio.json"), "utf8")) as { readiness?: unknown; result?: string };
      expect(written.result).toBe("passed");
      expect(written.readiness).toEqual(readiness);
    },
    900_000,
  );
});
