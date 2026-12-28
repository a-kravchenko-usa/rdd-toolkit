import { describe, expect, it } from "vitest";
import { listedConversations } from "../../src/page/commands/composer.js";
import { parseServerMessage } from "../../src/page/commands/protocol.js";
import type { Conversation } from "../../src/page/commands/protocol.js";
import { activityOf, appliesTo, headingOf } from "../../src/page/terminal/TerminalCloud.js";
import { screenTail } from "../../src/page/terminal/tail.js";

// The Porthole and the letter's earlier chats (Story v2/010; Product Owner direction of 2026-12-13): the pure parts behind what they show.

const id = "a".repeat(32);

describe("what a wrapped cloud repeats", () => {
  it("is the last rows that hold something, as they are", () => {
    expect(screenTail(["one", "two", "", "three", "four", "", ""])).toEqual(["two", "three", "four"]);
    expect(screenTail([])).toEqual([]);
  });

  it("leaves out a framed prompt at the bottom, a box's or a rule's, with what stands under it", () => {
    const said = ["● I wrote the plan.", "  One decision is yours.", ""];
    expect(screenTail([...said, "╭──────────╮", "│ >        │", "╰──────────╯", "  ? for shortcuts"])).toEqual(["● I wrote the plan.", "  One decision is yours."]);
    expect(screenTail([...said, "────────────────", "> ", "────────────────", "  ? for shortcuts"])).toEqual(["● I wrote the plan.", "  One decision is yours."]);
  });

  it("keeps the rows where there is one edge only, or nothing but the frame", () => {
    expect(screenTail(["before", "────────────────", "after"])).toEqual(["before", "────────────────", "after"]);
    expect(screenTail(["╭────╮", "│ >  │", "╰────╯"])).toEqual(["╭────╮", "│ >  │", "╰────╯"]);
  });
});

