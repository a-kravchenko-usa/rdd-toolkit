import { createRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { pastelIsometric } from "../../src/foundation/index.js";
import { COMMAND_IDS, blocker, destinationOf, edit, openDraft, previewed, refusalWords, textWords, type Commands, type Draft } from "../../src/commands/index.js";
import { RenameForm } from "../../src/commands/RenameForm.js";
import { RENAME, RENAME_BLANK, renameName, renamePrefix } from "../../src/commands/rename.js";

// Story v3/010, slice 3 (FR-022 to FR-025; AC-029 to AC-032; plan sections 1.9 and 6.1, SC-001, SC-004): the Rename Version draft and its compact form. The draft is the letter's own: its text is
// `<source> to <name>`, the page judges only that the name is not empty, the destination is a new session with the agent's defaults. The form is a static render of one sheet: its structure in both
// themes (one editable field, Rename and Cancel, the agent choice only when needed, nothing of the letter's other parts). The browser scenarios SC-001 to SC-005 do the flights and the focus.

const VERSION = "knowledge/ongoing/v3";
const request = { command: RENAME, target: { kind: "version" as const, path: VERSION } };
const agent = (id: string, name: string) => ({ id, displayName: name, commands: COMMAND_IDS.map((command) => ({ id: command, available: true })), choices: { models: [], efforts: [] } });
type Available = Extract<Commands, { status: "available" }>;
const one: Available = { type: "commands", status: "available", agents: [agent("demo", "Demo agent")], lastAgent: null, conversations: [] } as never;
const two: Available = { type: "commands", status: "available", agents: [agent("a", "Agent A"), agent("b", "Agent B")], lastAgent: null, conversations: [] } as never;
const view = { width: 1280, height: 800 };
const idle = (): void => undefined;
const composed = (draft: Draft, text = draft.text): Draft => previewed(draft, { type: "preview-result", request: "r", revision: draft.revision, outcome: "composed", prompt: `/rdd-rename-version ${text}` } as never);

const form = (draft: Draft, commands: Commands | undefined = one, theme: "light" | "dark" = "light", connected = true): string =>
  renderToStaticMarkup(
    <RenameForm draft={draft} commands={commands} connected={connected} doc={pastelIsometric.chrome[theme].document} stage={{ flight: { phase: "open", p: 1 }, origin: { x: 0, y: 0 }, theme, view, cx: 600 }}
      field={createRef<HTMLInputElement>()} onEditName={idle} onAgent={idle} onCancel={idle} onSend={idle} />,
  );

describe("the rename draft", () => {
  it("opens with the source and the joint written and nothing typed, to a new session with no model and no effort", () => {
    const draft = openDraft(request, one);
    expect(draft.text).toBe("v3 to ");
    expect(renameName(draft)).toBe("");
    expect(destinationOf(draft)).toEqual({ kind: "new", model: null, effort: null });
    expect(draft.agent).toBe("demo");
  });

  it("is the letter's own: its text is the source, the joint and the name, so the prompt names both explicitly", () => {
    const typed = edit(openDraft(request, one), `${renamePrefix("v3")}v2.1`);
    expect(typed.text).toBe("v3 to v2.1");
    expect(renameName(typed)).toBe("v2.1");
    expect(textWords(typed)).toBeUndefined();
  });

  it("judges only that the name is not empty: spaces only are empty, and any other name (even a refusable one) goes to the command", () => {
    for (const blank of ["", "   ", "\t"]) expect(textWords(edit(openDraft(request, one), `v3 to ${blank}`))).toBe(RENAME_BLANK);
    for (const name of ["v2.1", "v 2", "../x", "V3", ".hidden", "a(b)"]) expect(textWords(edit(openDraft(request, one), `v3 to ${name}`)), name).toBeUndefined();
    expect(RENAME_BLANK).toBe("Type the new version name first");
  });

  it("blocks sending an empty name with those words, and waits for the preview of a typed one", () => {
    const empty = composed(openDraft(request, one));
    expect(blocker(empty, one, true)).toBe(RENAME_BLANK);
    const typed = edit(openDraft(request, one), "v3 to v2.1");
    expect(blocker(typed, one, true)).toBe("Waiting for the preview of the current text");
    expect(blocker(composed(typed), one, true)).toBeUndefined();
  });

  it("asks for an agent when several are offered and none was used, and never when one is", () => {
    expect(openDraft(request, two).agent).toBeNull();
    expect(blocker(composed(edit(openDraft(request, two), "v3 to v2.1")), two, true)).toBe("Choose an agent");
    expect(openDraft(request, { ...two, lastAgent: "b" }).agent).toBe("b");
  });

  it("says in the letter's words that nothing was started when the version is no longer in development", () => {
    expect(refusalWords("version-not-in-development", openDraft(request, one), one)).toBe("Nothing was started: v3 is not recorded In Development.");
    expect(refusalWords("blank", openDraft(request, one), one)).toBe("Nothing was started: Type the new version name first.");
  });
});

describe("the compact form (FR-023)", () => {
  it.each(["light", "dark"] as const)("has one editable field, the source as context, Rename and Cancel, and no part of the letter (%s)", (theme) => {
    const markup = form(composed(openDraft(request, one)), one, theme);
    expect(markup).toContain('aria-label="Rename Version"');
    expect(markup).toContain("<h2>Rename Version</h2>");
    expect(markup).toMatch(/<span>Of<\/span> v3/);
    expect([...markup.matchAll(/<input /g)]).toHaveLength(1);
    expect(markup).not.toContain("<textarea");
    expect(markup).toMatch(/<input[^>]*type="text"[^>]*placeholder="v3"/);
    expect(markup).toMatch(/<label[^>]*for="paper-name"[^>]*>New version name<\/label>/);
    expect(markup).toContain("Renames the RDD version only. No product version changes.");
    expect(markup).toMatch(/<button[^>]*>Cancel<\/button>/);
    expect(markup).toMatch(/<button[^>]*class="paper-send"[^>]*>Rename<\/button>/);
    for (const absent of ["Your text", "Where it runs", "Exact command sent", "Reasoning effort", "Model", "Who runs it", "earlier conversation", "Enter adds a line"]) expect(markup, absent).not.toContain(absent);
  });

  it("shows only the name part in the field, never the source or the joint", () => {
    const markup = form(composed(edit(openDraft(request, one), "v3 to v2.1")));
    expect(markup).toMatch(/<input[^>]*value="v2\.1"/);
    expect(markup).not.toMatch(/value="v3 to/);
  });

  it("adds the agent choice, and only it, when two agents are offered and none was used; with none to choose it shows none", () => {
    const asking = form(openDraft(request, two), two);
    expect(asking).toContain("Who runs it");
    expect([...asking.matchAll(/type="radio"/g)]).toHaveLength(2);
    expect(form(openDraft(request, { ...two, lastAgent: "a" }), { ...two, lastAgent: "a" })).not.toContain("Who runs it");
    expect(form(openDraft(request, one), one)).not.toContain("Who runs it");
  });

  it("says why when it cannot send: not connected, and a command that is not installed for the chosen agent", () => {
    expect(form(composed(edit(openDraft(request, one), "v3 to v2.1")), one, "light", false)).toContain("Not connected: nothing was sent");
    const notInstalled: Commands = { ...one, agents: [{ ...agent("demo", "Demo agent"), commands: COMMAND_IDS.map((id) => ({ id, available: id !== RENAME })) }] } as never;
    expect(form(composed(openDraft(request, notInstalled)), notInstalled)).toContain("/rdd-rename-version is not installed in this project");
  });

  it("is read-only and says Renaming… while a send is in flight", () => {
    const sending = { ...composed(edit(openDraft(request, one), "v3 to v2.1")), phase: "sending" as const, request: "x" };
    const markup = form(sending);
    expect(markup).toContain("Renaming…");
    expect(markup).toMatch(/<input[^>]*readOnly=""/);
  });
});
