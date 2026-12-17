/**
 * The kinds of methodology resource. Pure data with no import, so that the browser-safe `./records`
 * entry can carry it (v3/005, plan-contracts §7.1); `manifest.ts` re-exports it unchanged.
 */
export const RESOURCE_KINDS = ["governing", "skill", "template"] as const;
export type ResourceKind = (typeof RESOURCE_KINDS)[number];
