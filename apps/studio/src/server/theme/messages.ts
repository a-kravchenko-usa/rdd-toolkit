import { isChoice, type Choice } from "../../shared/theme.js";

// Story v3.1/007 (plan, 4.3): the three messages of the theme. `theme-set` is taken only from a page that has proved the terminal capability, with exactly its keys; no message carries a
// path or a reason.

export const THEME_MESSAGE_PREFIX = /^\{"type":"theme-/;

export const themeState = (theme: Choice): string => JSON.stringify({ type: "theme-state", theme });
export const themeResult = (id: number, remembered: boolean): string => JSON.stringify({ type: "theme-result", id, remembered });

/** `theme-set {id, theme}` and nothing else; undefined for anything that is not exactly that. */
export function parseThemeSet(text: string): { readonly id: number; readonly theme: Choice } | undefined {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return undefined;
  }
  if (typeof value !== "object" || value === null || Array.isArray(value) || Object.keys(value).sort().join() !== "id,theme,type") return undefined;
  const message = value as { type: unknown; id: unknown; theme: unknown };
  return message.type === "theme-set" && typeof message.id === "number" && Number.isSafeInteger(message.id) && message.id > 0 && isChoice(message.theme) ? { id: message.id, theme: message.theme } : undefined;
}
