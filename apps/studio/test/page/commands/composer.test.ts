import { describe, expect, it } from "vitest";
import { DISPATCH_MESSAGE_BYTES, TEXT_BYTES } from "@rdd-toolkit/presentation/commands";
import { NOT_CONNECTED, UNKNOWN_OUTCOME, blocker, conversationWords, currentPreview, messageBytes, openDraft, openingText, prefillOf, refusalWords, sentText, startedSentence, textWords, visibleText, edit } from "../../../src/page/commands/composer.js";
import { PREVIEW_DEBOUNCE_MS } from "../../../src/page/commands/controller.js";
import { parseServerMessage } from "../../../src/page/commands/protocol.js";
import { COMMANDS, STORY, V2, bench, dispatches, fix, newStory, planStory, registerVersion } from "./support.js";

// Story v2/010, slice 3 (VC-06; FR-010 to FR-012, FR-018, FR-020, FR-026): the composer's rules and the Send states, with no browser.

const draftOf = (b: ReturnType<typeof bench>) => {
  const draft = b.controller.model.draft;
  if (draft === undefined) throw new Error("no draft");
  return draft;
};
const why = (b: ReturnType<typeof bench>) => blocker(draftOf(b), b.controller.model.commands, b.controller.model.connected);

describe("the pre-fill (FR-010)", () => {
  it("offers a Story's commands its path, Specify in its registered-Story form, a defect report and a New Story their version's path, and New Version nothing", () => {
    expect(prefillOf(planStory)).toBe(STORY);
    expect(prefillOf({ command: "rdd-specify", target: planStory.target })).toBe(`--story ${STORY}`);
    for (const request of [fix, newStory, { ...newStory, command: "rdd-superstory" } as const]) expect(prefillOf(request), request.command).toBe(V2);
    expect(prefillOf(registerVersion)).toBe("");
  });
});

describe("the caret starts on a new line after a prefill, and the command sent is unchanged", () => {
  it("opens a prefilled Story path or version with one line break, and a blank or rename letter with none", () => {
    expect(openDraft(planStory).text).toBe(`${STORY}\n`);
    expect(openDraft({ command: "rdd-specify", target: planStory.target }).text).toBe(`--story ${STORY}\n`);
    expect(openDraft(fix).text).toBe(`${V2}\n`);
    expect(openDraft(newStory).text).toBe(`${V2}\n`);
    expect(openingText(registerVersion)).toBe("");
    expect(openingText({ command: "rdd-rename-version", target: { kind: "version", path: "knowledge/ongoing/v3" } })).toBe("v3 to ");
  });

  it("sends the prefill without its trailing line break, and drops only the line breaks at the end", () => {
    expect(sentText(openDraft(planStory))).toBe(STORY);
    expect(sentText(edit(openDraft(planStory), `${STORY}\n\nmore\n`))).toBe(`${STORY}\n\nmore`);
    expect(sentText(edit(openDraft(planStory), `${STORY}\n\n`))).toBe(STORY);
  });

  it("asks the server to preview and sends the bare command, so the message is the same as before", () => {
    const b = bench();
    expect(b.controller.open(planStory)).toBe("opened");
    expect(b.sent).toEqual([{ type: "preview", request: expect.any(String), revision: 0, agent: "claude-code", command: "rdd-plan", text: STORY }]);
    expect(messageBytes(openDraft(planStory, COMMANDS))).toBe(messageBytes({ ...openDraft(planStory, COMMANDS), text: STORY }));
  });
});

