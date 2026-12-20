import { describe, expect, it } from "vitest";
import type { Commands, Conversation } from "../../../src/page/commands/protocol.js";
import { parseServerMessage } from "../../../src/page/commands/protocol.js";
import { COMMANDS, bench } from "./support.js";

// Story v3/007, Slice 2 (FR-006 to FR-008; AC-003, AC-005): the page's side of a rename: what it sends, when it sends nothing, and what each answer leaves.

const claude = { ...COMMANDS.agents[0]!, canRename: true as const };
const codex = { ...COMMANDS.agents[0]!, id: "codex", displayName: "OpenAI Codex", continuationHint: "resume it yourself" };
const convo = (id: string, state: Conversation["state"], agent = "claude-code"): Conversation => ({ id, agent, label: `Terminal ${id}`, started: "rdd-plan", state });
const available = (conversations: readonly Conversation[], agents = [claude, codex]): Commands => ({ ...COMMANDS, agents, conversations });
const ID = "a".repeat(32);
const sentRenames = (b: ReturnType<typeof bench>) => b.sent.filter((message) => message["type"] === "session-name");

describe("asking for a rename", () => {
  it("sends one rename for an ended conversation of an agent that declares it, with the name the terminal rule makes of the text", () => {
    const b = bench({ commands: available([convo("1", "ended-normally"), convo("2", "ended-forcibly")]) });
    expect(b.controller.rename("1", "  Spec: a name  ")).toBe(true);
    expect(sentRenames(b)).toEqual([{ type: "session-name", request: "00000000000000000000000000000001", agent: "claude-code", conversation: "1", name: "Spec: a name" }]);
    expect(b.controller.model.renaming).toEqual({ conversation: "1", request: "00000000000000000000000000000001" });
  });

  it("sends nothing for a running or reserved conversation, an unknown one, an agent without a rename, an invalid name, no channel, or a second rename in flight", () => {
    const b = bench({ commands: available([convo("1", "running"), convo("2", "reserved"), convo("3", "ended-normally", "codex"), convo("4", "ended-normally"), convo("5", "ended-normally")]) });
    for (const id of ["1", "2", "3", "missing"]) expect(b.controller.rename(id, "Name"), id).toBe(false);
    for (const text of ["", "   ", "x".repeat(61), "line\nbreak", "tab\there"]) expect(b.controller.rename("4", text), JSON.stringify(text)).toBe(false);
    expect(b.controller.rename("4", "x".repeat(60))).toBe(true);
    expect(b.controller.rename("5", "Second")).toBe(false);
    expect(sentRenames(b)).toHaveLength(1);
    const closed = bench({ commands: available([convo("1", "ended-normally")]) });
    closed.open(false);
    expect(closed.controller.rename("1", "Name")).toBe(false);
    expect(sentRenames(closed)).toEqual([]);
    const unconnected = bench({ commands: available([convo("1", "ended-normally")]) });
    unconnected.controller.setConnected(false);
    expect(unconnected.controller.rename("1", "Name")).toBe(false);
    expect(bench({ commands: { type: "commands", status: "unavailable", reason: "no-integration" } }).controller.rename("1", "Name")).toBe(false);
  });
});

describe("what an answer leaves", () => {
  const ask = () => {
    const b = bench({ commands: available([convo("1", "ended-normally"), convo("2", "ended-normally")]) });
    b.controller.rename("1", "A name");
    return { b, request: sentRenames(b)[0]?.["request"] as string };
  };

  it("clears the wait on a confirmed rename, and keeps no note; the name itself arrives with the conversations", () => {
    const { b, request } = ask();
    b.controller.receive({ type: "session-name-result", request, outcome: "renamed" });
    expect(b.controller.model.renaming).toBeUndefined();
    expect(b.controller.model.renameNote).toBeUndefined();
    b.controller.receive({ ...available([{ ...convo("1", "ended-normally"), name: "A name" }, convo("2", "ended-normally")]) });
    expect((b.controller.model.commands as Extract<Commands, { status: "available" }>).conversations[0]?.name).toBe("A name");
  });

  it("keeps the class of a refusal for its conversation, and clears it when the user goes on", () => {
    const { b, request } = ask();
    b.controller.receive({ type: "session-name-result", request, outcome: "refused", reason: "timeout" });
    expect(b.controller.model.renaming).toBeUndefined();
    expect(b.controller.model.renameNote).toEqual({ conversation: "1", reason: "timeout" });
    b.controller.clearRenameNote();
    expect(b.controller.model.renameNote).toBeUndefined();
    b.controller.receive({ type: "session-name-result", request, outcome: "refused", reason: "failed" });
    expect(b.controller.model.renameNote, "an answer to no rename in flight is not taken").toBeUndefined();
  });

  it("takes no answer to another request, and says 'not known' and never sends again when the channel is lost with no answer", () => {
    const { b, request } = ask();
    b.controller.receive({ type: "session-name-result", request: ID, outcome: "renamed" });
    expect(b.controller.model.renaming).toBeDefined();
    b.controller.setConnected(false);
    expect(b.controller.model.renaming).toBeUndefined();
    expect(b.controller.model.renameNote).toEqual({ conversation: "1", reason: "not-known" });
    b.controller.setConnected(true);
    b.controller.receive({ type: "session-name-result", request, outcome: "renamed" });
    expect(sentRenames(b)).toHaveLength(1);
  });

  it("validates what the server says: the name, the capability and the result", () => {
    expect(parseServerMessage({ ...available([{ ...convo("1", "ended-normally"), name: "N" }]) })).toMatchObject({ conversations: [{ name: "N" }], agents: [{ canRename: true }, {}] });
    expect(parseServerMessage({ type: "session-name-result", request: ID, outcome: "renamed" })).toEqual({ type: "session-name-result", request: ID, outcome: "renamed" });
    expect(parseServerMessage({ type: "session-name-result", request: ID, outcome: "refused", reason: "failed" })).toMatchObject({ reason: "failed" });
    for (const bad of [{ type: "session-name-result", request: ID, outcome: "refused" }, { type: "session-name-result", request: ID, outcome: "maybe" }, { type: "session-name-result", outcome: "renamed" }]) expect(parseServerMessage(bad)).toBeUndefined();
  });
});
