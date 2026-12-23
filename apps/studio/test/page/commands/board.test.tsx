import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it } from "vitest";
import { BoardController, FOLDED, FOLD_MS, UNFOLD_MS, type BoardState } from "@rdd-toolkit/presentation/commands";
import { BoardPanel, boardLabel, guidanceFor, runName } from "@rdd-toolkit/presentation/commands";
import type { Facts, StageTerm } from "@rdd-toolkit/presentation/world";
import { contrast } from "../../../src/page/terminal/palette.js";
import { createAnimator, pastelIsometric, storyActionsBoard, type Scheduler, type Theme } from "@rdd-toolkit/presentation/foundation";
import { STORY } from "./support.js";

// Story v2/010, slice 5 (VC-09, VC-12, VC-16; FR-006, FR-023, FR-029, FR-030): the board's sequencing on a fake clock, its drawing at the
// progress points, and its dialog's rows and names.

beforeAll(() => {
  (globalThis as { document?: unknown }).document ??= { createElement: () => ({ getContext: () => null }) };
});

function clock(reduced = false) {
  let now = 0;
  let next = 0;
  const frames = new Map<number, (time: number) => void>();
  const scheduler: Scheduler = {
    now: () => now,
    frame: (callback) => {
      frames.set(++next, callback);
      return next;
    },
    cancelFrame: (id) => void frames.delete(id),
    timeout: () => 0,
    clearTimeout: () => undefined,
    reducedMotion: () => reduced,
  };
  const seen: BoardState[] = [];
  const board = new BoardController(createAnimator(scheduler), (state) => seen.push(state));
  return {
    board,
    seen,
    pending: () => frames.size,
    advance(ms: number): void {
      now += ms;
      for (const [id, callback] of [...frames]) {
        frames.delete(id);
        callback(now);
      }
    },
  };
}

describe("the board's movement and sequencing (VC-16)", () => {
  it("unfolds in 620 ms and folds in 465, a movement reversed part way taking the same share of its length", () => {
    expect([UNFOLD_MS, FOLD_MS]).toEqual([620, 465]);
    const c = clock();
    expect(c.board.unfold(false)).toBe(true);
    c.advance(619);
    expect(c.board.state.p).toBeLessThan(1);
    c.advance(1);
    expect(c.board.state).toEqual({ open: true, p: 1 });
    c.board.fold();
    c.advance(464);
    expect(c.board.state.p).toBeGreaterThan(0);
    c.advance(1);
    expect(c.board.state).toEqual(FOLDED);

    c.board.unfold(false);
    c.advance(310);
    expect(c.board.state.p).toBe(0.5);
    c.board.fold();
    c.advance(232.5);
    expect(c.board.state).toEqual(FOLDED);
    expect(c.pending()).toBe(0);
  });

  it("folds first on Run and lets the command out only when folded, once", () => {
    const c = clock();
    const ran: string[] = [];
    c.board.unfold(false);
    c.advance(620);
    expect(c.board.choose(() => ran.push("plan"), false)).toBe(true);
    expect(c.board.choose(() => ran.push("tasks"), false)).toBe(false);
    expect(c.board.unfold(false)).toBe(false);
    c.advance(464);
    expect(ran).toEqual([]);
    c.board.fold();
    c.advance(1);
    expect(ran).toEqual(["plan"]);
    expect(c.board.state).toEqual(FOLDED);
  });

  it("does not unfold or run while a composer is out, and drops what was waiting when it is taken away", () => {
    const c = clock();
    const ran: string[] = [];
    expect(c.board.unfold(true)).toBe(false);
    expect(c.board.state).toEqual(FOLDED);
    expect(c.board.choose(() => ran.push("x"), false)).toBe(false);
    c.board.unfold(false);
    c.advance(620);
    expect(c.board.choose(() => ran.push("x"), true)).toBe(false);
    c.board.choose(() => ran.push("y"), false);
    c.board.drop();
    c.advance(5000);
    expect(ran).toEqual([]);
  });

  it("ends a movement at its end state when asked to, and each in one step under reduced motion", () => {
    const c = clock();
    const ran: string[] = [];
    c.board.unfold(false);
    c.advance(10);
    c.board.finish();
    expect(c.board.state).toEqual({ open: true, p: 1 });
    c.board.choose(() => ran.push("a"), false);
    c.board.finish();
    expect(ran).toEqual(["a"]);

    const calm = clock(true);
    calm.board.unfold(false);
    expect(calm.board.state).toEqual({ open: true, p: 1 });
    calm.board.choose(() => ran.push("b"), false);
    expect(ran).toEqual(["a", "b"]);
    expect(calm.pending()).toBe(0);
  });
});

