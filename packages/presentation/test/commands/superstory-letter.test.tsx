import { createRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  ANOTHER_STORY, AWAITING_PREVIEW, CHOOSE_PART, PaperComposer, blocker, choosePart, chooseSuperstory, edit, offerParts, openDraft, previewed, refusalWords, sameRequest, sentText, shownPreview, targetLine, textWords,
  type Commands, type Draft, type PaperComposerProps,
} from "../../src/commands/index.js";
import { pastelIsometric } from "../../src/foundation/index.js";

// Story v3.1/005 (Superstory in Studio), slice 4 (UT-9; FR-024, FR-025, FR-026, NFR-1; AC-010, AC-011): the two New Story letters.

const VERSION = "knowledge/ongoing/v1";
const STORIES = `${VERSION}/stories`;
const GAME = `${STORIES}/004-game`;
const agent = (id: string, missing: readonly string[] = []) => ({ id, displayName: id, commands: ["rdd-specify", "rdd-superstory"].map((command) => ({ id: command, available: !missing.includes(command), ...(missing.includes(command) ? { reason: "not-installed" } : {}) })), choices: { models: [], efforts: [] } });
const commandsOf = (...agents: ReturnType<typeof agent>[]): Commands => ({ type: "commands", status: "available", agents, lastAgent: agents[0]!.id, conversations: [] }) as unknown as Commands;
const COMMANDS = commandsOf(agent("demo"));
const WITHOUT = commandsOf(agent("demo", ["rdd-superstory"]));

const newPart = { command: "rdd-specify", target: { kind: "superstory", path: GAME } } as const;
const newStory = { command: "rdd-specify", target: { kind: "stories", path: STORIES } } as const;
const composed = (draft: Draft): Draft => previewed(draft, { type: "preview-result", request: "r", revision: draft.revision, outcome: "composed", prompt: `/${draft.command} ${sentText(draft)}` });
const why = (draft: Draft, commands = COMMANDS): string | undefined => blocker(composed(draft), commands, true);
const markup = (draft: Draft, commands: Commands = COMMANDS, over: Partial<PaperComposerProps> = {}): string => {
  const idle = (): void => undefined;
  return renderToStaticMarkup(<PaperComposer draft={draft} commands={commands} connected doc={pastelIsometric.chrome.light.document} stage={{ flight: { phase: "open", t: 1 } as never, origin: { x: 0, y: 0 }, theme: "light", view: { width: 1280, height: 800 }, cx: 640 }} field={createRef()} onEdit={idle} onAgent={idle} onModel={idle} onModelId={idle} onEffort={idle} onDestination={idle} onCancel={idle} onSend={idle} onSuperstory={idle} onPart={idle} {...over} />);
};
const options = (html: string): [text: string, checked: boolean][] => [...html.matchAll(/<label class="paper-option"><input type="radio" name="paper-start"([^>]*)\/> ?(?:<!-- -->)?([^<]*)<\/label>/g)].map((match) => [match[2]!.trim(), match[1]!.includes("checked")]);

