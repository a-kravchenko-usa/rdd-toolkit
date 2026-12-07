import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";
import { ToolFailure } from "./errors.js";
import { SANDBOX_PROFILE, containerControl, macosSandboxControl } from "./isolation.js";
import type { IsolationOutcome } from "./isolation.js";
import { packageRelative, sha256OfBytes } from "./inventory.js";
import { readArchive } from "./tar.js";

/** The directory of the two probe scripts, next to this package's `dist`. */
export const PROBE_DIRECTORY = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "probe");
export const REAL_PROBE_SCRIPT = path.join(PROBE_DIRECTORY, "probe.mjs");
const DENY_NETWORK = path.join(PROBE_DIRECTORY, "deny-network.mjs");

export interface NpmInstallation {
  readonly directory: string;
  readonly version: string;
  readonly publishFile: string;
  readonly libnpmpublishVersion: string | undefined;
}

/** Locates the toolchain npm from the real path of the `npm` on the search path. */
export function locateNpm(searchPath: string = process.env["PATH"] ?? ""): NpmInstallation {
  for (const directory of searchPath.split(path.delimiter)) {
    const candidate = path.join(directory, "npm");
    if (!existsSync(candidate)) continue;
    const real = realpathSync(candidate);
    const npmDirectory = path.resolve(path.dirname(real), "..");
    if (!existsSync(path.join(npmDirectory, "package.json"))) continue;
    const version = (JSON.parse(readFileSync(path.join(npmDirectory, "package.json"), "utf8")) as { version: string }).version;
    const publishFile = path.join(npmDirectory, "node_modules", "libnpmpublish", "lib", "publish.js");
    const libraryManifest = path.join(npmDirectory, "node_modules", "libnpmpublish", "package.json");
    return { directory: npmDirectory, version, publishFile, libnpmpublishVersion: existsSync(libraryManifest) ? (JSON.parse(readFileSync(libraryManifest, "utf8")) as { version: string }).version : undefined };
  }
  throw new ToolFailure("npm cannot be found on the search path");
}

export interface Finding {
  readonly ok: boolean;
  readonly detail: string;
}

/** Check (a): the packed package.json declares `"private": true`. */
export function staticPrivateCheck(tarball: Buffer): Finding {
  const entry = readArchive(tarball).find((candidate) => packageRelative(candidate.path) === "package.json");
  if (entry === undefined) return { ok: false, detail: "the tarball has no package.json" };
  try {
    return (JSON.parse(entry.content.toString("utf8")) as { private?: unknown }).private === true ? { ok: true, detail: 'package.json declares "private": true' } : { ok: false, detail: '"private" is not true' };
  } catch {
    return { ok: false, detail: "package.json is not valid JSON" };
  }
}

/**
 * Check (c): the publication routine is read, never executed. Its syntax tree must show that the
 * exported function's first statement is the private-package refusal, before any other statement.
 */
