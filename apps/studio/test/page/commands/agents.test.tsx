import { createRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PaperComposer } from "../../../src/page/commands/PaperComposer.js";
import { blocker, chooseAgent, destinationOf, draftUnavailableWords, effortChangeFor, openDraft, preselectedAgent, refusalWords, startedSentence, unavailableWords } from "../../../src/page/commands/composer.js";
import type { Draft } from "../../../src/page/commands/composer.js";
import { parseServerMessage } from "../../../src/page/commands/protocol.js";
import type { Agent, Commands, Conversation } from "../../../src/page/commands/protocol.js";
import { COMMANDS, STORY, bench } from "./support.js";
import type { Bench } from "./support.js";

// Story v3/002, task 4.4 and the agent-neutral parts of 4.5, 5.2, 5.3, 5.4 and 5.5: the letter in a project that offers two agents.

type Available = Extract<Commands, { status: "available" }>;
const claude = { ...(COMMANDS.agents[0] as Agent), effortChange: { prompt: "/effort", hint: "Press Enter" } };
const other: Agent = { id: "second-agent", displayName: "Second Agent", commands: claude.commands, choices: { models: [], efforts: [] }, modelInput: true, continuationHint: "Carry it on in Second Agent itself." };
const bare: Agent = { id: "bare-agent", displayName: "Bare Agent", commands: claude.commands, choices: { models: [], efforts: [] } };
const unsendable: Agent = { ...bare, id: "unsendable", displayName: "Unsendable", commands: claude.commands.map((item) => ({ id: item.id, available: false, reason: "not-supported" })) };

const offering = (agents: readonly Agent[], lastAgent: string | null = null, conversations: readonly Conversation[] = []): Available => ({ type: "commands", status: "available", agents, lastAgent, conversations });
const TWO = offering([claude, other]);
const plan = { command: "rdd-plan", target: { kind: "story", path: STORY } } as const;
const why = (b: Bench): string | undefined => blocker(b.controller.model.draft as Draft, b.controller.model.commands, true);
const previews = (b: Bench) => b.sent.filter((message) => message["type"] === "preview");
const dispatches = (b: Bench) => b.sent.filter((message) => message["type"] === "dispatch");

function markup(draft: Draft, commands: Commands): string {
  return renderToStaticMarkup(
    <PaperComposer draft={draft} commands={commands} connected doc={{} as never} stage={{ flight: { phase: "rest" } as never, origin: { x: 0, y: 0 }, theme: "light", view: { width: 1200, height: 800 }, cx: 600 } as never} field={createRef<HTMLTextAreaElement>()}
      onEdit={() => undefined} onAgent={() => undefined} onModel={() => undefined} onModelId={() => undefined} onEffort={() => undefined} onDestination={() => undefined} onCancel={() => undefined} onSend={() => undefined} />,
  );
}

describe("which agent a letter is for (FR-014, AC-014)", () => {
  it("is the only agent when there is one", () => {
    expect(preselectedAgent(offering([other]))).toBe("second-agent");
  });

  it("is nobody before the first send when there are two", () => {
    expect(preselectedAgent(TWO)).toBeNull();
    expect(openDraft(plan, TWO).agent).toBeNull();
  });

  it("is the agent last sent to, when it is still offered", () => {
    expect(preselectedAgent(offering([claude, other], "second-agent"))).toBe("second-agent");
    expect(preselectedAgent(offering([claude, other], "gone"))).toBeNull();
  });

  it("is nobody while nothing is known", () => {
    expect(preselectedAgent(undefined)).toBeNull();
    expect(preselectedAgent({ type: "commands", status: "unavailable", reason: "no-integration" })).toBeNull();
  });
});

