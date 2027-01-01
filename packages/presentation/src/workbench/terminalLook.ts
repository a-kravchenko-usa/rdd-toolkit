import type { CSSProperties } from "react";
import { SLIM_CORNER, approved, cloudStyleOf, cloudVars, maskOf, pastelIsometric, slimCore, slimTextBox, terminalStyleOf, type DocumentStyle, type Theme } from "../foundation/index.js";

// THE LOOK OF A TERMINAL WITHOUT ITS CLOUD (Story v3.2/002, plan 3.8; FR-010): the window-like core that the Porthole's outline is drawn round, as a frame: the same fill, line, rim and radius, and the
// depth of a document window. What stands in it stands where it stands in the cloud: the places are read off the cloud's own arithmetic, not written down again.

/** The look of a window whose frame is the core of the terminal's cloud. The `--ct-*` colors come from the package's `[data-porthole][data-scheme]` rules. */
export function terminalFrame(scheme: Theme): DocumentStyle {
  const doc = pastelIsometric.chrome[scheme].document;
  return { ...doc, frameBackground: "linear-gradient(var(--ct-top), var(--ct-bottom))", frameBorder: "color-mix(in srgb, var(--ct-line) 45%, transparent)", frameRadius: SLIM_CORNER, frameShadow: `inset 0 0 0 3px var(--ct-rim), ${doc.frameShadow}` };
}

const SAMPLE = { x: 0, y: 0, w: 800, h: 600 } as const;
const core = slimCore(SAMPLE);
const text = slimTextBox(SAMPLE);
/** The screen's place in the core: how far it stands in from each side (px). */
export const TERMINAL_SCREEN = { left: text.x - core.x, top: text.y - core.y, right: core.x + core.w - text.x - text.w, bottom: core.y + core.h - text.y - text.h } as const;

/** What the emulator and what is said below it read their colors from: the cloud's own variables. */
export function terminalVars(scheme: Theme): CSSProperties {
  const chrome = pastelIsometric.chrome[scheme];
  return cloudVars(cloudStyleOf(chrome), terminalStyleOf(chrome), scheme, maskOf(approved.cloud.fadeTop, approved.cloud.fadeBottom));
}
