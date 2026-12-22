import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, symlinkSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { answer, claim, digests, launch, saveFrame, sha256 } from "./document-run.js";
import type { Launched, Session } from "./document-run.js";
import { commandEnvironment, dispatch, prepareStandIn } from "./commands-run.js";
import type { StandIn } from "./commands-run.js";
import { buildSyntheticProject, deliveredRecords, DEVELOPMENT_VERSION, editRecord, normalizedExpected, PATHS, READY_STORY } from "./records-run.js";
import type { SyntheticProject } from "./records-run.js";
import type { StudioCheck, StudioChecksInput } from "./studio-run.js";
import { fixtureGit, GLOSSARY, GLOSSARY_TEXT, search, treeRead, untilCurrent, writeFixtureFiles } from "./tree-run.js";
import { httpGet } from "./terminal-run.js";
import type { Wire } from "./terminal-run.js";

// One continuous installed session ends clean, and a killed one is recoverable (Story v2/012, slice 9; AC-009, FR-004, FR-006, FR-011; NFR-1; SC-004).
//
// ONE project and ONE instance run a condensed sequence of the earlier passes (a refused foreign origin, records, an external change, a command to the stand-in, a terminal running
// `sleep 300`, a document save, the working tree, a release, an archive refusal, a search); then SIGTERM, with process tables, the lock, the save temporaries and a temporary
// directory of the instance's own listed before and after. A SECOND run kills an instance with SIGKILL instead: whatever the kill left is RECORDED FIRST, with its identity (PID, command,
// parent, start time and working directory), and is never reported as clean; a new instance on the same project must start and serve it; and only then does the check perform a
// CONTROLLED CLEANUP of exactly the processes it owns (those recorded as descendants of the instances it started, re-identified by PID, start time and command before each is stopped), so that
// the scenario itself leaves nothing behind. A survivor that the check does not own is never stopped and is reported. Outside the loopback-only block (the sequence includes a command and a
// terminal): no isolation claim is made.

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

export interface Process {
  readonly pid: number;
  readonly parent: number;
  readonly state: string;
  readonly started: string;
  readonly command: string;
}

/** The machine's process table: `/bin/ps` lists every process of this user and others; only those relevant to a check are ever kept. */
export function processTable(): Process[] {
  // The C locale, whatever the caller's is: under a UTF-8 locale `ps` prints a command line's non-ASCII bytes as they are, not in the `M-` notation
  // `projectFragments` is written for, and another language would change `lstart` so that no line is read.
  const result = spawnSync("/bin/ps", ["-axww", "-o", "pid=,ppid=,stat=,lstart=,command="], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, env: { ...process.env, LC_ALL: "C" } });
  const found: Process[] = [];
  for (const line of result.stdout.split("\n")) {
    const match = /^\s*(\d+)\s+(\d+)\s+(\S+)\s+(\w{3} \w{3}\s+\d+ \d\d:\d\d:\d\d \d{4})\s+(.*)$/.exec(line);
    if (match !== null) found.push({ pid: Number(match[1]), parent: Number(match[2]), state: match[3] as string, started: match[4] as string, command: match[5] as string });
  }
  return found;
}

/** Every process whose parent chain, in `table`, reaches `root` (the root itself excluded). */
export function descendantsOf(table: readonly Process[], root: number): Process[] {
  const wanted = new Set<number>([root]);
  const found: Process[] = [];
  for (let changed = true; changed; ) {
    changed = false;
    for (const candidate of table) {
      if (!wanted.has(candidate.pid) && wanted.has(candidate.parent)) {
        wanted.add(candidate.pid);
        found.push(candidate);
        changed = true;
      }
    }
  }
  return found;
}

/** Whether the very process described is still alive (same PID, same start time, same command; a zombie is gone). */
const isAlive = (table: readonly Process[], process_: Process): boolean => table.some((candidate) => candidate.pid === process_.pid && candidate.started === process_.started && candidate.command === process_.command && !candidate.state.startsWith("Z"));

/** The working directory of a process, best effort (`lsof`), or `unknown`. */
function workingDirectoryOf(pid: number): string {
  const result = spawnSync("/usr/sbin/lsof", ["-a", "-p", String(pid), "-d", "cwd", "-Fn"], { encoding: "utf8", timeout: 10_000 });
  return /^n(.*)$/m.exec(result.stdout)?.[1] ?? "unknown";
}

