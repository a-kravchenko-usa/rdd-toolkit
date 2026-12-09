import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FOCUS_ESCAPE_HELP, TERMINAL_NOTICE } from "../../src/shared/terminal-notice";
import { TerminalArea } from "../../src/page/terminal/TerminalArea";
import { applyServer, initialTerminals, needsRestart } from "../../src/page/terminal/terminals";
import type { TerminalsModel } from "../../src/page/terminal/terminals";

// Story v2/004, slice 7 (FR-001, FR-009 to FR-011, FR-019, FR-020, FR-023, FR-026, NFR-6; AC-001, AC-021, AC-022, AC-023, AC-025, AC-028): what the page shows,
// rendered to static markup (plan PD-14: no DOM library, no browser).

const a = "ab".repeat(16);
const b = "cd".repeat(16);
const with2 = (extra: Partial<TerminalsModel> = {}, items = [{ id: a, label: "Terminal 1", state: "running" as const }, { id: b, label: "Terminal 2", state: "running" as const }]): TerminalsModel => ({
  ...applyServer(initialTerminals(), { type: "terminals", status: "available", items }),
  ...extra,
});
const html = (model: TerminalsModel, renderPane?: (id: string, visible: boolean) => string): string => renderToStaticMarkup(<TerminalArea model={model} {...(renderPane === undefined ? {} : { renderPane })} />);

const decode = (markup: string): string => markup.replaceAll("&#x27;", "'").replaceAll("&quot;", '"').replaceAll("&amp;", "&");

describe("the notice (FR-020, AC-022)", () => {
  it("is shown in the empty state, with a 'New terminal' action, and says every point of the disclosure", () => {
    const markup = decode(html(applyServer(initialTerminals(), { type: "terminals", status: "available", items: [] })));
    expect(markup).toContain(TERMINAL_NOTICE);
    for (const point of ["your normal user permissions", "read, change or delete anything your account can", "does not sandbox, restrict, monitor or approve", "shows no approval of its own", "Stopping Studio ends its terminals and the programs running in them"]) expect(markup).toContain(point);
    expect(markup).toContain("New terminal");
    expect(markup).toContain("No terminal is open");
    expect(markup).toContain(FOCUS_ESCAPE_HELP);
  });

  it("is shown with every open terminal, outside the terminal's own element, and cannot be dismissed or answered", () => {
    const markup = decode(html(with2(), (id) => `<EMULATOR ${id}>`));
    expect(markup).toContain(TERMINAL_NOTICE);
    const notice = markup.indexOf(TERMINAL_NOTICE);
    const firstScreen = markup.indexOf('class="terminal-screen"');
    expect(notice).toBeGreaterThan(-1);
    expect(notice).toBeLessThan(firstScreen);
    // Nothing between the notice and its end is inside a screen: the screen elements hold only what the emulator draws.
    expect(markup.slice(0, firstScreen)).toContain("terminal-notice");
    const screens = [...markup.matchAll(/<div class="terminal-screen">(.*?)<\/div>/g)].map((match) => match[1]);
    expect(screens).toEqual(["&lt;EMULATOR " + a + "&gt;", "&lt;EMULATOR " + b + "&gt;"].map((text) => decode(text)).map((text) => text.replace("<", "&lt;").replace(">", "&gt;")));
    const noticeParagraph = /<p class="terminal-notice"[^>]*>([^<]*)<\/p>/.exec(markup);
    expect(noticeParagraph?.[1]).toBe(TERMINAL_NOTICE);
    // No dismiss, no acknowledgement, no click-through: the only buttons are the tabs, their close buttons and "New terminal".
    expect([...markup.matchAll(/<button[^>]*>(.*?)<\/button>/g)].map((match) => match[1])).toEqual(["Terminal 1", "×", "Terminal 2", "×", "New terminal"]);
    expect(markup).not.toMatch(/dismiss|got it|\bagree\b|acknowledge|<input|<textarea|<form/i);
  });

  it("is not shown where no terminal can be opened: needing a restart, or unavailable; the reason is in the status line instead", () => {
    const restart = decode(html(needsRestart(initialTerminals())));
    expect(restart).not.toContain(TERMINAL_NOTICE);
    expect(restart).toContain("Terminals and documents can't be used in this browser window. Stop Studio and run `rdd studio` again to use them here.");
    expect(restart).toContain('role="status"');
    const unavailable = decode(html(applyServer(initialTerminals(), { type: "terminals", status: "unavailable", reason: "platform", items: [] })));
    expect(unavailable).not.toContain(TERMINAL_NOTICE);
    expect(unavailable).toContain("Terminals are unavailable here: this computer is not supported");
    expect(unavailable).not.toContain("No terminal is open");
  });
});

