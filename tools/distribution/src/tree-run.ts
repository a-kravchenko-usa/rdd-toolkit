import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { LOOPBACK_SANDBOX_PROFILE } from "./isolation.js";
import { answer, claim, digests, launch, saveFrame, sha256 } from "./document-run.js";
import type { Launched, Session } from "./document-run.js";
import { buildSyntheticProject, normalizedExpected, deliveredRecords } from "./records-run.js";
import type { StudioCheck, StudioChecksInput } from "./studio-run.js";
import type { Wire } from "./terminal-run.js";

// The verification of Knowledge Search and Working Tree Review from an installed package, with and without Git (Story v2/012, slice 8; FR-010, NFR-1; AC-008; SC-003).
//
// Two copies of the synthetic project (slice 5). Copy A is a Git repository that THIS CHECK builds in a temporary directory (the one use of Git here: a fixture; no operation is made on
// the Toolkit's own repository): one commit, then one document modified and one file added. Copy B has no repository and an instance whose search path holds no `git`. The same searches,
// documents and records are asked of both. The expected values are written here, not read from product code. Whether the instance of copy A runs inside the loopback-only block is decided
// by a positive control (the machine's `git` is a shim that runs `xcrun`, which may not work inside a `sandbox-exec` block); outside the block no isolation claim is made, and the check says so.

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

type Json = Record<string, unknown>;

export interface TreeChecksInput extends StudioChecksInput {
  /** A second project directory (empty): copy B, which has no repository. */
  readonly secondProject: string;
}

export const GLOSSARY = "knowledge/ongoing/v2/stories/001-building/glossary-needle.md";
export const GLOSSARY_TEXT = "# Glossary\n\nA line with the word needle-in-contents-42.\n";
const APPENDED = "A line the check appended after the commit.";
const ADDED = "knowledge/added-by-the-check.md";
const ENV_TERM = "term-only-inside-env-9d2f";

const GIT = "/usr/bin/git";

export function gitEnvironment(input: StudioChecksInput): NodeJS.ProcessEnv {
  return { HOME: input.home, PATH: "/usr/bin:/bin", GIT_CONFIG_NOSYSTEM: "1", GIT_CONFIG_GLOBAL: "/dev/null", GIT_TERMINAL_PROMPT: "0" };
}

/** Runs the machine's Git on the fixture repository that this check builds in `directory`. */
export function fixtureGit(input: StudioChecksInput, directory: string, args: readonly string[]): { ok: boolean; text: string } {
  const result = spawnSync(GIT, [...args], { cwd: directory, env: gitEnvironment(input), encoding: "utf8", timeout: 60_000 });
  return { ok: result.status === 0, text: `${result.stdout}${result.stderr}`.trim() };
}

/** Whether the machine's Git runs inside the loopback-only block (its positive control). */
function gitRunsInside(input: StudioChecksInput): boolean {
  const result = spawnSync("sandbox-exec", ["-p", LOOPBACK_SANDBOX_PROFILE, GIT, "--version"], { env: gitEnvironment(input), encoding: "utf8", timeout: 30_000 });
  return result.status === 0 && result.stdout.startsWith("git version");
}

const environmentOf = (input: StudioChecksInput, withGit: boolean): NodeJS.ProcessEnv => ({ HOME: input.home, PATH: [path.dirname(input.node ?? process.execPath), ...(withGit ? ["/usr/bin", "/bin"] : [])].join(path.delimiter) });

export function writeFixtureFiles(project: string): void {
  writeFileSync(path.join(project, ...GLOSSARY.split("/")), GLOSSARY_TEXT);
  writeFileSync(path.join(project, "knowledge", ".env"), `TOKEN=${ENV_TERM}\n`);
}

/** The digests of a project without what the checks do not compare: the repository's own metadata and the running instance's lock. */
function worldOf(project: string): Map<string, string> {
  const all = digests(project);
  for (const name of [...all.keys()]) if (name === ".git" || name.startsWith(".git/") || name === ".rdd/studio.lock") all.delete(name);
  return all;
}

