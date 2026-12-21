#!/usr/bin/env node
import { spawn, spawnSync } from "node:child_process";
import { existsSync, lstatSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { makeBundle, type BundleWorkspace } from "./bundle.js";
import { describeTestedState } from "./git.js";
import { ingestBundle } from "./ingest.js";
import { LINUX_SCOPE } from "./linux-scope.js";
import { findVariant, type Variant } from "./variants.js";
import { discoverWorkspaces, selectWorkspaces } from "./workspaces.js";

// The Linux suite run on the host (Story v2.2/004, plan §5): copies the working tree (tracked and untracked, not ignored) into a
// Linux container, installs, builds and runs each workspace's suite there, then hands the result bundle to the reporter's ingest.
// Usage: node tests/reporter/dist/linux.js --variant <name> [--workspace <dir|name>]... [--out <bundle file>] [--no-ingest] [-- <vitest args>]

const USAGE = "Usage: node tests/reporter/dist/linux.js --variant <name> [--workspace <dir|name>]... [--out <bundle file>] [--no-ingest] [-- <vitest args>]";
const STATUS_DIR = "tests/status";

/** The image of a variant: the official Node.js image, Debian 12, which brings Git. The Node.js version is part of the tag. */
export const imageFor = (variant: Variant): string => variant.image ?? `node:${variant.node}-bookworm`;

function docker(args: string[], input?: Buffer): { status: number | null; stdout: Buffer; stderr: Buffer } {
  const result = spawnSync("docker", args, { input, maxBuffer: 1024 * 1024 * 1024 });
  return { status: result.status, stdout: result.stdout ?? Buffer.alloc(0), stderr: result.stderr ?? Buffer.alloc(0) };
}

/** The files of the working tree as the reporter fingerprints it: tracked and untracked, not ignored; a file deleted since the index is skipped. */
function treeFiles(repoRoot: string): string[] {
  const listed = spawnSync("git", ["ls-files", "-co", "--exclude-standard", "-z"], { cwd: repoRoot, maxBuffer: 256 * 1024 * 1024 });
  if (listed.status !== 0) throw new Error(`git ls-files failed: ${String(listed.stderr)}`);
  const files = String(listed.stdout).split("\0").filter(Boolean);
  return [...new Set(files)].filter((file) => {
    try {
      lstatSync(path.join(repoRoot, file));
      return true;
    } catch {
      return false;
    }
  });
}

function execStream(container: string, command: string[], opts: { input?: NodeJS.ReadableStream; env?: string[]; cwd?: string; work?: string } = {}): Promise<number | null> {
  const args = ["exec", "-w", opts.cwd ?? opts.work ?? "/home/node/work", ...(opts.input ? ["-i"] : []), ...(opts.env ?? []).flatMap((entry) => ["-e", entry]), container, ...command];
  return new Promise((resolve, reject) => {
    const child = spawn("docker", args, { stdio: [opts.input ? "pipe" : "ignore", "inherit", "inherit"] });
    if (opts.input) opts.input.pipe(child.stdin!);
    child.on("error", reject);
    child.on("close", (code) => resolve(code));
  });
}

export interface LinuxRunOptions {
  repoRoot: string;
  variant: Variant;
  selectors: readonly string[];
  vitestArgs: readonly string[];
  bundleOut?: string;
  ingest: boolean;
}

export async function runLinux(opts: LinuxRunOptions): Promise<number> {
  const { variant, repoRoot } = opts;
  if (variant.platform === undefined) throw new Error(`The variant ${variant.name} runs only on its CI runner; it has no local container.`);
  if (docker(["version", "--format", "{{.Server.Version}}"]).status !== 0) throw new Error("No container runtime is available (docker did not answer).");
  const selectors = opts.selectors.length > 0 ? opts.selectors : LINUX_SCOPE;
  selectWorkspaces(discoverWorkspaces(repoRoot), selectors); // an unknown selector is refused before a container starts
  const before = describeTestedState(repoRoot, [STATUS_DIR]);
  const files = treeFiles(repoRoot);
  const image = imageFor(variant);
  const user = variant.user ?? "node";
  const home = `/home/${user}`;
  const name = `rdd-linux-${variant.name}-${String(process.pid)}`;
  const scratch = mkdtempSync(path.join(os.tmpdir(), "rdd-linux-run-"));
  console.log(`Variant ${variant.name} (${variant.description}); image ${image}; ${String(files.length)} files; tree ${before.tree}`);
  try {
    // `--init` reaps processes the suites leave, which PID 1 would not; the node user is not root, as the suites' permission tests require.
    const created = docker(["create", "--init", "--platform", variant.platform, "--user", user, "--name", name, "--workdir", home, image, "sleep", "infinity"]);
    if (created.status !== 0) throw new Error(`docker create failed: ${String(created.stderr).trim()}`);
    if (docker(["start", name]).status !== 0) throw new Error("docker start failed");
    const tar = spawn("tar", ["-c", "--no-xattrs", "--null", "-T", "-", "-f", "-"], { cwd: repoRoot, env: { ...process.env, COPYFILE_DISABLE: "1" }, stdio: ["pipe", "pipe", "inherit"] });
    tar.stdin.end(files.join("\0") + "\0");
    const mk = await execStream(name, ["mkdir", "-p", `${home}/work`], { cwd: home });
    if (mk !== 0) throw new Error("could not create the work folder");
    const extracted = await execStream(name, ["tar", "-x", "-C", `${home}/work`, "-f", "-"], { input: tar.stdout, cwd: home });
    if (extracted !== 0) throw new Error("could not extract the working tree in the container");
    const steps: Array<[string, string[]]> = [
      ["install", ["npm", "ci", "--ignore-scripts", "--no-audit", "--no-fund"]],
      ["build", ["npx", "turbo", "run", "build"]],
    ];
    for (const [label, command] of steps) {
      console.log(`\n--- ${label}`);
      const code = await execStream(name, command, { env: ["TURBO_TELEMETRY_DISABLED=1", "CI=1"], work: `${home}/work` });
      if (code !== 0) throw new Error(`${label} failed in the container (exit ${String(code)})`);
    }
    console.log("\n--- tests");
    const rawIn = "/tmp/rdd-linux-raw.json";
    const worked = await execStream(name, ["node", "tests/reporter/dist/linux-container.js", "--out", rawIn, ...selectors.flatMap((s) => ["--workspace", s]), ...(opts.vitestArgs.length > 0 ? ["--", ...opts.vitestArgs] : [])], { work: `${home}/work` });
    if (worked !== 0) throw new Error(`the container run failed (exit ${String(worked)})`);
    const rawFile = path.join(scratch, "raw.json");
    const copied = docker(["cp", `${name}:${rawIn}`, rawFile]);
    if (copied.status !== 0) throw new Error(`could not copy the result out: ${String(copied.stderr).trim()}`);
    const raw = JSON.parse(readFileSync(rawFile, "utf8")) as { environment: Record<string, string>; workspaces: BundleWorkspace[] };
    const after = describeTestedState(repoRoot, [STATUS_DIR]);
    if (after.revision !== before.revision || after.tree !== before.tree) throw new Error("The working tree changed while the container ran; the tested state is ambiguous, so nothing was recorded.");
    const complete = opts.vitestArgs.length === 0;
    const bundle = makeBundle(variant.name, before, complete, { ...raw.environment, image, platform: variant.platform, tier: variant.tier }, raw.workspaces);
    const bundleFile = opts.bundleOut ?? path.join(scratch, "bundle.json");
    writeFileSync(bundleFile, JSON.stringify(bundle));
    if (opts.bundleOut !== undefined) console.log(`Bundle written to ${bundleFile}`);
    if (!opts.ingest) return 0;
    return ingestBundle({ repoRoot, bundle, variant: variant.name, excludeFromTree: [STATUS_DIR] }).exitCode;
  } finally {
    docker(["rm", "-f", name]);
    rmSync(scratch, { recursive: true, force: true });
  }
}

async function main(argv: string[]): Promise<number> {
  const selectors: string[] = [];
  let variantName = "";
  let out: string | undefined;
  let ingest = true;
  let rest: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i] ?? "";
    if (arg === "--") {
      rest = argv.slice(i + 1);
      break;
    } else if (arg === "--variant") variantName = argv[++i] ?? "";
    else if (arg === "--workspace") selectors.push(argv[++i] ?? "");
    else if (arg === "--out") out = path.resolve(argv[++i] ?? "");
    else if (arg === "--no-ingest") ingest = false;
    else if (arg === "--help" || arg === "-h") {
      console.log(USAGE);
      return 0;
    } else throw new Error(`Unknown argument "${arg}"\n\n${USAGE}`);
  }
  if (variantName === "") throw new Error(`--variant is required\n\n${USAGE}`);
  const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
  if (!existsSync(path.join(repoRoot, "package.json"))) throw new Error("not run from the repository");
  return runLinux({ repoRoot, variant: findVariant(variantName), selectors, vitestArgs: rest, ...(out === undefined ? {} : { bundleOut: out }), ingest });
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).then(
    (code) => process.exit(code),
    (error: unknown) => {
      console.error(error instanceof Error ? error.message : error);
      process.exit(2);
    },
  );
}