describe("choosing the agent", () => {
  it("holds Send and asks for no preview until the choice is made", () => {
    const b = bench({ commands: TWO });
    b.controller.open(plan);
    b.tick();
    expect(previews(b)).toEqual([]);
    expect(why(b)).toBe("Choose an agent");
    b.controller.dispatch();
    expect(dispatches(b)).toEqual([]);
  });

  it("asks that agent for the preview at once, and sends to it", () => {
    const b = bench({ commands: TWO });
    b.controller.open(plan);
    b.controller.chooseAgent("second-agent");
    expect(previews(b)).toMatchObject([{ agent: "second-agent", command: "rdd-plan", text: STORY }]);
    b.compose();
    expect(why(b)).toBeUndefined();
    b.controller.dispatch();
    expect(dispatches(b)).toMatchObject([{ agent: "second-agent", destination: { kind: "new", model: null, effort: null } }]);
  });

  it("asks again under a new revision on a change, so that a late answer for the other agent is not taken", () => {
    const b = bench({ commands: TWO });
    b.controller.open(plan);
    b.controller.chooseAgent("claude-code");
    const stale = previews(b)[0] as { request: string; revision: number };
    b.controller.chooseAgent("second-agent");
    const fresh = previews(b)[1] as { request: string; revision: number };
    expect(fresh.revision).toBeGreaterThan(stale.revision);
    b.controller.receive({ type: "preview-result", request: stale.request, revision: stale.revision, outcome: "composed", prompt: "/rdd-plan for the other agent" });
    expect(why(b)).toBe("Waiting for the preview of the current text");
  });

  it("keeps the text and drops what was chosen for the agent before", () => {
    const before: Draft = { ...openDraft(plan, TWO), agent: "claude-code", text: "typed", model: "opus", effort: "high", modelId: "x", destination: { conversation: "c" } };
    expect(chooseAgent(before, "second-agent")).toMatchObject({ agent: "second-agent", text: "typed", model: null, effort: null, modelId: "", destination: "new" });
    expect(chooseAgent(before, "claude-code")).toBe(before);
  });

  it("keeps a letter's agent when its integration goes away, and says so instead of taking the other", () => {
    const b = bench({ commands: TWO });
    b.controller.open(plan);
    b.controller.chooseAgent("second-agent");
    b.compose();
    b.controller.receive(offering([claude]));
    expect(b.controller.model.draft?.agent).toBe("second-agent");
    expect(why(b)).toBe("the agent this letter is for is no longer offered in this project");
    b.controller.dispatch();
    expect(dispatches(b)).toEqual([]);
  });

  it("gives a letter opened before the first reading the only agent, once that reading arrives", () => {
    const b = bench({ commands: null });
    b.controller.open(plan);
    expect(b.controller.model.draft?.agent).toBeNull();
    b.controller.receive(COMMANDS);
    expect(b.controller.model.draft?.agent).toBe("claude-code");
    expect(previews(b)).toMatchObject([{ agent: "claude-code" }]);
  });
});

describe("availability in words (FR-013)", () => {
  it("a command can be run when any offered agent can be asked to run it", () => {
    expect(unavailableWords("rdd-plan", offering([unsendable, claude]))).toBeUndefined();
  });

  it("says that Studio cannot send to the agent yet, when that is the reason", () => {
    expect(unavailableWords("rdd-plan", offering([unsendable]))).toBe("Studio cannot send a command to Unsendable yet");
    expect(draftUnavailableWords({ ...openDraft(plan, offering([claude, unsendable])), agent: "unsendable" }, offering([claude, unsendable]))).toBe("Studio cannot send a command to Unsendable yet");
  });

  it("names the agent a Skill is missing for, when there are several", () => {
    const missing = { ...other, commands: claude.commands.map((item) => ({ id: item.id, available: false, reason: "not-installed" })) };
    const commands = offering([claude, missing]);
    expect(draftUnavailableWords({ ...openDraft(plan, commands), agent: "second-agent" }, commands)).toBe("/rdd-plan is not installed for Second Agent");
    expect(draftUnavailableWords({ ...openDraft(plan, commands), agent: "claude-code" }, commands)).toBeUndefined();
  });

  it("keeps today's words in a project with one agent", () => {
    const missing = offering([{ ...claude, commands: claude.commands.map((item) => ({ id: item.id, available: false, reason: "not-installed" })) }]);
    expect(unavailableWords("rdd-plan", missing)).toBe("/rdd-plan is not installed in this project");
    expect(draftUnavailableWords(openDraft(plan, missing), missing)).toBe("/rdd-plan is not installed in this project");
  });
});

