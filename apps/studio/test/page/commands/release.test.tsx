import { createElement, createRef, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it } from "vitest";
import { RELEASE_RECORDS_ONLY, blocker, edit, openDraft, previewed, refusalWords, releaseRecorded, sending, textWords } from "../../../src/page/commands/composer.js";
import { PaperComposer } from "../../../src/page/commands/PaperComposer.js";
import { appliesTo } from "../../../src/page/terminal/TerminalCloud.js";
import { contrast } from "../../../src/page/terminal/palette.js";
import { defaultParams, palettes, planetOf, releaseTab, releaseTabFrame, type Placed, type SceneContext, type Theme } from "@rdd-toolkit/presentation/foundation";
import { releaseFacts } from "@rdd-toolkit/presentation/world";
import { initialFacts } from "@rdd-toolkit/presentation/world";
import { COMMANDS } from "./support.js";

// Story v2/011, slice 3 (VC-07, VC-10; FR-004, FR-006, FR-007, AC-004, AC-006, AC-007, PD-1): the release pill, the release letter and its words. Static markup: the pill's button over it and
// its place in the world are the Product Owner's by-hand scenarios.

beforeAll(() => {
  (globalThis as { document?: unknown }).document ??= { createElement: () => ({ getContext: () => null }) };
});

const request = { command: "rdd-release-version", target: { kind: "version", path: "knowledge/ongoing/v2" } } as const;
const view = { width: 1440, height: 900 };
const ctx = (theme: Theme): SceneContext => ({ theme, season: "summer", view, planet: planetOf(defaultParams, view), params: defaultParams, offset: 0, spin: 0, longitudeStep: 0, buildings: [], gaps: [], selectedId: null, openFileId: null });
const hub: Placed = { id: "knowledge/ongoing/v2/v2.md", kind: "file", index: 0, name: "v2.md", docs: 0, empty: false, alpha: 0, behind: false, angle: -0.4, length: 232, thickness: 34, parts: { pole: 36, panel: 196 }, scale: 1, opacity: 1, base: { x: 320, y: 400 }, tip: { x: 460, y: 330 } };
const svg = (node: ReactNode): string => renderToStaticMarkup(createElement("svg", null, node));

describe("the release pill", () => {
  it("says release, is dashed until pointed at, and is a drawing only: no pointer and nothing for assistive technology", () => {
    for (const theme of ["light", "dark"] as const) {
      const quiet = svg(releaseTab(hub, ctx(theme), false));
      const lit = svg(releaseTab(hub, ctx(theme), true));
      expect(quiet).toContain(">release</text>");
      expect(quiet).toContain("stroke-dasharray");
      expect(lit).not.toContain("stroke-dasharray");
      expect(quiet).toContain('aria-hidden="true"');
      expect(quiet).toContain("pointer-events:none");
      expect(quiet).not.toContain('role="button"');
    }
  });

  it("stands beyond the permit's right edge, where its frame says the button goes", () => {
    const frame = releaseTabFrame(hub, ctx("light"));
    const out = Math.hypot(frame.x - hub.base.x, frame.y - hub.base.y);
    expect(out).toBeGreaterThan(0);
    expect(frame.angle).toBe(hub.angle);
    expect(frame.height).toBe(82);
    expect(frame.width).toBeGreaterThan(0);
    expect(frame.width).toBeLessThanOrEqual(30);
    // along the hub's own direction
    expect(frame.x - hub.base.x).toBeCloseTo(Math.cos(hub.angle) * out, 9);
  });

  it("letters its word at 4.5 to 1 or better on its lit face", () => {
    for (const theme of ["light", "dark"] as const) expect(contrast(palettes[theme].screen.textLit, palettes[theme].screen.lit)).toBeGreaterThanOrEqual(4.5);
  });
});

