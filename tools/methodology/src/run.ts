import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { methodologyLocation } from "@rdd-toolkit/methodology";
import { compareWithSource, exitCodeOf, formatReport } from "./compare.js";
import { Rejection, ToolFailure } from "./errors.js";
import { readTextIfPresent } from "./scan.js";
import { LOCATION_RECORD_NAME, RUNTIME_ACCEPTED, describeLocations } from "./locations.js";
import { regenerate } from "./regenerate.js";

export interface Io {
  stdout(text: string): void;
  stderr(text: string): void;
}

const NAME = "methodology-tools";

export const USAGE = `${NAME}: development commands for the distributed methodology

Usage:
  node tools/methodology/dist/cli.js <command> [options]

Commands:
  regenerate  Regenerate the manifest and record the version in the ledger.
  verify      Compare the distributed copy with a source directory, or with the development copy.
  locations   Show the update locations of the distributed copy and whether the Toolkit accepts them. Read-only.

Options for regenerate:
  --version <MAJOR.MINOR.PATCH>   The methodology version. Required; there is no default.
  --kind <logical-path>=<kind>    Kind of a resource: governing, skill or template. Repeatable.
                                  Required for every path the existing manifest does not list.
  --resources <dir>               Resource directory (default: packages/methodology/resources).
  --manifest <file>               Manifest (default: packages/methodology/manifest.json).
  --ledger <file>                 Version ledger (default: next to the manifest).

Options for verify (exactly one of --source and --development-copy):
  --source <dir>                  Compare with this directory (the authoritative methodology source).
                                  Also checks the manifest. Without a manifest and ledger only content is compared.
  --development-copy              Diagnostic: compare with this repository's development copy. Differences are
                                  information (exit 0). Requires a manifest. Templates are not compared.
  --include-templates             With --development-copy: compare templates too.
  --repository <dir>              With --development-copy: use this directory instead of the repository root
                                  (for isolated testing).
  --resources, --manifest, --ledger as above.

Options for locations:
  --manifest <file>               Manifest (default: packages/methodology/manifest.json).
  --record <file>                 Record of accepted location sets (default: update-location-record.json next to the manifest).
                                  Prints the inventory and its identity; when the Toolkit does not accept the identity,
                                  also the added, removed and kind-changed locations against the latest accepted inventory.
                                  Exit 0 accepted, 1 not accepted, 2 error. Writes nothing.

Exit codes: 0 success, 1 request rejected or differences found, 2 usage or operational error.
`;

const OPTIONS = {
  version: { type: "string" },
  kind: { type: "string", multiple: true },
  resources: { type: "string" },
  manifest: { type: "string" },
  ledger: { type: "string" },
  record: { type: "string" },
  source: { type: "string" },
  "development-copy": { type: "boolean" },
  "include-templates": { type: "boolean" },
  repository: { type: "string" },
  help: { type: "boolean", short: "h" },
} as const;

/** The options each command accepts. Any other option is a usage error. */
const COMMAND_OPTIONS: Readonly<Record<string, readonly string[]>> = {
  regenerate: ["version", "kind", "resources", "manifest", "ledger", "help"],
  verify: ["source", "development-copy", "include-templates", "repository", "resources", "manifest", "ledger", "help"],
  locations: ["manifest", "record", "help"],
};

/** The repository root, from this tool's own location. Used only by the development-copy diagnostic. */
function defaultRepositoryRoot(): string {
  return path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
}

function usageError(message: string): ToolFailure {
  return new ToolFailure("usage", message);
}

function parse(argv: readonly string[]) {
  try {
    return parseArgs({ args: [...argv], options: OPTIONS, allowPositionals: true, strict: true });
  } catch (error) {
    throw usageError(`invalid arguments: ${(error as Error).message.split("\n")[0]}`);
  }
}

