#!/usr/bin/env node
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runAndRecord } from "./runner.js";
import { affectedWorkspaces, discoverWorkspaces, selectWorkspaces } from "./workspaces.js";

const USAGE = `Usage: node tests/reporter/dist/cli.js [--workspace <dir|name>]... [--affected] [-- <vitest args>]

Runs the tests of the selected workspaces (default: all) and records the actual
results in tests/status/TEST-STATUS.md. Arguments after "--" go to \`vitest run\`.
Exit codes: 0 all executed tests passed and every vitest run exited with 0, 1 test or load failures
or a non-zero vitest exit (for example a failing global teardown), 2 reporter error.`;

async function main(argv: string[]): Promise<number> {
  const selectors: string[] = [];
  let affected = false;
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
    else if (arg === "--help" || arg === "-h") {
      console.log(USAGE);
      return 0;
    } else throw new Error(`Unknown argument "${arg}"\n\n${USAGE}`);
  }
  const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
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