describe("the preview is the server's answer for the current text (PD-4, FR-010)", () => {
  it("asks when the composer opens and, debounced, after each change, tagged by the text's revision", () => {
    const b = bench();
    expect(b.controller.open(planStory)).toBe("opened");
    expect(b.sent).toEqual([{ type: "preview", request: expect.any(String), revision: 0, agent: "claude-code", command: "rdd-plan", text: STORY }]);
    b.controller.edit(`${STORY} a`);
    b.controller.edit(`${STORY} ab`);
    expect(b.sent).toHaveLength(1);
    expect(b.pending()).toBe(1);
    b.tick();
    expect(b.sent[1]).toMatchObject({ revision: 2, text: `${STORY} ab` });
    expect(PREVIEW_DEBOUNCE_MS).toBe(150);
  });

  it("shows no answer for an older revision, and keeps Send back until the current one has arrived", () => {
    const b = bench();
    b.controller.open(planStory);
    b.compose();
    expect(currentPreview(draftOf(b))).toMatchObject({ prompt: `/rdd-plan ${STORY}` });
    expect(why(b)).toBeUndefined();
    b.controller.edit("changed");
    expect(currentPreview(draftOf(b))).toBeUndefined();
    expect(why(b)).toBe("Waiting for the preview of the current text");
    b.controller.receive({ type: "preview-result", request: "0".repeat(32), revision: 0, outcome: "composed", prompt: "/rdd-plan old" });
    expect(currentPreview(draftOf(b))).toBeUndefined();
    b.controller.dispatch();
    expect(dispatches(b)).toEqual([]);
    b.tick();
    b.compose();
    expect(why(b)).toBeUndefined();
  });

  it("says the adapter's refusal in the preview's place", () => {
    const b = bench();
    b.controller.open(planStory);
    b.controller.receive({ type: "preview-result", request: b.sent.at(-1)?.["request"], revision: 0, outcome: "refused", reason: "refused by this adapter" });
    expect(why(b)).toBe("refused by this adapter");
  });
});

describe("the text rules (FR-012)", () => {
  const words = (text: string, request: Parameters<typeof openDraft>[0] = planStory) => textWords(edit(openDraft(request, COMMANDS), text));

  it("refuses, never alters, a text over the bound, with a control character or a lone surrogate, and a blank one where it opens a prompt", () => {
    expect(words("a".repeat(TEXT_BYTES))).toBeUndefined();
    expect(words("a".repeat(TEXT_BYTES + 1))).toContain("longer than 16,384 bytes");
    expect(words("é".repeat(TEXT_BYTES / 2 + 1))).toContain("longer than");
    for (const bad of ["a\u0007", "a\r\nb", "a\u007f", "a\u009b"]) expect(words(bad), JSON.stringify(bad)).toBe("The text holds a control character");
    expect(words("a\ud800")).toBe("The text is not valid text");
    expect(words("tab\tand\nline feed ‮ kept")).toBeUndefined();
    // the version's path alone describes nothing (Story v3.1.1/004, FR-007)
    for (const text of ["", " \n", V2, `${V2}\n`, ` ${V2} \n\n`]) {
      expect(words(text, fix), JSON.stringify(text)).toBe("Describe the defect first");
      expect(words(text, newStory), JSON.stringify(text)).toBe("Describe the Story first");
    }
    for (const text of [`${V2}\nThe title overlaps`, "The title overlaps", `${V2}.1`]) for (const request of [fix, newStory]) expect(words(text, request), text).toBeUndefined();
    expect(words("", registerVersion)).toBe("Describe the version to register first");
    expect(words("", planStory)).toBeUndefined();
    const draft = edit(openDraft(planStory, COMMANDS), "  kept  \n");
    expect(draft.text).toBe("  kept  \n");
  });

  it("refuses a text within its bound whose message would not be within the message's, and never sends it, not even to preview", () => {
    const b = bench();
    b.controller.open(planStory);
    // quotes are escaped once in the message, so a text within its bound fills the message past its bound
    const lines = "\"".repeat(TEXT_BYTES);
    b.controller.edit(lines);
    b.tick();
    expect(messageBytes(draftOf(b))).toBeGreaterThan(DISPATCH_MESSAGE_BYTES);
    expect(why(b)).toBe("The text is too long to send in one message");
    expect(b.sent.filter((m) => m["text"] === lines)).toEqual([]);
    b.controller.dispatch();
    expect(dispatches(b)).toEqual([]);
  });

  it("marks characters that reorder or hide text in the preview, and leaves the text as it is", () => {
    expect(visibleText("a‮b​c﻿")).toBe("a⟨U+202E⟩b⟨U+200B⟩c⟨U+FEFF⟩");
    expect(visibleText("plain é 漢\n")).toBe("plain é 漢\n");
  });
});

