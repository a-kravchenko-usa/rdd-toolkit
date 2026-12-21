import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { locations } from "../src/server/launcher/locations.js";
import { nodeState, nodeToRecord } from "../src/server/launcher/node-path.js";
import { readLauncherRecord, rootKey } from "../src/server/launcher/record.js";
import { launcherName, parseLauncherRecord, recordedPath } from "../src/shared/launcher.js";

// Story v2.2/005, slice 3 (PD-6; FR-004, FR-025; AC-003 (the rule), AC-025 (the record's shape)): the record and the name, accepted and refused.

const record = { format: 1, id: "a".repeat(32), root: "/work/my project", name: "Alice's \"Docs\" $HOME", icon: { kind: "builtin", id: "leaf" }, item: "rdd-docs.desktop", node: "/usr/bin/node", toolkit: "/opt/rdd/entry.js", path: "/usr/bin:/bin", created: "2026-12-20" };

describe("the name (FR-004)", () => {
  it("is the trimmed text, kept exactly, whatever it holds that a shell or a file would read", () => {
    for (const text of ["My project", "Alice's \"Docs\"", "%f `x` $(y)", ".hidden", "日本語", "a:b/c\\d", "x".repeat(60)]) expect(launcherName(`  ${text}  `), text).toEqual({ name: text });
  });

  it("is refused when empty, over 60 characters, or holding a control or bidirectional character or half a surrogate", () => {
    expect(launcherName("   ")).toEqual({ refused: "empty" });
    expect(launcherName("x".repeat(61))).toEqual({ refused: "too-long" });
    expect(launcherName("😀".repeat(60))).toEqual({ name: "😀".repeat(60) });
    for (const text of ["a\nb", "a\tb", "a\u0000b", "a\u007fb", "a\u2028b", "a\u202eb", "a\u2066b", "a\ud800b"]) expect(launcherName(text), JSON.stringify(text)).toEqual({ refused: "control" });
  });
});

describe("the record (PD-6)", () => {
  it("is read with exactly its ten fields", () => {
    expect(parseLauncherRecord(JSON.stringify(record))).toEqual({ status: "record", record });
    expect(parseLauncherRecord(JSON.stringify({ ...record, icon: { kind: "default" } })).status).toBe("record");
    expect(parseLauncherRecord(JSON.stringify({ ...record, icon: { kind: "upload" } })).status).toBe("record");
  });

  it("may say the major version a Homebrew path stands for, and nothing else beside the ten", () => {
    expect(parseLauncherRecord(JSON.stringify({ ...record, nodeMajor: 24 }))).toEqual({ status: "record", record: { ...record, nodeMajor: 24 } });
    for (const nodeMajor of ["24", 0, -1, 1.5, 1000, null]) expect(parseLauncherRecord(JSON.stringify({ ...record, nodeMajor })), String(nodeMajor)).toEqual({ status: "unreadable" });
  });

  it("is unsupported when it says another format, and unreadable for anything else", () => {
    expect(parseLauncherRecord(JSON.stringify({ ...record, format: 2, extra: true }))).toEqual({ status: "unsupported" });
    const bad: unknown[] = [
      "not json",
      [],
      { ...record, token: "x" },
      { ...record, port: 1 },
      { ...record, format: "1" },
      { ...record, id: "a" },
      { ...record, root: "relative" },
      { ...record, name: " padded " },
      { ...record, name: "a\nb" },
      { ...record, icon: { kind: "builtin" } },
      { ...record, icon: { kind: "default", id: "x" } },
      { ...record, icon: { kind: "file", id: "x" } },
      { ...record, item: "../x.app" },
      { ...record, item: ".x.app" },
      { ...record, node: "node" },
      { ...record, path: "/usr/bin:relative" },
      { ...record, created: "today" },
    ];
    const missing = Object.fromEntries(Object.entries(record).filter(([name]) => name !== "created"));
    for (const value of [...bad, missing]) expect(parseLauncherRecord(typeof value === "string" ? value : JSON.stringify(value)), JSON.stringify(value)).toEqual({ status: "unreadable" });
  });

  it("records only absolute entries of the search path, once each, within 64 entries and 4 KiB", () => {
    expect(recordedPath("/a::rel:/b:/a:/c\nd")).toBe("/a:/b");
    expect(recordedPath(Array.from({ length: 80 }, (_, i) => `/d${String(i)}`).join(":")).split(":")).toHaveLength(64);
    expect(recordedPath(Array.from({ length: 10 }, (_, i) => `/${String(i)}${"x".repeat(999)}`).join(":")).length).toBeLessThanOrEqual(4096);
  });
});

