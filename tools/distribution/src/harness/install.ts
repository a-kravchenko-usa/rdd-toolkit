import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync } from "node:fs";
import path from "node:path";

/** An environment for npm with no inherited configuration, an unreachable registry, offline, and everything inside `home`. */
export function npmEnvironment(home: string): NodeJS.ProcessEnv {
  return {
    PATH: process.env["PATH"] ?? "",
    HOME: home,
    npm_config_cache: path.join(home, ".npm"),
    npm_config_userconfig: path.join(home, ".npmrc"),
    npm_config_globalconfig: path.join(home, ".npmrc-global"),
    npm_config_registry: "http://127.0.0.1:9/",
    npm_config_offline: "true",
    npm_config_update_notifier: "false",
    npm_config_fund: "false",
    npm_config_audit: "false",
  };
}

export interface NpmResult {
  readonly status: number | null;
  readonly stdout: string;
  readonly stderr: string;
}

export function npm(args: string[], options: { cwd: string; env: NodeJS.ProcessEnv }): NpmResult {
  const result = spawnSync("npm", args, { cwd: options.cwd, env: options.env, encoding: "utf8", timeout: 180_000 });
  return { status: result.status, stdout: result.stdout ?? "", stderr: result.stderr ?? "" };
}

function must(result: NpmResult, what: string): NpmResult {
  if (result.status !== 0) throw new Error(`${what} failed (${String(result.status)}): ${result.stderr.trim().split("\n").slice(-3).join(" ")}`);
  return result;
}

/** Where the installed package and its executable are, for each mode. */
export interface Installation {
  readonly mode: "global-style" | "project-local";
  readonly root: string;
  readonly packageDirectory: string;
  readonly executable: string;
  readonly script: string;
}

export function installGlobalStyle(tarball: string, prefix: string, env: NodeJS.ProcessEnv, extra: string[] = []): Installation {
  mkdirSync(prefix, { recursive: true });
  must(npm(["install", "--global", "--prefix", prefix, "--offline", "--no-audit", "--no-fund", ...extra, tarball], { cwd: prefix, env }), "global-style install");
  const packageDirectory = path.join(prefix, "lib", "node_modules", "rdd-toolkit");
  return { mode: "global-style", root: prefix, packageDirectory, executable: path.join(prefix, "bin", "rdd"), script: path.join(packageDirectory, "bin", "rdd.js") };
}

export function installProjectLocal(tarball: string, directory: string, env: NodeJS.ProcessEnv, extra: string[] = []): Installation {
  mkdirSync(directory, { recursive: true });
  must(npm(["install", "--prefix", directory, "--offline", "--no-audit", "--no-fund", ...extra, tarball], { cwd: directory, env }), "project-local install");
  const packageDirectory = path.join(directory, "node_modules", "rdd-toolkit");
  return { mode: "project-local", root: directory, packageDirectory, executable: path.join(directory, "node_modules", ".bin", "rdd"), script: path.join(packageDirectory, "bin", "rdd.js") };
}

export function uninstallGlobalStyle(prefix: string, env: NodeJS.ProcessEnv): void {
  must(npm(["uninstall", "--global", "--prefix", prefix, "rdd-toolkit"], { cwd: prefix, env }), "uninstall");
}

/** The names npm's real global prefix holds, read-only (never modified). */
export function realGlobalNames(): { modules: string[]; bin: string[] } {
  const prefix = spawnSync("npm", ["prefix", "-g"], { encoding: "utf8", env: { PATH: process.env["PATH"] ?? "", HOME: process.env["HOME"] ?? "" } }).stdout.trim();
  const list = (directory: string): string[] => (existsSync(directory) ? readdirSync(directory).sort() : []);
  return { modules: list(path.join(prefix, "lib", "node_modules")), bin: list(path.join(prefix, "bin")) };
}
