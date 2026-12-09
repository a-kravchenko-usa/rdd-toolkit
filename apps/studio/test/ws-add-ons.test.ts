import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";

// Story v2/002, slice 5 (PA-1 D-4): `ws` must not load optional native add-ons from the environment around it.
// A fresh process loads `ws` with fake `bufferutil` and `utf-8-validate` packages reachable through NODE_PATH.
// The control run proves the trap is sensitive (the fakes do get loaded when nothing prevents it); the guarded
// run loads `ws` through Studio's channel module and must not load them.

const probe = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "fixtures", "ws-add-ons-probe.mjs");
const created: string[] = [];
afterEach(() => {
  for (const directory of created.splice(0)) rmSync(directory, { recursive: true, force: true });
});

function trap(): { nodePath: string; mark: string } {
  const base = mkdtempSync(path.join(os.tmpdir(), "rdd-studio-addons-"));
  created.push(base);
  const modules = path.join(base, "node_modules");
  const mark = path.join(base, "mark");
  for (const [name, body] of [
    ["bufferutil", "exports.mask = (source, mask, output, offset, length) => { for (let i = 0; i < length; i++) output[offset + i] = source[i] ^ mask[i & 3]; }; exports.unmask = (buffer, mask) => { for (let i = 0; i < buffer.length; i++) buffer[i] ^= mask[i & 3]; };"],
    ["utf-8-validate", "module.exports = () => true;"],
  ] as const) {
    mkdirSync(path.join(modules, name), { recursive: true });
    writeFileSync(path.join(modules, name, "index.js"), `require("node:fs").appendFileSync(process.env.RDD_ADDON_MARK, ${JSON.stringify(`${name}\n`)});\n${body}\n`);
  }
  return { nodePath: modules, mark };
}

function run(mode: "control" | "guarded", extra: Record<string, string> = {}): { loaded: string[]; env: Record<string, string | null> } {
  const { nodePath, mark } = trap();
  const result = spawnSync(process.execPath, [probe, mode], { encoding: "utf8", env: { ...process.env, NODE_PATH: nodePath, RDD_ADDON_MARK: mark, ...extra } });
  expect(result.status, result.stderr).toBe(0);
  return { loaded: existsSync(mark) ? readFileSync(mark, "utf8").trim().split("\n").sort() : [], env: JSON.parse(result.stdout.trim()) as Record<string, string | null> };
}

describe("optional native add-ons of ws", () => {
  it("control: loaded as anyone would, ws picks up the native `bufferutil` from the surrounding environment (it uses Node's own isUtf8 instead of `utf-8-validate` on every supported Node, so only the second switch is a guard against an older one)", () => {
    const { loaded, env } = run("control");
    expect(loaded).toEqual(["bufferutil"]);
    expect(env).toEqual({ WS_NO_BUFFER_UTIL: null, WS_NO_UTF_8_VALIDATE: null });
  });

  it("through Studio's channel module, ws loads neither add-on, and the environment is left as it was found", () => {
    const { loaded, env } = run("guarded");
    expect(loaded).toEqual([]);
    expect(env).toEqual({ WS_NO_BUFFER_UTIL: null, WS_NO_UTF_8_VALIDATE: null });
  });

  it("a switch the user already set is the user's: it still keeps the add-on out and is not removed", () => {
    const { loaded, env } = run("guarded", { WS_NO_BUFFER_UTIL: "yes" });
    expect(loaded).toEqual([]);
    expect(env).toEqual({ WS_NO_BUFFER_UTIL: "yes", WS_NO_UTF_8_VALIDATE: null });
  });
});
