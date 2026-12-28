import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { pastelIsometric, skyAt, approved, planetOf } from "../../src/foundation/index.js";
import {
  AGENT_DESCRIPTORS, BoardPanel, COMMAND_IDS, MARKER, PaperComposer, STAGES, StoryBoard, blocker, boardLabel, composeCommand, edit, guide, guidanceFor, guidedInput, offeredAgent, openDraft, prefillOf, previewed, refusalWords, targetLine,
  textWords, type Commands, type Draft, type PaperComposerProps,
} from "../../src/commands/index.js";
import * as invocation from "@rdd-toolkit/agents/invocation";
import type { Facts, StageTerm } from "../../src/world/index.js";

// Story v3/005, Slice 13 (FR-037, FR-038, FR-039, FR-043, FR-056; AC-034, AC-035, AC-036's page part): the board and the letter as exported components, from synthetic fixtures, and the rules
// behind them. Focus and listener scoping need a browser and are checked in both engines by `tests/browser/test/commands-interface.test.ts`.

const STORY = "knowledge/ongoing/v1/stories/001-lantern";
type Term = StageTerm | { no: "invalid" | "missing" };
const factsWith = (stages: Term[]): Facts => ({ kind: "read", development: false, versions: {}, stories: { [STORY]: { stages, slices: { no: "missing" } } } });
/** The same, in a version that is recorded In Development: only there is anything suggested. */
const developing = (stages: Term[]): Facts => ({ kind: "read", development: false, versions: { "knowledge/ongoing/v1": { status: "In Development", released: null, issues: { open: 0 }, blockers: { open: 0 } } }, stories: { [STORY]: { stages, slices: { no: "missing" } } } });
const nowhere = (): undefined => undefined;
const idle = (): void => undefined;

describe("the suggestion rules decide what they decided in Studio's page (FR-039)", () => {
  it("gives the same rows, access and suggestion for every combination of recorded terms, and for records that say nothing", () => {
    // The digest was computed from `guided.ts` as it stood in Studio's page before it moved, over the same 117,652 inputs.
    const terms: Term[] = ["Not Started", "In Progress", "Awaiting Approval", "Completed", "Skipped", { no: "invalid" }, { no: "missing" }];
    const hash = createHash("sha256");
    const unavailable = (command: string): string | undefined => (command === "rdd-sandbox" ? "not installed here" : undefined);
    const stages: Term[] = Array<Term>(6);
    let inputs = 0;
    const walk = (i: number): void => {
      if (i === 6) {
        hash.update(JSON.stringify(guide(guidedInput(factsWith([...stages]), STORY, unavailable))));
        inputs += 1;
        return;
      }
      for (const term of terms) {
        stages[i] = term;
        walk(i + 1);
      }
    };
    walk(0);
    for (const facts of [{ kind: "pending" }, { kind: "failed" }, { kind: "unsupported" }] as const) {
      hash.update(JSON.stringify(guide(guidedInput(facts, STORY, unavailable))));
      inputs += 1;
    }
    expect(inputs).toBe(117_652);
    expect(hash.digest("hex")).toBe("da35b0a846d2e0914f944ebb813467578fa73eed9d7e75d96f0c857fb5272619");
  }, 120_000);
});

const view = { width: 1280, height: 800 };
const sky = skyAt(12, view, planetOf(approved.layout, view));

describe("the board from fixture data (FR-037, AC-034)", () => {
  const panel = (stages: Term[], unavailable: (command: string) => string | undefined = nowhere): string =>
    renderToStaticMarkup(<BoardPanel story={STORY} guidance={guidanceFor(developing(stages), STORY, unavailable)} theme="light" sky={sky} onRun={idle} />);

  it.each<[string, Term[]]>([
    ["nothing started", ["Not Started", "Not Started", "Not Started", "Not Started", "Not Started", "Not Started"]],
    ["specified", ["Completed", "Not Started", "Not Started", "Not Started", "Not Started", "Not Started"]],
    ["planned, sandbox skipped", ["Completed", "Completed", "Skipped", "Not Started", "Not Started", "Not Started"]],
    ["awaiting approval", ["Completed", "Awaiting Approval", "Not Started", "Not Started", "Not Started", "Not Started"]],
    ["implementing", ["Completed", "Completed", "Skipped", "Completed", "In Progress", "Not Started"]],
    ["closed", ["Completed", "Completed", "Skipped", "Completed", "Completed", "Completed"]],
    ["a row that cannot be read", ["Completed", { no: "invalid" }, "Not Started", "Not Started", "Not Started", "Not Started"]],
  ])("draws the six rows: %s", (_name, stages) => {
    const markup = panel(stages);
    for (const stage of STAGES) expect(markup, stage).toContain(stage);
    expect(markup.match(/<li/g)).toHaveLength(6);
  });

  it("marks one row as suggested and offers its Run", () => {
    const markup = panel(["Completed", "Not Started", "Not Started", "Not Started", "Not Started", "Not Started"]);
    expect(markup.match(/<li[^>]*data-suggested="true"/g)).toHaveLength(1);
    expect(markup).toMatch(/<button/);
  });

  it("says why a row is withheld when the consumer says its command cannot run", () => {
    expect(panel(["Completed", "Not Started", "Not Started", "Not Started", "Not Started", "Not Started"], (command) => (command === "rdd-plan" ? "this is a demonstration" : undefined))).toContain("this is a demonstration");
  });

  it("carries the marker on the board's root, and draws nothing of the board until it is asked for", () => {
    const markup = renderToStaticMarkup(<StoryBoard from={{ x: 10, y: 10, width: 60, height: 20, angle: 0 }} view={view} theme="light" sky={sky} doc={pastelIsometric.chrome.light.document} story={STORY} guidance={guidanceFor(factsWith([]), STORY, nowhere)} activation={0} composerOut={() => false} focusComposer={idle} returnFocus={idle} onRun={idle} />);
    expect(markup).toContain(`data-rdd-presentation="${MARKER}"`);
    expect(markup).not.toContain("sab-panel");
  });
});

