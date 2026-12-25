import { createElement, createRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it } from "vitest";
import { edit, openDraft, sending, sentText, type Draft } from "../../../src/page/commands/composer.js";
import { PaperComposer, startWriting } from "../../../src/page/commands/PaperComposer.js";
import { crumpleOf, dartOf, draw, heading, quartersOf } from "@rdd-toolkit/presentation/commands";
import type { Commands } from "../../../src/page/commands/protocol.js";
import { contrast } from "../../../src/page/terminal/palette.js";
import { defaultParams, pastelIsometric, planetOf, renderObject, type Placed, type SceneContext, type Season, type Theme } from "@rdd-toolkit/presentation/foundation";
import { COMMANDS, STORY, fix, newStory, planStory } from "./support.js";

// Story v2/010, slice 3 (VC-09, VC-12; FR-007, FR-010, FR-023, FR-024): the ghost shed, the paper's states and the composer's markup, rendered
// statically. This checks structure and words, not browser behavior; the look is the Product Owner's approval and the by-hand scenarios.

beforeAll(() => {
  (globalThis as { document?: unknown }).document ??= { createElement: () => ({ getContext: () => null }) };
});

const view = { width: 1440, height: 900 };
const ctx = (theme: Theme, season: Season, selectedId: string | null = null): SceneContext => ({
  theme, season, view, planet: planetOf(defaultParams, view), params: defaultParams, offset: 0, spin: 0, longitudeStep: 0, buildings: [], gaps: [], selectedId, openFileId: null,
});
const placed: Placed = { id: "@action/fix/v2", kind: "folder", index: 0, name: "Report a defect", docs: 0, empty: false, alpha: 0, behind: false, angle: -0.4, length: 60, thickness: 46, scale: 1, opacity: 1, base: { x: 320, y: 400 }, tip: { x: 375, y: 376 } };

describe("the unbuilt repair workshop (the ghost shed)", () => {
  const shed = (theme: Theme, season: Season, selected: string | null = null): string =>
    renderToStaticMarkup(createElement("svg", null, renderObject({ kind: "unbuilt-workshop" }, placed, ctx(theme, season, selected), pastelIsometric)));

  it("is drawn translucent and dashed, with its name, in both themes and every season, lit when selected, and with no forbidden object", () => {
    for (const theme of ["light", "dark"] as const) {
      for (const season of ["spring", "summer", "autumn", "winter"] as const) {
        const markup = shed(theme, season);
        expect(markup).toContain('data-unbuilt-workshop="ghost-shed"');
        expect(markup).toContain('stroke-dasharray="4 3.2"');
        expect(markup).toContain(">Report a defect<");
        expect(markup).not.toMatch(/\b(hose|gauge|pipe)s?\b|<animate/i);
        expect(markup).not.toMatch(/\bNaN\b|\bundefined\b/);
        expect(shed(theme, season, placed.id)).not.toBe(markup);
      }
    }
  });
});

describe("the sheet's states (the paper's geometry)", () => {
  const at = { x: 700, y: 400 };
  const finite = (faces: ReturnType<typeof draw>): boolean => faces.length > 0 && faces.every((face) => !/NaN|Infinity/.test(face.points) && face.edges.every((edge) => !/NaN/.test(edge.d)));

  it("unfolds from quarters, crumples to a ball and folds into an airplane through four folds, every moment with finite coordinates", () => {
    const quarters = quartersOf(520, 600);
    for (const [first, second] of [[Math.PI, Math.PI], [Math.PI / 2, 0], [0, 0]] as const) expect(finite(draw(quarters(first, second), { at, scale: 1 }))).toBe(true);
    const crumple = crumpleOf(520, 600, 56);
    for (const c of [0, 0.5, 1]) expect(finite(draw(crumple(c), { at, scale: 1 }))).toBe(true);
    const dart = dartOf(520, 600);
    for (const f of [[0, 0, 0, 0], [Math.PI, 0, 0, 0], [Math.PI, Math.PI, 0, 0], [Math.PI, Math.PI, 1.45, 0], [Math.PI, Math.PI, 1.45, 1.34]]) {
      expect(finite(draw(dart({ corners: f[0]!, edges: f[1]!, keel: f[2]!, wings: f[3]! }), { at, scale: 0.5, basis: heading(0.34, 1) }))).toBe(true);
    }
  });
});