describe("the release letter", () => {
  const none = (): void => undefined;
  const letter = (notice: readonly string[], text?: string): string => {
    const draft = text === undefined ? openDraft(request, COMMANDS) : edit(openDraft(request, COMMANDS), text);
    return renderToStaticMarkup(
      <PaperComposer draft={draft} commands={COMMANDS} onAgent={() => undefined} onModelId={() => undefined} connected doc={{} as never} stage={{ flight: { phase: "rest" } as never, origin: { x: 0, y: 0 }, theme: "light", view, cx: 600 }} field={createRef<HTMLTextAreaElement>()} notice={notice} onEdit={none} onModel={none} onEffort={none} onDestination={none} onCancel={none} onSend={none} />,
    );
  };

  it("holds the version's name as its text, and a blank one is refused (PD-1)", () => {
    expect(openDraft(request, COMMANDS).text).toBe("v2\n");
    const blank = edit(openDraft(request, COMMANDS), "  ");
    expect(textWords(blank)).toBe("Name the version first");
    expect(blocker(blank, COMMANDS, true)).toBe("Name the version first");
    expect(textWords(openDraft(request, COMMANDS))).toBeUndefined();
  });

  it("says what the records hold about the version, unknown as unknown and never as zero", () => {
    expect(releaseRecorded("v2", { unclosed: { kind: "known", count: 2 }, blockers: { kind: "known", count: 1 }, issues: { kind: "known", count: 4 } }))
      .toBe("Recorded for v2: 2 Stories not completed; 1 Release Blocker open; 4 Issues open.");
    expect(releaseRecorded("v2", { unclosed: { kind: "known", count: 1 }, blockers: { kind: "known", count: 0 }, issues: { kind: "at-least", count: 2 } }))
      .toBe("Recorded for v2: 1 Story not completed; 0 Release Blockers open; at least 2 Issues open, some not readable.");
    const nothing = releaseRecorded("v2", releaseFacts(initialFacts(), request.target.path));
    expect(nothing).toBe("Recorded for v2: Stories not completed: unknown; open Release Blockers: unknown; open Issues: unknown.");
    expect(releaseRecorded("v2", { unclosed: { kind: "at-least", count: 0 }, blockers: { kind: "at-least", count: 0 }, issues: { kind: "at-least", count: 0 } })).not.toContain("0");
  });

  it("stands those lines at its head, above the text, and Send stays available whatever they say (OQ-1)", () => {
    const lines = [RELEASE_RECORDS_ONLY, releaseRecorded("v2", { unclosed: { kind: "known", count: 3 }, blockers: { kind: "known", count: 2 }, issues: { kind: "unknown" } })];
    const markup = letter(lines);
    expect(markup).toContain("Send /rdd-release-version");
    expect(markup).toContain("records a release your team has already performed. Studio releases, deploys and publishes nothing.");
    expect(markup).toContain("3 Stories not completed; 2 Release Blockers open; open Issues: unknown.");
    expect(markup.indexOf("paper-notice")).toBeLessThan(markup.indexOf("paper-text"));
    expect(blocker({ ...openDraft(request, COMMANDS), preview: { type: "preview-result", request: "0".repeat(32), revision: 0, outcome: "composed", prompt: "/rdd-release-version v2" } }, COMMANDS, true)).toBeUndefined();
  });

  it("says why nothing was started, and names the version's terminal by its version", () => {
    const sent = sending(openDraft(request, COMMANDS), "a".repeat(32));
    expect(refusalWords("target-gone", sent, COMMANDS)).toBe("Nothing was started: v2 is no longer there.");
    expect(refusalWords("version-not-in-development", sent, COMMANDS)).toBe("Nothing was started: v2 is not recorded In Development.");
    expect(appliesTo("rdd-release-version", "knowledge/ongoing/v2")).toBe("Version v2");
  });
});

describe("the release letter names an unclosed Superstory first (Story v3.1/005, FR-030, AC-014, UT-10)", () => {
  const known = (count: number) => ({ kind: "known" as const, count });
  const rest = { blockers: known(0), issues: known(2) };
  const REST = "0 Release Blockers open; 2 Issues open.";
  const one = { number: "004", parts: "2 of 4 parts finished", closure: "not-closed" } as const;

  it("says exactly the sentence of today without one", () => {
    expect(releaseRecorded("v2", { unclosed: known(3), ...rest })).toBe(`Recorded for v2: 3 Stories not completed; ${REST}`);
    expect(releaseRecorded("v2", { unclosed: known(1), ...rest })).toBe(`Recorded for v2: 1 Story not completed; ${REST}`);
  });

  it("names one with its count, several by their numbers, and an unreadable closure as unknown, and then the other Stories", () => {
    expect(releaseRecorded("v2", { unclosed: known(0), superstories: [one], ...rest })).toBe(`Recorded for v2: 1 Superstory not closed (2 of 4 parts finished); 0 other Stories not completed; ${REST}`);
    expect(releaseRecorded("v2", { unclosed: known(1), superstories: [one, { number: "006", parts: "0 of 3 parts finished", closure: "not-closed" }], ...rest })).toBe(`Recorded for v2: 2 Superstories not closed (004: 2 of 4 parts finished, 006: 0 of 3 parts finished); 1 other Story not completed; ${REST}`);
    expect(releaseRecorded("v2", { unclosed: known(0), superstories: [{ ...one, closure: "unknown" }], ...rest })).toBe(`Recorded for v2: 1 Superstory whose closure is unknown; 0 other Stories not completed; ${REST}`);
    expect(releaseRecorded("v2", { unclosed: { kind: "at-least", count: 1 }, superstories: [one, { ...one, number: "006", closure: "unknown" }], ...rest })).toBe(`Recorded for v2: 1 Superstory not closed (2 of 4 parts finished); 1 Superstory whose closure is unknown; at least 1 other Story not completed, some not readable; ${REST}`);
  });

  it("only informs: nothing about a Superstory blocks Send", () => {
    const draft = previewed({ ...openDraft({ command: "rdd-release-version", target: { kind: "version", path: "knowledge/ongoing/v2" } }, COMMANDS), revision: 0 }, { type: "preview-result", request: "r", revision: 0, outcome: "composed", prompt: "/rdd-release-version v2" });
    expect(blocker(draft, COMMANDS, true)).toBeUndefined();
  });
});