const commands: Commands = {
  type: "commands",
  status: "available",
  agents: [{ id: "demo", displayName: "Demo agent", commands: COMMAND_IDS.map((id) => ({ id, available: true })), choices: { models: [], efforts: [] } }] as never,
  conversations: [],
} as never;
const request = { command: "rdd-plan" as const, target: { kind: "story" as const, path: STORY } };
const ready: Draft = previewed(openDraft(request, commands), { type: "preview-result", request: "r", revision: 0, outcome: "composed", prompt: `/rdd-plan ${STORY}` } as never);
const letter = (draft: Draft, over: Partial<PaperComposerProps> = {}): string =>
  renderToStaticMarkup(
    <PaperComposer draft={draft} commands={commands} connected={true} doc={pastelIsometric.chrome.light.document} stage={{ flight: { phase: "open", p: 1 }, origin: { x: 0, y: 0 }, theme: "light", view, cx: 600 }} field={createRef<HTMLTextAreaElement>()}
      onEdit={idle} onAgent={idle} onModelId={idle} onModel={idle} onEffort={idle} onDestination={idle} onCancel={idle} onSend={idle} {...over} />,
  );

describe("the letter from fixture data (FR-038, AC-035)", () => {
  it("shows the command, the pre-filled text and the exact command text", () => {
    const markup = letter(ready);
    expect(markup).toContain("/rdd-plan");
    expect(markup).toContain(STORY);
    expect(markup).toContain("Demo agent");
    expect(markup).toContain('role="dialog"');
    expect(markup).toContain(`data-rdd-presentation="${MARKER}"`);
  });

  it("holds a consumer's own message bound only when the consumer gives one", () => {
    const long = edit(ready, "x".repeat(2000));
    expect(textWords(long)).toBeUndefined();
    expect(textWords(long, { bytesOf: (draft) => draft.text.length, max: 1000 })).toBe("The text is too long to send in one message");
    expect(blocker(long, commands, true, { bytesOf: (draft) => draft.text.length, max: 1000 })).toBe("The text is too long to send in one message");
  });

  it("waits for a choice while no agent is chosen", () => {
    expect(blocker({ ...ready, agent: null }, commands, true)).toBe("Choose an agent");
  });
});

describe("the composition is the agents package's (FR-039, AC-036)", () => {
  it("re-exports the very functions of the browser-safe entry that Studio's server calls", () => {
    expect(composeCommand).toBe(invocation.composeCommand);
    expect(offeredAgent).toBe(invocation.offeredAgent);
    expect(AGENT_DESCRIPTORS).toBe(invocation.AGENT_DESCRIPTORS);
  });
});

