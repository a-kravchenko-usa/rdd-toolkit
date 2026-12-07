import { spawnSync } from "node:child_process";
import path from "node:path";

/** An environment for npm with no inherited configuration, an unreachable registry and everything inside `home`. */
export function isolatedNpmEnv(home: string): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { PATH: process.env["PATH"] ?? "" };
  return {
    ...env,
    HOME: home,
    npm_config_cache: path.join(home, ".npm"),
    npm_config_userconfig: path.join(home, ".npmrc"),
    npm_config_globalconfig: path.join(home, ".npmrc-global"),
    npm_config_registry: "http://127.0.0.1:9/",
    npm_config_offline: "true",
    npm_config_update_notifier: "false",
  };
}

export function npm(args: string[], options: { cwd: string; env: NodeJS.ProcessEnv }): string {
  const result = spawnSync("npm", args, { cwd: options.cwd, env: options.env, encoding: "utf8" });
  if (result.status !== 0) throw new Error(`npm ${args.join(" ")} failed (${String(result.status)}): ${result.stderr}`);
  return result.stdout;
}