describe("a New Story inside a Superstory (FR-024, AC-010)", () => {
  const open = (parts: readonly string[] | undefined = ["005-online-play", "006-help-page"]): Draft => openDraft(newPart, COMMANDS, parts);

  it("lists the approved parts and another Story, with nothing chosen, an empty text and Send waiting", () => {
    const draft = open();
    expect(draft).toMatchObject({ text: "", superstory: { parts: ["005-online-play", "006-help-page"], choice: undefined } });
    expect(options(markup(draft))).toEqual([["005 · online play", false], ["006 · help page", false], ["Another Story", false]]);
    expect(markup(draft)).toContain("Approved parts that have no folder yet, or another Story.");
    expect(markup(draft)).toContain("…choose what to start to see the command");
    expect(why(draft)).toBe(CHOOSE_PART);
    expect(targetLine("rdd-specify", newPart.target)).toBe(`New Story in Superstory 004 · ${GAME}`);
    // typing does not choose
    expect(why(edit(draft, "a menu"))).toBe(CHOOSE_PART);
  });

  it("sends the path, the chosen part's number and name, and then the user's own words, which are optional and never touched by another choice", () => {
    const chosen = choosePart(open(), "005-online-play");
    expect(why(chosen)).toBeUndefined();
    expect(sentText(chosen)).toBe(`--superstory ${GAME} 005-online-play`);
    const written = edit(chosen, "with friends\nand family\n");
    expect(sentText(written)).toBe(`--superstory ${GAME} 005-online-play with friends\nand family`);
    const other = choosePart(written, "006-help-page");
    expect(other.text).toBe("with friends\nand family\n");
    expect(sentText(other)).toBe(`--superstory ${GAME} 006-help-page with friends\nand family`);
    expect(blocker(other, COMMANDS, true)).toBe(AWAITING_PREVIEW);
    expect(options(markup(other)).map(([, checked]) => checked)).toEqual([false, true, false]);
  });

  it("asks for a description with Another Story, and sends the path and that text", () => {
    const another = choosePart(open(), ANOTHER_STORY);
    for (const text of ["", " \n\t"]) expect(why(edit(another, text))).toBe("Describe the Story.");
    expect(sentText(edit(another, "A page with the scores"))).toBe(`--superstory ${GAME} A page with the scores`);
    expect(markup(another)).toContain("Describe the Story</label>");
  });

  it("has no list where no approved part is without a folder, and says why where the table cannot be read; the user then describes a Story", () => {
    for (const parts of [[], undefined]) {
      const draft = open(parts as readonly string[]);
      const given = parts === undefined ? openDraft(newPart, COMMANDS, undefined) : draft;
      expect(options(markup(given))).toEqual([]);
      expect(markup(given).includes("The parts table cannot be read, so its approved parts are not listed here.")).toBe(parts === undefined);
      expect(why(given)).toBe("Describe the Story.");
      expect(why(edit(given, "x"))).toBeUndefined();
    }
  });

  it("chooses nothing that is not listed", () => {
    const draft = open();
    for (const bad of ["007-other", "", "005"]) expect(choosePart(draft, bad)).toBe(draft);
    const ordinary = openDraft(newStory, COMMANDS);
    expect(choosePart(ordinary, "005-online-play")).toBe(ordinary);
    expect(ordinary).not.toHaveProperty("superstory");
  });

  it("follows the parts while it is out: a chosen one that can no longer be started is given up with words, and Send waits (plan 4.5)", () => {
    const chosen = composed(edit(choosePart(open(), "005-online-play"), "mine"));
    const gone = offerParts(chosen, ["006-help-page"]);
    expect(gone).toMatchObject({ text: "mine", superstory: { parts: ["006-help-page"], choice: undefined }, words: "005-online-play can no longer be started here: choose again." });
    expect(why(gone)).toBe(CHOOSE_PART);
    expect(markup(gone)).toContain("005-online-play can no longer be started here: choose again.");
    expect(shownPreview(gone)).toBeUndefined();
    // the last one gone: the letter is for another Story, and says so
    expect(offerParts(chosen, [])).toMatchObject({ text: "mine", superstory: { choice: ANOTHER_STORY }, words: "005-online-play can no longer be started here." });
  });

  it("changes nothing when the parts are the same, when another part goes, or while it is being sent", () => {
    const chosen = composed(choosePart(open(), "005-online-play"));
    expect(offerParts(chosen, ["005-online-play", "006-help-page"])).toBe(chosen);
    expect(offerParts(chosen, ["005-online-play"])).toMatchObject({ superstory: { choice: "005-online-play" }, revision: chosen.revision, preview: chosen.preview });
    const sending = { ...chosen, phase: "sending" } as Draft;
    expect(offerParts(sending, [])).toBe(sending);
    // a list that comes asks, unless the user already describes a Story
    expect(offerParts(open([]), ["005-online-play"])).toMatchObject({ superstory: { choice: undefined } });
    expect(offerParts(edit(open([]), "mine"), ["005-online-play"])).toMatchObject({ superstory: { choice: ANOTHER_STORY } });
  });

  it("refuses a text that is too long with what it sends, and says what a refusal of the server means", () => {
    const chosen = choosePart(open(), "005-online-play");
    expect(textWords(edit(chosen, "a".repeat(16 * 1024 - 20)))).toContain("The text is longer than");
    expect(refusalWords("target-changed", chosen, COMMANDS)).toBe("Nothing was started: 004-game is no longer a Superstory.");
    expect(refusalWords("blank", chosen, COMMANDS)).toBe("Nothing was started: the Story is not described.");
  });
});

