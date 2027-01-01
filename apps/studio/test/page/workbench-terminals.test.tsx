import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { STATUS_TEXT } from "../../src/page/components.js";
import { createKept } from "../../src/page/layout/kept.js";
import type { LayoutProps, TerminalPart } from "../../src/page/layout/props.js";
import { SeenTracker } from "../../src/page/terminal/seen.js";
import { RESTART_TEXT, initialTerminals, unavailableText, type TerminalsModel } from "../../src/page/terminal/terminals.js";
import type { Activity, SessionItem } from "../../src/page/terminal/protocol.js";
import { PlacementLedger } from "../../src/page/terminal/placement.js";
import { Terminals } from "../../src/page/workbench/Terminals.js";
import { WorkbenchLayout } from "../../src/page/workbench/WorkbenchLayout.js";
import { BORDERS, roomFor, tilesOf } from "../../src/page/workbench/arrangement.js";
import { NO_TERMINALS, exchanged, follow, inView, minimized, shown, type WholeTerminals } from "../../src/page/workbench/whole.js";

// Story v3.2/002, slice 3 (VC-04, VC-07 in part; FR-005, FR-006, FR-028 to FR-033; AC-026, AC-029): the Workbench's terminals in every state of their model, and which of them stand whole.

const nothing = (): void => undefined;
const view = { width: 1440, height: 900 };
const session = (id: string, over: Partial<SessionItem> = {}): SessionItem => ({ id, label: `Terminal ${id}`, state: "running", ...over });
const model = (over: Partial<TerminalsModel> = {}): TerminalsModel => ({ ...initialTerminals(), access: "ready", live: true, ...over });
const bodies: string[] = [];
const part = (terminals: TerminalsModel): TerminalPart => ({
  model: terminals,
  bodyOf: (id, options) => {
    bodies.push(`${id} ${options.visible ? "focus" : "-"} ${options.wrapped ? "wrapped" : "whole"} ${options.resting === true ? "resting" : "-"} ${options.onTail === undefined ? "-" : "tail"}`);
    return `<BODY ${id}>`;
  },
  onRename: () => true, onNew: nothing, onClose: nothing, onSelect: nothing,
});
const tiles = tilesOf({ view, above: "one", terminals: 2, borders: BORDERS });
const draw = (terminals: TerminalsModel, whole: readonly string[]): string => {
  bodies.length = 0;
  return renderToStaticMarkup(<Terminals part={part(terminals)} whole={whole} tiles={tiles.terminals} column={tiles.column} view={view} theme="light" onRect={nothing} onMinimize={nothing} onShow={nothing} />);
};
const words = (markup: string): string => markup.replace(/<[^>]*>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " ");

describe("the terminals in every state", () => {
  const states: Array<[string, Partial<SessionItem>, Activity | undefined, boolean, string]> = [
    ["working", {}, { state: "working", pulse: true }, true, "Working"],
    ["your turn", {}, { state: "waiting" }, true, "Your turn"],
    ["done", {}, { state: "finished", failed: false, id: 1 }, true, "Done"],
    ["done with an error", {}, { state: "finished", failed: true, id: 1 }, true, "Done, with error"],
    ["ended with a status", { state: "ended", exit: { code: 3 } }, undefined, true, "Exited · 3"],
    ["ending", { state: "ending" }, undefined, true, "Ending…"],
    ["without a connection", {}, undefined, false, "Reconnecting…"],
  ];
  it.each(states)("say it in view and out of view: %s", (_name, over, activity, live, word) => {
    const terminals = model({ live, sessions: [session("1", { started: "rdd-plan", target: "knowledge/ongoing/v1/stories/001-a", ...over })], ...(activity === undefined ? {} : { activities: { "1": activity } }) });
    const [there, out] = [draw(terminals, ["1"]), draw(terminals, [])];
    for (const markup of [there, out]) {
      expect(words(markup)).toContain(word);
      expect(words(markup)).toContain("/rdd-plan");
    }
    expect(there).toContain(`aria-description="${word}"`);
    expect(out).toContain(`aria-label="Unwrap Terminal 1, ${word}"`);
    expect(there).toContain("Story 001 · ");
  });

  it("are renamed only over a connection", () => {
    expect(draw(model({ sessions: [session("1")] }), ["1"])).toContain('aria-label="Rename Terminal 1"');
    expect(draw(model({ live: false, sessions: [session("1")] }), ["1"])).not.toContain("Rename Terminal 1");
  });

  it("give the focus to the chosen one in view alone, and hold one out of view at rest with its last rows", () => {
    const terminals = model({ sessions: [session("1"), session("2"), session("3")], selected: "2" });
    draw(terminals, ["2", "3"]);
    expect(bodies).toEqual(["2 focus whole - -", "3 - whole - -", "1 - wrapped resting tail"]);
    draw({ ...terminals, selected: "1" }, ["2", "3"]);
    expect(bodies).not.toContain("1 focus wrapped resting tail");
  });
});