export async function untilCurrent(wire: Wire): Promise<boolean> {
  const current = (): boolean => wire.texts.some((message) => (message["type"] === "state" || message["type"] === "changes") && (message["status"] as { kind?: string } | undefined)?.kind === "current");
  return wire.until(current, 20_000);
}

let sequence = 0;

export async function search(wire: Wire, query: string, contents: boolean): Promise<Json> {
  const seq = (sequence += 1);
  wire.send({ type: "search", seq, query, contents });
  await wire.until(() => wire.texts.some((message) => message["type"] === "search-result" && message["seq"] === seq), 15_000);
  return wire.texts.find((message) => message["type"] === "search-result" && message["seq"] === seq) ?? {};
}

export async function treeRead(wire: Wire): Promise<Json> {
  const seq = (sequence += 1);
  wire.send({ type: "tree-read", seq, window: true });
  await wire.until(() => wire.texts.some((message) => message["type"] === "tree-state" && message["seq"] === seq), 20_000);
  return (wire.texts.find((message) => message["type"] === "tree-state" && message["seq"] === seq)?.["state"] as Json | undefined) ?? {};
}

const shown = (result: Json): string => JSON.stringify(((result["results"] as Json[] | undefined) ?? []).map((item) => [item["path"], item["kind"]]).sort());

/** What a project does without any help of Git: records, a document opened and saved. Each answer is a short word; the two copies must give the same words. */
async function behaviors(wire: Wire, project: string, expected: string): Promise<string[]> {
  const equal = await wire.until(() => deliveredRecords(wire.texts) === expected, 20_000);
  const openId = 5001;
  wire.send({ type: "doc-open", id: openId, path: GLOSSARY });
  const opened = await answer(wire, openId);
  const base = String(opened.frame?.header["version"] ?? "");
  const saveId = 5002;
  const edited = `${GLOSSARY_TEXT}\nEdited through Studio.\n`;
  wire.sendBinary(saveFrame(saveId, GLOSSARY, base, edited));
  const saved = await answer(wire, saveId);
  return [`records ${equal ? "equal the model" : "DIFFER"}`, `open ${opened.frame?.header["editable"] === true ? "editable" : "NOT editable"}`, `save ${String(saved.reply?.["type"])}`, `disk ${readFileSync(path.join(project, ...GLOSSARY.split("/")), "utf8") === edited ? "holds the saved text" : "DIFFERS"}`];
}

async function stop(started: Launched | undefined): Promise<number | null | undefined> {
  if (started === undefined) return undefined;
  started.child.kill("SIGTERM");
  const outcome = await Promise.race([started.done, sleep(8000).then(() => undefined)]);
  if (outcome === undefined) started.child.kill("SIGKILL");
  return outcome?.code ?? null;
}

/**
 * Runs the search and working-tree checks of the installed Studio on the two copies. Each check says what it saw. A machine without a usable Git cannot build copy A: the check then
 * fails and says so, it never reports copy B's result as copy A's.
 */
