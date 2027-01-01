import { basePalette as base } from "@rdd-toolkit/presentation/appearance";
import { pastelIsometric } from "@rdd-toolkit/presentation/foundation";
import { windowVars } from "@rdd-toolkit/presentation/workbench";
import type { CSSProperties } from "react";
import type { Theme } from "../theme/root.js";

// THE COLORS OF THE WORKBENCH (Story v3.2/002, plan 4.4; FR-010). Every value is Studio's own: the document window's style, the chips', and, inside a terminal, the package's `--ct-*` sets. Three
// tones are MIXED from two of these, because neither window has a ground to stand on, a hairline inside its body or a row under the pointer. No other color is written in this layout.

export const lookOf = (theme: Theme) => pastelIsometric.chrome[theme];

/** `first` for `share` percent, `second` for the rest. */
export interface Mix {
  readonly first: string;
  readonly share: number;
  readonly second: string;
}
export function mixesOf(theme: Theme): { readonly ground: Mix; readonly line: Mix; readonly hover: Mix } {
  const doc = lookOf(theme).document;
  return {
    ground: theme === "light" ? { first: doc.titleBackground, share: 45, second: doc.codeBackground } : { first: base["chrome-terminal-background-dark"], share: 70, second: base["shadow-frame-flat-dark"] },
    line: { first: doc.frameBorder, share: 50, second: doc.bodyBackground },
    hover: { first: doc.titleBackground, share: 45, second: doc.bodyBackground },
  };
}
const mixed = ({ first, share, second }: Mix): string => `color-mix(in srgb, ${first} ${String(share)}%, ${second})`;

/** The variables of the whole layout. */
export function workbenchVars(theme: Theme): CSSProperties {
  const chrome = lookOf(theme);
  const doc = chrome.document;
  const { ground, line, hover } = mixesOf(theme);
  return {
    colorScheme: theme,
    "--wb-ground": mixed(ground), "--wb-line": mixed(line), "--wb-hover": mixed(hover),
    "--wb-frame": doc.frameBackground, "--wb-border": doc.frameBorder, "--wb-shadow": doc.frameShadow, "--wb-title-text": doc.titleText, "--wb-font": doc.titleFont,
    "--wb-control": doc.controlBackground, "--wb-control-hover": doc.controlHover, "--wb-control-text": doc.controlText, "--wb-active": doc.activeControlBackground, "--wb-active-text": doc.activeControlText,
    "--wb-dash": chrome.cloud?.stroke ?? doc.frameBorder, "--wb-plus": chrome.cloud?.plus ?? doc.muted,
    // what Studio's own theme choices and their sentence read (`theme/ThemePill.tsx`)
    "--tp-bg": chrome.chipBackground, "--tp-solid": doc.frameBackground, "--tp-text": chrome.chipText, "--tp-border": chrome.chipBorder, "--tp-shadow": chrome.shadow,
    "--tp-current": chrome.currentBackground, "--tp-current-text": chrome.currentText, "--tp-font": chrome.font,
    ...windowVars(theme),
  } as CSSProperties;
}
