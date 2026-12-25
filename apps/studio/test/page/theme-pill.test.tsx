import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it } from "vitest";
import { objectLayout } from "../../src/page/launcher/LauncherObject.js";
import type { LauncherView } from "../../src/page/launcher/protocol.js";
import { EDGE, PANEL, foldedWidth, pillPlace, trailRoom } from "../../src/page/theme/place.js";
import { ThemePill } from "../../src/page/theme/ThemePill.js";
import { CHOICES, type Choice } from "../../src/shared/theme.js";

// Story v3.1/007, slice 2 (T-4; FR-006 to FR-012, FR-020; AC-005, AC-008): the pill's words, names, states and place. Folding, focus and overlaps are checked in real browsers.

beforeAll(() => {
  (globalThis as { document?: unknown }).document ??= { createElement: () => ({ getContext: () => null }) };
});

const draw = (choice: Choice, width = 1440, unremembered = 0): string =>
  renderToStaticMarkup(<ThemePill choice={choice} onChoose={() => undefined} unremembered={unremembered} place={pillPlace(width, undefined)} vars={{}} />);
const buttons = (html: string): string[] => [...html.matchAll(/<button\b[^>]*>.*?<\/button>/g)].map((match) => match[0]);
const words = (markup: string): string => markup.replace(/<[^>]*>/g, "");

describe("the pill", () => {
  it("folded, is one button named by its two words, that says it is closed and what it opens", () => {
    for (const [choice, word] of [["light", "Light"], ["dark", "Dark"], ["auto", "Auto"]] as const) {
      const html = draw(choice);
      const key = buttons(html)[0] ?? "";
      expect(key).toContain(`aria-label="Theme ${word}"`);
      expect(key).toContain('aria-expanded="false"');
      expect(key).toContain('aria-controls="theme-choices"');
      expect(words(key)).toBe(word);
      expect(html).toContain('<span class="theme-label">Theme</span>');
      expect(html).toContain('id="theme-choices" role="group" aria-label="Theme" class="theme-choices" hidden=""');
    }
  });

  it("holds three native buttons with exactly the fixed words, the current one pressed and marked, not by colour alone", () => {
    for (const choice of CHOICES) {
      const three = buttons(draw(choice)).slice(1);
      expect(three.map(words)).toEqual(["Lights up", "Go dark", "Follow the sun"]);
      expect(three.map((button) => /aria-pressed="(\w+)"/.exec(button)?.[1])).toEqual(CHOICES.map((item) => String(item === choice)));
      expect(three.map((button) => button.includes("theme-mark"))).toEqual(CHOICES.map((item) => item === choice));
      for (const button of three) expect(button).toContain('type="button"');
    }
  });

  it("drops the word Theme at 900 px and less, and keeps the current word and the button's name", () => {
    for (const width of [900, 480]) {
      const html = draw("dark", width);
      expect(html).not.toContain("theme-label");
      expect(buttons(html)[0]).toContain('aria-label="Theme Dark"');
      expect(words(buttons(html)[0] ?? "")).toBe("Dark");
    }
  });

  it("says in the open part that the current choice is not remembered, in one sentence, and announces it", () => {
    expect(draw("dark")).not.toContain("could not remember");
    const html = draw("dark", 1440, 1);
    expect(html).toContain('<p class="theme-unremembered">Studio could not remember this theme. It applies until you close this page.</p>');
    expect(html).toContain('role="status"');
  });
});

describe("the pill's place", () => {
  const LONG = "international-customer-relationship-platform-and-more-words";
  const views: LauncherView[] = [
    { state: "none", place: "~/Applications" },
    { state: "present", place: "~/Applications", name: "ox", icon: { kind: "default" }, created: "2026-12-20" },
    { state: "present", place: "~/Applications", name: LONG, icon: { kind: "default" }, created: "2026-12-20" },
    { state: "attention", place: "~/Applications", reason: "altered", name: LONG, icon: { kind: "default" }, created: "2026-12-20" },
    { state: "working", place: "~/Applications" },
    { state: "unavailable", place: "~/Applications", reason: "session" },
  ];

  it("is directly left of the launcher in every state and with the longest name, and at the right edge without one; Studio's pills keep clear of it and of its panel", () => {
    for (const width of [1440, 900, 480]) {
      for (const view of [undefined, ...views]) {
        const launcher = view === undefined ? undefined : objectLayout(view).width;
        const place = pillPlace(width, launcher);
        expect(place.right).toBe(launcher === undefined ? EDGE : EDGE + launcher + 10);
        const pillLeft = width - place.right - foldedWidth(place.compact);
        expect(pillLeft, `${String(width)} ${view?.state ?? "none"}`).toBeGreaterThan(0);
        // the pills end before the pill and before its open panel, on the same line or on the one under it
        const chipsRight = EDGE + place.chips.maxWidth;
        const panelLeft = width - (place.right - place.panelShift) - PANEL;
        expect(chipsRight).toBeLessThanOrEqual(place.chips.top === place.top ? Math.min(pillLeft, panelLeft) : panelLeft);
      }
    }
  });

  it("lets the folders' trail end before the sign of the nearest dashed cloud, and keeps the pills' width where no whole chip fits before it (Issue Q-081)", () => {
    expect(EDGE + trailRoom(1057, [648, 498])).toBeLessThan(498 - 14);
    expect(trailRoom(300, [648, 498])).toBe(300);
    expect(trailRoom(1057, [])).toBe(1057);
    expect(trailRoom(641, [256])).toBe(220);
    expect(trailRoom(641, [255])).toBe(641);
  });

  it("starts Studio's pills one line lower at 640 px and less", () => {
    expect(pillPlace(641, 100).chips.top).toBe(10);
    expect(pillPlace(640, 100).chips.top).toBe(54);
  });
});
