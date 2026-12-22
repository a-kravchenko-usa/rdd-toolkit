import { REPORTING_ACTIVE, agentArgumentProblems, reportingExpected } from "./agent-arguments.js";
import { chmodSync, existsSync, mkdtempSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync, mkdirSync, symlinkSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { buildSyntheticProject, DEVELOPMENT_VERSION, READY_STORY } from "./records-run.js";
import { claim, digests, headersOf, launch } from "./document-run.js";
import type { Launched, Session } from "./document-run.js";
import type { StudioCheck, StudioChecksInput } from "./studio-run.js";
import { openWire } from "./terminal-run.js";
import type { Wire } from "./terminal-run.js";

// The verification of Studio's commands from an installed package (Story v2/012, slice 6; FR-008, FR-006; AC-006, AC-004; SC-001 steps 4 and 5, with slices 4 and 5 completing SC-001).
//
// A STAND-IN agent, an executable named `claude` placed first on the instance's search path, answers the version query and records what it was started with (its argument vector,
// its working directory) in a file OUTSIDE the project. No real agent, no credential and no model call is involved. These checks run OUTSIDE the loopback-only block: a command starts
// the agent in a pseudo-terminal, and a terminal lists its processes with `/bin/ps`, which macOS refuses to run inside a `sandbox-exec` block. No isolation claim is made for them. The
// refusals checked are the product's existing ones; no workflow rule is added here. The stand-in is shared with slices 7 and 9 (`prepareStandIn`).

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

export interface StandIn {
  /** The directory that goes first on the search path. */
  readonly directory: string;
  /** The file the stand-in appends one JSON line to for each start (outside the project). */
  readonly record: string;
  /** When this file exists and names a path, the next start writes that file. */
  readonly control: string;
  /** What the stand-in recorded so far: one entry per start other than the version query. */
  starts(): Array<{ argv: string[]; cwd: string }>;
  dispose(): void;
}

/** Writes the stand-in `claude` into a new temporary directory. `alter` rewrites its source (a stand-in that records a different prompt, for the negative test). */
export function prepareStandIn(node: string, alter?: (source: string) => string): StandIn {
  const directory = realpathSync(mkdtempSync(path.join(os.tmpdir(), "rdd-standin-")));
  const record = path.join(directory, "record.jsonl");
  const control = path.join(directory, "write-to");
  const shebang = /\s/.test(node) ? "#!/usr/bin/env node" : `#!${node}`;
  const source = [
    shebang,
    'const fs = require("node:fs");',
    'if (process.argv[2] === "--version") { console.log("stand-in claude 0.0.0 (a test double, not an agent)"); process.exit(0); }',
    `fs.appendFileSync(${JSON.stringify(record)}, JSON.stringify({ argv: process.argv.slice(2), cwd: fs.realpathSync(process.cwd()) }) + "\\n");`,
    `if (fs.existsSync(${JSON.stringify(control)})) { const target = fs.readFileSync(${JSON.stringify(control)}, "utf8").trim(); if (target !== "") fs.writeFileSync(target, "written by the stand-in\\n"); }`,
    "",
  ].join("\n");
  const file = path.join(directory, "claude");
  writeFileSync(file, alter === undefined ? source : alter(source));
  chmodSync(file, 0o755);
  return {
    directory,
    record,
    control,
    starts: () =>
      existsSync(record)
        ? readFileSync(record, "utf8")
            .split("\n")
            .filter((line) => line !== "")
            .map((line) => JSON.parse(line) as { argv: string[]; cwd: string })
        : [],
    dispose: () => rmSync(directory, { recursive: true, force: true }),
  };
}

export interface CommandsChecksInput extends StudioChecksInput {
  /** A seam of the CHECK, never of the product: rewrites the stand-in's source (a stand-in that records another prompt must fail the check). */
  readonly alterStandIn?: (source: string) => string;
}

/** The environment of an instance that starts the stand-in: the stand-in first on the search path, and what a terminal needs (it lists processes with `/bin/ps`). */
export function commandEnvironment(input: StudioChecksInput, standIn: StandIn): NodeJS.ProcessEnv {
  // Node by itself, through a link in the stand-in's own directory: Node's installation directory can hold a real agent (Story v3/002).
  const nodeOnly = path.join(standIn.directory, "node-only");
  mkdirSync(nodeOnly, { recursive: true });
  if (!existsSync(path.join(nodeOnly, "node"))) symlinkSync(input.node ?? process.execPath, path.join(nodeOnly, "node"));
  return { HOME: input.home, ZDOTDIR: input.home, PATH: [standIn.directory, nodeOnly, "/usr/bin", "/bin", "/usr/sbin", "/sbin"].join(path.delimiter), LANG: "en_US.UTF-8" };
}

let counter = 0;
/** A request identity of the protocol's shape (32 lower-case hexadecimal characters). */
export const nextRequest = (): string => (counter += 1).toString(16).padStart(32, "0");

type Json = Record<string, unknown>;

export interface Target {
  readonly kind: "story" | "stories" | "version" | "none";
  readonly path: string | null;
}

/** Sends a `dispatch` as the page would, and returns the one `dispatch-result` of its request, or `undefined` when none arrives in time. */
export async function dispatch(wire: Wire, command: string, target: Target, text: string, ms = 20_000): Promise<Json | undefined> {
  const request = nextRequest();
  wire.send({ type: "dispatch", request, agent: "claude-code", command, target, destination: { kind: "new", model: null, effort: null }, text, cols: 100, rows: 30 });
  await wire.until(() => wire.texts.some((message) => message["type"] === "dispatch-result" && message["request"] === request), ms);
  return wire.texts.find((message) => message["type"] === "dispatch-result" && message["request"] === request);
}

/** The text of the changes the observation delivered after `from` messages, with at least one operation. */
const operationsAfter = (wire: Wire, from: number): Json[] => wire.texts.slice(from).filter((message) => message["type"] === "changes" && Array.isArray(message["ops"]) && (message["ops"] as unknown[]).length > 0);

/** One settings file for the independent judgment of whether reporting can be attached: `null` when absent; a file that is not regular, or larger than 1 MiB, cannot be judged. */
function readSettingsFile(file: string): string | null {
  if (!existsSync(file)) return null;
  const stat = statSync(file);
  if (!stat.isFile() || stat.size > 1024 * 1024) throw new Error("not a settings file that can be judged");
  return readFileSync(file, "utf8");
}

const HOSTILE = "it's \"quoted\" $(touch PWNED-SUBSHELL) `touch PWNED-BACKTICK` ; touch PWNED-SEMICOLON && echo $HOME\nsecond line\twith a tab\\n and a backslash \\";

/**
 * Runs the command checks of the installed Studio (outside the block, see above): an accepted command reaches the stand-in with the exact arguments and prompt in the canonical project
 * root; a hostile prompt arrives whole and runs nothing; each refusal starts nothing; and the delivered world changes only when the stand-in writes a file, and then equals it.
 */
export async function checkInstalledCommands(input: CommandsChecksInput): Promise<StudioCheck[]> {
  const checks: StudioCheck[] = [];
  const check = (id: string, passed: boolean, detail: string): void => void checks.push({ id, passed, detail });
  check("commands-outside-the-network-block", true, "these checks run without the network block: a command starts the agent in a pseudo-terminal, and a terminal lists its processes with /bin/ps, which macOS refuses to run inside a sandbox-exec block; no isolation claim is made for them");
  const standIn = prepareStandIn(input.node ?? process.execPath, input.alterStandIn);
  let started: Launched | undefined;
  let session: Session | undefined;
  const extra: Wire[] = [];
  try {
    const synthetic = buildSyntheticProject(input);
    const root = realpathSync(synthetic.project);
    const before = digests(input.project);
    started = await launch(input, commandEnvironment(input, standIn), undefined);
    session = await claim(started);
    const wire = session.wire;
    await wire.until(() => wire.texts.some((message) => message["type"] === "commands"));
    const commands = wire.texts.filter((message) => message["type"] === "commands").at(-1) as { status?: string; agents?: Array<{ id?: string; commands?: Array<{ id: string; available: boolean }> }> } | undefined;
    check("commands-available-for-the-recorded-integration", commands?.status === "available" && commands.agents?.[0]?.id === "claude-code" && commands.agents[0].commands?.find((item) => item.id === "rdd-plan")?.available === true, `the commands message names the recorded integration ${commands?.agents?.[0]?.id ?? "none"} and the Plan command is ${commands?.agents?.[0]?.commands?.find((item) => item.id === "rdd-plan")?.available === true ? "available" : "not available"}`);
    await wire.until(() => wire.texts.some((message) => message["type"] === "state" && (message["status"] as { kind?: string } | undefined)?.kind === "current") || wire.texts.some((message) => message["type"] === "changes" && (message["status"] as { kind?: string } | undefined)?.kind === "current"), 20_000);

    // 1. An accepted command (a Plan for a Story of the synthetic project) reaches the stand-in with the exact arguments and prompt, in the canonical project root.
    const world = wire.texts.length;
    const planned = await dispatch(wire, "rdd-plan", { kind: "story", path: READY_STORY }, "001-building");
    await wire.until(() => standIn.starts().length >= 1, 15_000);
    const first = standIn.starts()[0];
    const withReporting = REPORTING_ACTIVE && reportingExpected(root, input.home, readSettingsFile);
    const problems = first === undefined ? ["the stand-in was not started"] : agentArgumentProblems(first.argv, "/rdd-plan 001-building", withReporting);
    const exact = problems.length === 0;
    check("commands-accepted-reaches-the-agent-exactly", planned?.["outcome"] === "started" && exact && first?.cwd === root, planned?.["outcome"] === "started" ? `the stand-in was started once with ${JSON.stringify(first?.argv ?? [])} (${withReporting ? "context reporting can be attached: the --settings pair, then the four original arguments" : "context reporting is not attached: the four original arguments"}${exact ? ", as the adapter contract says" : `; ${problems.join("; ")}`}) in ${first?.cwd === root ? "the canonical project root" : `${first?.cwd ?? "no directory"} (expected the canonical root)`}` : `the dispatch was answered ${JSON.stringify(planned)}`);

    // 2. The delivered world does not change when the agent ran and wrote nothing.
    await sleep(1500);
    check("commands-world-unchanged-until-the-agent-writes", operationsAfter(wire, world).length === 0 && sameWorld(before, digests(input.project)), "no change reached the page and no file of the project differed while the stand-in ran and wrote nothing");

    // 3. When the stand-in writes a file, the delivered world equals it.
    const note = `${READY_STORY}/written-by-the-stand-in.md`;
    writeFileSync(standIn.control, path.join(input.project, ...note.split("/")));
    const marker = wire.texts.length;
    const writing = await dispatch(wire, "rdd-plan", { kind: "story", path: READY_STORY }, "001-building");
    const arrived = await wire.until(() => operationsAfter(wire, marker).some((message) => (message["ops"] as Json[]).some((op) => op["op"] === "put" && op["path"] === note)), 15_000);
    const written = existsSync(path.join(input.project, ...note.split("/"))) ? readFileSync(path.join(input.project, ...note.split("/")), "utf8") : "";
    const size = operationsAfter(wire, marker)
      .flatMap((message) => message["ops"] as Json[])
      .find((op) => op["op"] === "put" && op["path"] === note)?.["node"] as { size?: number } | undefined;
    check("commands-delivered-world-equals-what-the-agent-wrote", writing?.["outcome"] === "started" && arrived && written === "written by the stand-in\n" && size?.size === Buffer.byteLength(written), arrived ? `the file the stand-in wrote (${String(Buffer.byteLength(written))} bytes) was delivered as a change of the same path and size` : "the file the stand-in wrote was never delivered");
    rmSync(standIn.control, { force: true });

    // 4. A hostile prompt arrives whole as one argument and runs nothing.
    const hostileBefore = standIn.starts().length;
    const hostile = await dispatch(wire, "rdd-specify", { kind: "stories", path: `${DEVELOPMENT_VERSION}/stories` }, HOSTILE);
    await wire.until(() => standIn.starts().length > hostileBefore, 15_000);
    const received = standIn.starts()[hostileBefore];
    const shellEffects = ["PWNED-SUBSHELL", "PWNED-BACKTICK", "PWNED-SEMICOLON"].filter((name) => [input.project, standIn.directory, input.unrelatedDirectory, root].some((directory) => existsSync(path.join(directory, name))));
    check("commands-hostile-prompt-arrives-whole-and-runs-nothing", hostile?.["outcome"] === "started" && received?.argv.at(-1) === `/rdd-specify ${HOSTILE}` && received.argv.at(-2) === "--" && shellEffects.length === 0, hostile?.["outcome"] === "started" ? `the prompt (quotes, a command substitution, backticks, a semicolon, a line feed, a tab, backslashes) arrived as one argument, byte for byte${shellEffects.length === 0 ? ", and no command in it ran" : `, BUT ${shellEffects.join(", ")} ran`}` : `the dispatch was answered ${JSON.stringify(hostile)}`);

    // 5. Each refusal starts nothing.
    const counted = standIn.starts().length;
    const refusals: Array<[string, string, Target, string, string]> = [
      ["an unknown Story", "rdd-plan", { kind: "story", path: `${DEVELOPMENT_VERSION}/stories/009-nothing-here` }, "009-nothing-here", "target-gone"],
      ["a Story of a released version asked to be specified", "rdd-specify", { kind: "stories", path: "knowledge/ongoing/v1/stories" }, "a new Story", "version-not-in-development"],
      ["the release of a released version", "rdd-release-version", { kind: "version", path: "knowledge/ongoing/v1" }, "v1", "version-not-in-development"],
      ["a text with a control character", "rdd-specify", { kind: "stories", path: `${DEVELOPMENT_VERSION}/stories` }, "an escape \u001b[31m sequence", "text"],
      ["a blank text for a new Story", "rdd-specify", { kind: "stories", path: `${DEVELOPMENT_VERSION}/stories` }, "   ", "blank"],
    ];
    const seen: string[] = [];
    let refused = true;
    for (const [label, command, target, text, reason] of refusals) {
      const answer = await dispatch(wire, command, target, text, 10_000);
      const ok = answer?.["outcome"] === "refused" && answer["reason"] === reason;
      if (!ok) refused = false;
      seen.push(`${label}: ${answer?.["outcome"] === "refused" ? String(answer["reason"]) : JSON.stringify(answer?.["outcome"] ?? "no answer")}`);
    }
    // A command whose Skill is not installed (removed from the synthetic project) is not available.
    rmSync(path.join(input.project, ".claude", "skills", "rdd-tasks", "SKILL.md"));
    const missingSkill = await dispatch(wire, "rdd-tasks", { kind: "story", path: READY_STORY }, "001-building", 10_000);
    if (!(missingSkill?.["outcome"] === "refused" && missingSkill["reason"] === "command-unavailable")) refused = false;
    seen.push(`a command whose Skill is not installed: ${missingSkill?.["outcome"] === "refused" ? String(missingSkill["reason"]) : JSON.stringify(missingSkill?.["outcome"] ?? "no answer")}`);
    // A connection that never proved the capability cannot dispatch.
    const bare = await openWire(started.port, headersOf(started.port, started.cookie));
    extra.push(bare);
    bare.send({ type: "dispatch", request: nextRequest(), agent: "claude-code", command: "rdd-plan", target: { kind: "story", path: READY_STORY }, destination: { kind: "new", model: null, effort: null }, text: "001-building", cols: 100, rows: 30 });
    await bare.until(() => bare.closed || bare.texts.some((message) => message["type"] === "dispatch-result"), 5000);
    const bareAnswered = bare.texts.some((message) => message["type"] === "dispatch-result" && message["outcome"] === "started");
    if (bareAnswered) refused = false;
    seen.push(`a connection without the capability: ${bare.closed ? "closed" : bareAnswered ? "STARTED" : "no answer"}`);
    await sleep(800);
    check("commands-each-refusal-starts-nothing", refused && standIn.starts().length === counted, `${seen.join("; ")}; the stand-in was started ${String(standIn.starts().length - counted)} times by them`);

    // 6. No dispatch is refused on a Story's stage (Studio gives no guidance about stages): a Story that is not ready for Implement is dispatched as asked.
    const early = await dispatch(wire, "rdd-implement", { kind: "story", path: `${DEVELOPMENT_VERSION}/stories/002-planning` }, "002-planning");
    await wire.until(() => standIn.starts().length > counted, 15_000);
    check("commands-story-stage-is-not-a-gate", early?.["outcome"] === "started" && standIn.starts().at(-1)?.argv.at(-1) === "/rdd-implement 002-planning", early?.["outcome"] === "started" ? "a Story whose Plan awaits approval was dispatched for Implement as asked: Studio does not decide on stages (the methodology and the agent do)" : `the dispatch was answered ${JSON.stringify(early)}`);

    // 7. Studio stops cleanly, and the project differs only where the checks wrote.
    session.wire.destroy();
    started.child.kill("SIGTERM");
    const outcome = await started.done;
    const changed = [...new Set([...before.keys(), ...digests(input.project).keys()])].filter((name) => before.get(name) !== digests(input.project).get(name)).sort();
    check("commands-stop-is-clean-and-project-changed-only-where-expected", outcome.code === 0 && !existsSync(path.join(input.project, ".rdd", "studio.lock")) && JSON.stringify(changed) === JSON.stringify([".claude/skills/rdd-tasks/SKILL.md", note].sort()), `exit ${String(outcome.code)}, the lock gone; changed: ${changed.join(", ")} (expected: the stand-in's file and the Skill the check removed)`);
  } catch (error) {
    check("commands-run", false, `the command checks could not complete: ${error instanceof Error ? error.message : String(error)}`);
  } finally {
    for (const wire of extra) wire.destroy();
    session?.wire.destroy();
    if (started !== undefined && started.child.exitCode === null && started.child.signalCode === null) {
      started.child.kill("SIGTERM");
      await Promise.race([started.done, sleep(7000)]);
      if (started.child.exitCode === null && started.child.signalCode === null) started.child.kill("SIGKILL");
    }
    standIn.dispose();
  }
  return checks;
}

/** Whether the project is as it was: the same paths and bytes (a running instance adds only its lock). */
function sameWorld(before: Map<string, string>, after: Map<string, string>): boolean {
  const names = [...new Set([...before.keys(), ...after.keys()])].filter((name) => before.get(name) !== after.get(name));
  return names.every((name) => name === ".rdd/studio.lock");
}
