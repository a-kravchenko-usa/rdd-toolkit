import type { ContextUsage, ReportFact } from "./contract.js";

// Story v3/006 (FR-017, decision D-4; plan §1.3): how Claude Code is asked to report its context for one session, and how a report
// becomes a neutral fact. Pure. The figures come from the data Claude Code gives its status line command, and the turns from its hooks;
// a report is matched to its turn by Claude Code's own ids. Verified against a real Claude Code 2.1.352, and to be verified again before
// another version is stated as supported. Anything unexpected is not a fact: the indicator then disappears and nothing else changes.

/** The session event, and the three ways a turn ends. Only these are asked for. */
const SESSION_EVENT = "SessionStart";
const TURN_END_EVENTS: readonly string[] = ["Stop", "StopFailure", "Interrupt"];

/** How long Claude Code lets a hook run, in seconds. */
const HOOK_SECONDS = 5;

/**
 * The session-only settings value: exactly the status line and four hooks, nothing else (decision D-4, exception E-3). A hook runs in the
 * background, so that it neither delays a turn nor shows in Claude Code's interface. No file is written, and the user's own hooks still run.
 */
export function reportingArguments(command: string): readonly string[] {
  const hook = [{ hooks: [{ type: "command", command, async: true, timeout: HOOK_SECONDS }] }];
  return ["--settings", JSON.stringify({ statusLine: { type: "command", command }, hooks: Object.fromEntries([SESSION_EVENT, ...TURN_END_EVENTS].map((event) => [event, hook])) })];
}

/** The ids Claude Code gives its sessions and turns: bounded, so that nothing large or unexpected is held. */
const ID = /^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/;

const isId = (value: unknown): value is string => typeof value === "string" && ID.test(value);
const isNumber = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);
const isAbsent = (value: unknown): value is null | undefined => value === undefined || value === null;
const objectOf = (value: unknown): Readonly<Record<string, unknown>> | undefined =>
  typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : undefined;

/** The figures of a report: `"empty"` when Claude Code has none yet, `undefined` when they are not valid. */
function usageOf(context: Readonly<Record<string, unknown>>): ContextUsage | "empty" | undefined {
  const { used_percentage: percentage, total_input_tokens: tokens, context_window_size: window } = context;
  if (isAbsent(percentage) || tokens === 0) return "empty";
  if (!isNumber(percentage) || percentage < 0) return undefined;
  // A zero that no token count supports is not known to be a measurement, and absence is never shown as 0%
  if (percentage === 0 && isAbsent(tokens)) return "empty";
  const percent = Math.min(100, Math.round(percentage));
  // Together or not at all, so that the two figures always describe the same thing
  const paired = Number.isSafeInteger(tokens) && Number.isSafeInteger(window) && (tokens as number) > 0 && (window as number) >= (tokens as number);
  return paired ? { percent, tokens: tokens as number, window: window as number } : { percent };
}

/** One payload of Claude Code as a fact. Everything in it but the fields named here is ignored and never kept. */
export function parseReport(payload: unknown): ReportFact | undefined {
  const record = objectOf(payload);
  // `agent_id` marks an event of a subagent, whose context is not the session's
  if (record === undefined || !isAbsent(record["agent_id"])) return undefined;
  const { session_id: session, prompt_id: turn, hook_event_name: event } = record;
  if (!isId(session)) return undefined;
  if (event === SESSION_EVENT) return { kind: "session", session };
  if (event !== undefined) return typeof event === "string" && TURN_END_EVENTS.includes(event) && isId(turn) ? { kind: "turn-ended", session, turn } : undefined;

  const context = objectOf(record["context_window"]);
  const order = objectOf(record["cost"])?.["total_duration_ms"];
  // Without the session's running time the report's age cannot be known
  if (context === undefined || !isNumber(order) || order < 0 || (!isAbsent(turn) && !isId(turn))) return undefined;
  const usage = usageOf(context);
  if (usage === undefined) return undefined;
  return { kind: "measurement", session, order, ...(isAbsent(turn) ? {} : { turn }), ...(usage === "empty" ? {} : { usage }) };
}
