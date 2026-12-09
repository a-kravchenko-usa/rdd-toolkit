import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DocumentController } from "../../src/page/documents/controller";
import { Navigation } from "../../src/page/documents/navigation";
import { ThemeControl } from "../../src/page/documents/ThemeControl";
import { applyTheme, currentTheme, isDark, onThemeChange } from "../../src/page/documents/theme";
import type { Theme, ThemeHost } from "../../src/page/documents/theme";
import { contrast } from "../../src/page/terminal/palette";

// Story v2/005, slice 10 (FR-036, FR-037; AC-045, AC-047, AC-060): the theme module, the control and the computed contrast of both themes, deterministically from the page's own
// styles. Zoom and reduced motion are met by the styles' constructs (relative units, a reduced-motion rule), checked here in the stylesheet. Real browsers are not driven.

const css = readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "src", "page", "studio.css"), "utf8");

function host(initial: string | undefined, dark: boolean) {
  let value = initial;
  let prefers = dark;
  const callbacks = new Set<() => void>();
  const result: ThemeHost = { get: () => value, set: (theme) => void (value = theme), prefersDark: () => prefers, onSystemChange: (cb) => (callbacks.add(cb), () => void callbacks.delete(cb)) };
  return { host: result, setSystem: (next: boolean) => { prefers = next; for (const cb of callbacks) cb(); }, value: () => value };
}

describe("the theme applies at once and follows the system for System (FR-036, AC-045)", () => {
  it("applies Light, Dark and System to the root at once, and reads back what is applied (anything unrecognized is System)", () => {
    const h = host("system", false);
    for (const theme of ["light", "dark", "system"] as Theme[]) {
      applyTheme(h.host, theme);
      expect(h.value()).toBe(theme);
      expect(currentTheme(h.host)).toBe(theme);
    }
    expect(currentTheme(host("weird", true).host)).toBe("system");
    expect(currentTheme(host(undefined, true).host)).toBe("system");
  });

  it("is dark for Dark, light for Light whatever the system says, and follows the system's preference and its changes for System", () => {
    const system = host("system", false);
    expect(isDark(system.host)).toBe(false);
    const seen: boolean[] = [];
    const stop = onThemeChange(system.host, () => seen.push(isDark(system.host)));
    system.setSystem(true);
    expect(seen).toEqual([true]);
    applyTheme(system.host, "light");
    expect(isDark(system.host)).toBe(false);
    applyTheme(system.host, "dark");
    expect(isDark(system.host)).toBe(true);
    system.setSystem(false);
    expect(isDark(system.host), "an explicit choice ignores the system").toBe(true);
    stop();
    system.setSystem(true);
    expect(seen).toHaveLength(4);
  });
});

describe("the control (FR-037, AC-047, NFR-6)", () => {
  it("is a native radio group of exactly Light, Dark and System with the current one checked, and no other setting exists on the page", () => {
    const html = renderToStaticMarkup(<ThemeControl theme="dark" onChange={() => undefined} remembered />);
    const radios = html.match(/<input[^>]*type="radio"[^>]*>/g) ?? [];
    expect(radios).toHaveLength(3);
    expect(radios.map((radio) => /value="(\w+)"/.exec(radio)?.[1])).toEqual(["light", "dark", "system"]);
    expect(radios.find((radio) => radio.includes('value="dark"'))).toContain("checked");
    expect(html).toContain('role="radiogroup"');
    expect(html).not.toContain("role=\"note\"");
  });

  it("says so when the choice could not be remembered", () => {
    expect(renderToStaticMarkup(<ThemeControl theme="dark" onChange={() => undefined} remembered={false} />)).toContain("could not be remembered");
  });

  it("tells the server the choice and passes its answer on: remembered or not", () => {
    const sent: Array<Record<string, unknown>> = [];
    const told: boolean[] = [];
    const env = { state: () => undefined, hash: () => "", push: () => undefined, replace: () => undefined, onPop: () => () => undefined };
    const controller = new DocumentController({ send: (text) => (sent.push(JSON.parse(text) as Record<string, unknown>), true), sendBinary: () => true, scheduler: { set: () => 1, clear: () => undefined }, now: () => 0, changed: () => undefined, navigation: new Navigation(env, "i"), themeRemembered: (remembered) => void told.push(remembered) });
    controller.setTheme("dark");
    expect(sent).toEqual([{ type: "settings-theme", id: expect.any(Number), theme: "dark" }]);
    controller.receiveReply({ type: "settings-result", id: sent[0]?.["id"], remembered: false, reason: "invalid" });
    controller.setTheme("light");
    controller.receiveReply({ type: "settings-result", id: sent[1]?.["id"], remembered: true });
    expect(told).toEqual([false, true]);
  });
});

