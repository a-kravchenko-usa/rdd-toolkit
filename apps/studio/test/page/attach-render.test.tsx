import { readFileSync } from "node:fs";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DropCue, TerminalWindow } from "../../src/page/terminal/TerminalWindow";
import { showNotice } from "../../src/page/terminal/attach/notice";
import { initialTerminals } from "../../src/page/terminal/terminals";
import type { TerminalsModel } from "../../src/page/terminal/terminals";

// Story v2.1/011, slice 4 (FR-006 to FR-008, NFR-5; AC-006 to AC-008): the cue and the notice, rendered to static markup, and the contrast of their colors in both themes.
const id = "ab".repeat(16);
const model = (extra: Partial<TerminalsModel> = {}, item: Record<string, unknown> = {}): TerminalsModel => ({
  ...initialTerminals(),
  access: "ready",
  live: true,
  selected: id,
  sessions: [{ id, label: "Terminal 1", state: "running", images: true, ...item } as never],
  ...extra,
});
const html = (m: TerminalsModel): string => renderToStaticMarkup(<TerminalWindow model={m} id={id} droppable pane="<EMULATOR>" actions={{ onConfirm: () => undefined, onCancel: () => undefined, onFiles: () => undefined, onDismissNotice: () => undefined }} />);

describe("a terminal window with nothing to say about images", () => {
  it("renders exactly as before: the screen, and nothing over it", () => {
    expect(html(model())).toBe('<section class="terminal-window" aria-label="Terminal 1" data-state="running"><div class="terminal-screen">&lt;EMULATOR&gt;</div></section>');
  });
});

describe("the notice (FR-007, NFR-5, AC-007)", () => {
  it("is a polite status region with an icon, the words and a close control, and carries no colour as its only message", () => {
    const markup = html(model({ notices: showNotice(undefined, id, "Not attached: the image is larger than 10 MiB.") }));
    expect(markup).toContain('class="terminal-attach-notice" role="status" aria-live="polite"');
    expect(markup).toContain("<svg");
    expect(markup).toContain("<span>Not attached: the image is larger than 10 MiB.</span>");
    expect(markup).toContain('aria-label="Dismiss"');
    // over the screen: after it in the markup, never inside the emulator's own element
    expect(markup.indexOf("terminal-attach-notice")).toBeGreaterThan(markup.indexOf("terminal-screen"));
    expect(markup).not.toMatch(/<img|<input|<progress|attachments?-(list|footer)/);
  });

  it("says nothing about success anywhere", () => {
    for (const markup of [html(model()), renderToStaticMarkup(<DropCue />)]) expect(markup).not.toMatch(/attached!|received|success|uploaded|done/i);
  });

  it("is shown for the terminal it belongs to alone", () => {
    expect(html(model({ notices: showNotice(undefined, "cd".repeat(16), "Not attached: x.") }))).not.toContain("terminal-attach-notice");
  });
});

describe("the cue (FR-006, AC-006)", () => {
  it("is a ring and a label, hidden from assistive technology, taking no pointer", () => {
    const markup = renderToStaticMarkup(<DropCue />);
    expect(markup).toContain('class="terminal-drop-cue" aria-hidden="true"');
    expect(markup).toContain("Drop to attach");
    const css = readFileSync(path.resolve(import.meta.dirname, "../../src/page/studio.css"), "utf8");
    expect(css).toMatch(/\.terminal-drop-cue \{[^}]*pointer-events: none/);
    expect(css).toMatch(/\.terminal-drop-cue \{[^}]*position: absolute/);
    expect(css).toMatch(/\.terminal-attach-notice \{[^}]*position: absolute/);
  });

  it("never draws the notice or the cue in the flow: nothing of either changes the size of the terminal (AC-008)", () => {
    const css = readFileSync(path.resolve(import.meta.dirname, "../../src/page/studio.css"), "utf8");
    for (const rule of [".terminal-drop-cue", ".terminal-attach-notice"]) {
      const body = new RegExp(`${rule.replace(".", "\\.")} \\{([^}]*)\\}`).exec(css)?.[1] ?? "";
      expect(body, rule).toContain("position: absolute");
      expect(body, rule).not.toMatch(/position: (relative|static)|float:/);
    }
  });
});

// WCAG contrast of the notice's and the cue's colors in the light and in the dark theme, read from the stylesheet itself
function luminance(hex: string): number {
  const channel = (value: number): number => (value / 255 <= 0.03928 ? value / 255 / 12.92 : ((value / 255 + 0.055) / 1.055) ** 2.4);
  const [r, g, b] = [1, 3, 5].map((at) => channel(Number.parseInt(hex.slice(at, at + 2), 16))) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contrast = (a: string, b: string): number => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p) as [number, number];
  return (x + 0.05) / (y + 0.05);
};

describe("the colors (NFR-5)", () => {
  const css = readFileSync(path.resolve(import.meta.dirname, "../../src/page/studio.css"), "utf8");
  const value = (block: string, name: string): string => new RegExp(`${name}: (#[0-9a-fA-F]{6})`).exec(block)?.[1] ?? "";
  const rootBlock = /:root \{\s*--attach-accent[^}]*\}/.exec(css)?.[0] ?? "";
  const darkBlock = /:root\[data-theme="dark"\] \{\s*--attach-on-accent[^}]*\}/.exec(css)?.[0] ?? "";
  const systemBlock = /@media \(prefers-color-scheme: dark\) \{\s*:root\[data-theme="system"\] \{\s*--attach-on-accent[^}]*\}/.exec(css)?.[0] ?? "";
  const accent = { light: "#1a56c4", dark: "#7aa7ff" };

  it("have at least 4.5 to 1 between the notice's text and its background, and the cue's label and its background, in both themes", () => {
    expect(rootBlock).not.toBe("");
    expect(darkBlock).not.toBe("");
    for (const [theme, block] of [["light", rootBlock], ["dark", darkBlock]] as const) {
      expect(contrast(value(block, "--attach-notice-ink"), value(block, "--attach-notice-bg")), `${theme} notice`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(value(block, "--attach-on-accent"), accent[theme]), `${theme} cue label`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("are the same in the dark theme that follows the system", () => {
    for (const name of ["--attach-notice-bg", "--attach-notice-ink", "--attach-notice-edge", "--attach-on-accent"]) expect(value(systemBlock, name), name).toBe(value(darkBlock, name));
  });
});