describe("only Send sends, once (FR-011)", () => {
  it("sends nothing on opening, typing, choosing, cancelling, reconnecting or any answer; one press sends one dispatch with the user's choices", () => {
    const b = bench();
    b.controller.open(planStory);
    b.controller.edit(`${STORY} focus on tests`);
    b.controller.chooseModel("opus");
    b.controller.chooseEffort("high");
    b.tick();
    b.controller.setConnected(false);
    b.controller.setConnected(true);
    b.controller.receive(COMMANDS);
    b.compose();
    expect(dispatches(b)).toEqual([]);
    b.controller.dispatch();
    b.controller.dispatch();
    b.controller.dispatch();
    expect(dispatches(b)).toEqual([
      { type: "dispatch", request: expect.any(String), agent: "claude-code", command: "rdd-plan", target: planStory.target, destination: { kind: "new", model: "opus", effort: "high" }, text: `${STORY} focus on tests`, cols: 100, rows: 30 },
    ]);
    expect(draftOf(b).phase).toBe("sending");
    expect(b.controller.cancel()).toBe(false);
  });

  it("keeps one composer at a time: the same entry keeps what was typed, another one opens nothing", () => {
    const b = bench();
    b.controller.open(planStory);
    b.controller.edit("typed");
    expect(b.controller.open(planStory)).toBe("same");
    expect(draftOf(b).text).toBe("typed");
    expect(b.controller.open(fix)).toBe("busy");
    expect(draftOf(b).command).toBe("rdd-plan");
    expect(b.controller.cancel()).toBe(true);
    expect(b.controller.model.draft).toBeUndefined();
    expect(b.controller.open(fix)).toBe("opened");
    expect(draftOf(b).text).toBe(`${V2}\n`);
    expect(dispatches(b)).toEqual([]);
  });

  it("says why a command cannot be run, and sends nothing", () => {
    const b = bench({ commands: { ...COMMANDS, agents: COMMANDS.agents.map((agent) => ({ ...agent, commands: agent.commands.map((item) => (item.id === "rdd-plan" ? { ...item, available: false } : item)) })) } });
    b.controller.open(planStory);
    b.compose();
    expect(why(b)).toBe("/rdd-plan is not installed in this project");
    const none = bench({ commands: { type: "commands", status: "unavailable", reason: "no-integration" } });
    none.controller.open(planStory);
    expect(why(none)).toBe("the project records no agent integration");
    none.controller.dispatch();
    expect(dispatches(none)).toEqual([]);
  });
});

