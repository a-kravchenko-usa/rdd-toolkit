import { spawn } from "node:child_process";
import type { ChildProcess } from "node:child_process";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { ToolFailure } from "./errors.js";

/** An environment for npm with no inherited configuration, an unreachable registry, offline, everything inside `home`. */
export function isolatedNpmEnvironment(home: string): NodeJS.ProcessEnv {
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

/**
 * Runs `npm pack` on a package directory into `destination`, offline and isolated, and returns the
 * tarball's file name. `onChild` receives the child process so a caller can end it on a signal.
 */
export function npmPack(packageDirectory: string, destination: string, home: string, onChild?: (child: ChildProcess) => void): Promise<string> {
  mkdirSync(destination, { recursive: true });
  mkdirSync(home, { recursive: true });
  return new Promise((resolve, reject) => {
    const child = spawn("npm", ["pack", packageDirectory, "--pack-destination", destination, "--json"], { cwd: home, env: isolatedNpmEnvironment(home), stdio: ["ignore", "pipe", "pipe"] });
    onChild?.(child);
    let stdout = "";
    let stderr = "";
    child.stdout.setEncoding("utf8").on("data", (chunk: string) => void (stdout += chunk));
    child.stderr.setEncoding("utf8").on("data", (chunk: string) => void (stderr += chunk));
    child.on("error", () => reject(new ToolFailure("npm cannot be started")));
    child.on("close", (status, signal) => {
      if (status !== 0) {
        reject(new ToolFailure(`npm pack failed (${signal === null ? `exit status ${String(status)}` : `signal ${signal}`}): ${stderr.trim().split("\n").slice(-3).join(" ")}`));
        return;
      }
      let name: unknown;
      try {
        name = (JSON.parse(stdout) as { filename?: unknown }[] | null)?.[0]?.filename;
      } catch {
        reject(new ToolFailure("npm pack did not report a tarball"));
        return;
      }
      if (typeof name !== "string" || name.includes("/") || name === "") reject(new ToolFailure("npm pack reported an unusable tarball name"));
      else resolve(name);
    });
  });
}