function locations(values: { resources?: string | undefined; manifest?: string | undefined; ledger?: string | undefined }) {
  const resourceRoot = path.resolve(values.resources ?? methodologyLocation.resourceRoot);
  const manifestPath = path.resolve(values.manifest ?? methodologyLocation.manifestPath);
  const ledgerPath = path.resolve(values.ledger ?? path.join(path.dirname(manifestPath), "version-ledger.json"));
  return { resourceRoot, manifestPath, ledgerPath };
}

function parseKinds(values: readonly string[] | undefined): Map<string, string> {
  const kinds = new Map<string, string>();
  for (const value of values ?? []) {
    const at = value.indexOf("=");
    if (at <= 0 || at === value.length - 1) throw usageError(`--kind expects <logical-path>=<kind>: ${JSON.stringify(value)}`);
    const name = value.slice(0, at);
    const kind = value.slice(at + 1);
    const earlier = kinds.get(name);
    if (earlier !== undefined && earlier !== kind) throw new Rejection(`--kind gives two kinds for ${JSON.stringify(name)}`);
    kinds.set(name, kind);
  }
  return kinds;
}

async function execute(argv: readonly string[], io: Io): Promise<number> {
  const { values, positionals } = parse(argv);
  if (positionals.length === 0 && values.help === true) {
    io.stdout(USAGE);
    return 0;
  }
  const [command, ...rest] = positionals;
  if (command === undefined) throw usageError("a command is required (try --help)");
  const allowed = COMMAND_OPTIONS[command];
  if (allowed === undefined) throw usageError(`unknown command: ${JSON.stringify(command)}`);
  if (rest.length > 0) throw usageError(`unexpected argument: ${JSON.stringify(rest[0])}`);
  for (const name of Object.keys(values)) {
    if (!allowed.includes(name)) throw usageError(`option --${name} is not valid for ${command}`);
  }
  if (values.help === true) {
    io.stdout(USAGE);
    return 0;
  }

  if (command === "regenerate") {
    const result = await regenerate({
      ...locations(values),
      version: values.version,
      kinds: parseKinds(values.kind),
    });
    io.stdout(
      [
        `methodology version: ${result.version}`,
        `resources: ${result.resources}`,
        `manifest: ${result.manifestWritten ? "written" : "unchanged"}`,
        `ledger: ${result.ledgerEntryAdded ? "version added" : "unchanged"}`,
        "",
      ].join("\n"),
    );
    return 0;
  }
  if (command === "verify") {
    const diagnostic = values["development-copy"] === true;
    if (diagnostic === (values.source !== undefined)) {
      throw usageError("verify needs exactly one of --source <dir> and --development-copy");
    }
    if (!diagnostic && (values["include-templates"] === true || values.repository !== undefined)) {
      throw usageError("--include-templates and --repository are only valid with --development-copy");
    }
    const report = await compareWithSource({
      ...locations(values),
      source: path.resolve(diagnostic ? (values.repository ?? defaultRepositoryRoot()) : (values.source as string)),
      ...(diagnostic ? { developmentCopy: { includeTemplates: values["include-templates"] === true } } : {}),
    });
    io.stdout(formatReport(report));
    return exitCodeOf(report);
  }
  if (command === "locations") {
    const manifestPath = path.resolve(values.manifest ?? methodologyLocation.manifestPath);
    const recordPath = path.resolve(values.record ?? path.join(path.dirname(manifestPath), LOCATION_RECORD_NAME));
    const manifestText = await readTextIfPresent(manifestPath, "manifest");
    if (manifestText === undefined) throw new ToolFailure("operational", "the manifest is missing");
    const recordText = await readTextIfPresent(recordPath, "location record");
    let description;
    try {
      description = describeLocations({ manifestText, recordText, accepted: RUNTIME_ACCEPTED });
    } catch (error) {
      throw new ToolFailure("operational", `the manifest or the location record is invalid: ${(error as Error).message}`);
    }
    io.stdout(description.text);
    return description.accepted ? 0 : 1;
  }
  throw usageError(`unknown command: ${JSON.stringify(command)}`);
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
