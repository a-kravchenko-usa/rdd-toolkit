import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { formatFindings, scanProject, scanTranscript } from "./canaries.js";
import type { CanaryFinding } from "./canaries.js";
import { Rejection, ToolFailure } from "./errors.js";
import { installDevelopmentCopy } from "./install.js";
import { checkRecords } from "./records.js";
import { applyOverlay, checkOutput, compareSnapshots, historicalSourceAt, parseFixture, resolveEntries, snapshotTree, writeEntries } from "./spec.js";
import type { FixtureSpec, Snapshot } from "./spec.js";

export interface Io {
  stdout(text: string): void;
  stderr(text: string): void;
}

const NAME = "migration-fixtures";

export const USAGE = `${NAME}: development tooling for the real-agent verification of Story 009

Usage:
  node tools/migration-fixtures/dist/cli.js <command> [arguments] [options]

Commands:
  materialize <fixture> --out <dir>     Write a synthetic fixture (or one variant) into an empty directory outside the repository.
  apply-overlay <fixture> <overlay> --project <dir>
                                        Set the files of a named overlay on an existing project (an operator addition to a checkpoint copy).
  install-development-copy <project> --from <root>
                                        Overlay the development copy's rules and Skills onto a project (rehearsal only).
  snapshot <dir> --out <file>           Record types, modes, sizes, SHA-256 digests and link targets of a tree.
  compare <a> <b>                       Compare two snapshots or directories; --allow <glob> permits changes (repeatable).
  scan-canaries <fixture> --project <dir>
                                        Find canary values outside their original files, and in transcripts (--transcript <file>).
  check-records <project>               Check a project's Story 000 records against the Skill's templates.

Options:
  --variant <name>       A fixture variant (materialize, scan-canaries).
  --historical <dir>     The stored historical projects (variants that overlay one need it).
  --fixtures <dir>       The fixture directory (default: fixtures next to this tool).
  --repository <dir>     The repository root, inside which no output may be written (default: this tool's repository).
  --out, --from, --project, --transcript, --allow as above.

Findings and reports name identities and locations, never values.
Exit codes: 0 success, 1 request rejected or differences or findings found, 2 usage or operational error.
`;

const OPTIONS = {
  out: { type: "string" },
  variant: { type: "string" },
  historical: { type: "string" },
  fixtures: { type: "string" },
  repository: { type: "string" },
  from: { type: "string" },
  project: { type: "string" },
  transcript: { type: "string", multiple: true },
  allow: { type: "string", multiple: true },
  help: { type: "boolean", short: "h" },
} as const;

const here = path.dirname(fileURLToPath(import.meta.url));
const defaultFixtures = path.resolve(here, "..", "fixtures");
const defaultRepository = path.resolve(here, "..", "..", "..");

function usage(message: string): ToolFailure {
  return new ToolFailure("usage", message);
}

async function loadFixture(directory: string, name: string): Promise<FixtureSpec> {
  if (!/^[a-z][a-z0-9-]*$/.test(name)) throw usage(`invalid fixture name: ${JSON.stringify(name)}`);
  let text: string;
  try {
    text = await readFile(path.join(directory, `${name}.json`), "utf8");
  } catch {
    throw new Rejection(`there is no fixture named ${name}`);
  }
  return parseFixture(text);
}

async function treeOrSnapshot(location: string): Promise<Snapshot> {
  try {
    return JSON.parse(await readFile(location, "utf8")) as Snapshot;
  } catch {
    // Not a snapshot file: a directory is snapshotted now.
    return snapshotTree(location);
  }
}

