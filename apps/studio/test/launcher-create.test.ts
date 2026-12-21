import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import { chmodSync, copyFileSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, readlinkSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { entryName, bundleName } from "../src/server/launcher/name.js";
import { desktopEntry, execArgument, infoPlist } from "../src/server/launcher/native.js";
import { linux } from "../src/server/launcher/native-linux.js";
import { rootKey } from "../src/server/launcher/record.js";
import { channelAddress, channelFolder } from "../src/server/launcher/reentry.js";
import { LauncherService } from "../src/server/launcher/service.js";
import type { CreationStep, LauncherServiceOptions } from "../src/server/launcher/service.js";
import { Tools } from "../src/server/launcher/tools.js";
import { renderShim } from "../src/launch/shim.js";
import type { LauncherRecord } from "../src/shared/launcher.js";
import { cleanupRoots, startInstance } from "./clients.js";
import type { TestInstance } from "./clients.js";
import { ENTRY, launcherPlaces } from "./launcher-helpers.js";
import type { LauncherPlaces } from "./launcher-helpers.js";
import { TerminalClient, claimed, launch } from "./terminal-client.js";

// Story v2.2/005, slice 4 (FR-001 to FR-008, FR-013, FR-025 to FR-028; AC-002 to AC-007, AC-025 to AC-028; SC-005 step 1; SC-006 steps 1 and 3): creating a launcher. Every write goes to
// a stand-in home of the test's own; the platform's real writer and, on macOS, the real image tools are used.

vi.setConfig({ testTimeout: 60_000 });
const uid = process.getuid?.() ?? -1;
const mac = process.platform === "darwin";
const macIt = it.runIf(mac);

let places: LauncherPlaces;
let home: string;
let folder: string;
let opened = 0;
beforeEach(async () => {
  places = await launcherPlaces();
  home = path.join(places.base, "home");
  folder = mac ? path.join(home, "Applications") : path.join(home, ".local", "share", "applications");
  if (!mac) mkdirSync(path.dirname(folder), { recursive: true });
  opened = 0;
});
afterEach(() => places.dispose());

const service = (options: Partial<LauncherServiceOptions> = {}): LauncherService =>
  new LauncherService({
    root: places.root,
    openChannel: async () => void opened++,
    locations: { records: places.records, log: places.log },
    machine: { home, dataHome: undefined, path: "/usr/bin:/bin:relative:/opt/tools/bin", graphical: true },
    toolkit: ENTRY,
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
/** Everything a creation could touch, apart from the launcher log. */
const everything = (): string[] => snapshot(places.base).filter((line) => !line.startsWith("t/") && !line.startsWith("home/Library") && !line.startsWith("home/.CFUserTextEncoding"));

const recordFile = (): string => path.join(places.records, rootKey(places.root), "record.json");
const record = (): LauncherRecord => JSON.parse(readFileSync(recordFile(), "utf8")) as LauncherRecord;
const itemPath = (): string => path.join(folder, record().item);
/** The fields a native launcher carries, read by the system's own parser on macOS. */
const plist = (): Record<string, unknown> => JSON.parse(execFileSync("/usr/bin/plutil", ["-convert", "json", "-o", "-", path.join(itemPath(), "Contents", "Info.plist")], { encoding: "utf8" })) as Record<string, unknown>;

describe("creating (FR-007, FR-025, AC-006)", () => {
  it("makes exactly one launcher and one record, with the record's fields, the chosen icon and nothing in the project; the channel is then opened", async () => {
    const project = snapshot(places.root);
    const made = service();
    expect(made.view()).toEqual({ state: "none", place: mac ? "~/Applications" : "~/.local/share/applications" });
    expect(await made.create({ name: "  My project  ", icon: { kind: "builtin", id: "leaf" } })).toEqual({ outcome: "done", madeFolder: true });
    expect(opened).toBe(1);
    expect(made.view()).toMatchObject({ state: "present", name: "My project", icon: { kind: "builtin", id: "leaf" }, created: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/) });
    expect(readdirSync(folder)).toEqual([mac ? "My project.app" : "rdd-My project.desktop"]);
    const store = path.dirname(recordFile());
    expect(readdirSync(store).sort()).toEqual(["icon.png", "record.json"]);
    expect([lstatSync(store).mode & 0o777, lstatSync(recordFile()).mode & 0o777]).toEqual([0o700, 0o600]);
    expect(Object.keys(record()).filter((key) => key !== "nodeMajor")).toEqual(["format", "id", "root", "name", "icon", "item", "node", "toolkit", "path", "created"]);
    expect(record()).toMatchObject({ root: places.root, toolkit: ENTRY, path: "/usr/bin:/bin:/opt/tools/bin" });
    expect(readFileSync(path.join(store, "icon.png")).equals(readFileSync(path.join(path.dirname(ENTRY), "..", "..", "..", "src", "launcher-assets", "leaf.png")))).toBe(true);
    expect(snapshot(places.root)).toEqual(project);
  });

  macIt("on macOS, is an application bundle Finder can read: a lint-clean property list, the fixed script and an icon of the system's own tools, writable by the user alone", async () => {
    await service().create({ name: "Docs", icon: { kind: "default" } });
    const app = itemPath();
    execFileSync("/usr/bin/plutil", ["-lint", path.join(app, "Contents", "Info.plist")], { stdio: "pipe" });
    expect(plist()).toMatchObject({ CFBundleDisplayName: "Docs", CFBundleExecutable: "launch", CFBundleIconFile: "icon", CFBundlePackageType: "APPL", LSUIElement: true, CFBundleIdentifier: `dev.rdd-toolkit.launcher.${record().id}` });
    const shim = path.join(app, "Contents", "MacOS", "launch");
    expect(readFileSync(shim, "utf8")).toBe(renderShim({ node: record().node, entry: ENTRY, key: rootKey(places.root) }));
    execFileSync("/bin/sh", ["-n", shim]);
    expect(lstatSync(shim).mode & 0o111).not.toBe(0);
    const icns = readFileSync(path.join(app, "Contents", "Resources", "icon.icns"));
    expect(icns.subarray(0, 4).toString("latin1")).toBe("icns");
    for (const line of snapshot(app)) expect(Number.parseInt(line.split(" ")[1] ?? "0", 8) & 0o022, line).toBe(0);
  });

  it("refuses a second launcher for the project, and a name already taken in the folder, changing nothing", async () => {
    const made = service();
    await made.create({ name: "First", icon: { kind: "default" } });
    const before = everything();
    expect(await made.create({ name: "Second", icon: { kind: "default" } })).toEqual({ outcome: "refused", reason: "already" });
    expect(everything()).toEqual(before);

    rmSync(path.join(places.records, rootKey(places.root)), { recursive: true });
    const taken = everything();
    expect(await service().create({ name: "First", icon: { kind: "default" } })).toEqual({ outcome: "refused", reason: "exists" });
    expect(everything()).toEqual(taken);
  });

  it("refuses a name or an icon that is not one, writing nothing", async () => {
    const before = everything();
    for (const [name, reason] of [["   ", "name-empty"], ["x".repeat(61), "name-too-long"], ["a\nb", "name-control"], ["a\u202eb", "name-control"]] as const) expect(await service().create({ name, icon: { kind: "default" } })).toEqual({ outcome: "refused", reason });
    expect(await service().create({ name: "x", icon: { kind: "builtin", id: "nope" } })).toEqual({ outcome: "refused", reason: "icon" });
    expect(everything()).toEqual(before);
  });

  it.each(["folder", "claim", "creating", "icon", "stage", "publish", "verify", "record"] satisfies CreationStep[])("leaves nothing it made when it fails at %s, and can then be made", async (step) => {
    const before = everything();
    expect(await service({ fail: (at) => at === step }).create({ name: "Docs", icon: { kind: "default" } })).toEqual({ outcome: "failed" });
    expect(everything()).toEqual(before);
    expect(opened).toBe(0);
    expect(await service().create({ name: "Docs", icon: { kind: "default" } })).toEqual({ outcome: "done", madeFolder: true });
  });

  it("when ended between publishing and the record, reads unfinished; creating again clears what was left and makes one", async () => {
    const stopped = service({ fail: (at) => (at === "record" ? "abandon" : false) });
    expect(await stopped.create({ name: "Docs", icon: { kind: "default" } })).toEqual({ outcome: "failed" });
    expect(readdirSync(folder)).toHaveLength(1);
    expect(existsSync(recordFile())).toBe(false);
    const again = service();
    expect(again.view()).toMatchObject({ state: "attention", reason: "unfinished" });
    expect(await again.create({ name: "Other", icon: { kind: "default" } })).toMatchObject({ outcome: "done" });
    expect(readdirSync(folder)).toEqual([mac ? "Other.app" : "rdd-Other.desktop"]);
    expect(again.view()).toMatchObject({ state: "present" });
  });
});

describe("the one fixed folder (PD-16, AC-005)", () => {
  const refusedWith = async (reason: string): Promise<void> => {
    const before = everything();
    expect(await service().create({ name: "Docs", icon: { kind: "default" } })).toEqual({ outcome: "refused", reason });
    expect(everything()).toEqual(before);
  };

  it("is refused when it is a link, a file or not writable, or its parent is absent: nothing is written and no other place is used", async () => {
    const elsewhere = path.join(places.base, "elsewhere");
    mkdirSync(elsewhere);
    mkdirSync(path.dirname(folder), { recursive: true });
    symlinkSync(elsewhere, folder);
    await refusedWith("link");
    unlinkSync(folder);
    mkdirSync(folder);
    chmodSync(folder, 0o500);
    await refusedWith("not-writable");
    expect(lstatSync(folder).mode & 0o777).toBe(0o500);
    chmodSync(folder, 0o700);
    rmSync(folder, { recursive: true });
    const gone = path.join(places.base, "no such home");
    expect(await service({ machine: { home: gone, dataHome: undefined, path: "/bin", graphical: true } }).create({ name: "Docs", icon: { kind: "default" } })).toEqual({ outcome: "refused", reason: "parent-absent" });
    expect(existsSync(gone)).toBe(false);
  });

  it("is used as it is when it is there", async () => {
    mkdirSync(folder, { recursive: true });
    chmodSync(folder, 0o750);
    expect(await service().create({ name: "Docs", icon: { kind: "default" } })).toEqual({ outcome: "done", madeFolder: false });
    expect(lstatSync(folder).mode & 0o777).toBe(0o750);
  });
});

describe("hostile names and paths are data (FR-026, AC-026, SC-006 step 1)", () => {
  const names = ["$(touch x)", "`touch x`", "%f%u", 'a "quote" and \\ back', ".hidden", "日本語", "Alice's <b> & co", "a/b:c"];

  it("never make a file name from user text beyond its sanitized form", () => {
    for (const name of names) {
      for (const item of [bundleName(name), entryName(name, "0".repeat(32))]) {
        expect(item, name).not.toMatch(/[/$`%"'\\<>&:]/);
        expect(item.startsWith(".")).toBe(false);
      }
    }
    expect(bundleName("../..")).toBe("RDD Studio.app");
    expect(entryName("***", "abcdef0123456789abcdef0123456789")).toBe("rdd-abcdef01.desktop");
  });

  macIt.each(names)("on macOS keeps %s exactly inside the bundle and runs nothing", async (name) => {
    expect(await service().create({ name, icon: { kind: "default" } })).toMatchObject({ outcome: "done" });
    expect(plist()["CFBundleDisplayName"]).toBe(name);
    expect(plist()["CFBundleName"]).toBe(name);
    expect(readFileSync(path.join(itemPath(), "Contents", "MacOS", "launch"), "utf8")).not.toContain(name);
    expect(existsSync(path.join(places.base, "x"))).toBe(false);
  });

  /** A reader of a desktop entry written from the specification alone: the string escapes, then the argument quoting and `%%`. */
  const valueOf = (text: string): string => text.replace(/\\(\\|s|n|t|r)/g, (_m, c: string) => ({ "\\": "\\", s: " ", n: "\n", t: "\t", r: "\r" })[c] ?? c);
  const argumentsOf = (line: string): string[] => {
    const words: string[] = [];
    const text = valueOf(line);
    let at = 0;
    while (at < text.length) {
      if (text[at] === " ") {
        at++;
        continue;
      }
      let word = "";
      if (text[at] === '"') {
        for (at++; at < text.length && text[at] !== '"'; at++) {
          if (text[at] === "\\" && '"`$\\'.includes(text[at + 1] ?? "")) at++;
          word += text[at] ?? "";
        }
        at++;
      } else for (; at < text.length && text[at] !== " "; at++) word += text[at] ?? "";
      words.push(word.replaceAll("%%", "%"));
    }
    return words;
  };

  it("on Linux, reads back from the desktop entry exactly the name and the paths, whatever they hold", () => {
    const hostile = ["/opt/no de/bin/node", '/a "b"/$HOME/`x`/back\\slash/100%f/日本/entry.js'];
    for (const name of names) {
      const entry = desktopEntry({ format: 1, id: "1".repeat(32), name, node: hostile[0], toolkit: hostile[1] } as LauncherRecord, "a".repeat(32), "/data/icon \\ here.png", "d");
      const fields = Object.fromEntries(entry.split("\n").filter((line) => line.includes("=")).map((line) => [line.slice(0, line.indexOf("=")), line.slice(line.indexOf("=") + 1)]));
      expect(valueOf(fields["Name"] ?? "")).toBe(name);
      expect(argumentsOf(fields["Exec"] ?? "")).toEqual([hostile[0], hostile[1], "launch", "a".repeat(32)]);
      expect(valueOf(fields["Icon"] ?? "")).toBe("/data/icon \\ here.png");
      expect(entry.split("\n")).toHaveLength(12);
    }
    expect(execArgument("a%b")).toBe('"a%%b"');
  });

  it("on macOS escapes every value of the property list", () => {
    const text = infoPlist({ format: 1, id: "1".repeat(32), name: `a<b>&"c'` } as LauncherRecord, "d");
    expect(text).toContain("<string>a&lt;b&gt;&amp;&quot;c&apos;</string>");
  });
});

describe("the Linux entry's writer (PD-8)", () => {
  it("publishes by a link that never overwrites, and removes only what carries its marker", async () => {
    mkdirSync(folder, { recursive: true });
    const id = "2".repeat(32);
    const build = { record: { format: 1, id, name: "n", node: "/n", toolkit: "/t" } as LauncherRecord, key: "k".repeat(32), iconDigest: "d", iconFile: "/i.png", work: places.base, folder };
    const destination = path.join(folder, "rdd-n.desktop");
    const staged = await linux.stage(build, new Tools("linux"));
    expect(linux.publish(staged, destination)).toBe(true);
    expect(existsSync(staged)).toBe(false);
    expect(linux.check(destination, build)).toBe("present");
    expect(linux.publish(await linux.stage({ ...build, record: { ...build.record, id: "3".repeat(32) } }, new Tools("linux")), destination)).toBe(false);
    expect(linux.check(destination, build)).toBe("present");
    expect(linux.remove(destination, "4".repeat(32))).toBe(false);
    writeFileSync(destination, `${readFileSync(destination, "utf8")}x`);
    expect(linux.check(destination, build)).toBe("altered");
    expect(linux.remove(destination, id)).toBe(true);
    expect(linux.check(destination, build)).toBe("missing");
  });
});

describe("what a computer must have (PD-13, AC-028)", () => {
  it("says unavailable and writes nothing on another platform or processor, without a graphical session on Linux, without a tool or without the launch entry", async () => {
    const before = everything();
    const cases: Array<[Partial<LauncherServiceOptions>, string]> = [
      [{ machine: { platform: "win32", home, path: "", graphical: true } }, "platform"],
      [{ machine: { platform: "darwin", arch: "x64", home, path: "", graphical: true } }, "platform"],
      [{ machine: { platform: "linux", arch: "ia32", home, path: "", graphical: true } }, "platform"],
      [{ machine: { platform: "linux", arch: "x64", home, path: "", graphical: false } }, "session"],
      [{ machine: { platform: "darwin", arch: "arm64", home, path: "", graphical: false }, tools: new Tools("darwin", () => false) }, "tool"],
      [{ toolkit: path.join(places.base, "no entry.js") }, "tool"],
    ];
    for (const [options, reason] of cases) {
      const made = service(options);
      expect(made.view()).toMatchObject({ state: "unavailable", reason });
      expect(await made.create({ name: "x", icon: { kind: "default" } })).toEqual({ outcome: "refused", reason });
    }
    expect(everything()).toEqual(before);
  });
});

describe("what is true of it, read from the disk (FR-013, AC-011)", () => {
  it("is missing, altered, outdated or unreadable as the disk says, and never present without being verified", async () => {
    const toolkit = path.join(places.base, "entry.mjs");
    copyFileSync(ENTRY, toolkit);
    const made = service({ toolkit });
    await made.create({ name: "Docs", icon: { kind: "default" } });
    const item = itemPath();
    const file = mac ? path.join(item, "Contents", "MacOS", "launch") : item;
    const original = readFileSync(file);

    unlinkSync(toolkit);
    expect(made.view()).toMatchObject({ state: "attention", reason: "outdated", name: "Docs" });
    copyFileSync(ENTRY, toolkit);
    expect(made.view()).toMatchObject({ state: "present" });

    writeFileSync(file, `${original.toString("utf8")}\n`);
    expect(made.view()).toMatchObject({ state: "attention", reason: "altered" });
    writeFileSync(file, original);

    const icon = path.join(places.records, rootKey(places.root), "icon.png");
    const png = readFileSync(icon);
    writeFileSync(icon, Buffer.concat([png, Buffer.from("x")]));
    expect(made.view()).toMatchObject({ state: "attention", reason: "altered" });
    writeFileSync(icon, png);

    rmSync(item, { recursive: true });
    expect(made.view()).toMatchObject({ state: "attention", reason: "missing" });
    writeFileSync(recordFile(), "{}");
    expect(made.view()).toMatchObject({ state: "attention", reason: "unreadable" });
  });
});

describe("from the page (AC-002, AC-014)", () => {
  const running: TestInstance[] = [];
  afterEach(async () => {
    for (const instance of running.splice(0)) await instance.stop("SIGINT");
    cleanupRoots();
  });
  const start = async (): Promise<TestInstance> => {
    const instance = await startInstance({ root: places.root, hooks: { launcher: { ...places.hooks, machine: { home, dataHome: undefined, path: "/usr/bin:/bin", graphical: true }, toolkit: ENTRY } } });
    running.push(instance);
    return instance;
  };
  const uidFolder = (): string => channelFolder(places.temporary, uid);

  it("tells the state once the page has the capability, creates on request, tells every page the new state and opens the channel only then", async () => {
    const instance = await start();
    const session = await launch(instance);
    const { client } = await claimed(instance, session);
    await client.waitFor((c) => c.of("launcher-state").length > 0, "the state");
    expect(client.of("launcher-state")[0]).toMatchObject({ state: "none" });
    expect(existsSync(uidFolder())).toBe(false);

    client.send({ type: "launcher-create", name: "From the page", icon: { kind: "default" } });
    expect(await client.next("launcher-result", 30_000)).toMatchObject({ operation: "create", outcome: "done" });
    await client.waitFor((c) => c.of("launcher-state").at(-1)?.["state"] === "present", "present");
    expect(client.of("launcher-state").map((message) => message["state"])).toEqual(["none", "working", "present"]);
    expect(existsSync(channelAddress(uidFolder(), places.root))).toBe(true);
  });

  it("refuses a place in a message, an unknown key, and a connection that holds only the cookie, and makes nothing", async () => {
    const instance = await start();
    const session = await launch(instance);
    const { capability } = await claimed(instance, session);
    const before = everything();
    for (const message of [{ type: "launcher-create", name: "x", icon: { kind: "default" }, location: "/tmp" }, { type: "launcher-create", name: "x", icon: { kind: "builtin", id: "/etc" } }, { type: "launcher-remove" }]) {
      const client = new TerminalClient(instance, session.cookie);
      await client.opened;
      client.send({ type: "auth", capability });
      await client.waitFor((c) => c.of("terminals").length > 0, "the list");
      client.send(message);
      expect(await client.closed).toEqual({ code: 1008, reason: "refused" });
    }
    const cookieOnly = new TerminalClient(instance, session.cookie);
    await cookieOnly.opened;
    cookieOnly.send({ type: "launcher-create", name: "x", icon: { kind: "default" } });
    expect(await cookieOnly.closed).toEqual({ code: 1008, reason: "refused" });
    expect(everything().filter((line) => !line.startsWith("project"))).toEqual(before.filter((line) => !line.startsWith("project")));
  });
});
