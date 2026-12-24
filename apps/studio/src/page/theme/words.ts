// Story v3.1/007: the words of the theme pill, fixed by the Product Owner (FR-006, FR-007, BR-2). They are not varied, also in names for assistive technology.
import type { Choice } from "../../shared/theme.js";

export const NAME = "Theme";
export const WORD: Readonly<Record<Choice, string>> = { light: "Light", dark: "Dark", auto: "Auto" };
export const INVITATION: Readonly<Record<Choice, string>> = { light: "Lights up", dark: "Go dark", auto: "Follow the sun" };
export const SENTENCE = "Studio could not remember this theme. It applies until you close this page.";
