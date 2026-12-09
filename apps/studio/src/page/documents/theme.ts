import { DEFAULT_THEME, THEMES, isTheme } from "../../shared/theme.js";
import type { Theme } from "../../shared/theme.js";

// Story v2/005, plan §2.3 (FR-036, FR-037; AC-045 to AC-047): the theme of the whole page. The theme is the `data-theme` attribute of the root element, set from the
// server's first paint (no flash) and by the user's choice at once, without a reload; `system` follows the operating system's preference and its changes. The page's
// styles key every color to this attribute, so chrome, Preview, Source, highlighting and the comparison switch together; the terminal's palette follows it too.

export { DEFAULT_THEME, THEMES, isTheme };
export type { Theme };

export const THEME_LABELS: Readonly<Record<Theme, string>> = { light: "Light", dark: "Dark", system: "System" };

/** What the root element and the system preference need from the browser; a test supplies its own. */
export interface ThemeHost {
  get(): string | undefined;
  set(theme: Theme): void;
  prefersDark(): boolean;
  /** Reports a change of the system preference; returns the remover. */
  onSystemChange(callback: () => void): () => void;
}

export function browserThemeHost(): ThemeHost {
  const media = globalThis.matchMedia("(prefers-color-scheme: dark)");
  const root = globalThis.document.documentElement;
  return {
    get: () => root.dataset["theme"],
    set: (theme) => void (root.dataset["theme"] = theme),
    prefersDark: () => media.matches,
    onSystemChange: (callback) => {
      media.addEventListener("change", callback);
      return () => media.removeEventListener("change", callback);
    },
  };
}

/** The theme currently applied (`system` for anything unrecognized). */
export function currentTheme(host: ThemeHost): Theme {
  const value = host.get();
  return isTheme(value) ? value : DEFAULT_THEME;
}

/** Whether the page is dark now: the chosen theme, or for `system` the operating system's preference. */
export function isDark(host: ThemeHost): boolean {
  const theme = currentTheme(host);
  return theme === "dark" || (theme === "system" && host.prefersDark());
}

const listeners = new Set<() => void>();

/** Applies a theme at once and tells everything that follows it (the terminal's palette). */
export function applyTheme(host: ThemeHost, theme: Theme): void {
  host.set(theme);
  for (const listener of [...listeners]) listener();
}

/** Subscribes to every change of how dark the page is: the user's choice, and the system's preference while the theme is `system`. */
export function onThemeChange(host: ThemeHost, callback: () => void): () => void {
  listeners.add(callback);
  const removeSystem = host.onSystemChange(callback);
  return () => {
    listeners.delete(callback);
    removeSystem();
  };
}