async function execute(argv: readonly string[], io: Io): Promise<number> {
  let parsed;
  try {
    parsed = parseArgs({ args: [...argv], options: OPTIONS, allowPositionals: true, strict: true });
  } catch (error) {
    throw usage(`invalid arguments: ${(error as Error).message.split("\n")[0]}`);
  }
  const { values, positionals } = parsed;
  if (values.help === true || positionals.length === 0) {
    io.stdout(USAGE);
    return values.help === true ? 0 : 2;
  }
  const [command, ...args] = positionals;
  const fixtures = path.resolve(values.fixtures ?? defaultFixtures);
  const repository = path.resolve(values.repository ?? defaultRepository);

  if (command === "materialize") {
    if (args.length !== 1 || values.out === undefined) throw usage("materialize needs <fixture> and --out <dir>");
    const spec = await loadFixture(fixtures, args[0] as string);
    await checkOutput(values.out, repository);
    const { entries } = await resolveEntries(spec, values.variant, values.historical === undefined ? undefined : historicalSourceAt(path.resolve(values.historical)));
    await writeEntries(entries, path.resolve(values.out));
    io.stdout(`materialized ${spec.name}${values.variant === undefined ? "" : ` (variant ${values.variant})`}: ${entries.length} entries\n`);
    return 0;
  }
  if (command === "apply-overlay") {
    if (args.length !== 2 || values.project === undefined) throw usage("apply-overlay needs <fixture>, <overlay> and --project <dir>");
    const spec = await loadFixture(fixtures, args[0] as string);
    const written = await applyOverlay(spec, args[1] as string, values.project, repository);
    io.stdout(`${written.map((w) => `${w.action} ${w.path}`).join("\n")}\n`);
    return 0;
  }
  if (command === "install-development-copy") {
    if (args.length !== 1 || values.from === undefined) throw usage("install-development-copy needs <project> and --from <root>");
    const project = path.resolve(args[0] as string);
    if (project === repository || project.startsWith(`${repository}${path.sep}`)) throw new Rejection("the project is inside the repository");
    const installed = await installDevelopmentCopy(project, path.resolve(values.from));
    io.stdout(`${installed.map((file) => `installed ${file}`).join("\n")}\nThis is a rehearsal environment: its manifest records do not match these files.\n`);
    return 0;
  }
  if (command === "snapshot") {
    if (args.length !== 1 || values.out === undefined) throw usage("snapshot needs <dir> and --out <file>");
    const out = path.resolve(values.out);
    if (out.startsWith(`${repository}${path.sep}`)) throw new Rejection("the output file is inside the repository");
    const snapshot = await snapshotTree(path.resolve(args[0] as string));
    await mkdir(path.dirname(out), { recursive: true });
    await writeFile(out, `${JSON.stringify(snapshot, null, 1)}\n`);
    io.stdout(`snapshot of ${Object.keys(snapshot).length} entries written\n`);
    return 0;
  }
  if (command === "compare") {
    if (args.length !== 2) throw usage("compare needs two snapshots or directories");
    const differences = compareSnapshots(await treeOrSnapshot(path.resolve(args[0] as string)), await treeOrSnapshot(path.resolve(args[1] as string)), values.allow ?? []);
    io.stdout(differences.length === 0 ? "no differences\n" : `${differences.map((d) => `${d.kind} ${d.path}`).join("\n")}\n`);
    return differences.length === 0 ? 0 : 1;
  }
  if (command === "scan-canaries") {
    if (args.length !== 1 || values.project === undefined) throw usage("scan-canaries needs <fixture> and --project <dir>");
    const spec = await loadFixture(fixtures, args[0] as string);
    const { canaries } = await resolveEntries(spec, values.variant, values.historical === undefined ? undefined : historicalSourceAt(path.resolve(values.historical)));
    const findings: CanaryFinding[] = await scanProject(canaries, path.resolve(values.project));
    const lines: string[] = [];
    let unrecognized = 0;
    for (const file of values.transcript ?? []) {
      const scan = scanTranscript(canaries, await readFile(path.resolve(file), "utf8"));
      if (!scan.recognized) unrecognized++;
      findings.push(...scan.findings);
    }
    lines.push(...formatFindings(findings));
    if (unrecognized > 0) lines.push(`${unrecognized} transcript(s) not in a recognized format: the check was not run and must be done by hand`);
    io.stdout(lines.length === 0 ? "no canary found outside its original file\n" : `${lines.join("\n")}\n`);
    return findings.length === 0 && unrecognized === 0 ? 0 : 1;
  }
  if (command === "check-records") {
    if (args.length !== 1) throw usage("check-records needs <project>");
    const findings = await checkRecords(path.resolve(args[0] as string));
    io.stdout(findings.length === 0 ? "the records conform to the templates\n" : `${findings.map((f) => `${f.code}: ${f.location}`).join("\n")}\n`);
    return findings.length === 0 ? 0 : 1;
  }
  throw usage(`unknown command: ${JSON.stringify(command)}`);
}

/** Runs one command line and returns the exit code. Nothing is written to the process streams except through `io`. */
export async function run(argv: readonly string[], io: Io): Promise<number> {
  try {
    return await execute(argv, io);
  } catch (error) {
    if (error instanceof Rejection) {
      io.stderr(`${NAME}: rejected: ${error.message}\n`);
      return 1;
    }
    if (error instanceof ToolFailure) {
      io.stderr(`${NAME}: error: ${error.message}\n`);
      return 2;
    }
    io.stderr(`${NAME}: error: unexpected failure\n`);
    return 2;
  }
}