describe("tabs, panels and states (FR-009 to FR-011, AC-010, AC-028)", () => {
  it("exposes the tabs with roles and selection state, one panel per tab, and only the selected one visible", () => {
    const markup = html(with2({ selected: b }));
    expect(markup).toContain('role="tablist"');
    expect(markup).toMatch(new RegExp(`<button type="button" role="tab" id="tab-${a}" aria-selected="false" aria-controls="panel-${a}" tabindex="-1"`));
    expect(markup).toMatch(new RegExp(`<button type="button" role="tab" id="tab-${b}" aria-selected="true" aria-controls="panel-${b}" tabindex="0"`));
    expect(markup).toMatch(new RegExp(`role="tabpanel" id="panel-${a}" aria-labelledby="tab-${a}" hidden`));
    expect(markup).toMatch(new RegExp(`role="tabpanel" id="panel-${b}" aria-labelledby="tab-${b}" class`));
    expect(markup).toContain('aria-label="Close Terminal 2"');
  });

  it("states how an ended session ended, keeps its tab, and never shows an ended session as running", () => {
    const markup = decode(html(with2({}, [{ id: a, label: "Terminal 1", state: "ended" as never }])));
    const ended = decode(html(applyServer(initialTerminals(), { type: "terminals", status: "available", items: [{ id: a, label: "Terminal 1", state: "ended", exit: { code: 3 } }] })));
    expect(ended).toContain("Terminal 1 — ended with status 3");
    expect(markup).toContain("Terminal 1");
    const signalled = decode(html(applyServer(initialTerminals(), { type: "terminals", status: "available", items: [{ id: a, label: "Terminal 1", state: "ended", exit: { signal: "SIGKILL" } }] })));
    expect(signalled).toContain("Terminal 1 — ended by the signal SIGKILL");
    expect(ended).not.toContain("Reconnecting");
  });

  it("marks every tab as reconnecting and disables 'New terminal' while the channel is lost", () => {
    const markup = html(with2({ live: false }));
    expect(markup).toContain("Terminal 1 — Reconnecting…");
    expect(markup).toMatch(/<button type="button" class="terminal-new" disabled="">New terminal<\/button>/);
  });

  it("says that earlier output was dropped, outside the terminal, only for the session concerned", () => {
    const markup = html(with2({ dropped: { [b]: true } }));
    expect(markup.match(/Earlier output was dropped\./g)).toHaveLength(1);
    expect(markup.indexOf("Earlier output was dropped.")).toBeGreaterThan(markup.indexOf(`id="panel-${b}"`));
  });
});

describe("the live region and the confirmation (NFR-6)", () => {
  it("has exactly one polite status line, which carries states and never output", () => {
    const markup = html(with2({ status: "Terminal 1 ended with status 3." }), () => "OUTPUT-SHOULD-NOT-BE-ANNOUNCED");
    expect([...markup.matchAll(/role="status"/g)]).toHaveLength(1);
    expect(markup).toMatch(/<p class="terminal-status" role="status" aria-live="polite">Terminal 1 ended with status 3\.<\/p>/);
    expect(markup.match(/aria-live/g)).toHaveLength(1);
    const status = /<p class="terminal-status"[^>]*>([^<]*)<\/p>/.exec(markup);
    expect(status?.[1]).not.toContain("OUTPUT-SHOULD");
  });

  it("opens an alert dialog with the two choices only for a session awaiting confirmation", () => {
    expect(html(with2())).not.toContain("alertdialog");
    const markup = html(with2({ confirm: b }));
    expect(markup).toContain('role="alertdialog"');
    expect(markup).toContain('aria-modal="true"');
    expect(markup).toContain("Close Terminal 2?");
    expect(markup).toContain("End the program and close");
    expect(markup).toContain("Keep it open");
    expect(markup).toContain('aria-labelledby="terminal-confirm-title"');
    expect(markup).toContain('aria-describedby="terminal-confirm-text"');
  });
});

describe("what the markup does not have (FR-021, AC-023)", () => {
  it("has no chat input, no approve or deny control for an agent, and no status derived from output", () => {
    const markup = html(with2({ status: "Terminal 1 ended with status 0." }), () => "waiting for approval: Allow? (y/n)");
    expect(markup).not.toMatch(/<input|<textarea|<form|contenteditable/i);
    // Apart from the disclosure itself (which says Studio shows no approval of its own), nothing in the markup offers to approve, deny or chat.
    expect(decode(markup).replace(TERMINAL_NOTICE, "")).not.toMatch(/\bapprove\b|\bdeny\b|\bchat\b/i);
    expect([...markup.matchAll(/<button[^>]*>(.*?)<\/button>/g)].map((match) => match[1])).toEqual(["Terminal 1", "×", "Terminal 2", "×", "New terminal"]);
  });
});
