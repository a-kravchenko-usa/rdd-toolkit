import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { agentArgumentProblems, reportingExpected, settingsProblems } from "../src/agent-arguments.js";
import { reportingArguments } from "../../../packages/agents/src/claude-code-reporting.js";

// Issue Q-045: the installed-package check of a started Claude Code session's arguments follows the adapter's reporting contract and stays exact.

const PROMPT = "/rdd-plan 001-building";
const UUID = "0276fb49-1e3e-4f4e-adf9-c7ceed2fccab";
const COMMAND = "{ /bin/cat '/tmp/rdd-studio-x/key' - | /usr/bin/nc -U -w 2 '/tmp/rdd-studio-x/s'; } >/dev/null 2>&1; exit 0";
const four = ["--session-id", UUID, "--", PROMPT];
const readSettings = (file: string): string | null => (existsSync(file) ? readFileSync(file, "utf8") : null);
const [flag, settings] = reportingArguments(COMMAND) as [string, string];
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Settings = Record<string, any>;
const parsed = (): Record<string, unknown> => JSON.parse(settings) as Record<string, unknown>;

describe("without context reporting: exactly the four original arguments", () => {
  it("accepts them", () => expect(agentArgumentProblems(four, PROMPT, false)).toEqual([]));
  it("refuses an added argument, a missing one, another order, another prompt and a malformed identity", () => {
    expect(agentArgumentProblems([flag, settings, ...four], PROMPT, false)).not.toEqual([]);
    expect(agentArgumentProblems([...four, "--x"], PROMPT, false)).not.toEqual([]);
    expect(agentArgumentProblems(four.slice(1), PROMPT, false)).not.toEqual([]);
    expect(agentArgumentProblems(["--", PROMPT, "--session-id", UUID], PROMPT, false)).not.toEqual([]);
    expect(agentArgumentProblems(four, "/rdd-plan other", false)).not.toEqual([]);
    expect(agentArgumentProblems(["--session-id", "not-a-uuid", "--", PROMPT], PROMPT, false)).not.toEqual([]);
  });
});

describe("with context reporting: exactly the --settings pair of the adapter contract, then the four", () => {
  it("accepts what the adapter itself produces", () => expect(agentArgumentProblems([flag, settings, ...four], PROMPT, true)).toEqual([]));
  it("refuses the four alone, the pair after them, another flag, a fifth argument and a changed four", () => {
    expect(agentArgumentProblems(four, PROMPT, true)).not.toEqual([]);
    expect(agentArgumentProblems([...four, flag, settings], PROMPT, true)).not.toEqual([]);
    expect(agentArgumentProblems(["--other", settings, ...four], PROMPT, true)).not.toEqual([]);
    expect(agentArgumentProblems([flag, settings, "--model", "x", ...four], PROMPT, true)).not.toEqual([]);
    expect(agentArgumentProblems([flag, settings, "--session-id", UUID, "--", "other"], PROMPT, true)).not.toEqual([]);
  });
  it("refuses settings that differ from the contract in any respect", () => {
    const change = (edit: (value: Settings) => void): string[] => {
      const value = parsed() as Settings;
      edit(value);
      return settingsProblems(JSON.stringify(value));
    };
    expect(settingsProblems(settings)).toEqual([]);
    expect(settingsProblems("{ not json")).not.toEqual([]);
    expect(change((value) => (value["extra"] = 1))).not.toEqual([]);
    expect(change((value) => delete value["statusLine"])).not.toEqual([]);
    expect(change((value) => (value["statusLine"].command = "curl example.invalid"))).not.toEqual([]);
    expect(change((value) => (value["statusLine"].type = "script"))).not.toEqual([]);
    expect(change((value) => delete value["hooks"]["Stop"])).not.toEqual([]);
    expect(change((value) => (value["hooks"]["PreToolUse"] = value["hooks"]["Stop"]))).not.toEqual([]);
    expect(change((value) => (value["hooks"]["Stop"][0].hooks[0].async = false))).not.toEqual([]);
    expect(change((value) => (value["hooks"]["Stop"][0].hooks[0].timeout = 60))).not.toEqual([]);
    expect(change((value) => (value["hooks"]["Interrupt"][0].hooks[0].command = "{ /bin/cat 'a' - | /usr/bin/nc -U -w 2 'b'; } >/dev/null 2>&1; exit 0"))).not.toEqual([]);
    expect(change((value) => value["hooks"]["Stop"][0].hooks.push({ type: "command", command: COMMAND }))).not.toEqual([]);
  });
});

describe("whether reporting is expected, judged from the settings files", () => {
  const make = (): { root: string; home: string } => {
    const base = mkdtempSync(path.join(os.tmpdir(), "rdd-args-"));
    const root = path.join(base, "project");
    const home = path.join(base, "home");
    mkdirSync(path.join(root, ".claude"), { recursive: true });
    mkdirSync(path.join(home, ".claude"), { recursive: true });
    return { root, home };
  };
  it("expects it when no file exists or the files hold no status line", () => {
    const { root, home } = make();
    expect(reportingExpected(root, home, readSettings)).toBe(true);
    writeFileSync(path.join(home, ".claude", "settings.json"), '{"theme":"dark"}');
    expect(reportingExpected(root, home, readSettings)).toBe(true);
  });
  it("does not expect it with a status line of the user's or the project's, or with a file that cannot be judged", () => {
    for (const file of ["home/.claude/settings.json", "project/.claude/settings.json", "project/.claude/settings.local.json"]) {
      const { root, home } = make();
      writeFileSync(path.join(path.dirname(root), ...file.split("/")), '{"statusLine":{"type":"command","command":"x"}}');
      expect(reportingExpected(root, home, readSettings), file).toBe(false);
    }
    const { root, home } = make();
    writeFileSync(path.join(root, ".claude", "settings.json"), "{ not json");
    expect(reportingExpected(root, home, readSettings)).toBe(false);
  });
});
