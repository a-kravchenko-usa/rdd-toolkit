// Story v2/005 (FR-036, FR-037): the one user-facing setting. Three words, shared by the page, which applies it, and the server, which stores it and serves the first paint in it.

export const THEMES = ["light", "dark", "system"] as const;
export type Theme = (typeof THEMES)[number];
export const DEFAULT_THEME: Theme = "system";
export const isTheme = (value: unknown): value is Theme => typeof value === "string" && (THEMES as readonly string[]).includes(value);