describe("the Send states (FR-018; T-2)", () => {
  const readyToSend = () => {
    const b = bench();
    b.controller.open(planStory);
    b.controller.chooseModel("sonnet");
    b.compose();
    b.controller.dispatch();
    return { b, request: dispatches(b)[0]?.["request"] as string };
  };
  const started = (request: string) => ({ type: "dispatch-result", request, outcome: "started", session: "a".repeat(32), label: "Terminal 5", agent: "claude-code", command: "rdd-plan", model: "sonnet", continued: false });

  it("returns to the sheet with the reason, the text and the choices after a confirmed refusal", () => {
    const { b, request } = readyToSend();
    b.controller.receive({ type: "dispatch-result", request, outcome: "refused", reason: "limit" });
    expect(draftOf(b)).toMatchObject({ phase: "editing", text: `${STORY}\n`, model: "sonnet", words: "Nothing was started: no more terminals can be opened: the limit is reached. Close one first." });
    expect(b.controller.model.sentence).toBeUndefined();
    expect(b.controller.model.held).toBeUndefined();
  });

  it("says the outcome is not known, and nothing else, when the connection goes before the answer; it sends nothing again by itself", () => {
    const { b } = readyToSend();
    b.controller.setConnected(false);
    expect(draftOf(b)).toMatchObject({ phase: "editing", text: `${STORY}\n`, model: "sonnet", words: UNKNOWN_OUTCOME });
    expect(UNKNOWN_OUTCOME).not.toMatch(/refused|failed|nothing was started/i);
    expect(why(b)).toBe(NOT_CONNECTED);
    b.controller.setConnected(true);
    b.tick();
    expect(dispatches(b)).toHaveLength(1);
    // Send needs the preview of the current revision again, and then only the user's own press.
    expect(why(b)).toBe("Waiting for the preview of the current text");
    b.compose();
    expect(why(b)).toBeUndefined();
    expect(dispatches(b)).toHaveLength(1);
  });

  it("sends nothing while disconnected, and says nothing was sent", () => {
    const b = bench();
    b.controller.open(planStory);
    b.compose();
    b.controller.setConnected(false);
    b.controller.dispatch();
    expect(dispatches(b)).toEqual([]);
    expect(why(b)).toBe("Not connected: nothing was sent");
    expect(draftOf(b).words).toBeUndefined();
  });

  it("runs no timer of its own for an outcome: silence changes nothing", () => {
    const { b } = readyToSend();
    b.tick();
    expect(b.pending()).toBe(0);
    expect(draftOf(b).phase).toBe("sending");
  });

  it("on a confirmed start says only what Studio did, holds the terminal until the sheet has left, then shows and selects it", () => {
    const { b, request } = readyToSend();
    b.controller.receive(started("f".repeat(32)));
    expect(draftOf(b).phase).toBe("sending");
    b.controller.receive(started(request));
    expect(draftOf(b).phase).toBe("started");
    expect(b.controller.model.held).toBe("a".repeat(32));
    expect(b.controller.model.sentence).toBe("Started Claude Code with /rdd-plan in Terminal 5 (model requested: Sonnet)");
    expect(b.selected).toEqual([]);
    b.controller.sent();
    expect(b.controller.model.draft).toBeUndefined();
    expect(b.controller.model.held).toBeUndefined();
    expect([...b.controller.model.arrived]).toEqual(["a".repeat(32)]);
    expect(b.selected).toEqual(["a".repeat(32)]);
  });

  it("names both choices, or neither, and the continued conversation", () => {
    const base = { type: "dispatch-result", request: "r", outcome: "started", session: "s", label: "Terminal 6", agent: "claude-code", command: "rdd-tasks" } as const;
    expect(startedSentence({ ...base, model: "opus", effort: "high", continued: false }, COMMANDS, undefined)).toBe("Started Claude Code with /rdd-tasks in Terminal 6 (model requested: Opus, effort requested: high)");
    expect(startedSentence({ ...base, continued: false }, COMMANDS, undefined)).toBe("Started Claude Code with /rdd-tasks in Terminal 6");
    expect(startedSentence({ ...base, continued: true }, COMMANDS, "Terminal 3")).toBe("Continued Terminal 3's conversation in Terminal 6 with /rdd-tasks");
  });

  it("has words for every refusal class, none of which says a command failed or succeeded", () => {
    const draft = openDraft(planStory, COMMANDS);
    const classes = ["terminals-unavailable", "limit", "shutting-down", "command-unavailable", "target-gone", "version-not-in-development", "version-unreadable", "text", "blank", "choice", "prompt-refused", "conversation-unknown", "conversation-running", "conversation-reserved", "agent-not-found", "agent-not-usable", "start-failed"];
    for (const reason of classes) {
      const words = refusalWords(reason, draft, COMMANDS);
      expect(words, reason).toMatch(/^Nothing was started: (?!the reason is unknown).+\.$/);
      expect(words, reason).not.toMatch(/succe|finished|completed/i);
    }
    expect(refusalWords("agent-not-found", draft, COMMANDS)).toBe("Nothing was started: Claude Code is not available: not found on the search path.");
    expect(refusalWords("version-not-in-development", openDraft(newStory, COMMANDS), COMMANDS)).toBe("Nothing was started: v2 is not recorded In Development.");
  });

  it("words each state of a conversation (FR-013)", () => {
    const c = { id: "a", agent: "claude-code", label: "Terminal 5", started: "rdd-plan" } as const;
    expect(conversationWords({ ...c, state: "running" }, "Claude Code")).toBe("Terminal 5 is still running Claude Code: Send types the command into it");
    expect(conversationWords({ ...c, state: "reserved" }, "x")).toBe("Terminal 5 is already being continued");
    expect(conversationWords({ ...c, state: "ended-normally", exit: { code: 0 } }, "x")).toBe("ended by itself");
    expect(conversationWords({ ...c, state: "ended-normally", exit: { code: 1 } }, "x")).toBe("ended by itself (exit code 1)");
    expect(conversationWords({ ...c, state: "ended-forcibly" }, "x")).toBe("Terminal 5 was ended forcibly (closed while running): its last turn may be incomplete");
    expect(conversationWords({ ...c, state: "ended-forcibly", exit: { signal: "SIGKILL" } }, "x")).toContain("(SIGKILL)");
  });
});

