import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { applyTheme, currentTheme, isDark, onThemeChange } from "../../src/page/theme/root";
import type { Theme, ThemeHost } from "../../src/page/theme/root";
import { contrast } from "../../src/page/terminal/palette";

// Story v2/005, slice 10 (FR-036, FR-037; AC-045, AC-047, AC-060): the theme module, the control and the computed contrast of both themes, deterministically from the page's own
// styles. Zoom and reduced motion are met by the styles' constructs (relative units, a reduced-motion rule), checked here in the stylesheet. Real browsers are not driven.

const css = readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "src", "page", "studio.css"), "utf8");

function host(initial: string | undefined) {
  let value = initial;
  const result: ThemeHost = { get: () => value, set: (theme) => void (value = theme) };
  return { host: result, value: () => value };
}

describe("the theme applies at once and is one of two (FR-036, AC-045; Story v3.1/007, FR-023)", () => {
  it("applies Light and Dark to the root at once, and reads back what is applied (anything unrecognized is Light)", () => {
    const h = host(undefined);
    for (const theme of ["light", "dark"] as Theme[]) {
      applyTheme(h.host, theme);
      expect(h.value()).toBe(theme);
      expect(currentTheme(h.host)).toBe(theme);
      expect(isDark(h.host)).toBe(theme === "dark");
    }
    for (const unknown of ["weird", "system", undefined]) expect(currentTheme(host(unknown).host)).toBe("light");
  });

  it("tells everything that follows it of each change, until it is removed", () => {
    const h = host("light");
    const seen: boolean[] = [];
    const stop = onThemeChange(() => seen.push(isDark(h.host)));
    applyTheme(h.host, "dark");
    applyTheme(h.host, "light");
    stop();
    applyTheme(h.host, "dark");
    expect(seen).toEqual([true, false]);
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

  it("is usable at 200% zoom and respects reduced motion by construction: relative units only, a single column below 900 CSS pixels, an animation-free rule for reduced motion", () => {
    expect(css).not.toMatch(/\d(px)\b/);
    expect(css).toMatch(/@media \(max-width: 56\.25em\)/);
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)/);
    expect(css).toMatch(/:focus-visible/);
  });
});
