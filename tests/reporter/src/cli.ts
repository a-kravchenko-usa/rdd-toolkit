#!/usr/bin/env node
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseBundle } from "./bundle.js";
import { ingestBundle } from "./ingest.js";
import { runAndRecord } from "./runner.js";
import { affectedWorkspaces, discoverWorkspaces, selectWorkspaces } from "./workspaces.js";

const USAGE = `Usage: node tests/reporter/dist/cli.js [--workspace <dir|name>]... [--affected] [-- <vitest args>]
       node tests/reporter/dist/cli.js --ingest <bundle> --variant <name>

Runs the tests of the selected workspaces (default: all) and records the actual
results in tests/status/TEST-STATUS.md. Arguments after "--" go to \`vitest run\`.
Exit codes: 0 all executed tests passed and every vitest run exited with 0, 1 test or load failures
or a non-zero vitest exit (for example a failing global teardown), 2 reporter error.
--ingest records the results of a Linux run (made by tests/reporter/dist/linux.js) under the identity of their variant.`;

async function main(argv: string[]): Promise<number> {
  const selectors: string[] = [];
  let affected = false;
  let ingest = "";
  let variant = "";
  let rest: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i] ?? "";
    if (arg === "--") {
      rest = argv.slice(i + 1);
      break;
    } else if (arg === "--workspace") {
      const value = argv[++i];
      if (!value) throw new Error("--workspace requires a value");
      selectors.push(value);
    } else if (arg === "--affected") affected = true;
    else if (arg === "--ingest") ingest = argv[++i] ?? "";
    else if (arg === "--variant") variant = argv[++i] ?? "";
    else if (arg === "--help" || arg === "-h") {
      console.log(USAGE);
      return 0;
    } else throw new Error(`Unknown argument "${arg}"\n\n${USAGE}`);
  }
  const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
  if (ingest !== "" || variant !== "") {
    if (ingest === "" || variant === "") throw new Error(`--ingest and --variant go together\n\n${USAGE}`);
    if (selectors.length > 0 || affected || rest.length > 0) throw new Error(`--ingest takes no workspace, --affected or vitest argument\n\n${USAGE}`);
    return ingestBundle({ repoRoot, bundle: parseBundle(readFileSync(ingest, "utf8")), variant }).exitCode;
  }
  const all = discoverWorkspaces(repoRoot);
  const workspaces = affected ? affectedWorkspaces(repoRoot, all) : selectWorkspaces(all, selectors);
  if (workspaces.length === 0) {
    console.log("No workspaces selected; nothing executed and nothing recorded.");
    return 0;
  }
  return (await runAndRecord({ repoRoot, workspaces, vitestArgs: rest })).exitCode;
}

main(process.argv.slice(2)).then(
  (code) => process.exit(code),
  (error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(2);
  },
);
