import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, rmSync } from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it, vi } from "vitest";
import { observe } from "../src/harness/util.js";
import { httpGet, openWire } from "../src/terminal-run.js";
import { ownRoot, removeOwnRoots } from "./support/own-root.js";
import { assertFixturesUnchanged, shared } from "./support/shared.js";

// Story v2.2/005, slice 7 (FR-018, FR-030; AC-016, AC-030; PD-15): the launcher from the installed package. What a launcher runs is in the package and records itself from there, the built-in
// icons are the governed ones, and no seam of the tests is in it. A launch itself opens the computer's browser, so it is not run here: what it starts (`serve`) is, and is entered as it enters.

vi.setConfig({ testTimeout: 120_000 });
afterAll(() => {
  removeOwnRoots();
  assertFixturesUnchanged();
});

const REPOSITORY_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const macIt = process.platform === "darwin" ? it : it.skip;
const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));
const installedStudio = (): string => path.join(path.dirname(path.dirname(shared().global.script)), "lib", "studio", "dist");

const filesUnder = (directory: string): string[] => readdirSync(directory, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile()).map((entry) => path.join(entry.parentPath, entry.name));

describe("the launcher's part of the installed package", () => {
  it("has the launch entry a launcher runs, and the built-in icons exactly as governed", () => {
    const dist = installedStudio();
    expect(existsSync(path.join(dist, "launch", "entry.js"))).toBe(true);
    const sources = path.join(REPOSITORY_ROOT, "apps", "studio", "src", "launcher-assets");
    const icons = readdirSync(sources).sort();
    expect(icons).toHaveLength(9);
    expect(readdirSync(path.join(dist, "launcher-assets")).sort()).toEqual(icons);
    for (const icon of icons) expect(readFileSync(path.join(dist, "launcher-assets", icon)).equals(readFileSync(path.join(sources, icon))), icon).toBe(true);
  });

  it("carries no seam of the tests: the entry replaces nothing, and no module reads the test's configuration", () => {
    const dist = installedStudio();
    expect(readFileSync(path.join(dist, "launch", "entry.js"), "utf8")).toContain("run(process.argv.slice(2), { entry: fileURLToPath(import.meta.url) })");
    for (const file of filesUnder(dist).filter((name) => name.endsWith(".js"))) expect(readFileSync(file, "utf8"), file).not.toContain("RDD_LAUNCH_TEST");
    expect(filesUnder(dist).filter((name) => name.includes(`${path.sep}fixtures${path.sep}`))).toEqual([]);
  });

  it("does nothing, and writes nothing, when the entry is run with anything but what a launcher passes", () => {
    const home = ownRoot("launcher-args-home");
    for (const args of [[], ["launch"], ["launch", "../x"], ["serve", "relative"], ["open", "a".repeat(32)]]) {
      const outcome = spawnSync(process.execPath, [path.join(installedStudio(), "launch", "entry.js"), ...args], { cwd: home, env: { HOME: home, PATH: "/usr/bin:/bin" }, encoding: "utf8", timeout: 30_000 });
      expect([outcome.status, outcome.stdout, outcome.stderr], args.join(" ")).toEqual([2, "", ""]);
    }
    expect(readdirSync(home)).toEqual([]);
  });

  macIt("makes a launcher that records the installed entry, is served and entered through it without a terminal, and removes it", async () => {
    const installation = shared().global;
    const home = ownRoot("launcher-home");
    const project = path.join(ownRoot("launcher-project"), "project");
    mkdirSync(project);
    const environment = { HOME: home, PATH: [path.dirname(process.execPath), "/usr/bin", "/bin"].join(path.delimiter) };
    expect(observe(process.execPath, [installation.script, "--cwd", project, "init"], { cwd: home, env: environment }).exit).toBe(0);
    const root = realpathSync(project);
    const entry = realpathSync(path.join(installedStudio(), "launch", "entry.js"));
    const key = createHash("sha256").update(root).digest("hex").slice(0, 32);
    const store = path.join(home, "Library", "Application Support", "RDD Toolkit", "launchers", key);
    const socket = path.join(realpathSync(os.tmpdir()), `rdd-e-${String(process.getuid?.())}`, `${key.slice(0, 16)}.s`);
    const children: ReturnType<typeof spawn>[] = [];
    const start = (args: string[]) => {
      let output = "";
      const child = spawn(process.execPath, args, { cwd: home, env: { ...environment, TMPDIR: os.tmpdir() }, stdio: ["ignore", "pipe", "pipe"] });
      child.stdout.setEncoding("utf8").on("data", (chunk: string) => (output += chunk));
      children.push(child);
      return { child, output: () => output, ended: new Promise<number | null>((resolve) => child.once("close", resolve)) };
    };
    const connect = async (address: string) => {
      const url = new URL(address);
      const port = Number(url.port);
      const reply = await httpGet(port, url.pathname + url.search, ["Sec-Fetch-Site: none"]);
      const ticket = /^\/#rdd-terminal-claim=([A-Za-z0-9_-]{43})$/.exec(reply.headers.get("location") ?? "")?.[1];
      const wire = await openWire(port, [`Origin: http://127.0.0.1:${String(port)}`, `Cookie: ${(reply.headers.get("set-cookie") ?? "").split(";")[0] ?? ""}`]);
      wire.send({ type: "claim", ticket });
      return wire;
    };
    const last = (wire: Awaited<ReturnType<typeof connect>>, type: string) => wire.texts.filter((message) => message["type"] === type).at(-1);
    try {
      const studio = start([installation.script, "--cwd", project, "studio", "--no-open"]);
      const address = /http:\/\/127\.0\.0\.1:\d+\/launch\?key=[A-Za-z0-9_-]{43}/;
      for (let i = 0; i < 750 && !address.test(studio.output()); i++) await sleep(20);
      const wire = await connect(address.exec(studio.output())?.[0] ?? "");
      expect(await wire.until(() => last(wire, "launcher-state") !== undefined)).toBe(true);
      expect(last(wire, "launcher-state")).toMatchObject({ state: "none", place: "~/Applications" });
      wire.send({ type: "launcher-create", name: "Installed", icon: { kind: "default" } });
      expect(await wire.until(() => last(wire, "launcher-result") !== undefined, 60_000)).toBe(true);
      expect(last(wire, "launcher-result")).toMatchObject({ operation: "create", outcome: "done" });
      expect(JSON.parse(readFileSync(path.join(store, "record.json"), "utf8"))).toMatchObject({ root, toolkit: entry, item: "Installed.app" });
      expect(readFileSync(path.join(home, "Applications", "Installed.app", "Contents", "MacOS", "launch"), "utf8")).toContain(entry);
      wire.destroy();
      studio.child.kill("SIGTERM");
      await studio.ended;

      // what the launcher starts, and how it is entered
      const host = start([entry, "serve", root]);
      for (let i = 0; i < 750 && !existsSync(socket); i++) await sleep(20);
      const reply = await new Promise<{ ok?: boolean; address?: string }>((resolve, reject) => {
        let text = "";
        const connection = net.connect(socket, () => connection.write(`${JSON.stringify({ v: 1, op: "enter", root })}\n`));
        connection.setEncoding("utf8").on("data", (chunk: string) => (text += chunk));
        connection.on("error", reject);
        connection.on("end", () => resolve(JSON.parse(text) as { ok?: boolean; address?: string }));
      });
      expect(reply.ok).toBe(true);
      const again = await connect(reply.address ?? "");
      expect(await again.until(() => last(again, "launcher-state")?.["state"] === "present")).toBe(true);
      again.send({ type: "launcher-remove", confirmed: true });
      expect(await again.until(() => last(again, "launcher-result") !== undefined)).toBe(true);
      expect(last(again, "launcher-result")).toMatchObject({ outcome: "done", detail: "removed" });
      expect(readdirSync(path.join(home, "Applications"))).toEqual([]);
      expect([existsSync(store), existsSync(socket)]).toEqual([false, false]);
      again.destroy();
      host.child.kill("SIGTERM");
      expect(await host.ended).toBe(0);
    } finally {
      for (const child of children) if (child.exitCode === null && child.signalCode === null) child.kill("SIGKILL");
      rmSync(socket, { force: true });
    }
  });
});
