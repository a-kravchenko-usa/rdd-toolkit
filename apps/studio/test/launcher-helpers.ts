import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { agentIntegrationSources } from "@rdd-toolkit/agents";
import { initializeProject } from "@rdd-toolkit/core";
import { rootKey } from "../src/server/launcher/record.js";
import type { LauncherRecord } from "../src/shared/launcher.js";

// Story v2.2/005: a project of its own, stand-in places for the per-user records and the temporary directory, and a fixture record. No test reads or writes the user's own.

export const ENTRY = path.join(path.dirname(fileURLToPath(import.meta.url)), "fixtures", "launcher", "entry.mjs");

export interface LauncherPlaces {
  readonly base: string;
  readonly root: string;
  readonly records: string;
  readonly temporary: string;
  readonly log: string;
  readonly opened: string;
  readonly shown: string;
  /** The hooks of an instance that uses these places. */
  readonly hooks: { readonly locations: { readonly records: string; readonly log: string }; readonly temporary: string };
  /** Writes the record of the project (or of `root`) and returns its key. */
  record(overrides?: Partial<LauncherRecord> | { readonly format: number }, root?: string): string;
  /** The environment the launch entry is run with, as a graphical session would give it. */
  environment(commands?: boolean): NodeJS.ProcessEnv;
  addresses(): string[];
  messages(): string[];
  dispose(): void;
}

const linesOf = (file: string): string[] => (existsSync(file) ? readFileSync(file, "utf8").split("\n").filter((line) => line !== "") : []);

export async function launcherPlaces(folder = "my project"): Promise<LauncherPlaces> {
  // short names: the channel's socket path is at most 103 bytes
  const base = realpathSync(mkdtempSync(path.join(os.tmpdir(), "rdd-l-")));
  const root = path.join(base, folder);
  const records = path.join(base, "records");
  const temporary = path.join(base, "t");
  const log = path.join(base, "state", "launcher.log");
  const opened = path.join(base, "opened");
  const shown = path.join(base, "shown");
  for (const directory of [root, records, temporary, path.join(base, "home")]) mkdirSync(directory);
  const initialized = await initializeProject({ root, toolkitVersion: "0.0.0", integrationSources: agentIntegrationSources(["claude-code"]) });
  if (initialized.status !== "initialized") throw new Error(`the project was not initialized: ${initialized.status}`);
  return {
    base,
    root,
    records,
    temporary,
    log,
    opened,
    shown,
    hooks: { locations: { records, log }, temporary },
    record(overrides = {}, target = root) {
      const key = rootKey(target);
      mkdirSync(path.join(records, key), { recursive: true, mode: 0o700 });
      const value = { format: 1, id: "0".repeat(32), root: target, name: "My project", icon: { kind: "default" }, item: "My project.app", node: process.execPath, toolkit: ENTRY, path: "/usr/bin:/bin", created: "2026-12-20", ...overrides };
      writeFileSync(path.join(records, key, "record.json"), JSON.stringify(value), { mode: 0o600 });
      return key;
    },
    environment(commands = false) {
      const config = path.join(base, "launch.json");
      writeFileSync(config, JSON.stringify({ records, temporary, log, opened, shown, commands }));
      return { PATH: "/usr/bin:/bin", HOME: path.join(base, "home"), RDD_LAUNCH_TEST: config, ...(process.platform === "linux" ? { DISPLAY: ":0" } : {}) };
    },
    addresses: () => linesOf(opened),
    messages: () => linesOf(shown),
    dispose: () => rmSync(base, { recursive: true, force: true }),
  };
}

/** The processes that serve `root` from a launch. */
export function hostsOf(root: string): number[] {
  const listing = execFileSync("/bin/ps", ["-A", "-ww", "-o", "pid=,command="], { encoding: "utf8" });
  return listing
    .split("\n")
    .filter((line) => line.includes(` serve ${root}`))
    .map((line) => Number(line.trim().split(/\s+/)[0]));
}
