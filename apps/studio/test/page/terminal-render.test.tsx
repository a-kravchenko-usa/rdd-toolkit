import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TerminalWindow } from "../../src/page/terminal/TerminalWindow";
import { applyServer, initialTerminals } from "../../src/page/terminal/terminals";
import type { TerminalsModel } from "../../src/page/terminal/terminals";

// Story v2/004, slice 7 (FR-009 to FR-011, FR-019, FR-021, FR-023, NFR-6; AC-023, AC-025, AC-028), reshaped by the terminal polish of 2026-12-11: what ONE terminal's cloud holds, rendered to
// static markup (no DOM library, no browser). It holds the emulator and nothing above it; what is said, below it, is only what is true and needed.

const a = "ab".repeat(16);
const b = "cd".repeat(16);
type Item = { id: string; label: string; state: "running" | "ending" | "ended"; exit?: { code: number } | { signal: string } };
const running: Item[] = [{ id: a, label: "Terminal 1", state: "running" }, { id: b, label: "Terminal 2", state: "running" }];
const model = (items: Item[] = running, extra: Partial<TerminalsModel> = {}): TerminalsModel => ({ ...applyServer(initialTerminals(), { type: "terminals", status: "available", items }), ...extra });
const html = (m: TerminalsModel, id: string, pane = "<EMULATOR>"): string => renderToStaticMarkup(<TerminalWindow model={m} id={id} pane={pane} />);

describe("nothing above the terminal (the polish of 2026-12-11)", () => {
  it("begins with the emulator itself: no notice, no help, no tab bar, no heading, no status line and no 'New terminal' above it", () => {
    const markup = html(model(), a);
    expect(markup.startsWith('<section class="terminal-window" aria-label="Terminal 1" data-state="running"><div class="terminal-screen">')).toBe(true);
    expect(markup).toContain("&lt;EMULATOR&gt;");
    expect(markup).not.toMatch(/terminal-notice|terminal-help|role="tablist"|<h2|New terminal|No terminal is open|Terminals run with your normal user permissions/);
    // a running, connected terminal says nothing at all below it either
    expect(markup).toBe('<section class="terminal-window" aria-label="Terminal 1" data-state="running"><div class="terminal-screen">&lt;EMULATOR&gt;</div></section>');
  });

  it("is the terminal's own cloud: it names its terminal, and holds no control but the question that closes it", () => {
    expect(html(model(), b)).toContain('aria-label="Terminal 2"');
    expect(html(model(), b)).not.toContain("<button");
    expect(html(model(), "no-such-terminal")).toBe("");
  });
});

describe("what is said below the terminal (FR-009, BR-7, AC-010)", () => {
  const below = (markup: string): string => markup.slice(markup.indexOf("</div>") + "</div>".length);

  it("says how an ended terminal ended, in a polite status line below the emulator, and never shows an ended one as running", () => {
    const code = html(model([{ id: a, label: "Terminal 1", state: "ended", exit: { code: 3 } }]), a);
    expect(below(code)).toContain('<p class="terminal-state" role="status" aria-live="polite">Terminal 1 ended with status 3.</p>');
    expect(code.indexOf("terminal-state")).toBeGreaterThan(code.indexOf("terminal-screen"));
    expect(html(model([{ id: a, label: "Terminal 1", state: "ended", exit: { signal: "SIGKILL" } }]), a)).toContain("Terminal 1 ended by the signal SIGKILL.");
    expect(html(model([{ id: a, label: "Terminal 1", state: "ended" }]), a)).toContain("Terminal 1 ended.");
    expect(code).toContain('data-state="ended"');
    expect(code).not.toContain("reconnecting");
  });

  it("says that a terminal is ending, and that the channel is lost (the terminal keeps running on the server)", () => {
    expect(html(model([{ id: a, label: "Terminal 1", state: "ending" }]), a)).toContain("Terminal 1 ending…");
    expect(html(model(running, { live: false }), a)).toContain("Terminal 1 reconnecting…");
  });

  it("says that earlier output was dropped, below the terminal, only for the terminal concerned", () => {
    const m = model(running, { dropped: { [b]: true } });
    expect(html(m, a)).not.toContain("Earlier output was dropped.");
    const dropped = html(m, b);
    expect(dropped).toContain("Earlier output was dropped.");
    expect(dropped.indexOf("Earlier output was dropped.")).toBeGreaterThan(dropped.indexOf("terminal-screen"));
  });

  it("holds one polite status line at most per terminal, and it carries states and never output", () => {
    const markup = html(model([{ id: a, label: "Terminal 1", state: "ended", exit: { code: 0 } }]), a, "OUTPUT-SHOULD-NOT-BE-ANNOUNCED");
    expect([...markup.matchAll(/role="status"/g)]).toHaveLength(1);
    expect(/<p class="terminal-state"[^>]*>([^<]*)<\/p>/.exec(markup)?.[1]).not.toContain("OUTPUT-SHOULD");
  });
});

describe("the confirmation (NFR-6)", () => {
  it("opens an alert dialog with the two choices only in the terminal awaiting it, with names of its own", () => {
    const m = model(running, { confirm: b });
    expect(html(m, a)).not.toContain("alertdialog");
    const markup = html(m, b);
    expect(markup).toContain('role="alertdialog"');
    expect(markup).toContain('aria-modal="true"');
    expect(markup).toContain("Close Terminal 2?");
    expect(markup).toContain("End the program and close");
    expect(markup).toContain("Keep it open");
    expect(markup).toContain(`aria-labelledby="terminal-confirm-title-${b}"`);
    expect(markup).toContain(`aria-describedby="terminal-confirm-text-${b}"`);
    expect([...markup.matchAll(/<button[^>]*>(.*?)<\/button>/g)].map((match) => match[1])).toEqual(["End the program and close", "Keep it open"]);
  });
});

describe("what the markup does not have (FR-021, AC-023)", () => {
  it("has no chat input, no approve or deny control for an agent, and no status derived from output", () => {
    const markup = html(model(running, { status: "Terminal 1: something" }), a, "waiting for approval: Allow? (y/n)");
    expect(markup).not.toMatch(/<input|<textarea|<form|contenteditable/i);
    expect(markup).not.toMatch(/\bdeny\b|\bchat\b/i);
    // the model's one status line is not repeated inside a terminal's own cloud
    expect(markup).not.toContain("Terminal 1: something");
  });
});