describe("a Story or a Superstory in a version's letter (FR-025, AC-011)", () => {
  it("opens with Story selected and works as before", () => {
    const draft = openDraft(newStory, COMMANDS);
    expect(options(markup(draft))).toEqual([["Story", true], ["Superstory", false]]);
    expect(markup(draft)).not.toContain("groups several Stories");
    expect(sentText(edit(draft, "Export"))).toBe("Export");
    expect(draft.command).toBe("rdd-specify");
  });

  it("sends /rdd-superstory with the same text once Superstory is chosen, explains it in one sentence, and refuses a blank text", () => {
    const draft = edit(openDraft(newStory, COMMANDS), "A snake game");
    const superstory = chooseSuperstory(draft, true);
    expect(superstory).toMatchObject({ command: "rdd-superstory", text: "A snake game", target: newStory.target, revision: draft.revision + 1 });
    expect(markup(superstory)).toContain("A Superstory groups several Stories under one goal.");
    expect(options(markup(superstory))).toEqual([["Story", false], ["Superstory", true]]);
    expect(why(superstory)).toBeUndefined();
    expect(why(edit(superstory, "  "))).toBe("Describe what the Superstory is for first");
    expect(chooseSuperstory(superstory, false)).toMatchObject({ command: "rdd-specify", text: "A snake game" });
    // Story v3.1.1/004 (FR-006, FR-007): the version's path the letter opened with stays through the choice, and alone describes nothing
    const opened = openDraft(newStory, COMMANDS);
    expect(opened.text).toBe(`${VERSION}\n`);
    expect(chooseSuperstory(opened, true).text).toBe(opened.text);
    expect(why(opened)).toBe("Describe the Story first");
    expect(why(chooseSuperstory(opened, true))).toBe("Describe what the Superstory is for first");
    expect(sentText(chooseSuperstory(edit(opened, `${opened.text}A snake game`), true))).toBe(`${VERSION}\nA snake game`);
    expect(sameRequest(superstory, newStory)).toBe(true);
    expect(sameRequest(superstory, newPart)).toBe(false);
  });

  it("is the letter it always was where no offered agent has the command, or the consumer does not offer the choice (NFR-1)", () => {
    const draft = openDraft(newStory, WITHOUT);
    const plain = markup(draft, WITHOUT, { onSuperstory: undefined, onPart: undefined });
    expect(markup(draft, WITHOUT)).toBe(plain);
    expect(plain).not.toContain("paper-start");
    expect(markup(openDraft(newStory, COMMANDS), COMMANDS, { onSuperstory: undefined })).toBe(markup(openDraft(newStory, COMMANDS), COMMANDS, { onSuperstory: undefined, onPart: undefined }));
    // no other letter has it
    for (const request of [{ command: "rdd-fix", target: { kind: "version", path: "knowledge/ongoing/v1" } }, { command: "rdd-specify", target: { kind: "story", path: `${STORIES}/001-a` } }] as const) expect(markup(openDraft(request, COMMANDS))).not.toContain("paper-start");
  });

  it("with several agents, stands while one of them has the command, and says for the other that it does not", () => {
    const both = commandsOf(agent("first", ["rdd-superstory"]), agent("second"));
    const draft = edit(chooseSuperstory(openDraft(newStory, both), true), "x");
    expect(options(markup(draft, both))).toHaveLength(2);
    expect(why(draft, both)).toBe("/rdd-superstory is not installed for first");
  });
});