describe("where the records are (PD-6)", () => {
  it("follows each system's convention, taking an XDG variable only when it is an absolute path", () => {
    expect(locations({ platform: "darwin", environment: {}, home: "/u" })).toEqual({ records: "/u/Library/Application Support/RDD Toolkit/launchers", log: "/u/.local/state/rdd-toolkit/launcher.log" });
    expect(locations({ platform: "linux", environment: {}, home: "/u" }).records).toBe("/u/.local/share/rdd-toolkit/launchers");
    expect(locations({ platform: "linux", environment: { XDG_DATA_HOME: "/data", XDG_STATE_HOME: "/state" }, home: "/u" })).toEqual({ records: "/data/rdd-toolkit/launchers", log: "/state/rdd-toolkit/launcher.log" });
    expect(locations({ platform: "linux", environment: { XDG_DATA_HOME: "data", XDG_STATE_HOME: "" }, home: "/u" }).records).toBe("/u/.local/share/rdd-toolkit/launchers");
  });
});

describe("reading a project's record", () => {
  const base = realpathSync(mkdtempSync(path.join(os.tmpdir(), "rdd-record-")));
  afterAll(() => rmSync(base, { recursive: true, force: true }));
  const key = rootKey(record.root);

  it("is none without a folder or a file, a record when it is one, and unreadable behind a link", () => {
    expect(readLauncherRecord(base, key)).toEqual({ status: "none" });
    mkdirSync(path.join(base, key));
    expect(readLauncherRecord(base, key)).toEqual({ status: "none" });
    writeFileSync(path.join(base, "real.json"), JSON.stringify(record));
    symlinkSync(path.join(base, "real.json"), path.join(base, key, "record.json"));
    expect(readLauncherRecord(base, key)).toEqual({ status: "unreadable" });
    rmSync(path.join(base, key, "record.json"));
    writeFileSync(path.join(base, key, "record.json"), JSON.stringify(record));
    expect(readLauncherRecord(base, key).status).toBe("record");
    expect(readLauncherRecord(base, key, (process.getuid?.() ?? 0) + 1)).toEqual({ status: "unreadable" });
    expect(readLauncherRecord(base, "../x")).toEqual({ status: "none" });
  });
});

describe("which Node.js a launcher records, and when it no longer stands (PD-17)", () => {
  /** A file system of links: what each path resolves to. */
  const machine = (links: Record<string, string>) => (file: string) => {
    const found = links[file];
    if (found === undefined) throw new Error("ENOENT");
    return found;
  };
  const brew = (prefix: string, formula: string, version: string): Record<string, string> => {
    const real = `${prefix}/Cellar/${formula}/${version}/bin/node`;
    return { [real]: real, [`${prefix}/opt/${formula}/bin/node`]: real, [`${prefix}/bin/node`]: real };
  };

  it("records Homebrew's stable path, whatever the prefix, the formula and the version, with the major version", () => {
    for (const [prefix, formula, version, major] of [["/opt/homebrew", "node@24", "24.22.2_2", 24], ["/usr/local", "node", "26.1.0", 26], ["/home/linuxbrew/.linuxbrew", "node@22", "22.12.0", 22], ["/somewhere/else", "node", "25.0.0", 25]] as const) {
      const links = brew(prefix, formula, version);
      expect(nodeToRecord(`${prefix}/bin/node`, machine(links)), prefix).toEqual({ node: `${prefix}/opt/${formula}/bin/node`, nodeMajor: major });
    }
  });

  it("records the real path when the stable one leads elsewhere or is missing, and for every other installation", () => {
    const real = "/opt/homebrew/Cellar/node@24/24.0.0/bin/node";
    expect(nodeToRecord(real, machine({ [real]: real }))).toEqual({ node: real });
    expect(nodeToRecord(real, machine({ [real]: real, "/opt/homebrew/opt/node@24/bin/node": "/opt/homebrew/Cellar/node@24/24.1.0/bin/node" }))).toEqual({ node: real });
    for (const other of ["/Users/u/.nvm/versions/node/v24.22.2/bin/node", "/usr/local/bin/node", "/opt/node/bin/node", "/usr/bin/node"]) expect(nodeToRecord(other, machine({ [other]: other }))).toEqual({ node: other });
  });

  it("follows an upgrade of the same installation and major version, and nothing else", () => {
    const recorded = { node: "/opt/homebrew/opt/node/bin/node", nodeMajor: 24 };
    const at = (target: string) => nodeState(recorded, machine({ [recorded.node]: target }));
    expect(at("/opt/homebrew/Cellar/node/24.22.2_2/bin/node")).toBe("current");
    expect(at("/opt/homebrew/Cellar/node/24.23.0/bin/node")).toBe("current");
    for (const other of ["/opt/homebrew/Cellar/node/26.0.0/bin/node", "/opt/homebrew/Cellar/node@24/24.22.2/bin/node", "/usr/local/Cellar/node/24.22.2/bin/node", "/usr/bin/node"]) expect(at(other), other).toBe("changed");
    expect(nodeState(recorded, machine({}))).toBe("missing");
    // another installation is held to its existing rule: it is there, or it is not
    expect(nodeState({ node: "/usr/local/bin/node" }, machine({ "/usr/local/bin/node": "/usr/local/bin/node" }))).toBe("current");
    expect(nodeState({ node: "/usr/local/bin/node" }, machine({}))).toBe("missing");
  });
});