const describe = (process_: Process, present: readonly Process[]): string => `PID ${String(process_.pid)}, parent ${String(present.find((candidate) => candidate.pid === process_.pid)?.parent ?? process_.parent)}, started ${process_.started}, working directory ${workingDirectoryOf(process_.pid)}, command ${JSON.stringify(process_.command.slice(0, 120))}`;

/**
 * How a process listing can name a project. `ps` prints every non-ASCII byte of a command line in its `M-` notation, and the roots of this suite are named with non-ASCII characters on
 * purpose, so a literal path never matches. Besides the literal path, a project is therefore recognized by an ASCII fragment that `ps` prints unchanged: the random suffix of its parent
 * folder's name and the project folder (`<suffix>/<folder>`). The suffix is unique to the run, so the fragment names this project and no other process.
 */
export function projectFragments(project: string): string[] {
  const fragments = [project];
  const suffix = path.basename(path.dirname(project)).split(/\s+/).at(-1) ?? "";
  if (/^[A-Za-z0-9]{6,}$/.test(suffix)) fragments.push(`${suffix}/${path.basename(project)}`);
  return fragments;
}

export const namesPath = (process_: Process, fragments: readonly string[]): boolean => fragments.some((candidate) => process_.command.includes(candidate));

function filesBeneath(root: string): string[] {
  const found: string[] = [];
  const walk = (directory: string): void => {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const full = path.join(directory, entry.name);
      if (entry.isDirectory() && !entry.isSymbolicLink()) walk(full);
      else found.push(full);
    }
  };
  walk(root);
  return found;
}

export interface SessionChecksInput extends StudioChecksInput {
  /** A seam of the CHECK, never of the product: after the SIGTERM ending the check itself starts a process that names the project path and leaves it, to show that the check fails when something is left. */
  readonly leaveProcessAfterStop?: boolean;
}

interface Terminal {
  readonly id: string;
}

async function openTerminal(wire: Wire): Promise<Terminal> {
  const seen = wire.texts.filter((message) => message["type"] === "create-result").length;
  wire.send({ type: "create", cols: 100, rows: 30 });
  await wire.until(() => wire.texts.filter((message) => message["type"] === "create-result").length > seen);
  const result = wire.texts.filter((message) => message["type"] === "create-result")[seen] ?? {};
  if (result["outcome"] !== "created") throw new Error(`a terminal was not created: ${JSON.stringify(result)}`);
  const id = result["id"] as string;
  wire.send({ type: "attach", session: id });
  return { id };
}

async function waitForFile(file: string, ms = 10_000): Promise<string | undefined> {
  for (let waited = 0; waited < ms; waited += 20) {
    if (existsSync(file) && readFileSync(file, "utf8").trim() !== "") return readFileSync(file, "utf8").trim();
    await sleep(20);
  }
  return undefined;
}

