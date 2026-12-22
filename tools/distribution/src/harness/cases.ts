import { chmodSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { materializeHistorical } from "./historical.js";
import { diffTrees, normalizeRoot, observe, sha256, treeOf } from "./util.js";
import type { Observation } from "./util.js";

/** A way of running `rdd`: the installed package, or the repository build, as `node [options] <script>`. */
export interface Subject {
  readonly label: string;
  readonly node: string;
  readonly script: string;
  readonly nodeArgs?: readonly string[];
  /** Extra environment (for example a filesystem trace file). */
  readonly env?: NodeJS.ProcessEnv;
}

export interface CaseContext {
  /** Runs the subject with `--cwd <project>` (unless `cwdFlag` is false, then in the project directory) and records the observation. */
  run(args: readonly string[], options?: { cwdFlag?: boolean; path?: "empty" | "stub" }): Observation;
  readonly project: string;
  readonly home: string;
  /** Initializes the project with the subject itself. */
  init(extra?: readonly string[]): Observation;
  /** Writes a stub `claude` executable on a search path of its own (selected with `path: "stub"`). */
  writeStub(): void;
  /** Turns an initialized project into an earlier one: every recorded file gains a marker and the manifest records `1.0.0`. */
  makeEarlier(): void;
  /** Writes an authenticated historical project (a stored capture of the Toolkit 0.0.0 with methodology 2.0.0) into the project. */
  historical(name: "methodology-2.0.0-claude-code-project" | "methodology-2.0.0-project"): void;
  /** Removes the project's `.rdd` folder. */
  removeManifest(): void;
  /** Takes the baseline for the unchanged-project and unchanged-home checks. Called after setup. */
  mark(): void;
}

export interface CaseDef {
  readonly id: string;
  readonly group: "global" | "informational" | "init" | "adopt" | "validate" | "update" | "agents" | "agent";
  /** The command the case belongs to, for the coverage rule (FR-014). */
  readonly command?: string;
  /** The exit status of each run, in order. */
  readonly exits: readonly number[];
  readonly run: (context: CaseContext) => void;
}

export interface CaseResult {
  readonly id: string;
  readonly observations: Observation[];
  readonly project: Record<string, string>;
  readonly home: Record<string, string>;
  readonly projectChanged: boolean;
  readonly homeChanged: boolean;
}

const CLAUDE = ["--agent", "claude-code"] as const;
const COMMANDS = ["adopt", "agent", "agents", "init", "studio", "update", "validate"] as const;
const STUB = '#!/bin/sh\necho "claude stub $*"\nexit 0\n';

function writeEarlier(project: string): void {
  const manifestPath = path.join(project, ".rdd", "manifest.json");
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as { methodologyVersion: string; resources: Entry[]; integrations: { resources: Entry[] }[] };
  interface Entry { path: string; size: number; sha256: string }
  for (const entry of [...manifest.resources, ...manifest.integrations.flatMap((integration) => integration.resources)]) {
    const file = path.join(project, ...entry.path.split("/"));
    const older = Buffer.concat([readFileSync(file), Buffer.from("\n<!-- an earlier version -->\n")]);
    writeFileSync(file, older);
    entry.size = older.length;
    entry.sha256 = sha256(older);
  }
  manifest.methodologyVersion = "1.0.0";
  writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
}

export const CASES: readonly CaseDef[] = [
  { id: "help", group: "global", exits: [0], run: (c) => void c.run(["--help"], { cwdFlag: false }) },
  { id: "help-short", group: "global", exits: [0], run: (c) => void c.run(["-h"], { cwdFlag: false }) },
  { id: "version", group: "global", exits: [0], run: (c) => void c.run(["--version"], { cwdFlag: false }) },
  { id: "bare", group: "global", exits: [0], run: (c) => void c.run([], { cwdFlag: false }) },
  { id: "unknown-command", group: "global", exits: [2], run: (c) => void c.run(["nope"], { cwdFlag: false }) },
  { id: "unknown-option", group: "global", exits: [2], run: (c) => void c.run(["--bogus"], { cwdFlag: false }) },
  { id: "cwd-missing", group: "global", exits: [1], run: (c) => void c.run(["--cwd", path.join(c.project, "missing"), "validate"], { cwdFlag: false }) },
  ...COMMANDS.flatMap((command): CaseDef[] => [
    { id: `${command}-help`, group: "informational", command, exits: [0, 0], run: (c) => { c.init(CLAUDE); c.mark(); c.run([command, "--help"]); } },
    { id: `${command}-bogus`, group: "informational", command, exits: [0, 2], run: (c) => { c.init(CLAUDE); c.mark(); c.run([command, "--bogus"]); } },
  ]),
  { id: "init-empty", group: "init", command: "init", exits: [0], run: (c) => void c.init() },
  { id: "init-dry-run", group: "init", command: "init", exits: [0], run: (c) => void c.run(["init", "--dry-run"]) },
  { id: "init-claude-code", group: "init", command: "init", exits: [0], run: (c) => void c.init(CLAUDE) },
  { id: "init-conflict", group: "init", command: "init", exits: [1], run: (c) => { writeFileSync(path.join(c.project, "AGENTS.md"), "a customized file\n"); c.mark(); c.run(["init"]); } },
  { id: "init-twice", group: "init", command: "init", exits: [0, 0], run: (c) => { c.init(); c.run(["init"]); } },
  { id: "adopt-report", group: "adopt", command: "adopt", exits: [0, 0], run: (c) => { c.init(CLAUDE); c.removeManifest(); c.mark(); c.run(["adopt"]); } },
  { id: "adopt-confirm", group: "adopt", command: "adopt", exits: [0, 0], run: (c) => { c.init(CLAUDE); c.removeManifest(); c.run(["adopt", "--confirm", ...CLAUDE]); } },
  { id: "adopt-empty-directory", group: "adopt", command: "adopt", exits: [1], run: (c) => { c.mark(); c.run(["adopt"], { cwdFlag: false }); } },
  { id: "validate-clean", group: "validate", command: "validate", exits: [0, 0], run: (c) => { c.init(CLAUDE); c.mark(); c.run(["validate"]); } },
  { id: "validate-findings", group: "validate", command: "validate", exits: [0, 1], run: (c) => { c.init(); rmSync(path.join(c.project, "DEVELOPMENT_METHODOLOGY.md")); c.mark(); c.run(["validate"]); } },
  { id: "validate-not-initialized", group: "validate", command: "validate", exits: [1], run: (c) => { c.mark(); c.run(["validate"]); } },
  { id: "update-preview", group: "update", command: "update", exits: [0, 0], run: (c) => { c.init(CLAUDE); c.makeEarlier(); c.mark(); c.run(["update"]); } },
  {
    id: "update-confirm",
    group: "update",
    command: "update",
    exits: [0, 0, 0, 0],
    run: (c) => {
      c.init(CLAUDE);
      c.makeEarlier();
      const preview = c.run(["update"]);
      const identifier = /^Plan identifier: ([0-9a-f]{64})$/m.exec(preview.stdout)?.[1] ?? "no-plan-identifier";
      c.run(["update", "--confirm", identifier]);
      c.run(["update"]);
    },
  },
  {
    id: "update-from-2-0-0",
    group: "update",
    command: "update",
    exits: [0, 0, 0],
    run: (c) => {
      c.historical("methodology-2.0.0-claude-code-project");
      c.mark();
      const preview = c.run(["update"]);
      const identifier = /^Plan identifier: ([0-9a-f]{64})$/m.exec(preview.stdout)?.[1] ?? "no-plan-identifier";
      c.run(["update", "--confirm", identifier]);
      c.run(["update"]);
    },
  },
  { id: "agents-none", group: "agents", command: "agents", exits: [0], run: (c) => void c.run(["agents"], { path: "empty" }) },
  { id: "agents-stub", group: "agents", command: "agents", exits: [0], run: (c) => { c.writeStub(); c.run(["agents"], { path: "stub" }); } },
  { id: "agent-unavailable", group: "agent", command: "agent", exits: [0, 1], run: (c) => { c.init(CLAUDE); c.run(["agent", "claude-code"], { path: "empty" }); } },
  { id: "agent-mock", group: "agent", command: "agent", exits: [0, 0], run: (c) => { c.writeStub(); c.init(CLAUDE); c.run(["agent", "claude-code", "--prompt", "hello world"], { path: "stub" }); } },
  { id: "agent-refused-prompt", group: "agent", command: "agent", exits: [0, 2], run: (c) => { c.writeStub(); c.init(CLAUDE); c.run(["agent", "claude-code", "--prompt", "hello"], { path: "stub" }); } },
];

/** Runs one case with one subject in a fresh directory of its own and returns what it observed. */
export function runCase(definition: CaseDef, subject: Subject, workRoot: string): CaseResult {
  const root = path.join(workRoot, definition.id, subject.label);
  const [project, home, emptyBin, stubBin] = ["project", "home", "empty-bin", "stub-bin"].map((name) => path.join(root, name)) as [string, string, string, string];
  for (const directory of [project, home, emptyBin, stubBin]) mkdirSync(directory, { recursive: true });
  const observations: Observation[] = [];
  // These trees are compared with those of the other build's run of the same case, which may fall on another day.
  const projectState = (): Record<string, string> => treeOf(project, { acrossRuns: true });
  let baseline = { project: projectState(), home: treeOf(home) };

  const run = (args: readonly string[], options: { cwdFlag?: boolean; path?: "empty" | "stub" } = {}): Observation => {
    const searchPath = options.path === "stub" ? stubBin : emptyBin;
    const full = options.cwdFlag === false ? [...args] : ["--cwd", project, ...args];
    const raw = observe(subject.node, [...(subject.nodeArgs ?? []), subject.script, ...full], { cwd: project, env: { HOME: home, PATH: searchPath, ...subject.env } });
    const seen = { ...raw, stdout: normalizeRoot(raw.stdout, root), stderr: normalizeRoot(raw.stderr, root) };
    observations.push(seen);
    return seen;
  };
  const context: CaseContext = {
    run,
    project,
    home,
    init: (extra = []) => run(["init", ...extra]),
    writeStub: () => {
      const stub = path.join(stubBin, "claude");
      writeFileSync(stub, STUB);
      chmodSync(stub, 0o755);
    },
    makeEarlier: () => writeEarlier(project),
    historical: (name) => materializeHistorical(name, name === "methodology-2.0.0-claude-code-project" ? ["claude-code"] : [], project),
    removeManifest: () => rmSync(path.join(project, ".rdd"), { recursive: true, force: true }),
    mark: () => {
      baseline = { project: projectState(), home: treeOf(home) };
    },
  };
  definition.run(context);
  const projectTree = projectState();
  const homeTree = treeOf(home);
  return {
    id: definition.id,
    observations,
    project: projectTree,
    home: homeTree,
    projectChanged: diffTrees(baseline.project, projectTree).length > 0,
    homeChanged: diffTrees(baseline.home, homeTree).length > 0,
  };
}

/** Why two results differ, as readable lines (empty when the installed package behaves as the repository build). */
export function compareResults(a: CaseResult, b: CaseResult): string[] {
  const lines: string[] = [];
  if (a.observations.length !== b.observations.length) lines.push(`${a.id}: ${String(a.observations.length)} runs against ${String(b.observations.length)}`);
  a.observations.forEach((left, index) => {
    const right = b.observations[index];
    if (right === undefined) return;
    for (const field of ["exit", "signal", "stdout", "stderr"] as const) {
      if (left[field] !== right[field]) lines.push(`${a.id} run ${String(index + 1)}: ${field} differs`);
    }
  });
  for (const line of diffTrees(a.project, b.project)) lines.push(`${a.id} project: ${line}`);
  for (const line of diffTrees(a.home, b.home)) lines.push(`${a.id} home: ${line}`);
  return lines;
}

/** The commands named in the global help's `Commands:` section (FR-014). */
export function commandsInHelp(help: string): string[] {
  const lines = help.split("\n");
  const start = lines.findIndex((line) => line.trim() === "Commands:");
  if (start === -1) return [];
  const names: string[] = [];
  for (const line of lines.slice(start + 1)) {
    const match = /^ {2}([a-z][a-z0-9-]*)\s{2,}\S/.exec(line);
    if (match?.[1] === undefined) break;
    names.push(match[1]);
  }
  return names.sort();
}

/** The commands without a case, and the cases whose command the help does not list (FR-014). Empty when they agree. */
export function coverageFindings(help: string, cases: readonly CaseDef[] = CASES): string[] {
  const listed = commandsInHelp(help);
  const covered = new Set(cases.flatMap((definition) => (definition.command === undefined ? [] : [definition.command])));
  return [
    ...listed.filter((name) => !covered.has(name)).map((name) => `the installed help lists "${name}", which has no verification case`),
    ...[...covered].filter((name) => !listed.includes(name)).map((name) => `a verification case names "${name}", which the installed help does not list`),
  ];
}

export { CLAUDE as CLAUDE_ARGUMENTS };