describe("the header's words", () => {
  it("say where a command applies from the shape of its target alone", () => {
    expect(appliesTo("rdd-plan", "knowledge/ongoing/v2/stories/003-export-reports")).toBe("Story 003");
    // Story v3.1/005 (FR-028): a part of a Superstory is told apart from an ordinary Story with the same number
    expect(appliesTo("rdd-plan", "knowledge/ongoing/v2/stories/004-game/003-export-reports")).toBe("Story 004/003");
    expect(appliesTo("rdd-sync-superstory", "knowledge/ongoing/v2/stories/004-game", "superstory")).toBe("Superstory 004");
    expect(appliesTo("rdd-specify", "knowledge/ongoing/v2/stories/004-game", "superstory")).toBe("New Story in Superstory 004");
    expect(appliesTo("rdd-specify", "knowledge/ongoing/v2/stories")).toBe("New Story");
    expect(appliesTo("rdd-fix", "knowledge/ongoing/v3.1.1")).toBe("Version v3.1.1");
    expect(appliesTo("rdd-register-version", undefined)).toBe("New version");
    expect(appliesTo("rdd-plan", "somewhere/else")).toBe("Project");
  });

  it("name a command terminal by its command and a shell by itself, with the state in a word", () => {
    const shell = { id, label: "Terminal 2", state: "running" as const };
    expect(headingOf({ ...shell, started: "rdd-superstory", target: "knowledge/ongoing/v2/stories/004-game", targetKind: "superstory" }, true)).toMatchObject({ title: "/rdd-superstory", where: "Superstory 004 · Terminal 2" });
    // Story v3.1.1/003 (D-6): a terminal that only runs says no state and has no dot
    expect(headingOf(shell, true)).toEqual({ title: "Terminal 2", where: "shell", name: { text: "Terminal 2", in: "title" } });
    const command = { ...shell, started: "rdd-plan", target: "knowledge/ongoing/v2/stories/003-export-reports" };
    expect(headingOf(command, true)).toMatchObject({ title: "/rdd-plan", where: "Story 003 · Terminal 2" });
    expect(headingOf({ ...shell, started: "rdd-register-version" }, true)).toMatchObject({ title: "/rdd-register-version", where: "Terminal 2" });
    // the terminal's own name is the part that can be renamed, wherever the heading says it
    expect(headingOf(command, true).name).toEqual({ text: "Terminal 2", in: "where", lead: "Story 003 · " });
    expect(headingOf({ ...shell, started: "rdd-register-version" }, true).name).toEqual({ text: "Terminal 2", in: "where" });
    expect(headingOf({ ...shell, label: "Release notes" }, true).name).toEqual({ text: "Release notes", in: "title" });
    expect(headingOf(shell, false)).toMatchObject({ word: "Reconnecting…" });
    expect(headingOf({ ...shell, state: "ending" }, true)).toMatchObject({ word: "Ending…" });
    expect(headingOf({ ...shell, state: "ended", exit: { code: 0 } }, true)).toMatchObject({ word: "Exited · 0" });
    expect(headingOf({ ...shell, state: "ended", exit: { signal: "SIGHUP" } }, false)).toMatchObject({ word: "Exited · SIGHUP" });
  });

  // Story v3.1.1/003 (FR-001, FR-016, FR-020)
  it("say the activity of a running terminal in words, and color it only while Studio can tell", () => {
    const shell = { id, label: "Terminal 2", state: "running" as const };
    const working = { state: "working" as const, pulse: true };
    const done = { state: "finished" as const, failed: false, id: 3 };
    expect(headingOf(shell, true, working).word).toBe("Working");
    expect(headingOf(shell, true, done).word).toBe("Done");
    expect(headingOf(shell, true, { ...done, failed: true }).word).toBe("Done, with error");
    expect(headingOf(shell, true, { state: "waiting" }).word).toBe("Your turn");
    expect(headingOf(shell, true, working).dot).toBeUndefined();
    expect(activityOf(shell, true, working)).toEqual({ state: "working", pulse: true });
    expect(activityOf(shell, true, done)).toEqual({ state: "finished" });
    expect(activityOf(shell, true, undefined)).toBeUndefined();
    expect(headingOf(shell, false, working).word).toBe("Reconnecting…");
    expect(activityOf(shell, false, working)).toBeUndefined();
    expect(headingOf({ ...shell, state: "ending" }, true, working).word).toBe("Ending…");
    expect(activityOf({ ...shell, state: "ending" }, true, working)).toBeUndefined();
  });
});

describe("the letter's earlier chats", () => {
  const chat = (name: string, state: Conversation["state"]): Conversation => ({ id: name, agent: "claude-code", label: name, started: "rdd-plan", state });

  it("lists the newest chat that ended by itself first, as suggested, then the others newest first", () => {
    const { listed, suggested } = listedConversations([chat("1", "ended-normally"), chat("2", "ended-normally"), chat("3", "ended-forcibly"), chat("4", "running")]);
    expect(listed.map((item) => item.id)).toEqual(["2", "4", "3", "1"]);
    expect(suggested).toBe("2");
  });

  it("suggests none where none ended by itself", () => {
    expect(listedConversations([chat("1", "ended-forcibly"), chat("2", "running")])).toMatchObject({ suggested: undefined, listed: [{ id: "2" }, { id: "1" }] });
  });
});

describe("how a running session's effort is changed reaches the page only as a plain command name", () => {
  const message = (effortChange: unknown): unknown => ({
    type: "commands", status: "available", agents: [{ id: "claude-code", displayName: "Claude Code", commands: [], choices: { models: [], efforts: [] }, effortChange }], lastAgent: null, conversations: [],
  });

  it("takes the adapter's command and hint, and drops anything that could send itself or say more than a name", () => {
    expect(parseServerMessage(message({ prompt: "/effort", hint: "Press Enter" }))).toMatchObject({ agents: [{ effortChange: { prompt: "/effort", hint: "Press Enter" } }] });
    for (const prompt of ["/effort\r", "/effort high", "effort", "/effort\n", "/", 7]) {
      const parsed = parseServerMessage(message({ prompt, hint: "h" }));
      expect(parsed, String(prompt)).toBeDefined();
      expect(parsed, String(prompt)).not.toHaveProperty(["agents", "0", "effortChange"]);
    }
  });
});
