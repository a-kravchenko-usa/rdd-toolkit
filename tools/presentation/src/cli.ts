#!/usr/bin/env node
/**
 * `tools/presentation` command line (Story v3/004). Development tooling only: it reads Git through a fixed read-only
 * allow-list and never commits, tags or pushes. Exit status: 0 success, 1 refusal or finding, 2 usage error.
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { checkReleases } from "./check.js";
import { runImport } from "./import.js";
import { readLedger } from "./ledger.js";
import { layoutOf } from "./paths.js";
import { produce, produceLocal, Refusal } from "./produce.js";
import { recover, RecoverRefusal } from "./recover.js";
import { repositoryRoot } from "./root.js";

export const USAGE = `Usage: node tools/presentation/dist/cli.js <command> [options]

  import --evidence <dir> --digests <list> --digest-of-list <sha256> --into <workspace> --report <file>
      One-time, byte-identical import of the handed-over Documentation (Story v3/004 slice 2).
  produce --release presentation-<n> --kind internal|public-presentation --describes <rev> --label <vN|vN-development>
          --approval <path#anchor> --documentation new:<version>|carry:<release> [--carry-artifacts <release>]
          [--baseline --freeze-start <rev>] [--public-decision <ref> --currency <ref> --pre-publication <ref>]
      Produces a release from the tagged, clean HEAD. Reads Git; never writes it.
  produce-local --out <dir>
      A local integration artifact from any working state, written only to <dir>.
  check [<releases-root>]
      Checks a releases root (default: presentation-releases, compared with HEAD), or a copied directory.
  recover [--complete | --abandon --reason <text>]
      Resolves what an interrupted production left. Idempotent.
  list
      Prints the ledger.`;

export { repositoryRoot };

class UsageError extends Error {}

/** Parses `--name value` pairs and bare `--flag`s; every name must be known. */
export function parseOptions(args: readonly string[], values: readonly string[], flags: readonly string[] = []): Record<string, string | true> {
  const parsed: Record<string, string | true> = {};
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]!;
    const name = arg.startsWith("--") ? arg.slice(2) : "";
    if (flags.includes(name)) parsed[name] = true;
    else if (values.includes(name)) {
      const value = args[++i];
      if (value === undefined || value.startsWith("--")) throw new UsageError(`--${name} requires a value`);
      if (name in parsed) throw new UsageError(`--${name} is given twice`);
      parsed[name] = value;
    } else throw new UsageError(`unknown argument "${arg}"`);
  }
  return parsed;
}

function required(options: Record<string, string | true>, names: readonly string[]): Record<string, string> {
  for (const name of names) if (typeof options[name] !== "string") throw new UsageError(`--${name} is required`);
  return options as Record<string, string>;
}

