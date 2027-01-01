import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { cloudStyleOf, pastelIsometric, slimCore, slimTextBox, terminalStyleOf } from "../../src/foundation/index.js";
import { TerminalCloudFrame, cloudPlace, cloudsTop, placeholderPlace, type Heading, type TerminalActivity } from "../../src/windows/index.js";
import { MinimizedTerminal, TERMINAL_SCREEN, TerminalTile } from "../../src/workbench/index.js";

// Story v3.2/002, slice 3 (VC-07 in part; FR-010, FR-030 to FR-032; AC-010, AC-029, AC-030): a terminal in a plain window is made of the very pieces of the cloud.

const idle = (): void => undefined;
const view = { width: 1440, height: 900 };
const rect = { x: 324, y: 456, w: 414, h: 432 };
const rename = { max: 60, onSave: () => true };
const STATES: Array<[string, Heading, TerminalActivity | undefined]> = [
  ["a shell with no state", { title: "Terminal 1", where: "shell", name: { text: "Terminal 1", in: "title" } }, undefined],
  ["a command at work", { title: "/rdd-plan", where: "Story 001 · Terminal 1", word: "Working", name: { text: "Terminal 1", in: "where", lead: "Story 001 · " } }, { state: "working", pulse: true }],
  ["one that waits", { title: "/rdd-plan", where: "Project · Terminal 1", word: "Your turn" }, { state: "waiting" }],
  ["one that is done", { title: "Terminal 1", where: "shell", word: "Done, with error" }, { state: "finished" }],
  ["one that is ended", { title: "Terminal 1", where: "shell", word: "Exited · 1" }, undefined],
];
const tile = (heading: Heading, activity?: TerminalActivity, scheme: "light" | "dark" = "light"): string =>
  renderToStaticMarkup(
    <TerminalTile label="Terminal 1" heading={heading} activity={activity} rename={rename} bodyTitle="How to leave" rect={rect} onRectChange={idle} view={view} limits={{ minW: 200, minH: 100, margin: 8, top: 40 }} scheme={scheme} z={1062} onRaise={idle} onMinimize={idle} onClose={idle}>
      {() => <p>SCREEN</p>}
    </TerminalTile>,
  );
const box = placeholderPlace(view);
const cloud = (heading: Heading, activity?: TerminalActivity, over: Partial<Parameters<typeof TerminalCloudFrame>[0]> = {}): string => {
  const chrome = pastelIsometric.chrome.light;
  return renderToStaticMarkup(
    <TerminalCloudFrame label="Terminal 1" heading={heading} activity={activity} rename={rename} bodyTitle="How to leave" index={0} initial="open" box={box} top={cloudsTop(box)} view={view} scheme="light" cloud={cloudStyleOf(chrome)} term={terminalStyleOf(chrome)} z={5} onRaise={idle} onClose={idle} {...over}>
      {() => <p>SCREEN</p>}
    </TerminalCloudFrame>,
  );
};
/** What stands from `start` to `end`, without the inline places. */
const between = (markup: string, start: string, end: string): string => {
  const from = markup.indexOf(start);
  expect(from, start).toBeGreaterThan(-1);
  return markup.slice(from, markup.indexOf(end, from)).replace(/ style="[^"]*"/g, "");
};

describe("a terminal in a window", () => {
  it.each(STATES)("has the header, the name and the round keys of the cloud: %s", (_name, heading, activity) => {
    const words = '<span class="ct-head-words">';
    const own = between(tile(heading, activity), words, '<div class="ct-body"');
    const other = between(cloud(heading, activity), words, "</aside>");
    expect(own.replace(/<\/div>$/, "")).toBe(other.replace(/<\/div>$/, ""));
    expect(own).toContain('aria-label="Move and resize Terminal 1"');
    expect(own).toContain('aria-label="Wrap Terminal 1"');
    expect(own).toContain('aria-label="Close terminal"');
  });

  it("says its state in words to assistive technology and draws it as a ring, only while there is one", () => {
    const [, , [, waiting, activity]] = STATES as unknown as [unknown, unknown, [string, Heading, TerminalActivity]];
    expect(tile(waiting, activity)).toMatch(/<aside [^>]*aria-label="Terminal 1" aria-description="Your turn"/);
    expect(tile(waiting, activity)).toContain('class="ct-ring" data-activity="waiting"');
    const plain = tile(STATES[0]![1]);
    expect(plain).not.toContain("aria-description");
    expect(plain).not.toContain("ct-ring");
  });

  it("has its screen where the cloud has it in its core, and the core's frame with the depth of a document window", () => {
    const whole = cloudPlace(box, 0, cloudsTop(box), view);
    const [core, text] = [slimCore(whole), slimTextBox(whole)];
    expect(TERMINAL_SCREEN).toEqual({ left: text.x - core.x, top: text.y - core.y, right: core.x + core.w - text.x - text.w, bottom: core.y + core.h - text.y - text.h });
    for (const scheme of ["light", "dark"] as const) {
      const markup = tile(STATES[0]![1], undefined, scheme);
      expect(markup).toContain(`data-scheme="${scheme}"`);
      expect(markup).toContain("linear-gradient(var(--ct-top), var(--ct-bottom))");
      expect(markup).toContain(pastelIsometric.chrome[scheme].document.frameShadow);
      expect(markup).not.toContain("<svg width=\"1440\"");
    }
  });
});

describe("a terminal out of view", () => {
  const tail = ["one", "two", "three"];
  const small = (heading: Heading, activity?: TerminalActivity): string => renderToStaticMarkup(<MinimizedTerminal label="Terminal 1" heading={heading} activity={activity} tail={tail} scheme="light" onShow={idle} />);

  it.each(STATES)("says what the minimized cloud says: %s", (_name, heading, activity) => {
    const own = between(small(heading, activity), '<button type="button" class="ct-wrapped"', "</button>");
    const other = between(cloud(heading, activity, { startWrapped: {}, startAt: rect }), '<button type="button" class="ct-wrapped"', "</button>");
    // the cloud has not read its rows yet in a drawing without a browser
    expect(own.replace("<span>one</span><span>two</span><span>three</span>", "")).toBe(other);
  });

  it("shows the last rows, and brings the terminal back by a button with its name and state", () => {
    const markup = small(STATES[1]![1], STATES[1]![2]);
    expect(markup).toContain("<span>one</span><span>two</span><span>three</span>");
    expect(markup).toContain('aria-label="Unwrap Terminal 1, Working"');
  });
});

describe("a cloud that is minimized from the start (contract addition)", () => {
  it("draws the small one at the rectangle it is given, with its body held unseen, and the whole one without it", () => {
    const heading = STATES[0]![1];
    const wrapped = cloud(heading, undefined, { startWrapped: { whole: rect }, startAt: { x: 100, y: 200, w: 660, h: 420 } });
    expect(wrapped).toMatch(/class="ct-wrapped"[^>]*style="[^"]*left:420px;top:200px/);
    expect(wrapped).toMatch(/class="ct-body"[^>]*visibility:hidden/);
    expect(wrapped).not.toContain('class="ct-head"');
    expect(cloud(heading, undefined, { startAt: rect })).not.toContain("ct-wrapped");
  });
});