describe("what the page accepts from the server", () => {
  it("accepts the three messages in their shapes and ignores anything else", () => {
    expect(parseServerMessage(COMMANDS)).toEqual(COMMANDS);
    for (const bad of [null, "x", {}, { type: "commands" }, { ...COMMANDS, agents: [{ ...COMMANDS.agents[0], commands: [{ id: "rm", available: true }] }] }, { ...COMMANDS, agents: [] }, { ...COMMANDS, conversations: [{ id: "a" }] }, { type: "dispatch-result", request: "r", outcome: "done" }, { type: "preview-result", request: "r", revision: "1", outcome: "composed", prompt: "p" }]) {
      expect(parseServerMessage(bad), JSON.stringify(bad)).toBeUndefined();
    }
  });
});

describe("continuing a conversation in the composer (FR-013, slice 4)", () => {
  const conversation = { id: "c".repeat(32), agent: "claude-code", label: "Terminal 5", started: "rdd-specify", state: "ended-normally" } as const;
  const listed = (state: "running" | "reserved" | "ended-normally" | "ended-forcibly") => ({ ...COMMANDS, conversations: [{ ...conversation, state }] });

  it("sends the chosen conversation with no model or effort, and names it in the sentence", () => {
    const b = bench({ commands: listed("ended-forcibly") });
    b.controller.open(planStory);
    b.controller.chooseModel("opus");
    b.controller.chooseDestination({ conversation: conversation.id });
    b.compose();
    expect(why(b)).toBeUndefined();
    b.controller.dispatch();
    expect(dispatches(b)[0]?.["destination"]).toEqual({ kind: "continue", conversation: conversation.id });
    const request = dispatches(b)[0]?.["request"] as string;
    b.controller.receive({ type: "dispatch-result", request, outcome: "started", session: "a".repeat(32), label: "Terminal 6", agent: "claude-code", command: "rdd-plan", continued: true });
    expect(b.controller.model.sentence).toBe("Continued Terminal 5's conversation in Terminal 6 with /rdd-plan");
  });

  it("never falls back: a chosen conversation that a dispatch is continuing, or that is gone, stays chosen and keeps Send back", () => {
    const b = bench({ commands: listed("ended-normally") });
    b.controller.open(planStory);
    b.controller.chooseDestination({ conversation: conversation.id });
    b.compose();
    b.controller.receive(listed("reserved"));
    expect(draftOf(b).destination).toEqual({ conversation: conversation.id });
    expect(why(b)).toBe("Choose a conversation that can be continued");
    b.controller.dispatch();
    b.controller.receive(COMMANDS);
    expect(why(b)).toBe("Choose a conversation that can be continued");
    expect(dispatches(b)).toEqual([]);
  });

  it("types into a conversation that runs: it is chosen like any other, and the message says so", () => {
    const b = bench({ commands: listed("running") });
    b.controller.open(planStory);
    b.controller.chooseDestination({ conversation: conversation.id });
    b.compose();
    expect(why(b)).toBeUndefined();
    b.controller.dispatch();
    expect(dispatches(b)[0]?.["destination"]).toEqual({ kind: "running", conversation: conversation.id });
  });

  it("brings the terminal it typed into forward once the sheet has left, and starts no terminal of its own", () => {
    const b = bench({ commands: listed("running") });
    b.controller.open(planStory);
    b.controller.chooseDestination({ conversation: conversation.id });
    b.compose();
    b.controller.dispatch();
    const request = dispatches(b)[0]?.["request"] as string;
    b.controller.receive({ type: "dispatch-result", request, outcome: "delivered", session: "b".repeat(32), label: "Terminal 5", agent: "claude-code", command: "rdd-plan" });
    expect(draftOf(b).phase).toBe("started");
    expect(b.controller.model.held).toBeUndefined();
    expect(b.controller.model.arrived.size).toBe(0);
    b.controller.sent();
    expect(b.controller.model.draft).toBeUndefined();
    expect(b.controller.model.raised).toEqual({ session: "b".repeat(32) });
    expect(b.controller.model.arrived.size).toBe(0);
  });

  it("keeps the letter, and says nothing was typed or started, when the terminal ended before the command reached it", () => {
    const b = bench({ commands: listed("running") });
    b.controller.open(planStory);
    b.controller.chooseDestination({ conversation: conversation.id });
    b.compose();
    b.controller.dispatch();
    const request = dispatches(b)[0]?.["request"] as string;
    b.controller.receive({ type: "dispatch-result", request, outcome: "refused", reason: "conversation-ended" });
    expect(draftOf(b).phase).toBe("editing");
    expect(draftOf(b).words).toBe("Nothing was started: Terminal 5 ended before the command reached it: nothing was typed, and no new session was started. Choose its conversation again to continue it.");
    expect(b.controller.model.raised).toBeUndefined();
  });
});