function markup(draft: Draft, commands: Commands | undefined = COMMANDS, connected = true, theme: Theme = "light"): string {
  return renderToStaticMarkup(
    <PaperComposer
      draft={draft}
      commands={commands}
      connected={connected}
      doc={pastelIsometric.chrome[theme].document}
      stage={{ flight: { phase: "open", p: 1 }, origin: { x: 0, y: 0 }, theme, view, cx: 792 }}
      field={createRef<HTMLTextAreaElement>()}
      onEdit={() => undefined}
      onAgent={() => undefined}
      onModelId={() => undefined}
      onModel={() => undefined}
      onEffort={() => undefined}
      onDestination={() => undefined}
      onCancel={() => undefined}
      onSend={() => undefined}
    />,
  );
}

describe("the composer (FR-010, FR-023)", () => {
  const composed = (draft: Draft): Draft => ({ ...draft, preview: { type: "preview-result", request: "r", revision: draft.revision, outcome: "composed", prompt: `/${draft.command} ${sentText(draft)}` } });

  it("is a labelled dialog that names the command, the agent, the target, the text, where it runs and the exact command", () => {
    const html = markup(composed(openDraft(planStory, COMMANDS)));
    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-label="Send /rdd-plan"');
    expect(html).toContain("<span>To</span> Claude Code");
    expect(html).toContain("<h2>/rdd-plan</h2>");
    expect(html).toContain(`<span>At</span> ${STORY}`);
    expect(html).toContain('<label class="paper-label" for="paper-text">Your text</label>');
    expect(html).toContain(">Enter adds a line; only Send sends.<");
    expect(html).toContain("<legend>Where it runs</legend>");
    expect(html).toContain("Start a new Claude Code session");
    expect(html).toContain("<label>Model<select");
    expect(html).toContain("<label>Reasoning effort<select");
    expect(html.match(/the agent&#x27;s default/g)).toHaveLength(2);
    expect(html).toContain("Exact command sent");
    expect(html).toContain(`>/rdd-plan ${STORY}</pre>`);
    expect(html).toContain('role="alert"');
    expect(html).toContain(">Cancel</button>");
    expect(html).toContain('aria-disabled="false"');
    expect(html).toContain(">Send</button>");
    expect(html).not.toMatch(/type="submit"|<form/);
  });

  it("shows …composing until a first preview, and says why Send cannot send", () => {
    const html = markup(openDraft(planStory, COMMANDS));
    expect(html).toContain('data-current="false" data-empty="true">…composing</pre>');
    expect(html).toContain('aria-disabled="true" data-waiting="false"');
    expect(markup(composed(openDraft(planStory, COMMANDS)), COMMANDS, false)).toContain(">Not connected: nothing was sent<");
    expect(markup(openDraft(planStory, COMMANDS), { type: "commands", status: "unavailable", reason: "no-integration" })).toContain(">the project records no agent integration<");
    // a letter just opened does not begin with a complaint about its empty text, nor about one that holds only the version's path (Story v3.1.1/004)
    for (const request of [newStory, fix]) expect(markup(composed(openDraft(request, COMMANDS))), request.command).toContain('<div class="paper-reason" role="alert"></div>');
  });

  it("keeps the last command on screen while the next is composed, and Send waits without changing its look", () => {
    const before = composed(openDraft(planStory, COMMANDS));
    const html = markup(edit(before, "changed"));
    expect(html).toContain(`data-current="false" data-empty="false">/rdd-plan ${sentText(before)}</pre>`);
    expect(html).not.toContain("…composing");
    expect(html).toContain('aria-disabled="true" data-waiting="true"');
    // a text that cannot be previewed shows no earlier command as if it were its own
    expect(markup(edit(before, "bad\u0007"))).toContain('data-empty="true">…composing</pre>');
  });

  it("while sending, disables Send and Cancel and reads Sending…", () => {
    const html = markup(sending(composed(openDraft(planStory, COMMANDS)), "a".repeat(32)));
    expect(html).toContain('<button type="button" disabled="">Cancel</button>');
    expect(html).toMatch(/disabled="">Sending…<\/button>/);
    expect(html).toContain("<fieldset class=\"paper-where\" disabled=\"\">");
  });

  it("says an integration that declares no choice does not support it", () => {
    const html = markup(openDraft(planStory, COMMANDS), { ...COMMANDS, agents: COMMANDS.agents.map((agent) => ({ ...agent, choices: { models: [], efforts: [] } })) });
    expect(html).not.toContain("<select");
    expect(html).toContain("model selection is not supported by this integration");
    expect(html).toContain("effort selection is not supported by this integration");
  });
});

describe("the composer's words are readable on the paper (NFR-5)", () => {
  it("reaches 4.5 : 1 for the text, the muted words and the warning on the sheet, in both themes", () => {
    const paper = { light: "#fffdf8", dark: "#3a3752" } as const;
    for (const theme of ["light", "dark"] as const) {
      const doc = pastelIsometric.chrome[theme].document;
      const warning = theme === "light" ? "#9d4430" : "#ff9f85";
      for (const [name, colour] of [["text", doc.bodyText], ["muted", doc.muted], ["warning", warning]] as const) {
        expect(contrast(colour, paper[theme]), `${theme} ${name} ${colour}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});

describe("the list of conversations (FR-013, slice 4)", () => {
  const item = (id: string, label: string, state: "running" | "ended-normally" | "ended-forcibly") => ({ id: id.repeat(32), agent: "claude-code", label, started: "rdd-specify" as const, state });
  const commands: Commands = { ...COMMANDS, conversations: [item("1", "Terminal 2", "ended-normally"), item("2", "Terminal 3", "running"), item("3", "Terminal 4", "ended-forcibly")] };

  it("shows a name given through the rename (Story v3/007, FR-008) in place of the command and the terminal, which then stand small beside it", () => {
    const named: Commands = { ...COMMANDS, conversations: [{ ...item("1", "Terminal 2", "ended-normally"), name: "Spec: the plan" }, item("2", "Terminal 3", "ended-normally")] };
    const html = markup({ ...openDraft(planStory, COMMANDS), destination: "new" }, named);
    expect(html).toContain("<b>Spec: the plan</b> <small>/rdd-specify · Terminal 2</small>");
    expect(html).toContain("<b>/rdd-specify</b> <small>Terminal 3</small>");
  });

  it("names each with its command and state, offers a running one to be typed into, and offers no model or effort for one that is chosen", () => {
    const html = markup({ ...openDraft(planStory, COMMANDS), destination: { conversation: "1".repeat(32) } }, commands);
    expect(html).toContain("Or carry on an earlier conversation");
    expect(html).toContain("<b>/rdd-specify</b> <small>Terminal 2</small><em>Suggested</em>");
    expect(html).toContain(">ended by itself<");
    // the suggested one leads; the others follow, newest first
    expect([...html.matchAll(/<small>(Terminal \d)<\/small>/g)].map((m) => m[1])).toEqual(["Terminal 2", "Terminal 4", "Terminal 3"]);
    expect(html).toContain("Terminal 3 is still running Claude Code: Send types the command into it");
    expect(html).toContain("Terminal 4 was ended forcibly (closed while running): its last turn may be incomplete");
    const radios = html.match(/<input type="radio"[^>]*>/g) ?? [];
    expect(radios).toHaveLength(4);
    // a running one is chosen like any other: only one that a dispatch is already continuing cannot be
    expect(radios.filter((radio) => radio.includes('disabled=""'))).toHaveLength(0);
    expect(html).toContain("Send to ›");
    expect(html).not.toContain("<select");
    expect(html).toContain("A conversation carried on or typed into keeps the agent&#x27;s own model and effort; change them inside the agent.");
  });

  it("starts with a new session chosen, never with a conversation", () => {
    const html = markup(openDraft(planStory, COMMANDS), commands);
    const radios = html.match(/<input type="radio"[^>]*>/g) ?? [];
    expect(radios.filter((radio) => radio.includes('checked=""'))).toEqual([radios[0]]);
    expect(html).toContain("<select");
  });
});

describe("where the writing starts", () => {
  it("is after the text a letter is opened with, so a Story's path is carried on from", () => {
    const value = `--story ${STORY}`;
    const calls: unknown[] = [];
    startWriting({ value, focus: (options) => void calls.push(["focus", options]), setSelectionRange: (from, to) => void calls.push(["caret", from, to]) });
    expect(calls).toEqual([["focus", { preventScroll: true }], ["caret", value.length, value.length]]);
  });
});

