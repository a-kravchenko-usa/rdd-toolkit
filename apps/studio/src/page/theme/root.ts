// Story v2/005, plan §2.3 (FR-036, FR-037; AC-045 to AC-047), and Story v3.1/007 (FR-023): the theme of the whole page. The theme is the `data-theme` attribute of the root
// element, set before the first picture by the first-paint script and after it by the page. Nothing follows the operating system's preference. The page's styles key every color to
// this attribute, so chrome, Preview, Source, highlighting and the comparison switch together; the terminal's palette follows it too.

import { isChoice, type Choice } from "../../shared/theme.js";

export type Theme = "light" | "dark";

/** What the root element needs from the browser; a test supplies its own. */
export interface ThemeHost {
  get(): string | undefined;
  set(theme: Theme): void;
}

export function browserThemeHost(): ThemeHost {
  const root = globalThis.document.documentElement;
  return {
    get: () => root.dataset["theme"],
    set: (theme) => {
      root.dataset["theme"] = theme;
      // the browser's own controls and scroll bars follow the same theme as the page
      globalThis.document.querySelector('meta[name="color-scheme"]')?.setAttribute("content", theme);
    },
  };
}

/** The choice the server put on the root for the first picture; Auto when it says nothing readable. */
export function choiceOfRoot(): Choice {
  const said = globalThis.document?.documentElement.dataset["themeChoice"];
  return isChoice(said) ? said : "auto";
}

/** The theme currently applied (light for anything unrecognized). */
export function currentTheme(host: ThemeHost): Theme {
  return host.get() === "dark" ? "dark" : "light";
}

/** Whether the page is dark now. */
export function isDark(host: ThemeHost): boolean {
  return currentTheme(host) === "dark";
}

const listeners = new Set<() => void>();

/** Applies a theme at once and tells everything that follows it (the terminal's palette). */
export function applyTheme(host: ThemeHost, theme: Theme): void {
  host.set(theme);
  for (const listener of [...listeners]) listener();
}

/** Subscribes to every change of the page's theme. */
export function onThemeChange(callback: () => void): () => void {
  listeners.add(callback);
  return () => void listeners.delete(callback);
}
