#!/usr/bin/env node
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArguments, USAGE } from "./args.js";
import { parseBundle } from "./bundle.js";
import { readComplexTests } from "./complex.js";
import { ingestBundle } from "./ingest.js";
import { acquireRunLock } from "./lock.js";
import { runAndRecord } from "./runner.js";
import { affectedWorkspaces, discoverWorkspaces, selectWorkspaces } from "./workspaces.js";

async function main(argv: string[]): Promise<number> {
  const args = parseArguments(argv);
  if (args.help) {
    console.log(USAGE);
    return 0;
  }
  const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
  if (args.ingest !== "") return ingestBundle({ repoRoot, bundle: parseBundle(readFileSync(args.ingest, "utf8")), variant: args.variant }).exitCode;
  const all = discoverWorkspaces(repoRoot);
  const workspaces = args.affected ? affectedWorkspaces(repoRoot, all) : selectWorkspaces(all, args.workspaces);
  if (workspaces.length === 0) {
    console.log("No workspaces selected; nothing executed and nothing recorded.");
    return 0;
  }
  const exclude = args.ordinary ? readComplexTests(repoRoot, all) : undefined;
  const release = acquireRunLock();
  try {
    return (await runAndRecord({ repoRoot, workspaces, vitestArgs: args.vitestArgs, ...(exclude === undefined ? {} : { exclude }) })).exitCode;
  } finally {
    release();
  }
}

main(process.argv.slice(2)).then(
  (code) => process.exit(code),
  (error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(2);
  },
);