/** The custom properties of a block of the stylesheet. */
function variables(selector: RegExp): Record<string, string> {
  const block = selector.exec(css)?.[1] ?? "";
  return Object.fromEntries([...block.matchAll(/(--[\w-]+):\s*(#[0-9a-fA-F]{6})/g)].map((match) => [match[1] ?? "", match[2] ?? ""]));
}
const lightAll = { ...variables(/^:root \{([^}]*)\}/m), ...variables(/\/\* The document workspace[^]*?:root \{([^}]*)\}/) };
const DARK = { ...lightAll, ...variables(/:root\[data-theme="dark"\] \{(\s*--background[^}]*)\}/) };

describe("contrast in both themes, computed from the page's own colors (NFR-6, AC-060)", () => {
  const themes: Array<[string, Record<string, string>]> = [["light", lightAll], ["dark", DARK]];

  for (const [name, colors] of themes) {
    it(`${name}: text, muted text, links and highlighting reach WCAG 2.2 AA (4.5:1) on their background, and the status and comparison colors reach 3:1 as non-text`, () => {
      const background = colors["--background"] ?? "";
      expect(background, `the ${name} background was found`).toMatch(/^#/);
      expect(colors["--background"] === "#16161a", `${name} uses its own background`).toBe(name === "dark");
      for (const key of ["--foreground", "--muted", "--accent"]) expect(contrast(colors[key] ?? "", background), `${name} ${key}`).toBeGreaterThanOrEqual(4.5);
      for (const key of ["--ok", "--warn", "--stopped"]) expect(contrast(colors[key] ?? "", background), `${name} ${key} as a border`).toBeGreaterThanOrEqual(3);
      const code = colors["--code-background"] ?? "";
      expect(contrast(colors["--foreground"] ?? "", code), `${name} text on code`).toBeGreaterThanOrEqual(4.5);
      for (const key of ["--tok-keyword", "--tok-string", "--tok-number", "--tok-comment", "--tok-meta", "--tok-heading", "--tok-link", "--tok-inserted", "--tok-deleted"]) {
        expect(contrast(colors[key] ?? "", background), `${name} ${key} on the page`).toBeGreaterThanOrEqual(4.5);
        expect(contrast(colors[key] ?? "", code), `${name} ${key} on code`).toBeGreaterThanOrEqual(4.5);
      }
    });
  }

  it("the `system` theme carries the same dark values as `dark`, under the operating system's preference only", () => {
    const system = /@media \(prefers-color-scheme: dark\) \{\s*:root\[data-theme="system"\] \{([^}]*)\}/.exec(css)?.[1] ?? "";
    const dark = /:root\[data-theme="dark"\] \{(\s*--background[^}]*)\}/.exec(css)?.[1] ?? "";
    const norm = (text: string): string[] => [...text.matchAll(/(--[\w-]+):\s*(#[0-9a-fA-F]{6})/g)].map((match) => `${match[1]}=${match[2]}`).sort();
    expect(norm(system).length).toBeGreaterThan(10);
    expect(norm(system)).toEqual(norm(dark));
  });

  it("is usable at 200% zoom and respects reduced motion by construction: relative units only, a single column below 900 CSS pixels, an animation-free rule for reduced motion", () => {
    expect(css).not.toMatch(/\d(px)\b/);
    expect(css).toMatch(/@media \(max-width: 56\.25em\)/);
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)/);
    expect(css).toMatch(/:focus-visible/);
  });
});
