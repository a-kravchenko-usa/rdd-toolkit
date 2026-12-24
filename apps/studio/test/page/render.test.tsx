import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ConnectionStatus, PRODUCT_NAME, ProjectIdentity, STATUS_TEXT, titleOf } from "../../src/page/components";
import type { ConnectionState } from "../../src/page/connection";

// Story v2/002, slice 4: the components rendered to markup (FR-024, FR-025, NFR-6; AC-032, AC-033, EC-8).

describe("the project identity (AC-032)", () => {
  it("shows the directory name as the heading and the canonical root, and nothing else", () => {
    const markup = renderToStaticMarkup(<ProjectIdentity name="my-project" root="/Users/me/work/my-project" />);
    expect(markup).toBe('<section aria-label="Project"><h1>my-project</h1><p class="root" title="/Users/me/work/my-project"><code>/Users/me/work/my-project</code></p></section>');
  });

  it.each([
    ["spaces", "/tmp/a b/c d"],
    ["non-ASCII characters", "/tmp/проект/日本語/ü é"],
    ["markup", "/tmp/<script>alert(1)</script>"],
    ["quotes and ampersands", `/tmp/a"b'c&d`],
    ["a newline", "/tmp/a\nb"],
    ["a very long path", `/tmp/${"x".repeat(2000)}`],
  ])("shows a root with %s as text, escaped, never as markup (EC-8)", (_label, root) => {
    const escaped = root.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;");
    const markup = renderToStaticMarkup(<ProjectIdentity name="n" root={root} />);
    expect(markup).toBe(`<section aria-label="Project"><h1>n</h1><p class="root" title="${escaped}"><code>${escaped}</code></p></section>`);
    expect(markup).not.toContain("<script");
  });

  it("builds the tab title from the directory name", () => {
    expect(titleOf("my-project")).toBe(`my-project — ${PRODUCT_NAME}`);
    expect(titleOf("a b")).toContain("a b");
    expect(titleOf("<x>")).toBe(`<x> — ${PRODUCT_NAME}`);
  });
});

describe("the connection status (AC-033, NFR-6)", () => {
  const STATES: ConnectionState[] = ["connecting", "connected", "disconnected", "stopped", "gave-up"];

  it.each(STATES)("announces %s in a live region with its own text", (state) => {
    const markup = renderToStaticMarkup(<ConnectionStatus state={state} />);
    expect(markup).toBe(`<p class="status" data-state="${state}" role="status">${STATUS_TEXT[state].replace(/&/g, "&amp;").replace(/`/g, "`")}</p>`);
  });

  it("says Connected only when connected, and tells the user how to start Studio again when it stopped or may have", () => {
    expect(STATUS_TEXT.connected).toBe("Connected");
    for (const state of STATES.filter((s) => s !== "connected")) expect(STATUS_TEXT[state]).not.toMatch(/^Connected/);
    expect(STATUS_TEXT.stopped).toBe("Studio has stopped. Run `rdd studio` in the project to start it again.");
    expect(STATUS_TEXT["gave-up"]).toContain("`rdd studio`");
    expect(STATUS_TEXT.disconnected).toContain("Disconnected");
  });

  it("has no interactive control and no link: the page is a document", () => {
    for (const state of STATES) expect(renderToStaticMarkup(<ConnectionStatus state={state} />)).not.toMatch(/<(a|button|input|select|textarea|form)\b/);
    expect(renderToStaticMarkup(<ProjectIdentity name="n" root="/r" />)).not.toMatch(/<(a|button|input|select|textarea|form)\b/);
  });
});