export async function main(argv: readonly string[]): Promise<number> {
  const [command, ...rest] = argv;
  if (command === undefined || command === "--help" || command === "-h") {
    console.log(USAGE);
    return 0;
  }
  try {
    switch (command) {
      case "import": {
        const names = ["evidence", "digests", "digest-of-list", "into", "report"];
        const options = required(parseOptions(rest, names), names);
        const into = path.resolve(options["into"]!);
        const result = await runImport({
          evidence: path.resolve(options["evidence"]!),
          digests: path.resolve(options["digests"]!),
          digestOfList: options["digest-of-list"]!,
          into,
          report: path.resolve(options["report"]!),
          intoName: path.relative(repositoryRoot, into).split(path.sep).join("/") || ".",
        });
        console.log(`Imported ${result.files.length} files; ${result.urls} URLs derive equally; freeze start ${result.freezeStart}.`);
        return 0;
      }
      case "produce": {
        const options = parseOptions(rest, ["release", "kind", "describes", "label", "approval", "documentation", "carry-artifacts", "freeze-start", "public-decision", "currency", "pre-publication"], ["baseline"]);
        const o = required(options, ["release", "kind", "describes", "label", "approval", "documentation"]);
        if (o["kind"] !== "internal" && o["kind"] !== "public-presentation") throw new UsageError("--kind is internal or public-presentation");
        const documentation = /^new:(.+)$/.exec(o["documentation"]!) ? { mode: "new" as const, version: o["documentation"]!.slice(4) } : /^carry:(.+)$/.exec(o["documentation"]!) ? { mode: "carry" as const, release: o["documentation"]!.slice(6) } : null;
        if (!documentation) throw new UsageError("--documentation is new:<version> or carry:<release>");
        const result = await produce({
          root: repositoryRoot,
          release: o["release"]!,
          kind: o["kind"],
          describes: o["describes"]!,
          label: o["label"]!,
          approval: o["approval"]!,
          documentation,
          ...(typeof options["carry-artifacts"] === "string" ? { carryArtifacts: [options["carry-artifacts"]] } : {}),
          ...(options["baseline"] === true ? { baseline: true } : {}),
          ...(typeof options["freeze-start"] === "string" ? { freezeStart: options["freeze-start"] } : {}),
          ...(typeof options["public-decision"] === "string" ? { publicDecision: options["public-decision"] } : {}),
          ...(typeof options["currency"] === "string" ? { currency: options["currency"] } : {}),
          ...(typeof options["pre-publication"] === "string" ? { prePublication: options["pre-publication"] } : {}),
        });
        console.log(`Produced ${result.release} (${result.line.kind}) at ${path.relative(repositoryRoot, result.directory)}:`);
        for (const artifact of result.line.artifacts) console.log(`  ${artifact.file} ${artifact.integrity} (produced by ${artifact.producedBy.release})`);
        console.log(`  productRelease ${result.line.productRelease}; source ${result.line.source.commit}`);
        return 0;
      }
      case "produce-local": {
        const o = required(parseOptions(rest, ["out"]), ["out"]);
        const result = await produceLocal({ root: repositoryRoot, out: path.resolve(o["out"]!) });
        console.log(`Produced the local integration artifact ${result.identity} at ${result.directory}`);
        return 0;
      }
      case "check": {
        if (rest.length > 1) throw new UsageError("check takes at most one directory");
        const problems = rest[0] ? checkReleases(path.resolve(rest[0])) : checkReleases(layoutOf(repositoryRoot).releases, { repository: repositoryRoot });
        if (problems.length > 0) {
          console.error(`check: ${problems.length} problem(s)\n  ${problems.join("\n  ")}`);
          return 1;
        }
        console.log("check: consistent");
        return 0;
      }
      case "recover": {
        const options = parseOptions(rest, ["reason"], ["complete", "abandon"]);
        if (options["complete"] && options["abandon"]) throw new UsageError("--complete and --abandon exclude each other");
        if (options["abandon"] && typeof options["reason"] !== "string") throw new UsageError("--abandon requires --reason");
        const mode = options["complete"] ? { mode: "complete" as const } : options["abandon"] ? { mode: "abandon" as const, reason: options["reason"] as string } : { mode: "none" as const };
        console.log(`recover: ${recover({ root: repositoryRoot, mode })}`);
        return 0;
      }
      case "list": {
        if (rest.length > 0) throw new UsageError("list takes no argument");
        const ledger = readLedger(layoutOf(repositoryRoot).ledger);
        if (ledger.lines.length === 0) console.log("The ledger records no release.");
        for (const line of ledger.lines) {
          if (line.status === "abandoned") console.log(`${line.release}  abandoned  ${line.reason}`);
          else console.log(`${line.release}  ${line.kind}${line.baseline ? " (migration baseline)" : ""}  ${line.productRelease}  source ${line.source.commit.slice(0, 12)}  ${line.artifacts.map((a) => `${a.package}@${a.version}`).join(", ")}`);
        }
        return 0;
      }
      default:
        throw new UsageError(`unknown command "${command}"`);
    }
  } catch (error) {
    if (error instanceof UsageError) {
      console.error(`${error.message}\n\n${USAGE}`);
      return 2;
    }
    if (error instanceof Refusal || error instanceof RecoverRefusal) {
      console.error(error.message);
      return 1;
    }
    console.error(error instanceof Error ? error.message : String(error));
    return 1;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).then((code) => process.exit(code));
}
