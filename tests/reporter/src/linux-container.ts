#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { makeBundle } from "./bundle.js";
import { describeTestedState } from "./git.js";
import { LINUX_SCOPE } from "./linux-scope.js";
import { executeWorkspaces } from "./runner.js";
import { findVariant } from "./variants.js";
import { discoverWorkspaces, selectWorkspaces } from "./workspaces.js";

// Runs INSIDE the Linux container (Story v2.2/004, plan §5): executes the selected workspaces' suites with the reporter's own
// vitest runner and writes the raw results as JSON. It records nothing; the host hands the result to the reporter's ingest.
// Usage: node tests/reporter/dist/linux-container.js --out <file> [--workspace <dir|name>]... [-- <vitest args>]
// On a CI runner (Story v2.2/004, D-3) the suites run natively, not in a container, and the same script writes the complete bundle itself, from a clean committed checkout:
//        node tests/reporter/dist/linux-container.js --variant <linux-x64|linux-arm64-ci> --bundle <file> [-- <vitest args>]
// The bundle is then recorded locally by `node tests/reporter/dist/cli.js --ingest <file> --variant <name>`; only the reporter writes `TEST-STATUS.md`.

const run = (command: string, args: string[]): string => {
  const result = spawnSync(command, args, { encoding: "utf8" });
  return result.status === 0 ? result.stdout.trim() : "unknown";
};

function osRelease(): string {
  try {
    return /^PRETTY_NAME="?([^"\n]*)"?$/m.exec(readFileSync("/etc/os-release", "utf8"))?.[1] ?? "unknown";
  } catch {
    return "unknown";
  }
}

async function main(argv: string[]): Promise<number> {
  const selectors: string[] = [];
  let out = "";
  let variant = "";
  let bundle = "";
  let rest: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i] ?? "";
    if (arg === "--") {
      rest = argv.slice(i + 1);
      break;
    } else if (arg === "--out") out = argv[++i] ?? "";
    else if (arg === "--variant") variant = argv[++i] ?? "";
    else if (arg === "--bundle") bundle = argv[++i] ?? "";
    else if (arg === "--workspace") selectors.push(argv[++i] ?? "");
    else throw new Error(`Unknown argument "${arg}"`);
  }
  if ((variant === "") !== (bundle === "")) throw new Error("--variant and --bundle go together");
  if (out === "" && bundle === "") throw new Error("--out requires a file");
  const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
  // A native run is recorded only for a committed, clean checkout, which is checked before anything is run.
  const state = bundle === "" ? undefined : describeTestedState(repoRoot, ["tests/status"]);
  if (state !== undefined && state.tree !== "clean") throw new Error(`the checkout is not clean (${state.tree}); a native run is recorded only for a committed revision`);
  const workspaces = selectWorkspaces(discoverWorkspaces(repoRoot), selectors.length > 0 || bundle === "" ? selectors : LINUX_SCOPE);
  const results = await executeWorkspaces({ repoRoot, workspaces, vitestArgs: rest, stdio: "inherit" });
  const environment = {
    os: osRelease(),
    kernel: run("uname", ["-sr"]),
    machine: os.arch(),
    node: process.version,
    uid: String(process.getuid?.() ?? "unknown"),
    glibc: run("getconf", ["GNU_LIBC_VERSION"]),
  };
  if (state !== undefined) writeFileSync(bundle, JSON.stringify(makeBundle(findVariant(variant).name, state, rest.length === 0, environment, results)));
  if (out !== "") writeFileSync(out, JSON.stringify({ environment, workspaces: results }));
  return 0;
}

main(process.argv.slice(2)).then(
  (code) => process.exit(code),
  (error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(2);
  },
);