describe("a typed model id", () => {
  const draft = (modelId: string): Draft => ({ ...openDraft(plan, TWO), agent: "second-agent", modelId });

  it("is in the destination as typed, without the spaces around it", () => {
    expect(destinationOf(draft("  some-model-1.2 "))).toEqual({ kind: "new", model: null, effort: null, modelId: "some-model-1.2" });
  });

  it.each(["", "   "])("is not in the destination when the field holds %j: that is the agent's default", (modelId) => {
    expect(destinationOf(draft(modelId))).toEqual({ kind: "new", model: null, effort: null });
  });

  it("is named in the refusal and in the started sentence", () => {
    expect(refusalWords("choice", draft("--yolo"), TWO)).toBe("Nothing was started: that model id cannot be passed to Second Agent, or that effort is no longer offered.");
    expect(startedSentence({ type: "dispatch-result", request: "r", outcome: "started", session: "s", label: "Terminal 3", agent: "second-agent", command: "rdd-plan", modelId: "some-model-1.2", continued: false }, TWO, undefined)).toBe("Started Second Agent with /rdd-plan in Terminal 3 (model requested: some-model-1.2)");
  });
});

describe("the control for a running terminal (FR-018, AC-019)", () => {
  it("is looked up by the agent that terminal runs, and is absent for an agent that declares none or for no agent", () => {
    expect(effortChangeFor(TWO, "claude-code")).toEqual({ prompt: "/effort", hint: "Press Enter" });
    expect(effortChangeFor(TWO, "second-agent")).toBeUndefined();
    expect(effortChangeFor(TWO, undefined)).toBeUndefined();
    expect(effortChangeFor(undefined, "claude-code")).toBeUndefined();
  });
});

describe("what the letter shows", () => {
  const withAgent = (commands: Available, agent: string | null, extra: Partial<Draft> = {}): string => markup({ ...openDraft(plan, commands), agent, ...extra }, commands);

  it("no choice of agent when there is one", () => {
    const html = withAgent(COMMANDS, "claude-code");
    expect(html).not.toContain("Who runs it");
    expect(html).not.toContain('name="paper-agent"');
    expect(html).toContain("Start a new Claude Code session");
  });

  it("both agents when there are two, and nothing about a session until one is chosen", () => {
    const html = withAgent(TWO, null);
    expect(html).toContain("Who runs it");
    expect(html).toContain("Claude Code");
    expect(html).toContain("Second Agent");
    expect(html).not.toContain("Where it runs");
    expect(html).toContain("choose an agent to see the command");
  });

  it("the chosen agent's controls only: a model list for one, a model field for the other", () => {
    expect(withAgent(TWO, "claude-code")).toContain("<select");
    expect(withAgent(TWO, "claude-code")).not.toContain('type="text"');
    const html = withAgent(TWO, "second-agent");
    expect(html).toContain('placeholder="the agent&#x27;s default"');
    expect(html).not.toContain("<select");
  });

  it("the declared words in place of a continuation", () => {
    const html = withAgent(TWO, "second-agent");
    expect(html).toContain("Carry it on in Second Agent itself.");
    expect(html).not.toContain("Or carry on an earlier conversation");
    expect(html).not.toContain("Or type into a running session");
  });

  it("a running session of an agent that cannot be resumed is still offered to be typed into, beside the declared words", () => {
    const running: Conversation = { id: "d".repeat(32), agent: "second-agent", label: "Terminal 3", started: "rdd-plan", state: "running" };
    const html = withAgent(offering([claude, other], null, [running]), "second-agent");
    expect(html).toContain("Carry it on in Second Agent itself.");
    expect(html).toContain("Or type into a running session");
    expect(html).toContain("Send to ›");
    expect((html.match(/<input type="radio" name="paper-destination"[^>]*disabled/g) ?? []).length).toBe(0);
  });

  it("only the chosen agent's earlier conversations", () => {
    const item = (agent: string, label: string): Conversation => ({ id: label, agent, label, started: "rdd-plan", state: "ended-normally" });
    const html = withAgent(offering([claude, bare], null, [item("claude-code", "Terminal 2"), item("bare-agent", "Terminal 9")]), "claude-code");
    expect(html).toContain("Terminal 2");
    expect(html).not.toContain("Terminal 9");
  });

  it("no model field, no model list, no effort list and no hint for an agent that declares nothing (AC-021)", () => {
    const html = withAgent(offering([bare]), "bare-agent");
    expect(html).not.toContain("<select");
    expect(html).not.toContain('type="text"');
    expect(html).toContain("Bare Agent&#x27;s model selection is not supported by this integration");
    expect(html).toContain("Bare Agent&#x27;s effort selection is not supported by this integration");
  });

  it("a notice that came with the preview, with Send still offered", () => {
    const html = withAgent(TWO, "second-agent", { preview: { type: "preview-result", request: "r", revision: 0, outcome: "composed", prompt: "run it", notice: "Second Agent reads @@ specially." } });
    expect(html).toContain("Second Agent reads @@ specially.");
    expect(html).toMatch(/class="paper-send" aria-disabled="false"/);
  });
});

