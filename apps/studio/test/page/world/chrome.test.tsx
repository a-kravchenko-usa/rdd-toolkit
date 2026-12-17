import { createRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Breadcrumbs, Cloud, DRAG_HANDLE, FloatingWindow, SeasonSwitch, TitleBar, clampRect, cloudStyleOf, dragHandleOf, moveRect, paletteOf, terminalStyleOf, type Theme } from "@rdd-toolkit/presentation/foundation";
import { contrast } from "../../../src/page/terminal/palette.js";
import { DARK, LIGHT } from "../../../src/page/terminal/palette.js";

// Story v2/007, VC-12 (foundation part; FR-024, AC-024): the controls of the foundation's chrome have a role, an accessible name and are native buttons (keyboard operable, a
// visible focus is the stylesheet's rule); and the contrast of the chrome, window and cloud tokens, computed from the foundation's own values in both themes.

const chromeOf = (theme: Theme) => paletteOf(theme, undefined, "summer").chrome;
const none = (): void => undefined;

describe("the chrome's controls", () => {
  it("names the breadcrumbs, marks the current chip and leaves the ancestors as buttons", () => {
    const markup = renderToStaticMarkup(<Breadcrumbs chrome={chromeOf("light")} names={["Ongoing", "v1", "stories"]} disabled={false} onNavigate={none} />);
    expect(markup).toContain('<nav aria-label="Folder path"');
    expect(markup.match(/<button type="button"/g)).toHaveLength(3);
    expect(markup.match(/aria-current="location"/g)).toHaveLength(1);
    expect(markup).toMatch(/aria-current="location"[^>]*>stories<|stories<\/button>/);
  });

  it("groups the seasons and says which one is chosen (aria-pressed), naming every button even when only its picture shows", () => {
    const markup = renderToStaticMarkup(<SeasonSwitch chrome={chromeOf("dark")} value="winter" onChange={none} />);
    expect(markup).toContain('role="group" aria-label="Season"');
    expect(markup.match(/aria-pressed="true"/g)).toHaveLength(1);
    expect(markup.match(/aria-pressed="false"/g)).toHaveLength(3);
    for (const name of ["Winter", "Spring", "Summer", "Autumn"]) expect(markup, name).toContain(name);
  });

  const cloud = (phase: "idle" | "open") => renderToStaticMarkup(
    <Cloud
      cloud={cloudStyleOf(chromeOf("light"))}
      term={terminalStyleOf(chromeOf("light"))}
      box={{ x: 600, y: 80, w: 132, h: 66 }}
      rect={{ x: 300, y: 60, w: 660, h: 420 }}
      onRect={none}
      phase={phase}
      p={phase === "idle" ? 0 : 1}
      view={{ width: 1440, height: 900 }}
      limits={{ minW: 380, minH: 240, margin: 8, top: 8 }}
      scheme="light"
      z={1060}
      fadeTop={24}
      fadeBottom={12}
      label="Terminal"
      closeRef={createRef<HTMLButtonElement>()}
      onOpen={none}
      onClose={none}
      onRaise={none}
      buttonRef={createRef<HTMLButtonElement>()}
    >
      <p>the terminal</p>
    </Cloud>,
  );

  it("offers the placeholder cloud as a named button and the open cloud as a named region with a named close control", () => {
    const idle = cloud("idle");
    expect(idle).toContain('<button type="button" class="tc-button" aria-label="Open terminal"');
    expect(idle).not.toContain("the terminal");
    const open = cloud("open");
    expect(open).toContain('<aside class="ct-aside" role="complementary" aria-label="Terminal"');
    expect(open).toContain('aria-label="Close terminal"');
    expect(open).toContain("the terminal");
    expect(open).not.toContain("MOCK");
  });

  it("names a floating window and its close control, and hides its resize handles from assistive technology", () => {
    const style = chromeOf("light").document;
    const markup = renderToStaticMarkup(
      <FloatingWindow rect={{ x: 10, y: 10, w: 400, h: 300 }} onRect={none} view={{ width: 1000, height: 800 }} limits={{ minW: 300, minH: 180, margin: 8, top: 44 }} z={1060} onRaise={none} frame={style} label="Document: a.md">
        <TitleBar style={style} title="a.md" closeLabel="Close document" onClose={none} />
      </FloatingWindow>,
    );
    expect(markup).toContain('role="complementary" aria-label="Document: a.md"');
    expect(markup).toContain('aria-label="Close document"');
    expect(markup.match(/data-edge="[a-z]+" aria-hidden="true"/g)).toHaveLength(8);
  });
});

