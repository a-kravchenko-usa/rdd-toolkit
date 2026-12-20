import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SETTINGS_LIMIT_BYTES } from "../src/claude-code-settings.js";
import { findAgentAdapter } from "../src/index.js";

// Story v3/006, Slice 1, VC-03 (FR-018, AC-018): whether the user has a status line of their own. Every folder here is a throwaway one,
// and the user's own settings folder is replaced by one of them in every test.

let base: string;
let home: string;
let root: string;
const available = (): Promise<boolean> | undefined => findAgentAdapter("claude-code")?.reporting?.available(root);

beforeEach(() => {
  base = realpathSync(mkdtempSync(path.join(os.tmpdir(), "rdd-claude-settings-")));
  home = path.join(base, "config");
  root = path.join(base, "work", "repo", "packages", "app");
  mkdirSync(home);
  mkdirSync(root, { recursive: true });
  vi.stubEnv("CLAUDE_CONFIG_DIR", home);
});
afterEach(() => {
  vi.unstubAllEnvs();
  rmSync(base, { recursive: true, force: true });
});

const put = (file: string, text: string): string => {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, text);
  return file;
};
const LINE = JSON.stringify({ statusLine: { type: "command", command: "my-line" } });
const OTHER = JSON.stringify({ model: "opus", hooks: { Stop: [] }, env: { statusLine: "not the setting" } });

const places = {
  user: () => path.join(home, "settings.json"),
  project: () => path.join(root, ".claude", "settings.json"),
  local: () => path.join(root, ".claude", "settings.local.json"),
  "local in the parent folder": () => path.join(path.dirname(root), ".claude", "settings.local.json"),
  "local at the repository's root": () => path.join(base, "work", "repo", ".claude", "settings.local.json"),
};

describe("the check for a status line of the user's", () => {
  it("leaves room when no settings exist", async () => {
    expect(await available()).toBe(true);
  });

  it("leaves room when settings exist everywhere and none has the key, also where its name appears deeper", async () => {
    for (const place of Object.values(places)) put(place(), OTHER);
    expect(await available()).toBe(true);
  });

  describe.each(Object.entries(places))("%s settings", (_name, place) => {
    it.each([
      ["a status line", LINE],
      ["the key with no value", '{"statusLine":null}'],
      ["text that is not JSON", "{ statusLine"],
      ["an empty file", ""],
      ["a list", "[]"],
      ["a bare value", "null"],
      ["more than the limit", `{"x":"${"a".repeat(SETTINGS_LIMIT_BYTES)}"}`],
    ])("leave none with %s", async (_what, text) => {
      put(place(), text);
      expect(await available()).toBe(false);
    });

    it("leave none when they cannot be read, are a folder or a pipe", async () => {
      const file = put(place(), OTHER);
      chmodSync(file, 0);
      expect(await available()).toBe(false);
      rmSync(file, { force: true });
      mkdirSync(file);
      expect(await available()).toBe(false);
      rmSync(file, { recursive: true });
      execFileSync("/usr/bin/mkfifo", [file]);
      expect(await available()).toBe(false);
    });

    it("are followed through a link", async () => {
      mkdirSync(path.dirname(place()), { recursive: true });
      symlinkSync(put(path.join(base, "dotfiles", "x.json"), LINE), place());
      expect(await available()).toBe(false);
    });
  });

  it("reads a file of exactly the limit", async () => {
    const text = '{"x":""}';
    put(places.user(), text.replace('""', `"${"a".repeat(SETTINGS_LIMIT_BYTES - text.length)}"`));
    expect(await available()).toBe(true);
  });

  it("does not take a parent folder's shared settings for the project's", async () => {
    put(path.join(path.dirname(root), ".claude", "settings.json"), LINE);
    expect(await available()).toBe(true);
  });

  it("looks in the home folder when no other folder is configured, and only in the configured one otherwise", async () => {
    const otherHome = path.join(base, "home");
    put(path.join(otherHome, ".claude", "settings.json"), LINE);
    vi.stubEnv("HOME", otherHome);
    expect(await available()).toBe(true);
    for (const unset of [undefined, ""]) {
      vi.stubEnv("CLAUDE_CONFIG_DIR", unset);
      expect(process.env["HOME"]).toBe(otherHome);
      expect(await available()).toBe(false);
    }
  });

  it("changes no file it reads", async () => {
    for (const place of Object.values(places)) put(place(), LINE);
    const digest = (): string[] =>
      readdirSync(base, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => path.join(entry.parentPath, entry.name))
        .sort()
        .map((file) => `${file} ${createHash("sha256").update(readFileSync(file)).digest("hex")}`);
    const before = digest();
    await available();
    expect(digest()).toEqual(before);
  });
});