export async function checkInstalledSession(input: SessionChecksInput): Promise<StudioCheck[]> {
  const checks: StudioCheck[] = [];
  const check = (id: string, passed: boolean, detail: string): void => void checks.push({ id, passed, detail });
  check("session-outside-the-network-block", true, "these checks run without the network block: the sequence includes a command and a terminal, and a terminal lists its processes with /bin/ps, which macOS refuses to run inside a sandbox-exec block; no isolation claim is made for them, and the blocked passes' claims are not extended to this one");
  const work = realpathSync(mkdtempSync(path.join(os.tmpdir(), "rdd-session-check-")));
  const instanceTemporary = path.join(work, "instance-tmp");
  mkdirSync(instanceTemporary);
  const standIn = prepareStandIn(input.node ?? process.execPath);
  const owned: Process[] = [];
  const leftovers: Array<{ kill: () => void }> = [];
  let synthetic: SyntheticProject | undefined;
  let started: Launched | undefined;
  let session: Session | undefined;
  const project = input.project;
  const names = (): string[] => [...projectFragments(project), ...(existsSync(project) ? projectFragments(realpathSync(project)) : [])];
  const remember = (list: readonly Process[]): void => {
    for (const item of list) if (!owned.some((known) => known.pid === item.pid && known.started === item.started)) owned.push(item);
  };
  try {
    // The project: the synthetic project (slice 5) and a fixture repository with one commit (for the working tree). The home is the terminal's: no start-up files.
    synthetic = buildSyntheticProject(input);
    writeFixtureFiles(project);
    const prepared = [fixtureGit(input, project, ["init", "-q"]), fixtureGit(input, project, ["add", "-A"]), fixtureGit(input, project, ["-c", "user.name=Check", "-c", "user.email=check@example.invalid", "-c", "commit.gpgsign=false", "commit", "-q", "-m", "fixture"])];
    if (!prepared.every((step) => step.ok)) throw new Error(`the fixture repository could not be built: ${prepared.map((step) => step.text).join(" | ")}`);
    symlinkSync("/dev/null", path.join(input.home, ".zsh_history"));
    const environment = { ...commandEnvironment(input, standIn), TMPDIR: instanceTemporary };
    const before = digests(project);
    const tableBefore = processTable();

    // ------------------------------------------------------------------------------------------------------------------ the first run: the condensed sequence, then SIGTERM
    started = await launch(input, environment, undefined);
    session = await claim(started);
    const wire = session.wire;
    await untilCurrent(wire);
    const model = synthetic;
    const expectedNow = (): string => normalizedExpected(model.expected());
    const records = async (): Promise<boolean> => wire.until(() => deliveredRecords(wire.texts) === expectedNow(), 20_000);

    const foreign = await httpGet(started.port, "/api/project", ["Origin: http://evil.example", `Cookie: ${started.cookie}`]);
    check("session-foreign-origin-refused", foreign.status === 403, `a request with another origin, with a valid session: ${String(foreign.status)}`);
    check("session-records-delivered", await records(), "the delivered records equal the values the check wrote");

    editRecord(project, PATHS.buildingHub, "| 5. Implement | In Progress | |", "| 5. Implement | Awaiting Approval | |");
    const development = model.versions[1];
    if (development === undefined) throw new Error("the synthetic project has no development version");
    (development.stories[0] as { stages: readonly string[] }).stages = ["Completed", "Completed", "Skipped", "Completed", "Awaiting Approval", "Not Started"];
    check("session-external-change-delivered", await records(), "an external edit of a Story stage was delivered without a restart");

    const command = await dispatch(wire, "rdd-plan", { kind: "story", path: READY_STORY }, "001-building");
    await wire.until(() => standIn.starts().length >= 1, 15_000);
    check("session-command-reached-the-stand-in", command?.["outcome"] === "started" && standIn.starts()[0]?.argv.at(-1) === "/rdd-plan 001-building", `the stand-in was started ${String(standIn.starts().length)} time with ${JSON.stringify(standIn.starts()[0]?.argv.at(-1))}`);

    const terminal = await openTerminal(wire);
    await sleep(700);
    const pidFile = path.join(work, "sleeper.pid");
    wire.send({ type: "input", session: terminal.id, data: `sh -c 'echo $$ > ${pidFile}; exec sleep 300'\n` });
    const sleeper = Number((await waitForFile(pidFile)) ?? 0);
    check("session-terminal-runs-sleep-300", sleeper > 0 && processTable().some((candidate) => candidate.pid === sleeper), `a terminal runs sleep 300 as PID ${String(sleeper)}`);

    const documentId = 7001;
    wire.send({ type: "doc-open", id: documentId, path: GLOSSARY });
    const opened = await answer(wire, documentId);
    const edited = `${GLOSSARY_TEXT}\nEdited in the continuous session.\n`;
    wire.sendBinary(saveFrame(7002, GLOSSARY, String(opened.frame?.header["version"] ?? ""), edited));
    const saved = await answer(wire, 7002);
    check("session-document-saved", saved.reply?.["type"] === "doc-saved" && readFileSync(path.join(project, ...GLOSSARY.split("/")), "utf8") === edited && sha256(Buffer.from(edited)) === saved.reply["version"], "a document was saved with its loaded version and the disk holds the edited text");

    const state = await treeRead(wire);
    const files = ((state["files"] as Array<Record<string, unknown>> | undefined) ?? []).map((file) => `${String(file["path"])}:${String(file["change"])}`).sort();
    check("session-working-tree-lists-the-edits", state["kind"] === "changes" && JSON.stringify(files) === JSON.stringify([`${PATHS.buildingHub}:changed`, `${GLOSSARY}:changed`].sort()), `the tree lists ${files.join(", ") || "nothing"}`);

    editRecord(project, PATHS.v2Hub, "- **Status:** In Development", "- **Status:** Released");
    development.status = "Released";
    const released = await records();
    const newStory = await dispatch(wire, "rdd-specify", { kind: "stories", path: `${DEVELOPMENT_VERSION}/stories` }, "a Story for the archive", 15_000);
    wire.sendBinary(saveFrame(7003, GLOSSARY, String(saved.reply?.["version"] ?? ""), "# refused\n"));
    const refusedSave = await answer(wire, 7003);
    check("session-release-delivered-and-archive-refuses", released && newStory?.["outcome"] === "refused" && newStory["reason"] === "version-not-in-development" && refusedSave.reply?.["type"] === "doc-cannot-save" && refusedSave.reply["reason"] === "released-version" && standIn.starts().length === 1 && readFileSync(path.join(project, ...GLOSSARY.split("/")), "utf8") === edited, "the release was delivered; a New Story was refused, a save was answered read-only, the file kept its saved text, and the stand-in was not started again");

    const found = await search(wire, "glossary", false);
    check("session-search-finds-the-document", JSON.stringify(found["results"] ?? []).includes(GLOSSARY), `a search by name found ${String(found["total"])} result(s) including the document`);

    // ---- SIGTERM: everything this instance started must end with it.
    const tableRunning = processTable();
    const instance = tableRunning.find((candidate) => candidate.pid === started?.child.pid);
    const family = descendantsOf(tableRunning, started.child.pid ?? -1);
    remember(family);
    const begun = Date.now();
    wire.destroy();
    started.child.kill("SIGTERM");
    const outcome = await Promise.race([started.done, sleep(10_000).then(() => undefined)]);
    const tookMs = Date.now() - begun;
    await sleep(500);
    if (input.leaveProcessAfterStop === true) {
      const left = spawn("/bin/sh", ["-c", `sleep 304; : ${project}`], { stdio: "ignore", detached: true });
      left.unref();
      leftovers.push({ kill: () => (left.pid === undefined ? undefined : process.kill(-left.pid, "SIGKILL")) });
      await sleep(300);
    }
    const tableAfter = processTable();
    const aliveFamily = family.filter((candidate) => isAlive(tableAfter, candidate));
    const naming = tableAfter.filter((candidate) => namesPath(candidate, names()) && !tableBefore.some((known) => known.pid === candidate.pid && known.started === candidate.started) && !candidate.command.includes("/bin/ps "));
    const temporaries = filesBeneath(project).filter((file) => /\.rdd-save-[0-9a-f]{16}\.tmp$/.test(file));
    const temporaryListing = readdirSync(instanceTemporary);
    const writes = [...new Set([...before.keys(), ...digests(project).keys()])].filter((name) => before.get(name) !== digests(project).get(name)).sort();
    const expectedWrites = [PATHS.buildingHub, PATHS.v2Hub, GLOSSARY].sort();
    check("session-sigterm-ends-clean", outcome?.code === 0 && outcome.signal === null && tookMs < 10_000 && !existsSync(path.join(project, ".rdd", "studio.lock")) && temporaries.length === 0 && temporaryListing.length === 0 && JSON.stringify(writes) === JSON.stringify(expectedWrites), `exit ${String(outcome?.code)} in ${String(tookMs)} ms; the lock is gone; ${String(temporaries.length)} save temporaries; ${String(temporaryListing.length)} entries in the instance's own temporary directory; the project differs only where the sequence wrote: ${writes.join(", ")}`);
    check("session-no-process-left-after-sigterm", aliveFamily.length === 0 && naming.length === 0 && instance !== undefined && !isAlive(tableAfter, instance), `${String(family.length)} processes had descended from the instance (a shell, the terminal's sleep, the stand-in's terminal); after the stop ${String(aliveFamily.length)} of them are alive and ${String(naming.length)} processes that name the project path were started and remain${aliveFamily.length + naming.length === 0 ? "" : `: ${[...aliveFamily, ...naming].map((item) => describe(item, tableAfter)).join("; ")}`}`);
    for (const item of [...aliveFamily, ...naming]) if (!owned.some((known) => known.pid === item.pid && known.started === item.started)) owned.push(item);
    session = undefined;

    // ------------------------------------------------------------------------------------------------------------------ the second run: SIGKILL, then the recovery
    const second = await launch(input, environment, undefined);
    started = second;
    const sessionTwo = await claim(second);
    session = sessionTwo;
    const second_ = sessionTwo.wire;
    await untilCurrent(second_);
    const terminalTwo = await openTerminal(second_);
    await sleep(700);
    const foregroundPid = path.join(work, "foreground.pid");
    const detachedPid = path.join(work, "detached.pid");
    second_.send({ type: "input", session: terminalTwo.id, data: `nohup sh -c 'echo $$ > ${detachedPid}; exec sleep 305' >/dev/null 2>&1 &\n` });
    await waitForFile(detachedPid);
    second_.send({ type: "input", session: terminalTwo.id, data: `sh -c 'echo $$ > ${foregroundPid}; exec sleep 306'\n` });
    await waitForFile(foregroundPid);
    const runningTwo = processTable();
    const familyTwo = descendantsOf(runningTwo, second.child.pid ?? -1);
    remember(familyTwo);
    second_.destroy();
    session = undefined;
    second.child.kill("SIGKILL");
    await second.done;
    await sleep(800);

    // What the kill left, recorded first, with identity, and never reported as clean.
    const tableKilled = processTable();
    const left = familyTwo.filter((candidate) => isAlive(tableKilled, candidate));
    const recorded = left.map((item) => describe(item, tableKilled));
    check("session-kill-survivors-recorded-with-identity", true, recorded.length === 0 ? `the instance was killed with SIGKILL; of the ${String(familyTwo.length)} processes that had descended from it, none was left (recorded, not assumed: the process table was read after the kill)` : `the instance was killed with SIGKILL and left ${String(recorded.length)} of the ${String(familyTwo.length)} processes that had descended from it, NOT clean: ${recorded.join("; ")}`);
    const staleLock = existsSync(path.join(project, ".rdd", "studio.lock"));

    // A new instance on the same project must start and serve it, whatever the kill left.
    const third = await launch(input, environment, undefined);
    started = third;
    const identity = JSON.parse((await httpGet(third.port, "/api/project", [`Cookie: ${third.cookie}`])).body || "{}") as { root?: string };
    check("session-kill-recovery-starts-and-serves", identity.root === realpathSync(project), `after the kill${staleLock ? " (the lock file was left behind)" : " (no lock file was left)"} a new instance started, claimed a session and served ${identity.root === realpathSync(project) ? "the same project" : `another root: ${String(identity.root)}`}`);

    // The controlled cleanup: exactly the processes this check owns, re-identified first. Anything else that was left is reported and never stopped.
    const tableNow = processTable();
    const stopped: string[] = [];
    for (const item of owned) {
      if (!isAlive(tableNow, item)) continue;
      try {
        process.kill(item.pid, "SIGKILL");
        stopped.push(String(item.pid));
      } catch {
        // Gone in the meantime.
      }
    }
    for (const leftover of leftovers) {
      try {
        leftover.kill();
      } catch {
        // Gone.
      }
    }
    await sleep(500);
    third.child.kill("SIGTERM");
    const thirdOutcome = await Promise.race([third.done, sleep(10_000).then(() => undefined)]);
    await sleep(500);
    const tableEnd = processTable();
    const ownedAlive = owned.filter((item) => isAlive(tableEnd, item));
    const unowned = tableEnd.filter((candidate) => namesPath(candidate, names()) && !owned.some((item) => item.pid === candidate.pid) && !candidate.command.includes("/bin/ps ") && !tableBefore.some((known) => known.pid === candidate.pid && known.started === candidate.started));
    check("session-kill-owned-processes-cleaned-up-and-nothing-left", ownedAlive.length === 0 && thirdOutcome?.code === 0 && !existsSync(path.join(project, ".rdd", "studio.lock")), `the check stopped the ${String(stopped.length)} processes it owned that were still alive (${stopped.join(", ") || "none"}), re-identified by PID, start time and command first; the process table afterwards shows ${String(ownedAlive.length)} of the ${String(owned.length)} owned processes alive; the recovered instance stopped with exit ${String(thirdOutcome?.code)}${unowned.length === 0 ? "; no other process names the project path" : `; NOT STOPPED, not owned by this check: ${unowned.map((item) => describe(item, tableEnd)).join("; ")}`}`);
    started = undefined;
  } catch (error) {
    check("session-run", false, `the continuous session could not complete: ${error instanceof Error ? error.message : String(error)}`);
  } finally {
    session?.wire.destroy();
    if (started !== undefined && started.child.exitCode === null && started.child.signalCode === null) {
      started.child.kill("SIGTERM");
      await Promise.race([started.done, sleep(7000)]);
      if (started.child.exitCode === null && started.child.signalCode === null) started.child.kill("SIGKILL");
    }
    // Anything this check owns that is still alive is stopped by its recorded identity, and nothing else.
    const table = processTable();
    for (const item of owned) {
      if (!isAlive(table, item)) continue;
      try {
        process.kill(item.pid, "SIGKILL");
      } catch {
        // Gone.
      }
    }
    for (const leftover of leftovers) {
      try {
        leftover.kill();
      } catch {
        // Gone.
      }
    }
    standIn.dispose();
    rmSync(work, { recursive: true, force: true });
  }
  return checks;
}

export type { StandIn };