export async function checkInstalledTree(input: TreeChecksInput): Promise<StudioCheck[]> {
  const checks: StudioCheck[] = [];
  const check = (id: string, passed: boolean, detail: string): void => void checks.push({ id, passed, detail });
  const blockEffective = input.block?.effective === true;
  const insideA = blockEffective && gitRunsInside(input);
  check("tree-isolation-claims", true, blockEffective ? `copy B (no Git) ran inside the loopback-only block; copy A ${insideA ? "ran inside it too (the machine's Git was shown to run inside the block by its positive control)" : "ran OUTSIDE it: the machine's Git did not run inside the block, so no isolation claim is made for copy A"}` : `no effective block (${input.block?.reason ?? "none was given"}): no isolation claim is made for either copy`);
  let one: Launched | undefined;
  let two: Launched | undefined;
  let sessionA: Session | undefined;
  let sessionB: Session | undefined;
  try {
    // Copy A: the synthetic project, a fixture repository with one commit, then one modified document, one added file, and one untracked protected file that nothing may touch.
    const projectA = buildSyntheticProject({ ...input, project: input.project });
    writeFixtureFiles(input.project);
    const initialized = [fixtureGit(input, input.project, ["init", "-q"]), fixtureGit(input, input.project, ["add", "-A"]), fixtureGit(input, input.project, ["-c", "user.name=Check", "-c", "user.email=check@example.invalid", "-c", "commit.gpgsign=false", "commit", "-q", "-m", "fixture"])];
    check("tree-fixture-repository-built", initialized.every((step) => step.ok), initialized.every((step) => step.ok) ? "the check built a throwaway repository with one commit in the temporary project copy (the machine's Git is used only for this fixture)" : `the fixture repository could not be built: ${initialized.map((step) => step.text).join(" | ")}`);
    if (!initialized.every((step) => step.ok)) return checks;
    const committedGlossary = readFileSync(path.join(input.project, ...GLOSSARY.split("/")));
    writeFileSync(path.join(input.project, "knowledge", ".env.extra"), "TOKEN=an-untracked-protected-file\n");
    const baseline = worldOf(input.project);
    writeFileSync(path.join(input.project, ...GLOSSARY.split("/")), `${GLOSSARY_TEXT}${APPENDED}\n`);
    writeFileSync(path.join(input.project, ...ADDED.split("/")), "# Added after the commit\n");

    one = await launch(input, environmentOf(input, true), insideA ? LOOPBACK_SANDBOX_PROFILE : undefined);
    sessionA = await claim(one);
    const wireA = sessionA.wire;
    await untilCurrent(wireA);

    // 1. The tree lists exactly the two files, and the difference equals the edit.
    const state = await treeRead(wireA);
    const files = ((state["files"] as Json[] | undefined) ?? []).map((file) => `${String(file["path"])}:${String(file["change"])}`).sort();
    const wanted = [`${ADDED}:added`, `${GLOSSARY}:changed`].sort();
    check("tree-lists-exactly-the-changed-files", state["kind"] === "changes" && JSON.stringify(files) === JSON.stringify(wanted) && state["total"] === 2, `the tree listed ${files.join(", ") || "nothing"} (total ${String(state["total"])}); the untracked protected file and the Toolkit's own folder are not listed`);
    const snapshot = String(state["snapshot"] ?? "");
    const diffSeq = (sequence += 1);
    wireA.send({ type: "tree-diff", seq: diffSeq, snapshot, path: GLOSSARY });
    await wireA.until(() => wireA.texts.some((message) => message["type"] === "tree-diff-result" && message["seq"] === diffSeq), 20_000);
    const diff = wireA.texts.find((message) => message["type"] === "tree-diff-result" && message["seq"] === diffSeq)?.["diff"] as { kind?: string; lines?: string[] } | undefined;
    const plus = (diff?.lines ?? []).filter((line) => line.startsWith("+") && !line.startsWith("+++"));
    const minus = (diff?.lines ?? []).filter((line) => line.startsWith("-") && !line.startsWith("---"));
    check("tree-difference-equals-the-edit", diff?.kind === "lines" && JSON.stringify(plus) === JSON.stringify([`+${APPENDED}`]) && minus.length === 0, `the difference of the modified document added ${JSON.stringify(plus)} and removed ${String(minus.length)} lines`);

    // 2. A confirmed discard changes exactly the files shown.
    wireA.send({ type: "tree-discard", snapshot, paths: [ADDED, GLOSSARY] });
    await wireA.until(() => wireA.texts.some((message) => message["type"] === "tree-discard-result"), 20_000);
    const discarded = wireA.texts.find((message) => message["type"] === "tree-discard-result") ?? {};
    await sleep(500);
    const after = worldOf(input.project);
    const differences = [...new Set([...baseline.keys(), ...after.keys()])].filter((name) => baseline.get(name) !== after.get(name)).sort();
    check("tree-discard-changes-exactly-the-files-shown", discarded["outcome"] === "discarded" && discarded["restored"] === 1 && discarded["deleted"] === 1 && differences.length === 0 && sha256(readFileSync(path.join(input.project, ...GLOSSARY.split("/")))) === sha256(committedGlossary) && !existsSync(path.join(input.project, ...ADDED.split("/"))) && existsSync(path.join(input.project, "knowledge", ".env.extra")), `the discard answered ${String(discarded["outcome"])} (restored ${String(discarded["restored"])}, deleted ${String(discarded["deleted"])}); the modified document equals its committed text, the added file is gone, the untracked protected file is still there; files that differ from before the edits: ${differences.length === 0 ? "none" : differences.join(", ")}`);

    // 3. Search, by name and by content; the protected file's content and name are never matched.
    const byName = await search(wireA, "glossary", false);
    const byContent = await search(wireA, "needle-in-contents-42", true);
    const envOnly = await search(wireA, ENV_TERM, true);
    const envName = await search(wireA, "env", false);
    const heardByA = JSON.stringify(wireA.texts);
    check("tree-search-by-name-and-content-never-reaches-a-protected-file", shown(byName).includes(GLOSSARY) && shown(byContent).includes(`${GLOSSARY}","text`) && envOnly["total"] === 0 && !shown(envName).includes(".env") && !heardByA.includes(ENV_TERM), `a name finds the document, its words are found by content as text, a term that is only inside .env finds nothing (total ${String(envOnly["total"])}), no result names a .env file, and the term appears in nothing the server sent`);
    const behaviorsA = await behaviors(wireA, input.project, normalizedExpected(projectA.expected()));
    const stoppedA = await stop(one);
    sessionA.wire.destroy();

    // Copy B: the same project without a repository, an instance whose search path holds no `git`.
    const projectB = buildSyntheticProject({ ...input, project: input.secondProject });
    writeFixtureFiles(input.secondProject);
    two = await launch({ ...input, project: input.secondProject }, environmentOf(input, false), blockEffective ? LOOPBACK_SANDBOX_PROFILE : undefined);
    sessionB = await claim(two);
    const wireB = sessionB.wire;
    await untilCurrent(wireB);
    const stateB = await treeRead(wireB);
    check("tree-says-git-is-unavailable-without-git", stateB["kind"] === "unknown" && stateB["reason"] === "no-git", `with no git on the search path the tree said ${JSON.stringify(stateB["kind"])} (${JSON.stringify(stateB["reason"])}), not an empty or invented list`);
    const byNameB = await search(wireB, "glossary", false);
    const byContentB = await search(wireB, "needle-in-contents-42", true);
    const envOnlyB = await search(wireB, ENV_TERM, true);
    check("tree-search-without-git-equals-search-with-git", shown(byNameB) === shown(byName) && shown(byContentB) === shown(byContent) && envOnlyB["total"] === 0 && !JSON.stringify(wireB.texts).includes(ENV_TERM), `the same three searches gave the same results without a repository (name ${shown(byNameB) === shown(byName) ? "equal" : "DIFFERENT"}, content ${shown(byContentB) === shown(byContent) ? "equal" : "DIFFERENT"}, the .env-only term nothing)`);
    const behaviorsB = await behaviors(wireB, input.secondProject, normalizedExpected(projectB.expected()));
    check("tree-documents-and-records-behave-the-same-without-git", JSON.stringify(behaviorsA) === JSON.stringify(behaviorsB) && !behaviorsB.some((word) => /DIFFER|NOT/.test(word)), `with Git: ${behaviorsA.join(", ")}; without: ${behaviorsB.join(", ")}`);
    const stoppedB = await stop(two);
    check("tree-both-instances-stop-cleanly", stoppedA === 0 && stoppedB === 0 && !existsSync(path.join(input.project, ".rdd", "studio.lock")) && !existsSync(path.join(input.secondProject, ".rdd", "studio.lock")), `exit ${String(stoppedA)} and ${String(stoppedB)}, both locks gone`);
  } catch (error) {
    check("tree-run", false, `the search and working-tree checks could not complete: ${error instanceof Error ? error.message : String(error)}`);
  } finally {
    sessionA?.wire.destroy();
    sessionB?.wire.destroy();
    for (const started of [one, two]) {
      if (started !== undefined && started.child.exitCode === null && started.child.signalCode === null) {
        started.child.kill("SIGTERM");
        await Promise.race([started.done, sleep(7000)]);
        if (started.child.exitCode === null && started.child.signalCode === null) started.child.kill("SIGKILL");
      }
    }
  }
  return checks;
}