export function inspectPublication(source: string): Finding {
  const file = ts.createSourceFile("publish.js", source, ts.ScriptTarget.ESNext, true, ts.ScriptKind.JS);
  let exported: string | undefined;
  for (const statement of file.statements) {
    if (ts.isExpressionStatement(statement) && ts.isBinaryExpression(statement.expression) && statement.expression.left.getText(file) === "module.exports" && ts.isIdentifier(statement.expression.right)) {
      exported = statement.expression.right.text;
    }
  }
  if (exported === undefined) return { ok: false, detail: "the module does not export a single named function" };
  for (const statement of file.statements) {
    let fn: ts.FunctionLikeDeclaration | undefined;
    if (ts.isFunctionDeclaration(statement) && statement.name?.text === exported) fn = statement;
    if (ts.isVariableStatement(statement)) {
      for (const declaration of statement.declarationList.declarations) {
        if (ts.isIdentifier(declaration.name) && declaration.name.text === exported && declaration.initializer !== undefined && (ts.isArrowFunction(declaration.initializer) || ts.isFunctionExpression(declaration.initializer))) fn = declaration.initializer;
      }
    }
    if (fn === undefined) continue;
    const parameter = fn.parameters[0]?.name.getText(file);
    const body = fn.body;
    if (body === undefined || !ts.isBlock(body) || parameter === undefined) return { ok: false, detail: "the exported function has no block body or no first parameter" };
    const first = body.statements[0];
    if (first === undefined || !ts.isIfStatement(first)) return { ok: false, detail: "the first statement of the exported function is not a condition" };
    const condition = first.expression.getText(file);
    const thrown = first.thenStatement.getText(file);
    if (condition !== `${parameter}.private` || !/^\{?\s*throw\b/.test(thrown) || !thrown.includes("EPRIVATE")) {
      return { ok: false, detail: "the first statement is not the private-package refusal (EPRIVATE) before any other operation" };
    }
    return { ok: true, detail: "the exported function's first statement refuses a private package with EPRIVATE" };
  }
  return { ok: false, detail: `the exported function ${exported} is not found in the module` };
}

export interface ProbeOutcome {
  readonly passed: boolean;
  readonly reason: string;
  readonly childExit: number | null;
  readonly outcome: { threw: boolean; code: string | null; message: string | null; loaded: boolean } | undefined;
  readonly attempts: string[];
}

export interface ProbeInput {
  readonly manifest: unknown;
  readonly tarballPath: string;
  readonly npmDirectory: string;
  readonly isolation: IsolationOutcome;
  /** The script to run. Default: the real probe. A stand-in is allowed only with the `test-stand-in` isolation. */
  readonly script?: string;
}

/**
 * Starts the one probe child process (plan §4.11): `node --permission` with reads limited to npm's
 * own directory, the probe directory and the tarball, writes limited to a directory of its own, the
 * network-denying module preloaded before anything else, inside the OS-level block when there is one.
 * It never runs the real probe against npm's code without an effective block. The pass condition is
 * exhaustive: `EPRIVATE`, no recorded attempt and a clean exit; every other outcome fails.
 */
export function runProbe(input: ProbeInput): ProbeOutcome {
  const script = input.script ?? REAL_PROBE_SCRIPT;
  const libraryPresent = existsSync(path.join(input.npmDirectory, "node_modules", "libnpmpublish"));
  const stand = input.isolation.mechanism === "test-stand-in";
  if (stand && script === REAL_PROBE_SCRIPT && libraryPresent) throw new ToolFailure("refusing to run npm's code under a test stand-in isolation");
  if (!stand && !input.isolation.effective) throw new ToolFailure("refusing to run the probe without an effective network block");
  const work = mkdtempSync(path.join(os.tmpdir(), "rdd-probe-"));
  try {
    const attemptsFile = path.join(realpathSync(work), "attempts.txt");
    writeFileSync(attemptsFile, "");
    // The permission model compares resolved paths, so every allowed path is a real path.
    const real = (target: string): string => (existsSync(target) ? realpathSync(target) : target);
    // The argument paths are canonicalized exactly like the allowances: the loader resolves a symbolic spelling through
    // components (for example /var) that the allowances do not cover, so only the real spelling can be read.
    const flags = ["--permission", `--allow-fs-read=${real(input.npmDirectory)}`, `--allow-fs-read=${real(PROBE_DIRECTORY)}`, `--allow-fs-read=${real(path.dirname(script))}`, `--allow-fs-read=${real(input.tarballPath)}`, `--allow-fs-write=${real(work)}`, "--import", pathToFileURL(DENY_NETWORK).href, real(script), real(input.npmDirectory), real(input.tarballPath), JSON.stringify(input.manifest)];
    const sandboxed = input.isolation.mechanism === "sandbox-exec";
    const command = sandboxed ? "sandbox-exec" : process.execPath;
    const args = sandboxed ? ["-p", SANDBOX_PROFILE, process.execPath, ...flags] : flags;
    const child = spawnSync(command, args, { env: { PATH: "/usr/bin:/bin", RDD_PROBE_ATTEMPTS: attemptsFile }, encoding: "utf8", timeout: 120_000 });
    const attempts = readFileSync(attemptsFile, "utf8").split("\n").filter((line) => line !== "");
    let outcome: ProbeOutcome["outcome"];
    try {
      outcome = JSON.parse(child.stdout.trim().split("\n").pop() ?? "") as ProbeOutcome["outcome"];
    } catch {
      outcome = undefined;
    }
    let reason = "";
    if (child.status !== 0) reason = `the probe process ended abnormally (status ${String(child.status)}${child.signal === null ? "" : `, signal ${child.signal}`})`;
    else if (outcome === undefined) reason = "the probe reported nothing readable";
    else if (attempts.length > 0) reason = `a network or process operation was attempted and blocked: ${attempts.join(", ")}`;
    else if (!outcome.threw) reason = "the publication routine did not throw";
    else if (outcome.code !== "EPRIVATE") reason = `the publication routine threw ${outcome.code ?? "an error without a code"}, not EPRIVATE`;
    return { passed: reason === "", reason: reason === "" ? "the routine refused with EPRIVATE and nothing was attempted" : reason, childExit: child.status, outcome, attempts };
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

export interface SafeguardResult {
  readonly static: Finding;
  readonly inspection: Finding;
  readonly npm: { version: string; libnpmpublishVersion: string | undefined; publishFileSha256: string | undefined };
  readonly isolation: IsolationOutcome;
  readonly probe: ProbeOutcome | undefined;
  /** `executed` when the probe ran under an effective block; `reduced` when it was not executed. */
  readonly evidence: "executed" | "reduced";
  readonly passed: boolean;
  readonly statements: readonly string[];
}

/** The whole safeguard check (AC-006): (a), (c), the isolation control, and the probe or the documented reduced-evidence fallback. */
export async function safeguardProbe(tarball: Buffer, tarballPath: string, options: { isolation?: IsolationOutcome; npm?: NpmInstallation } = {}): Promise<SafeguardResult> {
  const npm = options.npm ?? locateNpm();
  const staticCheck = staticPrivateCheck(tarball);
  const source = existsSync(npm.publishFile) ? readFileSync(npm.publishFile, "utf8") : undefined;
  const inspection = source === undefined ? { ok: false, detail: "npm's publication routine cannot be found" } : inspectPublication(source);
  const isolation = options.isolation ?? (process.platform === "linux" ? await containerControl() : await macosSandboxControl());
  const statements = ["a dry-run publication is not a refusal under the toolchain npm (it does not refuse a private package and reads the registry); no publish command is ever run."];
  let probe: ProbeOutcome | undefined;
  let evidence: SafeguardResult["evidence"] = "reduced";
  if (isolation.effective && staticCheck.ok && inspection.ok) {
    const manifest = JSON.parse(readArchive(tarball).find((entry) => packageRelative(entry.path) === "package.json")?.content.toString("utf8") ?? "{}") as unknown;
    probe = runProbe({ manifest, tarballPath, npmDirectory: npm.directory, isolation });
    evidence = "executed";
  } else if (!isolation.effective) {
    statements.push(`reduced-evidence: the npm refusal was not executed: OS-level network isolation could not be established (${isolation.reason ?? "unknown reason"}).`);
  }
  const passed = staticCheck.ok && inspection.ok && (evidence === "reduced" ? !isolation.effective : probe?.passed === true);
  return { static: staticCheck, inspection, npm: { version: npm.version, libnpmpublishVersion: npm.libnpmpublishVersion, publishFileSha256: source === undefined ? undefined : sha256OfBytes(Buffer.from(source)) }, isolation, probe, evidence, passed, statements };
}

/** Writes the safeguard result into the evidence directory (`safeguard/result.json`). */
export function recordSafeguard(evidenceDirectory: string, artifactSha256: string, result: SafeguardResult): void {
  mkdirSync(path.join(evidenceDirectory, "safeguard"), { recursive: true });
  writeFileSync(path.join(evidenceDirectory, "safeguard", "result.json"), `${JSON.stringify({ artifactSha256, ...result }, null, 2)}\n`);
}
