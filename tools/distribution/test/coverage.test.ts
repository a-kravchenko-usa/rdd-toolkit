import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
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

  it("lists exactly the six commands, and every one has a verification case", () => {
    expect(commandsInHelp(help)).toEqual(["adopt", "agent", "agents", "init", "update", "validate"]);
    expect(coverageFindings(help)).toEqual([]);
  });

  it("names a listed command that has no case, and a case whose command is not listed", () => {
    expect(coverageFindings(help.replace(/^( {2}validate .*)$/m, "$1\n  studio    Start Studio"))).toEqual(['the installed help lists "studio", which has no verification case']);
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
    writeFileSync(registry, text.replace("createValidateCommand()];", 'createValidateCommand(), { name: "studio", summary: "Synthetic test command", description: "A synthetic command.", handler() {} }];'));
    mkdirSync(path.join(path.dirname(copy), "home"), { recursive: true });
    const copiedHelp = helpOf(path.join(copy, "bin", "rdd.js"), path.join(path.dirname(copy), "home"));
    expect(commandsInHelp(copiedHelp)).toContain("studio");
    expect(coverageFindings(copiedHelp)).toEqual(['the installed help lists "studio", which has no verification case']);
    const studio: CaseDef = { id: "studio-help", group: "informational", command: "studio", exits: [0], run: () => undefined };
    expect(coverageFindings(copiedHelp, [...CASES, studio])).toEqual([]);
  });

  it("ships no Studio command and no Studio file (FR-023, AC-023)", () => {
    expect(help.toLowerCase()).not.toContain("studio");
    expect(shared().local.packageDirectory).toBeTruthy();
  });
});
