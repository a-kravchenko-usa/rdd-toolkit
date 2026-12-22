import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { copyFileSync, cpSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, readlinkSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { rootKey } from "../src/server/launcher/record.js";
import { channelAddress, channelFolder } from "../src/server/launcher/reentry.js";
import { LauncherService } from "../src/server/launcher/service.js";
import type { CreationStep, LauncherServiceOptions } from "../src/server/launcher/service.js";
import { Tools } from "../src/server/launcher/tools.js";
import type { LauncherRecord } from "../src/shared/launcher.js";
import { cleanupRoots, startInstance } from "./clients.js";
import type { TestInstance } from "./clients.js";
import { ENTRY, launcherPlaces } from "./launcher-helpers.js";
import type { LauncherPlaces } from "./launcher-helpers.js";
import { png } from "./png-fixtures.js";
import { claimed, launch } from "./terminal-client.js";

// Story v2.2/005, slice 6 (FR-009 to FR-013, FR-025 to FR-027; AC-008 to AC-011, AC-025 to AC-027, AC-031; SC-004, SC-006 step 4): managing, repairing and removing a launcher.
// Every write goes to a stand-in home of the test's own, with the platform's real writer.

vi.setConfig({ testTimeout: 90_000 });
const uid = process.getuid?.() ?? -1;
const mac = process.platform === "darwin";

let places: LauncherPlaces;
let home: string;
let folder: string;
let closed = 0;
let toolkit: string;
beforeEach(async () => {
  places = await launcherPlaces();
  home = path.join(places.base, "home");
  folder = mac ? path.join(home, "Applications") : path.join(home, ".local", "share", "applications");
  if (!mac) mkdirSync(path.dirname(folder), { recursive: true });
  closed = 0;
  toolkit = path.join(places.base, "entry.mjs");
  copyFileSync(ENTRY, toolkit);
});
afterEach(() => places.dispose());

const service = (options: Partial<LauncherServiceOptions> = {}): LauncherService =>
  new LauncherService({
    root: places.root,
    openChannel: async () => {},
    closeChannel: () => void closed++,
    locations: { records: places.records, log: places.log },
    machine: { home, dataHome: undefined, path: "/usr/bin:/bin", graphical: true },
    toolkit,
    ...options,
  });

/** Every file and folder beneath `top`, with its type, mode and content digest. */
function snapshot(top: string): string[] {
  const found: string[] = [];
  const walk = (directory: string): void => {
    for (const name of readdirSync(directory).sort()) {
      const file = path.join(directory, name);
      const stats = lstatSync(file);
      const relative = path.relative(top, file);
      if (stats.isSymbolicLink()) found.push(`${relative} -> ${readlinkSync(file)}`);
      else if (stats.isDirectory()) {
        found.push(`${relative}/ ${(stats.mode & 0o777).toString(8)}`);
        walk(file);
      } else found.push(`${relative} ${(stats.mode & 0o777).toString(8)} ${crypto.createHash("sha256").update(readFileSync(file)).digest("hex").slice(0, 16)}`);
    }
  };
  walk(top);
  return found;
}
const everything = (): string[] => snapshot(places.base).filter((line) => !line.startsWith("t/") && !line.startsWith("home/Library") && !line.startsWith("home/.CFUserTextEncoding"));

const store = (): string => path.join(places.records, rootKey(places.root));
const record = (): LauncherRecord => JSON.parse(readFileSync(path.join(store(), "record.json"), "utf8")) as LauncherRecord;
const itemPath = (): string => path.join(folder, record().item);
const launcherFile = (item = itemPath()): string => (mac ? path.join(item, "Contents", "MacOS", "launch") : item);
/** The name the system shows, read from the item itself. */
const shownName = (): string =>
  mac
    ? execFileSync("/usr/bin/plutil", ["-extract", "CFBundleDisplayName", "raw", path.join(itemPath(), "Contents", "Info.plist")], { encoding: "utf8" }).replace(/\n$/, "")
    : (/^Name=(.*)$/m.exec(readFileSync(itemPath(), "utf8"))?.[1] ?? "");
const itemName = (name: string): string => (mac ? `${name}.app` : `rdd-${name}.desktop`);
/** Another launcher of another name in the same folder, which nothing here may touch. */
const decoy = (): void => {
  const item = path.join(folder, itemName("Decoy"));
  if (mac) {
    mkdirSync(path.join(item, "Contents"), { recursive: true });
    writeFileSync(path.join(item, "Contents", "Info.plist"), "not Studio's");
  } else writeFileSync(item, "[Desktop Entry]\nName=Decoy\n");
};
const made = async (name = "Docs"): Promise<LauncherService> => {
  const launchers = service();
  expect(await launchers.create({ name, icon: { kind: "default" } })).toMatchObject({ outcome: "done" });
  decoy();
  return launchers;
};
const decoyState = (): string[] => snapshot(folder).filter((line) => line.startsWith(itemName("Decoy")));

describe("rename, change icon and reveal (FR-009, FR-010; AC-008, AC-009)", () => {
  it("renames the one item and its record, keeps its identity and icon, and touches nothing else", async () => {
    const launchers = await made();
    const { id, created } = record();
    const project = snapshot(places.root);
    const other = decoyState();
    expect(await launchers.renameTo("  Manual  ")).toEqual({ outcome: "done" });
    expect(launchers.view()).toMatchObject({ state: "present", name: "Manual", icon: { kind: "default" } });
    expect(record()).toMatchObject({ id, created, name: "Manual", item: itemName("Manual") });
    expect(shownName()).toBe("Manual");
    expect(readdirSync(folder).sort()).toEqual([itemName("Decoy"), itemName("Manual")].sort());
    expect(readdirSync(store()).sort()).toEqual(["icon.png", "record.json"]);
    expect(decoyState()).toEqual(other);
    expect(snapshot(places.root)).toEqual(project);
    expect(closed).toBe(0);
  });

  it.each([["Docs", "docs"], ["a b", "a/b"], ["a/b", "a:b"]])("renames %s to %s, whose file name differs at most in letter case", async (from, to) => {
    const launchers = await made(from);
    expect(await launchers.renameTo(to)).toEqual({ outcome: "done" });
    expect(launchers.view()).toMatchObject({ state: "present", name: to });
    expect(shownName()).toBe(to);
    expect(readdirSync(folder).filter((name) => name !== itemName("Decoy"))).toEqual([record().item]);
  });

  it("refuses a name that is not one and a name another item has, changing nothing", async () => {
    const launchers = await made();
    const before = everything();
    expect(await launchers.renameTo("  ")).toEqual({ outcome: "refused", reason: "name-empty" });
    expect(await launchers.renameTo("a\u202eb")).toEqual({ outcome: "refused", reason: "name-control" });
    expect(await launchers.renameTo("Decoy")).toEqual({ outcome: "refused", reason: "exists" });
    expect(everything()).toEqual(before);
  });

  it("changes the icon to another built-in one and to an uploaded one, leaving one item that is present", async () => {
    const launchers = await made();
    const icon = (): Buffer => readFileSync(path.join(store(), "icon.png"));
    const first = icon();
    expect(await launchers.changeIcon({ kind: "builtin", id: "leaf" })).toEqual({ outcome: "done" });
    expect(launchers.view()).toMatchObject({ state: "present", icon: { kind: "builtin", id: "leaf" } });
    expect(icon().equals(first)).toBe(false);
    const own = png(512);
    expect(await launchers.changeIcon({ kind: "upload" }, own)).toEqual({ outcome: "done" });
    expect(launchers.view()).toMatchObject({ state: "present", icon: { kind: "upload" } });
    expect(icon().equals(own)).toBe(true);
    expect(readdirSync(folder).sort()).toEqual([itemName("Decoy"), itemName("Docs")].sort());
    expect(readdirSync(store()).sort()).toEqual(["icon.png", "record.json"]);

    const before = everything();
    expect(await launchers.changeIcon({ kind: "upload" }, png(100))).toEqual({ outcome: "refused", reason: "icon" });
    expect(await launchers.changeIcon({ kind: "upload" })).toEqual({ outcome: "refused", reason: "icon" });
    expect(await launchers.changeIcon({ kind: "builtin", id: "nope" })).toEqual({ outcome: "refused", reason: "icon" });
    expect(everything()).toEqual(before);
  });

  it("shows the item with the system's file manager, and says so when there is nothing to show", async () => {
    const tools = new Tools(process.platform);
    const run = tools.run.bind(tools);
    const revealed: string[][] = [];
    vi.spyOn(tools, "run").mockImplementation((name, args) => (name === "reveal" ? (revealed.push([...args]), Promise.resolve(true)) : run(name, args)));
    const launchers = service({ tools });
    await launchers.create({ name: "Docs", icon: { kind: "default" } });
    expect(await launchers.reveal()).toEqual({ outcome: "done" });
    expect(revealed).toEqual([mac ? ["-R", itemPath()] : [folder]]);
    rmSync(itemPath(), { recursive: true });
    expect(await launchers.reveal()).toEqual({ outcome: "refused", reason: "missing" });
    expect(revealed).toHaveLength(1);
  });
});

describe("a change is all or nothing (PD-9, AC-025)", () => {
  const steps = ["creating", "icon", "stage", "publish", "verify", "record"] satisfies CreationStep[];
  const changes = {
    "a rename": (launchers: LauncherService) => launchers.renameTo("Manual"),
    "a change of icon": (launchers: LauncherService) => launchers.changeIcon({ kind: "builtin", id: "leaf" }),
  };
  const cases = Object.keys(changes).flatMap((change) => steps.map((step) => [change as keyof typeof changes, step] as const));

  it.each(cases)("%s that fails at %s leaves the launcher as it was, and can then be made", async (change, step) => {
    await made();
    const before = everything();
    expect(await changes[change](service({ fail: (at) => at === step }))).toEqual({ outcome: "failed" });
    expect(everything()).toEqual(before);
    expect(await changes[change](service())).toEqual({ outcome: "done" });
    expect(service().view()).toMatchObject({ state: "present" });
  });

  it.each(cases)("%s ended at %s is undone from what is on the disk, when the state is next read", async (change, step) => {
    await made();
    const before = everything();
    expect(await changes[change](service({ fail: (at) => (at === step ? "abandon" : false) }))).toEqual({ outcome: "failed" });
    expect(service().view()).toMatchObject({ state: "present", name: "Docs", icon: { kind: "default" } });
    expect(everything()).toEqual(before);
  });

  it("that was committed but not tidied loses the item it replaced, and only that", async () => {
    const launchers = await made();
    const keep = path.join(places.base, "keep");
    cpSync(itemPath(), keep, { recursive: true });
    await launchers.renameTo("Manual");
    const after = everything().filter((line) => !/^keep[ /]/.test(line));
    cpSync(keep, path.join(folder, itemName("Docs")), { recursive: true });
    rmSync(keep, { recursive: true });
    writeFileSync(path.join(store(), "creating"), JSON.stringify({ id: record().id, item: itemName("Manual"), previous: itemName("Docs") }), { mode: 0o600 });
    expect(launchers.view()).toMatchObject({ state: "present", name: "Manual" });
    expect(everything()).toEqual(after);
  });

  it("is refused for a launcher that is not intact, changing nothing", async () => {
    const launchers = await made();
    writeFileSync(launcherFile(), `${readFileSync(launcherFile(), "utf8")}\n`);
    const before = everything();
    expect(await launchers.renameTo("Manual")).toEqual({ outcome: "refused", reason: "not-present" });
    expect(await launchers.changeIcon({ kind: "builtin", id: "leaf" })).toEqual({ outcome: "refused", reason: "not-present" });
    expect(await launchers.repair()).toEqual({ outcome: "refused", reason: "not-present" });
    expect(everything()).toEqual(before);
  });
});

describe("a launcher that needs attention (FR-011, FR-013; AC-010, AC-011, SC-004)", () => {
  it("that was deleted is made again in the same folder", async () => {
    const launchers = await made();
    rmSync(itemPath(), { recursive: true });
    expect(launchers.view()).toMatchObject({ state: "attention", reason: "missing" });
    expect(await launchers.createAgain({ name: "Docs", icon: { kind: "default" } })).toMatchObject({ outcome: "done" });
    expect(launchers.view()).toMatchObject({ state: "present", name: "Docs" });
    expect(readdirSync(folder).sort()).toEqual([itemName("Decoy"), itemName("Docs")].sort());
  });

  it("that was altered is left where it is: removing clears only the record and the icon, and says so", async () => {
    const launchers = await made();
    writeFileSync(launcherFile(), `${readFileSync(launcherFile(), "utf8")}x`);
    const items = snapshot(folder);
    const project = snapshot(places.root);
    expect(await launchers.remove(true)).toEqual({ outcome: "done", detail: "left" });
    expect(snapshot(folder)).toEqual(items);
    expect(snapshot(places.root)).toEqual(project);
    expect(existsSync(store())).toBe(false);
    expect(launchers.view()).toMatchObject({ state: "none" });
    expect(closed).toBe(1);
  });

  it("that was altered keeps its name: making it again under it is refused before anything is given up, and works under another", async () => {
    const launchers = await made();
    writeFileSync(launcherFile(), `${readFileSync(launcherFile(), "utf8")}x`);
    const before = everything();
    expect(await launchers.createAgain({ name: "Docs", icon: { kind: "default" } })).toEqual({ outcome: "refused", reason: "exists" });
    expect(await launchers.createAgain({ name: " ", icon: { kind: "default" } })).toEqual({ outcome: "refused", reason: "name-empty" });
    expect(everything()).toEqual(before);
    expect(await launchers.createAgain({ name: "Manual", icon: { kind: "default" } })).toMatchObject({ outcome: "done" });
    expect(readdirSync(folder).sort()).toEqual([itemName("Decoy"), itemName("Docs"), itemName("Manual")].sort());
  });

  // Issue Q-064 (NFR-2, P-4): making it again gives up the old record first; a failure afterwards must leave what there was.
  it("that was deleted keeps its record and icon when making it again fails or is refused, at every step", async () => {
    await made();
    await service().changeIcon({ kind: "builtin", id: "leaf" });
    rmSync(itemPath(), { recursive: true });
    const before = everything();
    for (const step of ["claim", "creating", "icon", "stage", "publish", "verify", "record"] as const) {
      const failing = service({ fail: (at: CreationStep) => at === step });
      expect(await failing.createAgain({ name: "Manual", icon: { kind: "default" } }), step).toEqual({ outcome: "failed" });
      expect(everything(), step).toEqual(before);
      expect(failing.view(), step).toMatchObject({ state: "attention", reason: "missing", name: "Docs", icon: { kind: "builtin", id: "leaf" } });
    }
    // a refusal of the folder, which comes before anything is made
    rmSync(folder, { recursive: true });
    writeFileSync(folder, "a file stands where the folder should");
    const launchers = service();
    expect((await launchers.createAgain({ name: "Manual", icon: { kind: "default" } })).outcome).toBe("refused");
    expect(launchers.view()).toMatchObject({ state: "attention", name: "Docs" });
    expect(closed, "a launcher's record is still there: its channel stays").toBe(0);
  });

  // Issue Q-067: a record of another format tells neither the name nor the icon, so there is nothing to repair from and it is made again.
  it("whose record is of another format refuses Repair and is made again", async () => {
    const launchers = await made();
    writeFileSync(path.join(store(), "record.json"), JSON.stringify({ ...record(), format: 2 }));
    expect(launchers.view()).toEqual({ state: "attention", reason: "outdated", place: expect.any(String) });
    expect(await launchers.repair()).toEqual({ outcome: "refused", reason: "not-present" });
    // the old item stays where it is, so it keeps its name
    expect(await launchers.createAgain({ name: "Docs", icon: { kind: "default" } })).toEqual({ outcome: "refused", reason: "exists" });
    expect(await launchers.createAgain({ name: "Manual", icon: { kind: "default" } })).toMatchObject({ outcome: "done" });
    expect(launchers.view()).toMatchObject({ state: "present", name: "Manual" });
    expect(readdirSync(folder).sort()).toEqual([itemName("Decoy"), itemName("Docs"), itemName("Manual")].sort());
  });

  it("that is outdated is rewritten by Repair with the same name and icon", async () => {
    const launchers = await made();
    await launchers.changeIcon({ kind: "builtin", id: "leaf" });
    rmSync(toolkit);
    const moved = path.join(places.base, "moved entry.mjs");
    copyFileSync(ENTRY, moved);
    const now = service({ toolkit: moved });
    expect(now.view()).toMatchObject({ state: "attention", reason: "outdated" });
    expect(await now.createAgain({ name: "Manual", icon: { kind: "default" } })).toEqual({ outcome: "refused", reason: "already" });
    const { id, created } = record();
    expect(await now.repair()).toEqual({ outcome: "done" });
    expect(now.view()).toMatchObject({ state: "present", name: "Docs", icon: { kind: "builtin", id: "leaf" } });
    expect(record()).toMatchObject({ id, created, toolkit: moved });
    expect(readFileSync(launcherFile(), "utf8")).toContain("moved entry.mjs");
    expect(await now.repair()).toEqual({ outcome: "refused", reason: "not-present" });
  });

  it("can be forgotten, which clears the record and nothing else; a present one cannot", async () => {
    const launchers = await made();
    expect(await launchers.forget()).toEqual({ outcome: "refused", reason: "not-present" });
    writeFileSync(launcherFile(), `${readFileSync(launcherFile(), "utf8")}x`);
    const items = snapshot(folder);
    expect(await launchers.forget()).toEqual({ outcome: "done" });
    expect(snapshot(folder)).toEqual(items);
    expect(existsSync(store())).toBe(false);
    expect(closed).toBe(1);
  });
});

describe("removing (FR-012, FR-027; AC-027, AC-031, SC-006 step 4)", () => {
  it("does nothing without the confirmation", async () => {
    const launchers = await made();
    const before = everything();
    expect(await launchers.remove(false)).toEqual({ outcome: "refused", reason: "confirm" });
    expect(everything()).toEqual(before);
    expect(closed).toBe(0);
  });

  it("deletes the item, the icon and the record, and nothing of the project, the Toolkit or another launcher", async () => {
    const launchers = await made('$(touch x) "quoted"');
    const other = decoyState();
    const project = snapshot(places.root);
    const entry = readFileSync(toolkit);
    expect(await launchers.remove(true)).toEqual({ outcome: "done", detail: "removed" });
    expect(readdirSync(folder)).toEqual([itemName("Decoy")]);
    expect(decoyState()).toEqual(other);
    expect(existsSync(store())).toBe(false);
    expect(snapshot(places.root)).toEqual(project);
    expect(readFileSync(toolkit).equals(entry)).toBe(true);
    expect(launchers.view()).toMatchObject({ state: "none" });
    expect(closed).toBe(1);
    expect(await launchers.remove(true)).toEqual({ outcome: "refused", reason: "not-present" });
  });

  it.each(["$(touch x)", "`touch x`", "%f%u", 'a "quote" and \\ back', ".hidden", "日本語"])("makes and removes a launcher named %s, leaving the other one and running nothing", async (name) => {
    const launchers = service();
    expect(await launchers.create({ name, icon: { kind: "default" } })).toMatchObject({ outcome: "done" });
    decoy();
    const other = decoyState();
    expect(await launchers.remove(true)).toEqual({ outcome: "done", detail: "removed" });
    expect(readdirSync(folder)).toEqual([itemName("Decoy")]);
    expect(decoyState()).toEqual(other);
    expect(existsSync(path.join(places.base, "x"))).toBe(false);
  });

  it("of a launcher already gone clears the record", async () => {
    const launchers = await made();
    rmSync(itemPath(), { recursive: true });
    expect(await launchers.remove(true)).toEqual({ outcome: "done", detail: "missing" });
    expect(existsSync(store())).toBe(false);
  });
});

describe("from the page (AC-002, AC-031)", () => {
  const running: TestInstance[] = [];
  afterEach(async () => {
    for (const instance of running.splice(0)) await instance.stop("SIGINT");
    cleanupRoots();
  });

  it("renames, changes the icon and removes by message; the re-entry channel goes with the launcher", async () => {
    const instance = await startInstance({ root: places.root, hooks: { launcher: { ...places.hooks, machine: { home, dataHome: undefined, path: "/usr/bin:/bin", graphical: true }, toolkit } } });
    running.push(instance);
    const { client } = await claimed(instance, await launch(instance));
    const results = async (count: number): Promise<Record<string, unknown>> => {
      await client.waitFor((c) => c.of("launcher-result").length === count, `result ${count}`);
      return client.of("launcher-result")[count - 1] ?? {};
    };
    client.send({ type: "launcher-create", name: "Docs", icon: { kind: "default" } });
    expect(await results(1)).toMatchObject({ operation: "create", outcome: "done" });
    const channel = channelAddress(channelFolder(places.temporary, uid), places.root);
    expect(existsSync(channel)).toBe(true);
    client.send({ type: "launcher-rename", name: "Manual" });
    expect(await results(2)).toMatchObject({ operation: "rename", outcome: "done" });
    client.send({ type: "launcher-change-icon", icon: { kind: "builtin", id: "leaf" } });
    expect(await results(3)).toMatchObject({ operation: "change-icon", outcome: "done" });
    client.send({ type: "launcher-remove", confirmed: false });
    expect(await results(4)).toMatchObject({ operation: "remove", outcome: "refused", reason: "confirm" });
    expect(existsSync(channel)).toBe(true);
    client.send({ type: "launcher-remove", confirmed: true });
    expect(await results(5)).toMatchObject({ operation: "remove", outcome: "done", detail: "removed" });
    await client.waitFor((c) => c.of("launcher-state").at(-1)?.["state"] === "none", "none");
    expect(existsSync(channel)).toBe(false);
  });
});
