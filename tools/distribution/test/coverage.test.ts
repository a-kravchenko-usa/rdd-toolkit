import { cpSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { CASES, commandsInHelp, coverageFindings } from "../src/harness/cases.js";
import type { CaseDef } from "../src/harness/cases.js";
import { observe } from "../src/harness/util.js";
import { ownRoot, removeOwnRoots, thaw } from "./support/own-root.js";
import { assertFixturesUnchanged, shared } from "./support/shared.js";

afterAll(() => {
  removeOwnRoots();
  assertFixturesUnchanged();
});

const env = (home: string): NodeJS.ProcessEnv => ({ HOME: home, PATH: [path.dirname(process.execPath), "/usr/bin", "/bin"].join(path.delimiter) });
const helpOf = (script: string, home: string): string => observe(process.execPath, [script, "--help"], { cwd: home, env: env(home) }).stdout;

describe("the commands to verify are read from the installed executable's own help (FR-014, AC-014)", () => {
  const home = ownRoot("coverage");
  const help = helpOf(shared().global.script, home);

  it("lists exactly the seven commands, and every one has a verification case", () => {
    expect(commandsInHelp(help)).toEqual(["adopt", "agent", "agents", "init", "studio", "update", "validate"]);
    expect(coverageFindings(help)).toEqual([]);
  });

  it("names a listed command that has no case, and a case whose command is not listed", () => {
    expect(coverageFindings(help.replace(/^( {2}validate .*)$/m, "$1\n  extra-tool    Start an extra tool"))).toEqual(['the installed help lists "extra-tool", which has no verification case']);
    const withoutValidate = CASES.filter((definition) => definition.command !== "validate");
    expect(coverageFindings(help, withoutValidate)).toEqual(['the installed help lists "validate", which has no verification case']);
    const extra: CaseDef = { id: "ghost", group: "global", command: "ghost", exits: [0], run: () => undefined };
    expect(coverageFindings(help, [...CASES, extra])).toEqual(['a verification case names "ghost", which the installed help does not list']);
  });

  it("fails on a command added to a copy of the installed package, and passes once its case is added", () => {
    const copy = path.join(ownRoot("copy"), "package");
    cpSync(shared().global.packageDirectory, copy, { recursive: true });
    thaw(path.dirname(copy));
    const registry = path.join(copy, "dist", "commands", "index.js");
    const text = readFileSync(registry, "utf8");
    expect(text).toContain("createValidateCommand()];");
    writeFileSync(registry, text.replace("createValidateCommand()];", 'createValidateCommand(), { name: "extra-tool", summary: "Synthetic test command", description: "A synthetic command.", handler() {} }];'));
    mkdirSync(path.join(path.dirname(copy), "home"), { recursive: true });
    const copiedHelp = helpOf(path.join(copy, "bin", "rdd.js"), path.join(path.dirname(copy), "home"));
    expect(commandsInHelp(copiedHelp)).toContain("extra-tool");
    expect(coverageFindings(copiedHelp)).toEqual(['the installed help lists "extra-tool", which has no verification case']);
    const extra: CaseDef = { id: "extra-tool-help", group: "informational", command: "extra-tool", exits: [0], run: () => undefined };
    expect(coverageFindings(copiedHelp, [...CASES, extra])).toEqual([]);
  });

  it("ships the Studio command with its two verification cases, and exactly the Studio files the inventory declares (Story v2/002, FR-032)", () => {
    expect(help).toContain("  studio ");
    expect(CASES.filter((definition) => definition.command === "studio").map((definition) => definition.id)).toEqual(["studio-help", "studio-bogus"]);
    expect(readdirSync(path.join(shared().global.packageDirectory, "lib")).sort()).toEqual(["agents", "core", "methodology", "node-pty", "schemas", "studio", "ws", "xterm-addon-serialize", "xterm-addon-unicode11", "xterm-headless"]);
    expect(readdirSync(path.join(shared().global.packageDirectory, "lib", "studio", "dist")).sort()).toEqual(["index.js", "launch", "launcher-assets", "page", "server", "shared"]);
    expect(shared().local.packageDirectory).toBeTruthy();
  });
});