describe("moving a window by its title bar (Story v2/007, SC-006 follow-up; FR-013)", () => {
  const view = { width: 1000, height: 800 };
  const limits = { minW: 300, minH: 180, margin: 8, top: 44 };
  const start = { x: 100, y: 120, w: 400, h: 300 };

  it("moves the window by the pointer's distance and never changes its size", () => {
    expect(moveRect(start, 30, -20, view, limits)).toEqual({ x: 130, y: 100, w: 400, h: 300 });
    expect(moveRect(start, 0, 0, view, limits)).toEqual(start);
  });

  it("stops at the viewport's accessible limits, as every other rectangle of a window does", () => {
    expect(moveRect(start, -500, -500, view, limits)).toEqual({ x: 8, y: 44, w: 400, h: 300 });
    expect(moveRect(start, 5000, 5000, view, limits)).toEqual({ x: 1000 - 8 - 400, y: 800 - 8 - 300, w: 400, h: 300 });
    expect(moveRect(start, 37, 11, view, limits)).toEqual(clampRect({ ...start, x: 137, y: 131 }, view, limits));
  });

  interface Fake { closest: (selector: string) => Fake | null }
  const node = (is: { handle?: boolean; interactive?: boolean }): Fake => {
    const self: Fake = { closest: (selector) => ((selector === DRAG_HANDLE ? is.handle === true : is.interactive === true) ? self : null) };
    return self;
  };

  it("starts a move from the title bar or its text, and not from a control inside it or from the window's body", () => {
    expect(dragHandleOf(node({ handle: true }))).not.toBeNull();
    expect(dragHandleOf(node({ handle: true, interactive: true }))).toBeNull(); // the close button, a toggle, a field
    expect(dragHandleOf(node({}))).toBeNull(); // the editor or the document
  });

  it("marks the title bar as the handle, keeps the close control a native button, and leaves the resize handles as they were", () => {
    const style = chromeOf("light").document;
    const markup = renderToStaticMarkup(
      <FloatingWindow rect={{ x: 10, y: 10, w: 400, h: 300 }} onRect={none} view={{ width: 1000, height: 800 }} limits={limits} z={1060} onRaise={none} frame={style} label="Document: a.md">
        <TitleBar style={style} title="a.md" closeLabel="Close document" onClose={none} />
      </FloatingWindow>,
    );
    expect(markup).toContain('<header data-window-handle="" class="w-titlebar"');
    expect(markup).toMatch(/<button type="button" class="w-control" aria-label="Close document"/);
    expect(markup.match(/data-edge="[a-z]+"/g)).toHaveLength(8);
  });
});

/** Colours the tokens use: `#rgb`, `#rrggbb` and `rgb()`/`rgba()` (an alpha is read as opaque: the chrome sits on the sky, which only lightens or darkens it a little). */
function toHex(color: string): string | undefined {
  const rgb = /^rgba?\(\s*(\d+)[ ,]+(\d+)[ ,]+(\d+)/i.exec(color);
  if (rgb !== null) return `#${[rgb[1], rgb[2], rgb[3]].map((part) => Number(part).toString(16).padStart(2, "0")).join("")}`;
  const short = /^#([0-9a-f]{3})$/i.exec(color);
  if (short !== null) return `#${[...(short[1] ?? "")].map((part) => part + part).join("")}`;
  return /^#[0-9a-f]{6}$/i.test(color) ? color : undefined;
}
const ratio = (foreground: string, background: string): number => {
  const a = toHex(foreground);
  const b = toHex(background);
  if (a === undefined || b === undefined) throw new Error(`cannot read ${foreground} on ${background}`);
  return contrast(a, b);
};

describe("the contrast of the foundation's chrome (computed from its own tokens)", () => {
  for (const theme of ["light", "dark"] as const) {
    const chrome = chromeOf(theme);
    const d = chrome.document;
    const cloud = cloudStyleOf(chrome);
    const term = terminalStyleOf(chrome);
    const sky = paletteOf(theme, undefined, "summer").sky.base;

    it(`${theme}: chips, window title, body, controls, the code background and the terminal on the cloud are at least 4.5 to 1`, () => {
      const text: [string, string, string][] = [
        ["chip", chrome.chipText, chrome.chipBackground],
        ["current chip", chrome.currentText, chrome.currentBackground],
        ["title", d.titleText, d.titleBackground],
        ["body", d.bodyText, d.bodyBackground],
        ["muted text on the body", d.muted, d.bodyBackground],
        ["accent on the body", d.accent, d.bodyBackground],
        ["control", d.controlText, d.controlBackground],
        ["active control", d.activeControlText, d.activeControlBackground],
        ["body text on code", d.bodyText, d.codeBackground],
        ["terminal text on the cloud", term.foreground, cloud.fill],
      ];
      for (const [name, foreground, background] of text) expect(ratio(foreground, background), `${theme} ${name}`).toBeGreaterThanOrEqual(4.5);
    });

    it(`${theme}: the terminal's studio colors on the cloud's fill are at least 4.5 to 1 (text) and 3 to 1 (each of the 16 colors)`, () => {
      const palette = theme === "light" ? LIGHT : DARK;
      expect(ratio(palette.foreground, cloud.fill)).toBeGreaterThanOrEqual(4.5);
      palette.ansi.forEach((color, index) => expect(ratio(color, cloud.fill), `${theme} color ${String(index)}`).toBeGreaterThanOrEqual(3));
    });

    it(`${theme}: the placeholder cloud's plus and outline are at least 3 to 1 on the sky (non-text indicators; adjusted by the Product Owner's consolidated review, DEP-5)`, () => {
      const indicators: [string, string][] = [["plus", cloud.plus], ["outline", cloud.stroke]];
      const failing = indicators.filter(([, color]) => ratio(color, sky) < 3).map(([name]) => `${theme}: placeholder ${name} on the sky`);
      expect(failing).toEqual([]);
    });
  }
});
