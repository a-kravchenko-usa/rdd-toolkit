import type { TargetKind } from "@rdd-toolkit/core";

// Story v2/010: what the page may ask a dispatch for, stated once for the page and the server: the fixed set of commands of this Story's
// controls (FR-002), the kind of target each takes, and the text rules (FR-012, PD-7). Pure.

export const COMMAND_IDS = ["rdd-specify", "rdd-plan", "rdd-sandbox", "rdd-tasks", "rdd-implement", "rdd-reconcile", "rdd-superstory", "rdd-sync-superstory", "rdd-fix", "rdd-register-version", "rdd-release-version", "rdd-rename-version"] as const;
export type CommandId = (typeof COMMAND_IDS)[number];

export const isCommandId = (value: unknown): value is CommandId => typeof value === "string" && (COMMAND_IDS as readonly string[]).includes(value);

/** The kinds of target each control sends: the Ghost Building a `stories/` folder, a board's Run a Story, a version hub's Release its version, the pad rocket's pencil (Story v3/010) the version it stands by, Report a defect the version it stands in (Story v3.1.1/004), a Superstory's controls the Superstory (Story v3.1/005; a New Superstory a `stories/` folder), New Version nothing. */
export const COMMAND_TARGETS: Readonly<Record<CommandId, readonly TargetKind[]>> = {
  "rdd-specify": ["stories", "story", "superstory"],
  "rdd-plan": ["story"],
  "rdd-sandbox": ["story"],
  "rdd-tasks": ["story"],
  "rdd-implement": ["story"],
  "rdd-reconcile": ["story"],
  "rdd-superstory": ["superstory", "stories"],
  "rdd-sync-superstory": ["superstory"],
  "rdd-fix": ["version"],
  "rdd-register-version": ["none"],
  "rdd-release-version": ["version"],
  "rdd-rename-version": ["version"],
};

/**
 * A blank text is refused for the three creation placeholders and the real workshop's action, whose targets are not a Story (FR-012). A command that is about a Superstory already says so with its
 * path, so further text is optional (Story v3.1/005, FR-022); a new Story inside one is described.
 */
export const needsText = (kind: TargetKind, command?: CommandId): boolean => (kind === "superstory" ? command === "rdd-specify" : kind !== "story");

/** The text's bound in UTF-8 bytes, and the whole `dispatch` message's (PD-7). */
export const TEXT_BYTES = 16 * 1024;
export const DISPATCH_MESSAGE_BYTES = 24 * 1024;

const LONE_SURROGATE = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;
/** C0 other than tab and line feed, DEL and C1. */
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/;

export const utf8Bytes = (text: string): number => new TextEncoder().encode(text).length;

/** What a typed model id may look like in a `dispatch` message at all (Story v3/002); whether it is passed is the adapter's to say. The page checks it before sending, the server on receipt. */
// eslint-disable-next-line no-control-regex
export const TYPED_MODEL = /^[^\s\u0000-\u001f\u007f-\u009f]{1,256}$/u;

export type TextProblem = "too-long" | "invalid" | "control";

/** What makes a text one that is refused, never altered; `undefined` when it may be sent as it is. */
export function textProblem(text: string): TextProblem | undefined {
  if (text.length > TEXT_BYTES || utf8Bytes(text) > TEXT_BYTES) return "too-long";
  if (LONE_SURROGATE.test(text)) return "invalid";
  if (CONTROL.test(text)) return "control";
  return undefined;
}

export const isBlank = (text: string): boolean => text.trim() === "";