const view = { width: 1440, height: 900 };
/** The button on a Story's hub that the board comes out of. */
const button = { x: 260, y: 240, width: 30, height: 82, angle: -0.6 };

describe("the board's drawing (VC-09, VC-28)", () => {
  const draw = (p: number, theme: Theme, at = view) => {
    const drawing = storyActionsBoard(button, { view: at, theme, p, id: "t" });
    return { ...drawing, markup: renderToStaticMarkup(createElement("svg", null, drawing.board)) };
  };

  it("is a pure function of its progress: nothing while folded, unfolding with creases out of its button, then a wide face for the rows, in both themes and a small window", () => {
    for (const theme of ["light", "dark"] as const) {
      for (const size of [view, { width: 1024, height: 700 }]) {
        for (const p of [0, 0.25, 0.5, 0.82, 1]) {
          const d = draw(p, theme, size);
          expect(d.markup).not.toMatch(/\bNaN\b|\bundefined\b/);
          expect(d.markup).not.toMatch(/\b(hose|gauge|pipe)s?\b/i);
          expect(draw(p, theme, size).markup).toBe(d.markup);
          expect(d.middle).toEqual({ x: button.x, y: button.y });
          if (p > 0) expect(d.markup).toContain('class="sab-light"');
        }
        expect(draw(0, theme, size).markup).toBe("<svg></svg>");
        expect(draw(0, theme, size).content).toBe(0);
        expect(draw(0.5, theme, size).markup).toContain("data-crease");
        // it stands on nothing: no footing, no posts and no words of its own
        expect(draw(1, theme, size).markup).not.toContain("<text");
        expect(draw(0.82, theme, size).content).toBeCloseTo(0, 5);
        expect(draw(1, theme, size).content).toBe(1);
        const face = draw(1, theme, size).face;
        expect(face.width).toBe(Math.min(520, size.width - 120) - 18);
        expect(face.height).toBe(Math.min(500, size.height - 110) - 18);
      }
    }
    expect(draw(1, "light").markup).not.toBe(draw(1, "dark").markup);
  });
});

const facts = (stages: StageTerm[]): Facts => ({ kind: "read", development: false, versions: { "knowledge/ongoing/v2": { status: "In Development", released: null, issues: { open: 0 }, blockers: { open: 0 } } }, stories: { [STORY]: { stages, slices: [] } } });
const installed = (): undefined => undefined;
const panel = (stages: StageTerm[]) => {
  const guidance = guidanceFor(facts(stages), STORY, installed);
  return { guidance, html: renderToStaticMarkup(<BoardPanel story={STORY} guidance={guidance} theme="light" onRun={() => undefined} />) };
};

