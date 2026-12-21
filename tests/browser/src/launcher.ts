import { execFileSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Page } from "playwright-core";

// Story v2.2/005: the real `rdd studio` with a home of its own, so that the one launcher folder and the record are beneath it, and the launch entry run as the launcher runs it.

const repository = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const RDD = path.join(repository, "apps", "cli", "bin", "rdd.js");
const WRAPPER = path.join(repository, "apps", "studio", "test", "fixtures", "launcher", "entry.mjs");
export const INSTALLED_ENTRY = path.join(repository, "apps", "studio", "dist", "launch", "entry.js");
export const mac = process.platform === "darwin";
export const WAIT = { timeout: 30_000 };

export const hosts = (root: string): string[] =>
  execFileSync("/bin/ps", ["-A", "-ww", "-o", "pid=,command="], { encoding: "utf8" })
    .split("\n")
    .filter((line) => line.includes(` serve ${root}`));

/** Every file beneath `top` with a digest, but not the lock of a running Studio. */
export function snapshot(top: string): string[] {
  const found: string[] = [];
  if (!existsSync(top)) return found;
  for (const entry of readdirSync(top, { recursive: true, withFileTypes: true })) {
    const file = path.join(entry.parentPath, entry.name);
    if (file.endsWith(path.join(".rdd", "studio.lock"))) continue;
    found.push(entry.isFile() ? `${path.relative(top, file)} ${createHash("sha256").update(readFileSync(file)).digest("hex")}` : path.relative(top, file));
  }
  return found.sort();
}

export async function workspace() {
  const base = realpathSync(mkdtempSync(path.join(tmpdir(), "rdd-c-")));
  const root = path.join(base, "sample-project");
  const home = path.join(base, "home");
  for (const directory of [root, home]) mkdirSync(directory);
  execFileSync(process.execPath, [RDD, "--cwd", root, "init", "--agent", "claude-code"], { stdio: "pipe" });
  const key = createHash("sha256").update(root).digest("hex").slice(0, 32);
  const folder = mac ? path.join(home, "Applications") : path.join(home, ".local", "share", "applications");
  if (!mac) mkdirSync(path.dirname(folder), { recursive: true });
  const records = mac ? path.join(home, "Library", "Application Support", "RDD Toolkit", "launchers") : path.join(home, ".local", "share", "rdd-toolkit", "launchers");
  const store = path.join(records, key);
  const opened = path.join(base, "opened");
  const socket = path.join(realpathSync(tmpdir()), `rdd-e-${String(process.getuid?.() ?? 0)}`, `${key.slice(0, 16)}.s`);
  const config = path.join(base, "launch.json");
  writeFileSync(config, JSON.stringify({ records, temporary: tmpdir(), log: path.join(base, "log"), opened, shown: path.join(base, "shown") }));
  const environment = { PATH: "/usr/bin:/bin:/usr/sbin:/sbin", HOME: home, TMPDIR: tmpdir(), ...(mac ? {} : { DISPLAY: ":0" }) };
  let studio: ReturnType<typeof spawn> | undefined;
  let output = "";
  let ended: Promise<number | null> = Promise.resolve(null);
  return {
    base,
    root,
    home,
    folder,
    store,
    socket,
    key,
    addresses: () => (existsSync(opened) ? readFileSync(opened, "utf8").split("\n").filter(Boolean) : []),
    messages: () => (existsSync(path.join(base, "shown")) ? readFileSync(path.join(base, "shown"), "utf8") : ""),
    validate: () => execFileSync(process.execPath, [RDD, "--cwd", root, "validate"], { encoding: "utf8" }),
    /** `rdd studio --no-open`, and its launch address. */
    async studio(): Promise<string> {
      studio = spawn(process.execPath, [RDD, "--cwd", root, "studio", "--no-open"], { env: environment, stdio: ["ignore", "pipe", "pipe"] });
      studio.stdout?.on("data", (chunk: Buffer) => (output += chunk.toString()));
      studio.stderr?.on("data", (chunk: Buffer) => (output += chunk.toString()));
      ended = new Promise((resolve) => studio?.once("close", resolve));
      const address = /http:\/\/127\.0\.0\.1:\d+\/launch\?key=[A-Za-z0-9_-]{43}/;
      for (let i = 0; i < 1_000 && !address.test(output); i++) await new Promise((resolve) => setTimeout(resolve, 20));
      const found = address.exec(output);
      if (found === null) throw new Error(`rdd studio printed no address: ${output}`);
      return found[0];
    },
    studioEnded: () => ended,
    /** What the native launcher runs, with the desktop's environment. */
    launch(): Promise<number | null> {
      const child = spawn(process.execPath, [WRAPPER, "launch", key], { env: { ...environment, RDD_LAUNCH_TEST: config }, stdio: "ignore" });
      return new Promise((resolve) => child.once("close", resolve));
    },
    async dispose(): Promise<void> {
      if (studio !== undefined && studio.exitCode === null) studio.kill("SIGTERM");
      await ended;
      for (const line of hosts(root)) process.kill(Number(line.trim().split(/\s+/)[0]), "SIGTERM");
      for (let i = 0; i < 500 && hosts(root).length > 0; i++) await new Promise((resolve) => setTimeout(resolve, 20));
      rmSync(base, { recursive: true, force: true });
    },
  };
}

export const object = (page: Page) => page.locator("button.launcher-object");
export const form = (page: Page) => page.locator(".launcher-form");
export const plist = (app: string): Record<string, unknown> => JSON.parse(execFileSync("/usr/bin/plutil", ["-convert", "json", "-o", "-", path.join(app, "Contents", "Info.plist")], { encoding: "utf8" })) as Record<string, unknown>;