describe("an agent that cannot be sent commands where this project is, and an agent with a line for before a send (Story v3/002, D14, A9)", () => {
  const words = "Studio can't send commands to Limited Agent in this project. One possible workaround is to rename the folder.";
  const limited: Agent = { ...bare, id: "limited", displayName: "Limited Agent", notice: "Mind the folder.", commands: claude.commands.map((item) => ({ id: item.id, available: false, reason: "limited", explanation: words })) };
  const noticed: Agent = { ...bare, id: "noticed", displayName: "Noticed Agent", notice: "Mind the folder." };
  const BOTH = offering([claude, limited]);
  const letter = (commands: Available, agent: string, extra: Partial<Draft> = {}): string => markup({ ...openDraft(plan, commands), agent, ...extra }, commands);

  it("the integration's own explanation is the reason, for the letter and, when nobody else can run it, for the command", () => {
    expect(draftUnavailableWords({ ...openDraft(plan, BOTH), agent: "limited" }, BOTH)).toBe(words);
    expect(unavailableWords("rdd-plan", offering([limited]))).toBe(words);
    expect(unavailableWords("rdd-plan", BOTH)).toBeUndefined();
  });

  it("the other agent in the same project is unaffected", () => {
    expect(draftUnavailableWords({ ...openDraft(plan, BOTH), agent: "claude-code" }, BOTH)).toBeUndefined();
  });

  it("Send is held with the explanation, and nothing goes over the channel", () => {
    const b = bench({ commands: BOTH });
    b.controller.open(plan);
    b.controller.chooseAgent("limited");
    expect(why(b)).toBe(words);
    b.controller.dispatch();
    expect(dispatches(b)).toEqual([]);
  });

  it("the letter says it once, and shows nothing in the place of a command", () => {
    const html = letter(BOTH, "limited", { preview: { type: "preview-result", request: "r", revision: 0, outcome: "refused", reason: words } });
    expect(html).toContain("no command can be sent");
    expect(html.split("One possible workaround").length - 1).toBe(1);
  });

  it("a refusal from the server is not given a second full stop", () => {
    expect(refusalWords("command-unavailable", { ...openDraft(plan, BOTH), agent: "limited" }, BOTH)).toBe(`Nothing was started: ${words}`);
  });

  it("the agent's line is shown when it is chosen and can be sent to, with Send still offered", () => {
    const html = letter(offering([claude, noticed]), "noticed", { preview: { type: "preview-result", request: "r", revision: 0, outcome: "composed", prompt: "run it" } });
    expect(html).toContain("Mind the folder.");
    expect(html).toMatch(/class="paper-send" aria-disabled="false"/);
  });

  it("the line is not shown for another agent, before a choice, or for an agent that cannot be sent to", () => {
    expect(letter(offering([claude, noticed]), "claude-code")).not.toContain("Mind the folder.");
    expect(markup(openDraft(plan, offering([claude, noticed])), offering([claude, noticed]))).not.toContain("Mind the folder.");
    expect(letter(BOTH, "limited")).not.toContain("Mind the folder.");
  });

  it("is shown together with a notice about this text", () => {
    const html = letter(offering([claude, noticed]), "noticed", { preview: { type: "preview-result", request: "r", revision: 0, outcome: "composed", prompt: "run it", notice: "Your text mentions something." } });
    expect(html).toContain("Your text mentions something.");
    expect(html).toContain("Mind the folder.");
  });

  it("both survive the page's reading of the server's message", () => {
    expect(parseServerMessage(BOTH)).toEqual(BOTH);
  });
});