describe("the expanded board (VC-12)", () => {
  it("lists the six stages in lifecycle order with their recorded states, each with a named native Run", () => {
    const { guidance, html } = panel(["Completed", "Not Started", "Not Started", "Not Started", "Not Started", "Not Started"]);
    expect(html.match(/<b>([A-Za-z]+)<\/b>/g)).toEqual(["Specify", "Plan", "Sandbox", "Tasks", "Implement", "Reconcile"].map((name) => `<b>${name}</b>`));
    expect(html.match(/<button type="button"/g)).toHaveLength(6);
    expect(html.match(/disabled=""/g)).toHaveLength(5);
    expect(html).toContain('aria-label="Run Plan: starts /rdd-plan; suggested: Specify is recorded Completed and Plan Not Started"');
    expect(html).toContain('aria-label="Run Specify: starts /rdd-specify; unavailable: approved: corrections go through Plan"');
    expect(html).toContain('<span class="sab-next">suggested</span>');
    expect(html).toContain(">done</span>");
    expect(html).toContain(">not started</span>");
    expect(html).toContain("Suggested: Plan");
    expect(boardLabel(STORY, guidance)).toBe("Story actions for 003-export-reports; Plan suggested");
  });

  it("names a shortcut that needs direction, keeps it enabled, and says what needs it", () => {
    const { guidance, html } = panel(["Completed", "Completed", "Completed", "Completed", "In Progress", "Not Started"]);
    expect(runName(guidance.rows[1]!)).toBe("Run Plan: starts /rdd-plan; needs your direction: implementation has begun");
    expect(html).toContain("Needs you: implementation has begun");
    expect(html).toContain('data-access="direction"');
    expect(boardLabel(STORY, guidance)).toBe("Story actions for 003-export-reports; Implement suggested");
  });

  it("is a nested Story's board too, told apart by its numbers, with a pause said and nothing withheld for it (Story v3.1/005, FR-008, FR-033)", () => {
    const GAME = "knowledge/ongoing/v2/stories/004-game";
    const PART = `${GAME}/003-export-reports`;
    const stages: StageTerm[] = ["Completed", "Not Started", "Not Started", "Not Started", "Not Started", "Not Started"];
    const base = facts(stages);
    if (base.kind !== "read") throw new Error("read facts");
    const nested: Facts = { ...base, stories: { ...base.stories, [PART]: { stages, slices: [] } }, superstories: { [GAME]: { closed: null, parts: [{ part: { number: "003", name: "export-reports" }, status: "Paused" }] } } };
    const guidance = guidanceFor(nested, PART, installed);
    expect(boardLabel(PART, guidance)).toBe("Story actions for 003-export-reports (Story 004/003); paused; Plan suggested");
    expect(guidance.rows).toEqual(guidanceFor(nested, STORY, installed).rows);
    expect(renderToStaticMarkup(<BoardPanel story={PART} guidance={guidance} theme="light" onRun={() => undefined} />)).toContain("Story 004/003 · paused");
  });

  it("says a state cannot be read, and suggests nothing", () => {
    const guidance = guidanceFor({ kind: "failed" }, STORY, installed);
    const html = renderToStaticMarkup(<BoardPanel story={STORY} guidance={guidance} theme="dark" onRun={() => undefined} />);
    expect(html.match(/>cannot be read<\/span>/g)).toHaveLength(6);
    expect(html).not.toContain("disabled");
    expect(boardLabel(STORY, guidance)).toBe("Story actions for 003-export-reports");
  });

  it("keeps the rows' words readable on their field, in both themes", () => {
    for (const theme of ["light", "dark"] as const) {
      const doc = pastelIsometric.chrome[theme].document;
      const warn = theme === "dark" ? "#ffcf6a" : "#8a5606";
      for (const [name, colour] of [["text", doc.bodyText], ["muted", doc.muted], ["warning", warn], ["suggested", doc.accent]] as const) {
        expect(contrast(colour, doc.bodyBackground), `${theme} ${name} ${colour}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});

describe("the layers", () => {
  it("keeps the veil, the board and the composer above every floating window, however many were opened", () => {
    const read = (name: string): string => readFileSync(new URL(`../../../../../packages/presentation/src/commands/${name}`, import.meta.url), "utf8");
    const layers = [...`${read("board.css")}${read("paper.css")}${read("PaperFrame.tsx")}`.matchAll(/(?:z-index: |zIndex: )(\d+)/g)].map((match) => Number(match[1]));
    // windows stack from 1060, two more for each one ever opened; the compact board (2) is scenery and stays under them
    expect(layers.filter((layer) => layer > 2).length).toBeGreaterThanOrEqual(6);
    for (const layer of layers) if (layer > 2) expect(layer).toBeGreaterThanOrEqual(1060 + 2 * 1500);
  });
});
