import { basePalette as base } from "@rdd-toolkit/presentation/appearance";
import type { CSSProperties } from "react";
import { documentVars, pastelIsometric } from "../../../../world.js";
import type { Theme } from "../bench.js";

// THE COLORS. EVERY value is Studio's own: the document window's style and the terminal's colors as the package holds them (`pastelIsometric.chrome[theme]`), the
// base palette's status colors, and, inside a terminal, the package's `--ct-*` sets, which its stylesheet gives by `data-porthole` and `data-scheme`.
// Three tones are MIXED from two of these, because neither window has a hairline inside its body, a hovered row or a ground to stand on (listed in the Story's Sandbox notes).

export const lookOf = (theme: Theme) => pastelIsometric.chrome[theme];

const mix = (a: string, share: number, b: string): string => `color-mix(in srgb, ${a} ${String(share)}%, ${b})`;

export function deskVars(theme: Theme): CSSProperties {
  const chrome = lookOf(theme);
  const doc = chrome.document;
  return {
    colorScheme: theme, color: doc.bodyText,
    // mixed: the ground the windows stand on
    "--d-ground": theme === "light" ? mix(doc.titleBackground, 45, doc.codeBackground) : mix(base["chrome-terminal-background-dark"], 70, base["shadow-frame-flat-dark"]),
    "--d-frame": doc.frameBackground, "--d-border": doc.frameBorder, "--d-shadow": doc.frameShadow, "--d-title": doc.titleBackground, "--d-title-text": doc.titleText, "--d-font": doc.titleFont,
    "--d-control": doc.controlBackground, "--d-control-hover": doc.controlHover, "--d-control-text": doc.controlText, "--d-active": doc.activeControlBackground, "--d-active-text": doc.activeControlText,
    "--chip-bg": chrome.chipBackground, "--chip-text": chrome.chipText, "--chip-border": chrome.chipBorder, "--chip-shadow": chrome.shadow, "--chip-font": chrome.font, "--chip-current-bg": chrome.currentBackground, "--chip-current-text": chrome.currentText,
    "--d-dash": chrome.cloud?.stroke ?? doc.frameBorder, "--d-plus": chrome.cloud?.plus ?? doc.muted,
    // what the case's shared parts (navigation rows, stage marks, tables, search, differences) read
    "--page": doc.bodyBackground, "--side": doc.bodyBackground, "--strip": doc.codeBackground, "--chrome": doc.frameBackground, "--term": doc.bodyBackground, "--text": doc.bodyText, "--quiet": doc.bodyText,
    "--edge": doc.frameBorder, "--on-accent": doc.activeControlText, "--ok": base[`status-ok-${theme}`], "--warn": base[`status-warn-${theme}`], "--bad": base[`status-stopped-${theme}`],
    // mixed: a hairline inside a body, and a row under the pointer
    "--line": mix(doc.frameBorder, 50, doc.bodyBackground), "--hover": mix(doc.titleBackground, 45, doc.bodyBackground), "--sel": doc.controlHover,
    ...bodyVars(theme),
  } as CSSProperties;
}

/** What Studio gives the body of its document window (`WorldLayout.tsx`, `vars`). */
export function bodyVars(theme: Theme): CSSProperties {
  const doc = lookOf(theme).document;
  return { ...documentVars(doc), "--background": doc.bodyBackground, "--foreground": doc.bodyText, "--stopped": base[`status-stopped-${theme}`] } as CSSProperties;
}

/** What the letter's rows read, as `PaperComposer` sets it. */
export function rowVars(theme: Theme): CSSProperties {
  const doc = lookOf(theme).document;
  return {
    "--paper-line": doc.frameBorder, "--paper-text": doc.bodyText, "--paper-muted": doc.muted, "--paper-accent": doc.accent, "--paper-control": doc.bodyBackground, "--paper-warning": base[`status-stopped-${theme}`],
    // as Studio's sessions window colors the package's inline name (`studio.css`, `.sess-body`)
    "--ct-muted": doc.muted, "--ct-surface": doc.controlHover, "--ct-accent": doc.accent, "--ct-screen": doc.bodyBackground, "--ct-ink": doc.bodyText, "--ct-hair": doc.frameBorder,
  } as CSSProperties;
}