describe("edges found in review", () => {
  it.each(["gpt 5", "two\twords", "x".repeat(257)])("a model id that could not be sent holds Send with words, and nothing goes over the channel: %j", (modelId) => {
    const b = bench({ commands: TWO });
    b.controller.open(plan);
    b.controller.chooseAgent("second-agent");
    b.controller.typeModel(modelId);
    b.compose();
    expect(why(b)).toBe("A model id has no spaces and at most 256 characters");
    b.controller.dispatch();
    expect(dispatches(b)).toEqual([]);
  });

  it("a letter whose agent went away offers the one agent that remains, and keeps its text when that one is chosen", () => {
    const b = bench({ commands: TWO });
    b.controller.open(plan);
    b.controller.chooseAgent("second-agent");
    b.controller.edit("typed by the user");
    b.controller.receive(offering([claude]));
    const html = markup(b.controller.model.draft as Draft, b.controller.model.commands as Commands);
    expect(html).toContain("Who runs it");
    expect(html).toContain('name="paper-agent"');
    b.controller.chooseAgent("claude-code");
    b.compose();
    expect(b.controller.model.draft).toMatchObject({ agent: "claude-code", text: "typed by the user" });
    expect(why(b)).toBeUndefined();
  });

  it("an answer for a letter that was given up is not taken as the preview of the next one, even at the same revision", () => {
    const b = bench({ commands: TWO });
    b.controller.open(plan);
    b.controller.chooseAgent("claude-code");
    const first = previews(b)[0] as { request: string; revision: number };
    b.controller.cancel();
    b.controller.open(plan);
    b.controller.chooseAgent("second-agent");
    const second = previews(b)[1] as { request: string; revision: number };
    expect(second.revision).toBe(first.revision);
    b.controller.receive({ type: "preview-result", request: first.request, revision: first.revision, outcome: "composed", prompt: "/rdd-plan for Claude Code" });
    expect(b.controller.model.draft?.preview).toBeUndefined();
    b.controller.receive({ type: "preview-result", request: second.request, revision: second.revision, outcome: "composed", prompt: "run it" });
    expect(b.controller.model.draft?.preview).toMatchObject({ prompt: "run it" });
  });
});

describe("what the page accepts", () => {
  it("a message with two agents, as it is", () => {
    expect(parseServerMessage(TWO)).toEqual(TWO);
  });

  it.each<[string, unknown]>([
    ["no agents at all", { ...TWO, agents: [] }],
    ["an agent without a name", { ...TWO, agents: [{ ...claude, displayName: 3 }] }],
    ["a last agent that is not an id or null", { ...TWO, lastAgent: 4 }],
    ["a conversation that names no agent", { ...TWO, conversations: [{ id: "a", label: "T", started: "rdd-plan", state: "running" }] }],
    ["a started result that names no agent", { type: "dispatch-result", request: "r", outcome: "started", session: "s", label: "T", command: "rdd-plan", continued: false }],
  ])("not %s", (_label, message) => {
    expect(parseServerMessage(message)).toBeUndefined();
  });
});
