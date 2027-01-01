/** Story v3.2/002 (FR-001, FR-003, FR-008): the two presentations of Studio's page. `world` is the one when nothing was chosen. The public names stand here and nowhere else. */
export const MODES = ["world", "workbench"] as const;
export type Mode = (typeof MODES)[number];
export const DEFAULT_MODE: Mode = "world";
export const isMode = (value: unknown): value is Mode => typeof value === "string" && (MODES as readonly string[]).includes(value);

export const MODE_NAME: Readonly<Record<Mode, string>> = { world: "World", workbench: "Workbench" };
export const otherMode = (mode: Mode): Mode => (mode === "world" ? "workbench" : "world");
/** What the control in `mode` says: where a press leads. */
export const switchLabel = (mode: Mode): string => `${MODE_NAME[otherMode(mode)]} view`;