describe("opening one", () => {
  const open = (markup: string): string => /<button type="button" class="wb-open"[^>]*>/.exec(markup)?.[0] ?? "";
  it("is offered while it can be done, and says why when it cannot, in the words of the world", () => {
    expect(open(draw(model(), []))).not.toContain("disabled");
    expect(words(draw(model(), []))).toContain("No terminal is open.");
    for (const [access, reason] of [["needs-restart", RESTART_TEXT], ["unavailable", unavailableText("missing")]] as const) {
      const markup = draw(model({ access, reason: "missing" }), []);
      expect(open(markup)).toContain('disabled=""');
      expect(open(markup)).toContain('aria-describedby="wb-no-terminal"');
      expect(words(markup)).toContain(reason);
    }
  });
  it("is not mixed up with terminals that are only out of view", () => {
    expect(words(draw(model({ sessions: [session("1")] }), []))).toContain("All terminals are minimized. They keep running.");
  });
});

describe("the layout", () => {
  const layout = (terminals: TerminalsModel, over: Partial<LayoutProps> = {}): string => {
    bodies.length = 0;
    return renderToStaticMarkup(
      <WorkbenchLayout now={new Date(2026, 6, 15, 12)} identity="i" connection={STATUS_TEXT.connected} observed={undefined} documents={[]} onCloseDocument={nothing} onUnpinDocument={nothing} viewport={view} terminal={part(terminals)} {...over} />,
    );
  };
  const three = [session("1"), session("2"), session("3")];
  it("shows the chosen one whole and the others at rest while it has no arrangement of its own", () => {
    layout(model({ sessions: three, selected: "2" }));
    expect(bodies).toEqual(["2 focus whole - -", "1 - wrapped resting tail", "3 - wrapped resting tail"]);
  });
  it("brings one into view that asks whether it may be closed", () => {
    layout(model({ sessions: three, selected: "1", confirm: "2" }));
    expect(bodies.map((body) => body.split(" ").slice(0, 3).join(" "))).toEqual(["1 focus whole", "2 - whole", "3 - wrapped"]);
  });
  it("stands as it was left when it is shown again", () => {
    const kept = createKept();
    kept.workbench.terminals = { ...NO_TERMINALS, wanted: ["3", "1"], met: new Set(["1", "2", "3"]), selected: "3" };
    kept.workbench.borders = { ...BORDERS, knowledge: 400 };
    const markup = layout(model({ sessions: three, selected: "3" }), { kept });
    expect(bodies.map((body) => body.split(" ")[0])).toEqual(["3", "1", "2"]);
    expect(markup).toContain("width:400px");
  });
  it("draws no terminal in a small window yet, and none at all without the feature", () => {
    expect(layout(model({ sessions: three }), { viewport: { width: 800, height: 600 } })).not.toContain("BODY");
    expect(layout(model(), { terminal: undefined })).not.toContain("wb-open");
  });
});

