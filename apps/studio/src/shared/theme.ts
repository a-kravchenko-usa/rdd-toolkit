/** Story v3.1/007 (FR-001): the three choices of the light. `auto` follows the computer's clock and is the one when nothing is remembered. */
export const CHOICES = ["light", "dark", "auto"] as const;
export type Choice = (typeof CHOICES)[number];
export const DEFAULT_CHOICE: Choice = "auto";
export const isChoice = (value: unknown): value is Choice => typeof value === "string" && (CHOICES as readonly string[]).includes(value);