describe("the preview follows what composes it (PD-4)", () => {
  it("is asked again when the agent changes or the project can be read again, and the old answer is not shown", () => {
    const b = bench({ commands: { type: "commands", status: "unavailable", reason: "manifest-unreadable" } });
    b.controller.open(planStory);
    b.controller.receive({ type: "preview-result", request: "0".repeat(32), revision: 0, outcome: "refused", reason: "manifest-unreadable" });
    const asked = () => b.sent.filter((message) => message["type"] === "preview").length;
    const before = asked();
    b.controller.receive(COMMANDS);
    expect(asked()).toBe(before + 1);
    expect(currentPreview(draftOf(b))).toBeUndefined();
    b.compose();
    expect(why(b)).toBeUndefined();
    b.controller.receive({ ...COMMANDS, conversations: [] });
    expect(asked()).toBe(before + 1);
    expect(why(b)).toBeUndefined();
    b.controller.receive({ ...COMMANDS, agents: COMMANDS.agents.map((agent) => ({ ...agent, id: "another", displayName: "Another" })) });
    expect(asked()).toBe(before + 2);
    expect(currentPreview(draftOf(b))).toBeUndefined();
  });
});

describe("the two New Story letters through the controller (Story v3.1/005, FR-024 to FR-026)", () => {
  const GAME = "knowledge/ongoing/v2/stories/004-game";
  const newPart = { command: "rdd-specify", target: { kind: "superstory", path: GAME } } as const;
  const previews = (b: ReturnType<typeof bench>) => b.sent.filter((message) => message["type"] === "preview");

  it("asks for no preview and sends nothing before a part is chosen, then sends the composed beginning and the user's words, once", () => {
    const b = bench();
    b.controller.open(newPart, ["005-menu"]);
    b.controller.dispatch();
    expect([previews(b), dispatches(b)]).toEqual([[], []]);
    b.controller.choosePart("005-menu");
    expect(previews(b).at(-1)).toMatchObject({ command: "rdd-specify", text: `--superstory ${GAME} 005-menu` });
    b.controller.edit("small");
    b.tick();
    b.compose();
    b.controller.dispatch();
    b.controller.dispatch();
    expect(dispatches(b)).toEqual([expect.objectContaining({ command: "rdd-specify", target: newPart.target, text: `--superstory ${GAME} 005-menu small` })]);
  });

  it("gives up a chosen part that has gone, keeps the text, and refuses a second letter while one is out", () => {
    const b = bench();
    b.controller.open(newPart, ["005-menu"]);
    b.controller.choosePart("005-menu");
    b.compose();
    b.controller.offerParts([]);
    b.controller.dispatch();
    expect(dispatches(b)).toEqual([]);
    expect(b.controller.model.draft).toMatchObject({ words: "005-menu can no longer be started here." });
    expect(b.controller.open(newStory)).toBe("busy");
  });

  it("asks for the other command's preview when Superstory is chosen, keeps the text, and is still the same letter", () => {
    const b = bench();
    b.controller.open(newStory);
    b.controller.edit("A game");
    b.controller.chooseSuperstory(true);
    expect(previews(b).at(-1)).toMatchObject({ command: "rdd-superstory", text: "A game" });
    expect(b.controller.open(newStory)).toBe("same");
    b.compose();
    b.controller.dispatch();
    expect(dispatches(b)).toEqual([expect.objectContaining({ command: "rdd-superstory", target: newStory.target, text: "A game" })]);
  });
});