describe("what the entry does not hold (AC-034, AC-035)", () => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "src", "commands");
  const sources = readdirSync(root).filter((name) => /\.tsx?$/.test(name));
  const code = (name: string): string => readFileSync(path.join(root, name), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  const forbidden = /encodeClient|parseServerMessage|type:\s*"dispatch"|type:\s*"preview"|\.send\s*\(|WebSocket|\bfetch\s*\(|node-pty|xterm|localStorage|sessionStorage|indexedDB|child_process|\bspawn\b/;

  it.each(sources)("%s names no dispatch, process or protocol identifier", (name) => {
    expect(code(name)).not.toMatch(forbidden);
  });

  it.each(['encodeClient(m)', 'JSON.stringify({ type: "dispatch" })', "socket.send(x)", "spawn(agent)"])("would report %s (planted sample)", (sample) => {
    expect(forbidden.test(sample)).toBe(true);
  });

  // Story v3.1/005 (assertion change): `world/superstory.ts`, the pure rules about a Superstory's facts, so that the counting rule and the pause have one implementation
  it("imports no Studio module: React, the foundation, the marker, type shapes and the agents' browser-safe entry only", () => {
    for (const name of sources) for (const match of code(name).matchAll(/from\s*["']([^"']+)["']/g)) expect(match[1], name).toMatch(/^(react|\.\/[A-Za-z-]+\.js|\.\.\/foundation\/index\.js|\.\.\/world\/(?:index|superstory)\.js|\.\.\/windows\/marker\.js|@rdd-toolkit\/agents\/invocation|\.\.\/\.\.\/\.\.\/core\/src\/shared\/targets\.js)$/);
  });

  it("holds the guidance in one module, read by the board alone", () => {
    const importers = sources.filter((name) => name !== "index.ts" && /from "\.\/guided\.js"/.test(code(name)));
    expect(importers).toEqual(["StoryBoard.tsx"]);
    expect(sources.filter((name) => /corrections go through Plan|needs an approved plan/.test(code(name)))).toEqual(["guided.ts"]);
  });
});

describe("the board and the letter of a nested Story (Story v3.1/005, FR-008, FR-027, FR-028, FR-033; AC-005, AC-012, AC-020)", () => {
  const GAME = "knowledge/ongoing/v1/stories/004-game";
  const PART = `${GAME}/001-moves`;
  const stages: Term[] = ["Completed", "Not Started", "Not Started", "Not Started", "Not Started", "Not Started"];
  const nested = (status: "Paused" | "In Progress"): Facts => {
    const facts = developing(stages);
    if (facts.kind !== "read") throw new Error("read facts");
    return { ...facts, stories: { ...facts.stories, [PART]: { stages, slices: { no: "missing" } } }, superstories: { [GAME]: { closed: null, parts: [{ part: { number: "001", name: "moves" }, status }] } } };
  };
  const guidance = (facts: Facts, story: string) => guidanceFor(facts, story, nowhere);
  const markup = (facts: Facts, story: string): string => renderToStaticMarkup(<BoardPanel story={story} guidance={guidance(facts, story)} theme="light" sky={sky} onRun={idle} />);

  it("has the rows, the suggestion and the note of an ordinary Story with the same records, and is told apart by its numbers", () => {
    const ordinary = guidance(nested("In Progress"), STORY);
    expect(guidance(nested("In Progress"), PART)).toEqual(ordinary);
    expect(markup(nested("In Progress"), PART)).toContain('<div class="sab-kicker">Story 004/001</div>');
    expect(markup(nested("In Progress"), STORY)).toContain('<div class="sab-kicker">Story</div>');
    expect(boardLabel(PART, ordinary)).toBe("Story actions for 001-moves (Story 004/001); Plan suggested");
    expect(boardLabel(STORY, ordinary)).toBe("Story actions for 001-lantern; Plan suggested");
  });

  it("says that a paused one is paused, and offers and suggests exactly what the other does", () => {
    const paused = guidance(nested("Paused"), PART);
    expect(paused).toEqual({ ...guidance(nested("In Progress"), PART), paused: true });
    expect(boardLabel(PART, paused)).toBe("Story actions for 001-moves (Story 004/001); paused; Plan suggested");
    expect(markup(nested("Paused"), PART)).toBe(markup(nested("In Progress"), PART).replace("Story 004/001", "Story 004/001 · paused"));
  });

  it("writes the letter with the full path, and names it in the head; an ordinary Story's letter is as it was", () => {
    expect(prefillOf({ command: "rdd-plan", target: { kind: "story", path: PART } })).toBe(PART);
    expect(prefillOf({ command: "rdd-specify", target: { kind: "story", path: PART } })).toBe(`--story ${PART}`);
    expect(targetLine("rdd-plan", { kind: "story", path: PART })).toBe(`Story 004/001 · ${PART}`);
    expect(targetLine("rdd-plan", { kind: "story", path: STORY })).toBe(STORY);
    expect(targetLine("rdd-register-version", { kind: "none", path: null })).toBeUndefined();
    expect(targetLine("rdd-fix", { kind: "version", path: "knowledge/ongoing/v2" })).toBe("knowledge/ongoing/v2");
  });

  it("says what the folder no longer is when a command is refused for it (FR-026)", () => {
    const words = (path: string) => refusalWords("target-changed", openDraft({ command: "rdd-plan", target: { kind: "story", path } }), undefined);
    expect(words(PART)).toBe("Nothing was started: 001-moves is no longer recorded as a Story of a Superstory.");
    expect(words(GAME)).toBe("Nothing was started: 004-game is a Superstory now, and no longer a Story.");
  });
});
