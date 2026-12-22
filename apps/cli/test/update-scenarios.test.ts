import { chmodSync, existsSync, linkSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { listMethodologyResources, readMethodologyResource, readProjectManifest } from "@rdd-toolkit/core";
import { CLOSING_STATEMENT, REPLACEMENT_CONSEQUENCES } from "../src/commands/update-output.js";
import { WITH_INTEGRATION_2_1_0, authenticate, loadHistoricalProject, materializeHistoricalProject } from "./historical-fixture.js";
import { snapshot, tempDir, write } from "./init-helpers.js";
import { emptyRegistry, storyHubDocument, versionHubDocument } from "./records-fixtures.js";
import { binPath, cleanEnv, exec, finish, fsTracePath, startPausedUpdate } from "./process-helpers.js";
import type { Finished } from "./process-helpers.js";
import { earlierClaudeProject, managedState, projectFiles, rddEntries, readBytes, readText, referenceState, stableSnapshot, temporaryNames, writeEarlierProject } from "./update-helpers.js";

// Story 007, slice 7: the scenarios SC-001, SC-002 and SC-005 of plan §6.2, run against the built
// `rdd` in child processes with temporary fixtures, an isolated home and no agent. SC-003 and SC-004
// (interruption, kill, concurrency) are in slice 8.

vi.setConfig({ testTimeout: 120_000 });

let home = "";
beforeEach(() => {
  home = tempDir("rdd-cli-us-home-");
});
const env = (): NodeJS.ProcessEnv => cleanEnv({ HOME: home, USERPROFILE: home, PATH: "/nonexistent-directory" });
const rdd = (args: string[], cwd?: string): Promise<Finished> => exec(binPath, args, { env: env(), ...(cwd === undefined ? {} : { cwd }) });
const at = (root: string, relative: string): string => path.join(root, ...relative.split("/"));
const rddNames = (root: string): string[] => readdirSync(at(root, ".rdd")).sort();
const identifierIn = (text: string): string => /^Plan identifier: ([0-9a-f]{64})$/m.exec(text)?.[1] ?? "";
const fixedStatement = CLOSING_STATEMENT.join("\n");

const claude = (await projectFiles(["claude-code"])).filter((file) => file.owner === "claude-code");
const core = (await projectFiles([])).filter((file) => file.owner === undefined);
const governing = core.filter((file) => file.kind === "governing");
const templates = core.filter((file) => file.kind === "template");
const skills = claude.filter((file) => file.kind === "skill");
const pointer = claude.find((file) => file.kind === "template");
const [firstGoverning, secondGoverning] = governing;
const [firstTemplate, secondTemplate] = templates;
const [firstSkill, secondSkill] = skills;
if (firstGoverning === undefined || secondGoverning === undefined || firstTemplate === undefined || secondTemplate === undefined || firstSkill === undefined || secondSkill === undefined || pointer === undefined) {
  throw new Error("the bundled copy and the adapter lack the files these scenarios need");
}

describe("SC-001: an earlier project is previewed, updated and validated (AC-001, AC-009, AC-010, AC-031)", () => {
  it("reports exactly, applies what the printed command says from another directory, validates, and is then up to date", async () => {
    const root = tempDir("rdd-cli-sc1-");
    const elsewhere = tempDir("rdd-cli-sc1-elsewhere-");
    const outside = tempDir("rdd-cli-sc1-outside-");
    await writeEarlierProject(root, {
      integrations: ["claude-code"],
      // One template customized by the user, one already equal to the bundled file, one bundled skill absent with its directory absent.
      disk: { [firstTemplate.path]: Buffer.from("my customized template\n"), [secondTemplate.path]: secondTemplate.bundled, [secondSkill.path]: null },
      unrecorded: [secondSkill.path],
    });
    // Two retired skill records with edited files, a user's own skill and command, Knowledge sentinels, a repository sentinel.
    const manifestFile = at(root, ".rdd/manifest.json");
    const manifest = JSON.parse(readFileSync(manifestFile, "utf8")) as { integrations: Array<{ id: string; resources: Array<Record<string, unknown>> }> };
    const retired = [".claude/skills/retired-one/SKILL.md", ".claude/skills/retired-two/SKILL.md"];
    for (const file of retired) {
      write(root, file, `edited ${file}\n`);
      manifest.integrations[0]?.resources.push({ path: file, kind: "skill", size: 1, sha256: "0".repeat(64) });
    }
    manifest.integrations[0]?.resources.sort((a, b) => ((a["path"] as string) < (b["path"] as string) ? -1 : 1));
    writeFileSync(manifestFile, `${JSON.stringify(manifest, null, 2)}\n`);
    chmodSync(at(root, firstGoverning.path), 0o600);
    linkSync(at(root, secondGoverning.path), path.join(outside, "second-name"));
    write(root, ".claude/skills/mine/SKILL.md", "my own skill\n");
    write(root, ".claude/commands/x.md", "my command\n");
    write(root, "knowledge/fundamental/sentinel.md", "sentinel\n");
    // Two version folders with the layout the methodology prescribes, so that validation has nothing of its own to report.
    for (const version of ["v0", "v1"]) {
      write(root, `knowledge/ongoing/${version}/${version}.md`, "sentinel\n");
      write(root, `knowledge/ongoing/${version}/ISSUES.md`, "sentinel\n");
      write(root, `knowledge/ongoing/${version}/RELEASE-BLOCKERS.md`, "sentinel\n");
      write(root, `knowledge/ongoing/${version}/stories/sentinel.txt`, "sentinel\n");
    }
    write(root, ".git/sentinel", "sentinel\n");
    const before = stableSnapshot(root);

    // Step 1: from another directory.
    const first = await rdd(["update", "--cwd", root], elsewhere);
    expect(first.code).toBe(0);
    expect(first.stderr).toBe("");
    expect(stableSnapshot(root)).toEqual(before);
    const identifier = identifierIn(first.stdout);
    expect(identifier).toMatch(/^[0-9a-f]{64}$/);
    const lines = first.stdout.split("\n");
    expect(lines.slice(0, 2)).toEqual([`Project root: ${root}`, "Methodology: project 1.0.0, bundled 3.0.0"]);
    const row = (target: string): string => lines.find((line) => line.startsWith(`  ${target} `)) ?? "";
    expect(row(firstGoverning.path)).toMatch(/ replace +unmodified since it was recorded; the bundled file differs; permission bits 0600 are kept$/);
    expect(row(secondGoverning.path)).toMatch(/ replace +unmodified since it was recorded; the bundled file differs; permission bits 0\d{3} are kept; it has other hard links, which keep the old content$/);
    expect(row(firstTemplate.path)).toMatch(/ leave +customized template: differs from its record and from the bundled file$/);
    expect(row(secondTemplate.path)).toMatch(/ current +already equal to the bundled file$/);
    expect(row(secondSkill.path)).toMatch(/ create +nothing exists at this path$/);
    expect(row(pointer.path)).toContain("(claude-code");
    for (const file of retired) expect(row(file)).toMatch(/ retire +no longer part of the methodology; management ends; not examined; no deletion is performed$/);
    // The directory the absent skill needs, with the file that needs it.
    const directoryRow = lines.find((line) => line.includes(" directory ") && line.includes(`needed for ${secondSkill.path}`));
    expect(directoryRow).toBeDefined();
    expect(first.stdout).toContain(REPLACEMENT_CONSEQUENCES);
    expect(first.stdout).toContain("Not managed after the update:");
    expect(first.stdout).toContain(fixedStatement);
    expect(first.stdout).toContain(`To apply exactly this plan, run: rdd update --cwd '${root}' --confirm ${identifier}`);
    expect(first.stdout.endsWith("Report only: nothing was changed.\n")).toBe(true);

    // Step 2: the printed confirmation command, from the directory that was never the project.
    const second = await rdd(["update", "--cwd", root, "--confirm", identifier], elsewhere);
    expect(second.code).toBe(0);
    expect(second.stderr).toBe("");
    expect(second.stdout).toContain("Changed:\n");
    expect(second.stdout).toMatch(/^Updated: methodology 1\.0\.0 to 3\.0\.0: \d+ replaced, \d+ created, 1 current, 0 kept, \d+ not managed\.$/m);
    for (const file of [firstGoverning, secondGoverning, secondTemplate, pointer, firstSkill, secondSkill]) {
      if (file === secondTemplate || file === pointer) continue;
      expect(readBytes(root, file.path).equals(Buffer.from(file.bundled)), file.path).toBe(true);
    }
    expect(statMode(at(root, firstGoverning.path))).toBe(0o600);
    expect(readBytes(outside, "second-name").equals(Buffer.from(secondGoverning.older))).toBe(true);
    expect(readText(root, firstTemplate.path)).toBe("my customized template\n");
    for (const file of retired) expect(readText(root, file)).toBe(`edited ${file}\n`);
    expect(readText(root, ".claude/skills/mine/SKILL.md")).toBe("my own skill\n");
    expect(readText(root, ".claude/commands/x.md")).toBe("my command\n");
    expect(readText(root, ".git/sentinel")).toBe("sentinel\n");
    for (const sentinel of ["knowledge/fundamental/sentinel.md", "knowledge/ongoing/v1/v1.md", "knowledge/ongoing/v0/v0.md"]) expect(readText(root, sentinel)).toBe("sentinel\n");
    const written = JSON.parse(readText(root, ".rdd/manifest.json")) as { methodologyVersion: string; integrations: Array<{ resources: Array<{ path: string }> }>; resources: Array<{ path: string }> };
    expect(written.methodologyVersion).toBe("3.0.0");
    const recorded = [...written.resources, ...written.integrations.flatMap((integration) => integration.resources)].map((record) => record.path);
    expect(recorded).not.toContain(firstTemplate.path);
    for (const file of retired) expect(recorded).not.toContain(file);
    expect(rddNames(root)).toEqual(["manifest.json"]);

    // Step 3: validation reports no error finding.
    const validated = await rdd(["validate"], root);
    expect(validated.code, validated.stdout + validated.stderr).toBe(0);

    // Step 4: up to date, twice.
    for (const args of [["update"], ["update", "--confirm", identifier]]) {
      const again = await rdd(args, root);
      expect(again).toEqual({ code: 0, signal: null, stdout: `Project root: ${root}\nAlready up to date with methodology 3.0.0. Nothing was changed.\n`, stderr: "" });
    }
  });
});

const statMode = (file: string): number => statSync(file).mode & 0o7777;

describe("SC-002: a conflict, a stale confirmation and their resolution", () => {
  it("refuses with the conflict, refuses a never-printed identifier the same way, then applies once the conflict is resolved and the plan is stable", async () => {
    const root = tempDir("rdd-cli-sc2-");
    await writeEarlierProject(root, { disk: { [firstGoverning.path]: Buffer.from("edited by the user\n") } });
    const before = stableSnapshot(root);

    // Step 1.
    const first = await rdd(["update"], root);
    expect(first.code).toBe(1);
    expect(first.stdout).toContain(`  ${firstGoverning.path}`);
    expect(first.stdout).toContain("conflict  modified: differs from its record and from the bundled file");
    expect(first.stdout).not.toContain("Plan identifier");
    expect(first.stderr).toBe(`rdd: error: update refused because of 1 conflict(s)\n  ${firstGoverning.path}: modified: differs from its record and from the bundled file\nNothing was changed.\n`);
    expect(stableSnapshot(root)).toEqual(before);

    // Step 2: a well-formed identifier that was never printed gets the same conflict refusal.
    const stale = await rdd(["update", "--confirm", "f".repeat(64)], root);
    expect(stale).toMatchObject({ code: 1, stdout: first.stdout, stderr: first.stderr });
    expect(stableSnapshot(root)).toEqual(before);
    expect(rddNames(root)).toEqual(["manifest.json"]);

    // Step 3: the edited document is moved aside; the path is then created.
    renameSync(at(root, firstGoverning.path), at(root, `${firstGoverning.path}.mine`));
    const third = await rdd(["update"], root);
    expect(third.code).toBe(0);
    const identifier = identifierIn(third.stdout);
    expect(third.stdout).toMatch(new RegExp(`  ${escapeRegExp(firstGoverning.path)} +governing +create +nothing exists at this path`));

    // Step 4: another unmodified document is deleted; the plan differs.
    const original = readBytes(root, secondGoverning.path);
    rmSync(at(root, secondGoverning.path));
    const afterDelete = stableSnapshot(root);
    const differs = await rdd(["update", "--confirm", identifier], root);
    expect(differs).toEqual({ code: 1, signal: null, stdout: "", stderr: 'rdd: error: the current update plan differs from the reviewed plan; run "rdd update" to review it again\nNothing was changed.\n' });
    expect(stableSnapshot(root)).toEqual(afterDelete);

    // Step 5: the original bytes are written back; the identical state gives the identical identifier, which applies.
    writeFileSync(at(root, secondGoverning.path), original);
    const applied = await rdd(["update", "--confirm", identifier], root);
    expect(applied.code, applied.stderr).toBe(0);
    for (const file of governing) expect(readBytes(root, file.path).equals(Buffer.from(file.bundled)), file.path).toBe(true);
    expect(readText(root, `${firstGoverning.path}.mine`)).toBe("edited by the user\n");
    expect(rddNames(root)).toEqual(["manifest.json"]);
  });
});

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

describe("SC-005: refusals, opt-in and invalid input change nothing", () => {
  const ID = "a".repeat(64);

  it("not initialized, an invalid manifest, equal and later versions and an unregistered integration", async () => {
    const empty = tempDir("rdd-cli-sc5-empty-");
    const noRdd = tempDir("rdd-cli-sc5-nordd-");
    write(noRdd, "somefile.txt", "x\n");
    const invalid = tempDir("rdd-cli-sc5-invalid-");
    write(invalid, ".rdd/manifest.json", "{ not json");
    const equal = tempDir("rdd-cli-sc5-equal-");
    await writeEarlierProject(equal, { version: "3.0.0" });
    const later = tempDir("rdd-cli-sc5-later-");
    await writeEarlierProject(later, { version: "3.1.0" });
    const unregisteredEarlier = tempDir("rdd-cli-sc5-unreg-earlier-");
    await writeEarlierProject(unregisteredEarlier, { version: "1.0.0" });
    const unregisteredEqual = tempDir("rdd-cli-sc5-unreg-equal-");
    await writeEarlierProject(unregisteredEqual, { version: "3.0.0" });
    const unregisteredLater = tempDir("rdd-cli-sc5-unreg-later-");
    await writeEarlierProject(unregisteredLater, { version: "3.1.0" });
    for (const directory of [unregisteredEarlier, unregisteredEqual, unregisteredLater]) addIntegration(directory, "other-agent");

    const notInitialized = 'rdd: error: the working directory is not an initialized RDD project. Run "rdd init" to start a new project, or "rdd adopt" to attach an existing one.\n';
    const cases: Array<[string, string, number, string, string]> = [
      ["empty", empty, 1, "", notInitialized],
      ["no .rdd", noRdd, 1, "", notInitialized],
      ["invalid manifest", invalid, 1, "", ""],
      ["equal", equal, 0, `Project root: ${equal}\nAlready up to date with methodology 3.0.0. Nothing was changed.\n`, ""],
      ["later", later, 1, "", "rdd: error: the project records methodology 3.1.0, which is later than the bundled methodology 3.0.0; an update never downgrades. Nothing was changed.\n"],
      ["unregistered, earlier", unregisteredEarlier, 1, "", 'rdd: error: the project records the integration "other-agent", and this Toolkit has no adapter for it, so the update cannot proceed. Nothing was changed.\n'],
      ["unregistered, equal", unregisteredEqual, 0, `Project root: ${unregisteredEqual}\nAlready up to date with methodology 3.0.0. Nothing was changed.\n`, ""],
      ["unregistered, later", unregisteredLater, 1, "", "rdd: error: the project records methodology 3.1.0, which is later than the bundled methodology 3.0.0; an update never downgrades. Nothing was changed.\n"],
    ];
    for (const [label, directory, code, stdout, stderr] of cases) {
      const before = stableSnapshot(directory);
      for (const args of [["update"], ["update", "--confirm", ID]]) {
        const outcome = await rdd(args, directory);
        expect(outcome.code, `${label} ${args.join(" ")}`).toBe(code);
        expect(outcome.stdout, `${label} ${args.join(" ")}`).toBe(stdout);
        if (label === "invalid manifest") expect(outcome.stderr).toMatch(/^rdd: error: existing project manifest "\.rdd\/manifest\.json" is invalid: .*; nothing was changed\n$/);
        else expect(outcome.stderr, `${label} ${args.join(" ")}`).toBe(stderr);
      }
      expect(stableSnapshot(directory), label).toEqual(before);
    }
  });

  it("no other command changes an earlier project, and usage errors exit 2 before anything is read", async () => {
    const root = tempDir("rdd-cli-sc5-earlier-");
    await writeEarlierProject(root, { integrations: ["claude-code"] });
    const before = stableSnapshot(root);
    const preview = await rdd(["update"], root);
    const identifier = identifierIn(preview.stdout);
    for (const args of [["init"], ["adopt"], ["adopt", "--confirm"], ["validate"], ["agents"], ["--help"], ["--version"], ["update", "--help"], ["update"], ["update", "--confirm", ID]]) {
      await rdd(args, root);
      expect(stableSnapshot(root), args.join(" ")).toEqual(before);
    }
    for (const args of [["update", "extra"], ["update", "--force"], ["update", "--confirm"], ["update", "--confirm", "XYZ"], ["update", "--confirm", identifier, "--confirm", identifier], ["update", "--cwd="]]) {
      const outcome = await rdd(args, root);
      expect(outcome.code, args.join(" ")).toBe(2);
      expect(outcome.stdout).toBe("");
      expect(outcome.stderr).toContain('Run "rdd update --help" for usage.');
      expect(stableSnapshot(root), args.join(" ")).toEqual(before);
    }
  });

  it("coordination state differing only by letter case: the preview notices it, the confirmation is refused, and nothing is removed", async () => {
    const root = tempDir("rdd-cli-sc5-variant-");
    await writeEarlierProject(root);
    write(root, ".rdd/Update.lock", "someone's\n");
    const before = stableSnapshot(root);
    const preview = await rdd(["update"], root);
    expect(preview.code).toBe(0);
    expect(preview.stdout).toContain('Note: ".rdd/Update.lock" exists. A confirmed update will be refused while it exists; see "rdd update --help".');
    const refused = await rdd(["update", "--confirm", identifierIn(preview.stdout)], root);
    expect(refused.code).toBe(1);
    expect(refused.stdout).toBe("");
    expect(refused.stderr).toBe(
      [
        'rdd: error: a confirmed update cannot start because ".rdd/Update.lock" exists',
        "It may belong to an update that is running now, or remain from an earlier update or from someone else; the Toolkit cannot tell which.",
        'If you are sure that no "rdd update" is running for this project, remove ".rdd/Update.lock" yourself, then run "rdd update" to review what remains.',
        "Nothing was changed.",
        "",
      ].join("\n"),
    );
    expect(stableSnapshot(root)).toEqual(before);
    expect(existsSync(at(root, ".rdd/Update.lock"))).toBe(true);
  });

  it("`rdd update --help` and an empty-directory run leave the project, a sentinel beside it and the home directory unchanged", async () => {
    const parent = tempDir("rdd-cli-sc5-parent-");
    const project = path.join(parent, "project");
    mkdirSync(project);
    write(parent, "sentinel.txt", "sentinel\n");
    const homeBefore = stableSnapshot(home);
    const before = stableSnapshot(parent);
    expect((await rdd(["update", "--help"], project)).code).toBe(0);
    expect((await rdd(["update"], project)).code).toBe(1);
    expect(stableSnapshot(parent)).toEqual(before);
    expect(stableSnapshot(home)).toEqual(homeBefore);
    expect(readdirSync(project)).toEqual([]);
  });
});

/** Records an integration with no registered adapter in the manifest of `root`. */
function addIntegration(root: string, id: string): void {
  const file = at(root, ".rdd/manifest.json");
  const manifest = JSON.parse(readFileSync(file, "utf8")) as { integrations: Array<{ id: string; resources: unknown[] }> };
  manifest.integrations.push({ id, resources: [] });
  manifest.integrations.sort((a, b) => (a.id < b.id ? -1 : 1));
  writeFileSync(file, `${JSON.stringify(manifest, null, 2)}\n`);
}

describe("SC-003: interrupted, killed, recovered", () => {
  it("an interruption is reported and converges; a kill leaves the documented state, which the Toolkit reports and never removes on its own", async () => {
    const reference = await referenceState();
    const handshake = (): string => path.join(tempDir("rdd-cli-sc3-hs-"), "reached");

    // Step 1: SIGINT at file:2.
    const first = await earlierClaudeProject();
    const interrupted = startPausedUpdate(first.root, "file:2", handshake(), first.home, ["--confirm", first.identifier]);
    await interrupted.reached;
    interrupted.child.kill("SIGINT");
    const ended = await finish(interrupted.child);
    expect(ended).toMatchObject({ code: 130, signal: null, stdout: "" });
    const lines = ended.stderr.split("\n");
    expect(lines.slice(0, 2)).toEqual(["rdd: error: update was interrupted", "Changed before the interruption:"]);
    expect(lines.slice(2, 4).every((line) => /^ {2}\S.* {2}replaced$/.test(line))).toBe(true);
    expect(ended.stderr).toContain("The project's methodology files may be a mix of versions until the update is completed. This run wrote no manifest.");
    expect(ended.stderr).toContain('Run "rdd update" again to review what remains.');
    expect(ended.stderr).not.toContain("Left in place:");
    expect(managedState(first.root, first.files).manifest).toBe(first.before.manifest);
    expect(rddEntries(first.root)).toEqual(["manifest.json"]);
    const rerunPreview = await rdd(["update"], first.root);
    expect(rerunPreview.stdout.split("\n").filter((line) => / current +already equal to the bundled file$/.test(line))).toHaveLength(2);
    const rerun = await rdd(["update", "--confirm", identifierIn(rerunPreview.stdout)], first.root);
    expect(rerun.code, rerun.stderr).toBe(0);
    expect(managedState(first.root, first.files)).toEqual(reference);

    // Step 2: the precondition again; SIGKILL at file:2.
    const second = await earlierClaudeProject();
    const killed = startPausedUpdate(second.root, "file:2", handshake(), second.home, ["--confirm", second.identifier]);
    await killed.reached;
    killed.child.kill("SIGKILL");
    expect((await finish(killed.child)).signal).toBe("SIGKILL");
    const state = managedState(second.root, second.files);
    for (const [file, digest] of Object.entries(state.files)) expect([second.before.files[file], reference.files[file]], file).toContain(digest);
    expect(state.manifest).toBe(second.before.manifest);
    expect(rddEntries(second.root)).toContain("update.lock");
    const leftovers = temporaryNames(second.root);
    expect(leftovers.length).toBeGreaterThan(0);

    // Step 3: the preview names the state without guessing, the confirmation is refused and leaves it, and validation lists each temporary file.
    const preview = await rdd(["update"], second.root);
    expect(preview.code).toBe(0);
    expect(preview.stdout).toContain('Note: ".rdd/update.lock" exists. A confirmed update will be refused while it exists; see "rdd update --help".');
    const refused = await rdd(["update", "--confirm", identifierIn(preview.stdout)], second.root);
    expect(refused.code).toBe(1);
    expect(refused.stderr).toContain('a confirmed update cannot start because ".rdd/update.lock" exists');
    expect(rddEntries(second.root)).toContain("update.lock");
    const validated = await rdd(["validate"], second.root);
    for (const name of leftovers) expect(validated.stdout).toContain(`.rdd/${name}`);
    expect(validated.stdout).toContain("the name of a temporary file of rdd init, rdd adopt or rdd update; it may be left over from an earlier run or belong to an operation running now");

    // Step 4: the user removes the lock by hand; both commands work and the state equals the reference.
    rmSync(at(second.root, ".rdd/update.lock"));
    const again = await rdd(["update"], second.root);
    expect(again.code).toBe(0);
    const done = await rdd(["update", "--confirm", identifierIn(again.stdout)], second.root);
    expect(done.code, done.stderr).toBe(0);
    expect(managedState(second.root, second.files)).toEqual(reference);
    // The Toolkit removed none of the killed run's temporary files; `rdd validate` lists them and nothing else does.
    expect(temporaryNames(second.root)).toEqual(leftovers);
    expect(done.stdout + done.stderr).not.toContain(leftovers[0] ?? "no-such-name");
  });
});

describe("SC-004: concurrent confirmed updates, and init and adopt during an update", () => {
  it("while one confirmed run applies: a second is refused at once, a preview only notices, init and adopt write nothing; the first run alone writes", async () => {
    const reference = await referenceState();
    const project = await earlierClaudeProject();
    const scratch = tempDir("rdd-cli-sc4-hs-");
    const release = path.join(scratch, "release");
    const paused = startPausedUpdate(project.root, "file:1", path.join(scratch, "reached"), project.home, ["--confirm", project.identifier], { RDD_FIXTURE_RELEASE: release });
    await paused.reached;
    const during = (args: string[]): Promise<Finished> => exec(binPath, ["--cwd", project.root, ...args], { env: cleanEnv({ HOME: project.home, USERPROFILE: project.home, PATH: "/nonexistent-directory" }) });
    const snapshotDuring = stableSnapshot(project.root);

    const second = await during(["update", "--confirm", project.identifier]);
    expect(second.code).toBe(1);
    expect(second.stdout).toBe("");
    expect(second.stderr).toContain('a confirmed update cannot start because ".rdd/update.lock" exists');
    expect(second.stderr.endsWith("Nothing was changed.\n")).toBe(true);
    const preview = await during(["update"]);
    expect(preview.code).toBe(0);
    expect(preview.stdout).toContain('Note: ".rdd/update.lock" exists.');
    // init and adopt, traced: they report the project initialized and write nothing.
    const writesOf = async (args: string[]): Promise<{ result: Finished; writes: string[] }> => {
      const file = path.join(tempDir("rdd-cli-sc4-trace-"), "trace.jsonl");
      const result = await exec(process.execPath, ["--import", fsTracePath, binPath, "--cwd", project.root, ...args], {
        env: cleanEnv({ HOME: project.home, USERPROFILE: project.home, PATH: "/nonexistent-directory", RDD_FS_TRACE: file }),
        viaNode: false,
      });
      const lines = existsSync(file) ? readFileSync(file, "utf8").trim().split("\n").filter((l) => l !== "").map((l) => JSON.parse(l) as { operation: string; flags?: number | string | null }) : [];
      const mutating = /^(appendFile|chmod|copyFile|link|mkdir|rename|rm|rmdir|symlink|truncate|unlink|utimes|writeFile|createWriteStream)(Sync)?$/;
      return { result, writes: lines.filter((l) => mutating.test(l.operation) || (/^open(Sync)?$/.test(l.operation) && typeof l.flags === "number" && (l.flags & 0o3) !== 0)).map((l) => l.operation) };
    };
    for (const args of [["init"], ["init", "--agent", "claude-code"], ["adopt", "--confirm"]]) {
      const outcome = await writesOf(args);
      expect(outcome.writes, args.join(" ")).toEqual([]);
      expect([0, 1], args.join(" ")).toContain(outcome.result.code);
      // Adding an integration while the project is still at the earlier methodology version is refused for that reason (Story v3/002, FR-006).
      expect(outcome.result.stdout + outcome.result.stderr, args.join(" ")).toMatch(args.includes("--agent") ? /run "rdd update" first/ : /already initialized/i);
    }
    expect(stableSnapshot(project.root)).toEqual(snapshotDuring);
    expect(rddEntries(project.root)).toContain("update.lock");

    // Step 3: release the paused run: it completes and reports exactly the files it wrote.
    writeFileSync(release, "go");
    const finished = await finish(paused.child);
    expect(finished.code, finished.stderr).toBe(0);
    expect(finished.stderr).toBe("");
    const changedRows = finished.stdout.slice(finished.stdout.indexOf("Changed:\n")).split("\n").slice(1).filter((line) => / {2}(created|replaced)$/.test(line));
    expect(changedRows.length).toBeGreaterThan(1);
    expect(managedState(project.root, project.files)).toEqual(reference);
    expect(rddEntries(project.root)).toEqual(["manifest.json"]);

    // Step 4: the same confirmation now finds an updated project.
    const again = await rdd(["update", "--confirm", project.identifier], project.root);
    expect(again).toEqual({ code: 0, signal: null, stdout: `Project root: ${project.root}\nAlready up to date with methodology 3.0.0. Nothing was changed.\n`, stderr: "" });
  });
});

describe("SC-006 (Story v2/006, slice 5, VC-12, FR-028, AC-028): the captured 2.1.0 project is brought to 3.0.0 by the existing report and confirmation", () => {
  const CANONICAL = "@AGENTS.md\n@DEVELOPMENT_METHODOLOGY.md\n@PRODUCT_METHODOLOGY.md\n@TEST_METHODOLOGY.md\n";

  it("adds no command and no option, previews without writing, updates only managed files, leaves every Knowledge document as it was and is then up to date", async () => {
    const project = loadHistoricalProject(WITH_INTEGRATION_2_1_0);
    expect(authenticate(project, { methodologyVersion: "2.1.0", integrations: ["claude-code"], pointer: CANONICAL })).toEqual([]);
    const root = tempDir("rdd-cli-sc6-");
    materializeHistoricalProject(project, root);
    // Knowledge documents of every kind the update must leave alone (it reads none of them).
    write(root, "knowledge/fundamental/product.md", "# Product\n\nA fact.\n");
    write(root, "knowledge/ongoing/v1/v1.md", versionHubDocument("v1"));
    write(root, "knowledge/ongoing/v1/ISSUES.md", emptyRegistry());
    write(root, "knowledge/ongoing/v1/RELEASE-BLOCKERS.md", emptyRegistry());
    write(root, "knowledge/ongoing/v1/stories/001-a/001-a.md", storyHubDocument("001-a"));
    const knowledgeBefore = snapshot(at(root, "knowledge"));

    // No new command, and no new option of `update` (the help is the existing one).
    const help = await rdd(["--help"]);
    const commands = help.stdout.slice(help.stdout.indexOf("Commands:\n") + "Commands:\n".length, help.stdout.indexOf("\nRun \"rdd <command> --help\"")).split("\n").map((line) => line.trim().split(/\s+/)[0] ?? "").filter((name) => name !== "");
    expect(commands).toEqual(["adopt", "agent", "agents", "init", "studio", "update", "validate"]);
    const updateHelp = await rdd(["update", "--help"]);
    const options = updateHelp.stdout.slice(updateHelp.stdout.indexOf("\nOptions:\n") + "\nOptions:\n".length, updateHelp.stdout.indexOf("\nGlobal options:"));
    expect(options.trim().split("\n").map((line) => line.trim().split(/\s+/)[0])).toEqual(["--confirm"]);

    const before = stableSnapshot(root);
    const preview = await rdd(["--cwd", root, "update"]);
    expect(preview.code, preview.stderr).toBe(0);
    expect(stableSnapshot(root)).toEqual(before);
    expect(preview.stdout.split("\n").slice(0, 2)).toEqual([`Project root: ${root}`, "Methodology: project 2.1.0, bundled 3.0.0"]);
    expect(preview.stdout).toContain("Counts: 15 replace, 1 create, 3 current, 0 keep, 0 leave, 0 retire, 0 conflict, 1 directories to create\n");
    expect(preview.stdout).toMatch(/\n {2}DEVELOPMENT_METHODOLOGY\.md +governing +replace /);
    expect(preview.stdout).toMatch(/\n {2}\.claude\/skills\/rdd-migrate\/SKILL\.md +skill \(claude-code\) +replace /);
    expect(preview.stdout).toMatch(/\n {2}TEST_METHODOLOGY\.md +governing +replace /);
    // 2.3.0 adds one Skill and changes the constitution template (the counts above: one created); 2.4.0 changes TEST_METHODOLOGY.md, so it is replaced
    expect(preview.stdout).toMatch(/\n {2}\.claude\/skills\/rdd-rename-version\/SKILL\.md +skill \(claude-code\) +create /);
    expect(preview.stdout).toMatch(/\n {2}AGENTS\.md +template +replace /);

    const identifier = identifierIn(preview.stdout);
    expect(identifier).toMatch(/^[0-9a-f]{64}$/);
    const applied = await rdd(["--cwd", root, "update", "--confirm", identifier]);
    expect(applied.code, applied.stderr).toBe(0);
    expect(applied.stdout).toMatch(/^Updated: methodology 2\.1\.0 to 3\.0\.0: 15 replaced, 1 created, 3 current, 0 kept, 0 not managed\.$/m);

    const manifest = await readProjectManifest(root);
    if (manifest.status !== "valid") throw new Error("expected a valid manifest");
    expect(manifest.manifest.methodologyVersion).toBe("3.0.0");
    for (const resource of await listMethodologyResources()) expect(readFileSync(at(root, resource.path)).equals(Buffer.from(await readMethodologyResource(resource.path))), resource.path).toBe(true);
    expect(readFileSync(at(root, "CLAUDE.md"), "utf8")).toBe(CANONICAL);
    // The Knowledge documents, by type, size and digest, are exactly as they were.
    expect(snapshot(at(root, "knowledge"))).toEqual(knowledgeBefore);
    expect(rddNames(root)).toEqual(["manifest.json"]);
    expect(temporaryNames(root)).toEqual([]);

    const again = await rdd(["--cwd", root, "update"]);
    expect(again).toEqual({ code: 0, signal: null, stdout: `Project root: ${root}\nAlready up to date with methodology 3.0.0. Nothing was changed.\n`, stderr: "" });
    expect((await rdd(["--cwd", root, "validate"])).code).toBe(0);
  });
});