describe("which terminals stand whole (as in the approved case)", () => {
  const ROOM = 3;
  /** The page's list and chosen terminal, one after the other, as the layout is told them. */
  const told = (state: WholeTerminals, steps: ReadonlyArray<readonly [ids: string, selected?: string]>, room = ROOM): WholeTerminals =>
    steps.reduce((now, [ids, selected]) => follow(now, [...ids], selected, room), state);
  const at = (state: WholeTerminals, room = ROOM): string => inView(state, room).join("");
  const first = follow(NO_TERMINALS, ["a", "b", "c"], "b", ROOM, true);

  it("begins with the chosen one alone", () => {
    expect(at(first)).toBe("b");
    expect(at(follow(NO_TERMINALS, ["a"], undefined, ROOM, true))).toBe("");
  });

  it("puts a new one in the place of the chosen one, which rests, whether the list or the answer comes first", () => {
    expect(at(told(first, [["abcd", "b"], ["abcd", "d"]]))).toBe("d");
    expect(at(told(first, [["abc", "d"], ["abcd", "d"]]))).toBe("d");
    // of two whole ones only the chosen one gives way, and the other keeps its place
    const two = follow(shown(first, "a", ROOM), ["a", "b", "c"], "a", ROOM);
    expect(at(two)).toBe("ba");
    expect(at(told(two, [["abcd", "d"]]))).toBe("bd");
    expect(at(told(two, [["abc", "b"], ["abcd", "d"]]))).toBe("da");
    expect(at(told(NO_TERMINALS, [["", undefined], ["a", "a"]]))).toBe("a");
  });

  it("leaves one that another page opened at rest", () => {
    expect(at(told(first, [["abcd", "b"]]))).toBe("b");
    expect(at(told(first, [["abcd", "b"], ["abcd", "c"]]))).toBe("c");
  });

  it("brings a pressed one beside the whole ones, as many as there is room for, the pressed one always", () => {
    const [two, three] = [shown(first, "a", ROOM), shown(shown(first, "a", ROOM), "c", ROOM)];
    expect([at(two), at(three)]).toEqual(["ba", "bac"]);
    expect(at(shown(first, "a", 1), 1)).toBe("a");
    expect(shown(two, "a", 2)).toBe(two);
    // what had no room rests: a wider window does not bring it back by itself
    expect(at(shown(first, "a", 1), ROOM)).toBe("a");
  });

  it("brings nothing in by itself when one is minimized or closed", () => {
    expect(at(minimized(first, "b", ROOM))).toBe("");
    // the page chooses its first terminal when the chosen one is gone
    expect(at(told(first, [["ac", "a"]]))).toBe("");
    const two = shown(first, "a", ROOM);
    expect(at(told(two, [["bc", "b"]]))).toBe("b");
    // two that a smaller window cannot both draw
    expect([at(two, 1), at(two, 2)]).toEqual(["a", "ba"]);
    expect(at(minimized(two, "a", 1))).toBe("");
    expect(at(follow(two, ["b", "c"], "b", 1))).toBe("");
    // one that is met and at rest is not new when the page chooses it
    expect(at(told(minimized(first, "b", ROOM), [["abc", "b"]]))).toBe("");
  });

  it("shows the page's chosen one when it is shown again, in the place of the one that was", () => {
    expect(at(follow(first, ["a", "b", "c"], "c", ROOM, true))).toBe("c");
    expect(at(follow(shown(first, "a", ROOM), ["a", "b", "c", "d"], "d", ROOM, true))).toBe("bd");
    expect(follow(first, ["a", "b", "c"], "b", ROOM, true)).toBe(first);
  });

  it("is the same value while nothing changed, and lets two change places", () => {
    expect(follow(first, ["a", "b", "c"], "b", ROOM)).toBe(first);
    expect(at(exchanged(shown(first, "a", ROOM), "b", "a"))).toBe("ab");
    expect(roomFor(view, BORDERS)).toBe(2);
  });
});

describe("what the world is given back", () => {
  it("is where each terminal stood, which were minimized, and the place each goes back to", () => {
    const ledger = new PlacementLedger();
    const [ids, rect] = [["a", "b"], { x: 300, y: 300, w: 660, h: 420 }];
    const box = { x: 584, y: 58, w: 128, h: 60 };
    const bounds = { reliable: true, rects: [], chipsBottom: 40 };
    ledger.placeFresh(ids, undefined, view, box, () => ({ bounds, fixed: [] }));
    ledger.moved("a", rect);
    const small = ledger.placeWrapped(ids, "a", rect, view, box, bounds, []);
    ledger.moved("a", small!);
    ledger.wrapped("a", true);
    expect(ledger.places()["a"]).toEqual(small);
    expect([...ledger.minimized()]).toEqual([["a", rect]]);
    ledger.wrapped("a", false);
    expect(ledger.minimized().size).toBe(0);
    ledger.forget(new Set(["b"]));
    expect(ledger.places()["a"]).toBeUndefined();
  });
});

describe("a finished terminal", () => {
  const setup = (): { tracker: SeenTracker; seen: string[] } => {
    const seen: string[] = [];
    const tracker = new SeenTracker({ now: () => 0, set: () => 0, clear: nothing, seen: (id) => seen.push(id) });
    tracker.wrapped("a", true);
    tracker.finished(new Map([["a", 1]]));
    return { tracker, seen };
  };
  it("is seen when the user brings it into view, not when it comes back by itself; a press then sees it", () => {
    const user = setup();
    user.tracker.wrapped("a", false);
    expect(user.seen).toEqual(["a"]);
    const itself = setup();
    itself.tracker.wrapped("a", false, false);
    expect(itself.seen).toEqual([]);
    itself.tracker.visit("a");
    expect(itself.seen).toEqual(["a"]);
  });
});
