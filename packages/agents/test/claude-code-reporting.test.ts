import { describe, expect, it } from "vitest";
import { AGENT_ADAPTERS, describeInvocation, describeSessionInvocation, findAgentAdapter } from "../src/index.js";
import type { AgentAdapter, SessionRequest } from "../src/index.js";

// Story v3/006, Slice 1: VC-01 (what a payload of Claude Code becomes) and VC-02 (what it is asked with). The payload shapes are those
// recorded from a real Claude Code 2.1.352 at the Story's Specify and Plan; ids and texts are invented.

const claude = findAgentAdapter("claude-code") as AgentAdapter;
const codex = findAgentAdapter("codex") as AgentAdapter;
const reporting = claude.reporting;
if (reporting === undefined) throw new Error("claude-code declares no reporting");
const parse = (payload: unknown) => reporting.parse(payload);

const SESSION = "0b8f1a52-5c3e-4a57-9d3b-2f7d6f0f7a11";
const TURN = "7f0c2f0a-9b7e-4c1d-8a55-1c2d3e4f5a6b";

const status = (context: Record<string, unknown>, rest: Record<string, unknown> = {}): Record<string, unknown> => ({
  session_id: SESSION,
  prompt_id: TURN,
  transcript_path: "/Users/someone/.claude/projects/x/secret.jsonl",
  cwd: "/Users/someone/project",
  model: { id: "claude-opus", display_name: "Opus" },
  workspace: { current_dir: "/Users/someone/project", project_dir: "/Users/someone/project" },
  version: "2.1.352",
  cost: { total_cost_usd: 1.25, total_duration_ms: 9597, total_api_duration_ms: 2300, total_lines_added: 3, total_lines_removed: 1 },
  context_window: { total_output_tokens: 900, current_usage: { input_tokens: 10, cache_read_input_tokens: 5 }, remaining_percentage: 5, ...context },
  rate_limits: { five_hour: { used_percentage: 71, resets_at: 1 } },
  ...rest,
});
const full = { used_percentage: 95, total_input_tokens: 380_000, context_window_size: 1_000_000 };
const hook = (event: string, rest: Record<string, unknown> = {}): Record<string, unknown> => ({ session_id: SESSION, prompt_id: TURN, transcript_path: "/x", cwd: "/y", hook_event_name: event, last_assistant_message: "private words", ...rest });
const measured = { kind: "measurement", session: SESSION, order: 9597, turn: TURN };

describe("a report of Claude Code as a measurement (VC-01)", () => {
  it("keeps the percentage Claude Code states, with tokens and window, and nothing else of the payload", () => {
    expect(parse(status(full))).toEqual({ ...measured, usage: { percent: 95, tokens: 380_000, window: 1_000_000 } });
  });

  it("never derives the percentage from tokens and window, and takes no cumulative, cost or limit figure (BR-1, BR-2)", () => {
    expect(parse(status({ used_percentage: 13, total_input_tokens: 50_000, context_window_size: 1_000_000 }))).toEqual({ ...measured, usage: { percent: 13, tokens: 50_000, window: 1_000_000 } });
    expect(parse(status({ total_input_tokens: 50_000, context_window_size: 1_000_000 }))).toEqual(measured);
  });

  it.each([
    ["no answer yet", { used_percentage: null, total_input_tokens: 0, context_window_size: 1_000_000 }],
    ["just compacted, as zeros", { used_percentage: 0, total_input_tokens: 0, context_window_size: 1_000_000 }],
    ["tokens are 0 whatever the percentage", { used_percentage: 12, total_input_tokens: 0, context_window_size: 1_000_000 }],
    ["no percentage", { total_input_tokens: 5_000, context_window_size: 1_000_000 }],
    ["a zero without a token count", { used_percentage: 0 }],
  ])("is empty, never 0%%: %s (AC-007)", (_name, context) => {
    expect(parse(status(context))).toEqual(measured);
  });

  it("keeps a true 0% that tokens support, rounds, and caps at 100", () => {
    const usage = (context: Record<string, unknown>): unknown => (parse(status(context)) as { usage?: unknown }).usage;
    expect(usage({ used_percentage: 0, total_input_tokens: 900, context_window_size: 1_000_000 })).toEqual({ percent: 0, tokens: 900, window: 1_000_000 });
    expect(usage({ used_percentage: 41.6 })).toEqual({ percent: 42 });
    expect(usage({ used_percentage: 137, total_input_tokens: 10, context_window_size: 20 })).toEqual({ percent: 100, tokens: 10, window: 20 });
  });

  it.each([
    ["no window", { total_input_tokens: 10 }],
    ["no tokens", { context_window_size: 10 }],
    ["tokens above the window", { total_input_tokens: 11, context_window_size: 10 }],
    ["a window of 0", { total_input_tokens: 5, context_window_size: 0 }],
    ["negative tokens", { total_input_tokens: -5, context_window_size: 10 }],
    ["fractional tokens", { total_input_tokens: 5.5, context_window_size: 10 }],
    ["tokens as text", { total_input_tokens: "5", context_window_size: 10 }],
  ])("leaves both figures out: %s", (_name, context) => {
    expect(parse(status({ used_percentage: 30, ...context }))).toEqual({ ...measured, usage: { percent: 30 } });
  });

  it("has no turn at launch, after a new session and after a resume", () => {
    const launch = { kind: "measurement", session: SESSION, order: 9597 };
    expect(parse(status({ used_percentage: null, total_input_tokens: 0 }, { prompt_id: undefined }))).toEqual(launch);
    expect(parse(status({ used_percentage: 2, total_input_tokens: 20_000, context_window_size: 1_000_000 }, { prompt_id: null }))).toEqual({ ...launch, usage: { percent: 2, tokens: 20_000, window: 1_000_000 } });
  });

  it("orders the reports of one session by its running time, also across a return to it (recorded clocks)", () => {
    const orders = [869, 5936, 9597].map((ms) => (parse(status(full, { cost: { total_duration_ms: ms } })) as { order: number }).order);
    expect(orders).toEqual([869, 5936, 9597]);
  });

  it.each([
    ["a negative percentage", status({ ...full, used_percentage: -1 })],
    ["a percentage as text", status({ ...full, used_percentage: "95" })],
    ["a percentage that is not finite", status({ ...full, used_percentage: Number.NaN })],
    ["no context figures", status(full, { context_window: undefined })],
    ["context figures of another type", status(full, { context_window: [95] })],
    ["no running time", status(full, { cost: {} })],
    ["no cost object", status(full, { cost: undefined })],
    ["a running time as text", status(full, { cost: { total_duration_ms: "1" } })],
    ["a negative running time", status(full, { cost: { total_duration_ms: -1 } })],
    ["no session", status(full, { session_id: undefined })],
    ["a session of another type", status(full, { session_id: 7 })],
    ["an oversized session", status(full, { session_id: "a".repeat(129) })],
    ["a session with other characters", status(full, { session_id: "a b" })],
    ["a turn of another type", status(full, { prompt_id: 7 })],
    ["an empty turn", status(full, { prompt_id: "" })],
    ["a subagent", status(full, { agent_id: "sub-1" })],
    ["null", null],
    ["text", "95"],
    ["a number", 95],
    ["a list", [status(full)]],
    ["an empty object", {}],
  ])("refuses %s (AC-014)", (_name, payload) => {
    expect(parse(payload)).toBeUndefined();
  });
});

describe("the events of Claude Code (VC-01)", () => {
  it("takes a session from its start, whatever started it", () => {
    for (const source of ["startup", "resume", "clear", "compact"]) expect(parse(hook("SessionStart", { source, prompt_id: undefined }))).toEqual({ kind: "session", session: SESSION });
  });

  it.each(["Stop", "StopFailure", "Interrupt"])("takes the end of a turn from %s, with no word of the conversation", (event) => {
    expect(parse(hook(event))).toEqual({ kind: "turn-ended", session: SESSION, turn: TURN });
  });

  it.each([
    ["an end without its turn", hook("Stop", { prompt_id: undefined })],
    ["an end of a subagent", hook("Stop", { agent_id: "sub-1" })],
    ["a session event of a subagent", hook("SessionStart", { agent_id: "sub-1" })],
    ["an end without its session", hook("Stop", { session_id: undefined })],
    ["another event", hook("UserPromptSubmit")],
    ["another event that carries figures", { ...status(full), hook_event_name: "PostToolUse" }],
    ["an event name of another type", hook("Stop", { hook_event_name: 7 })],
    ["a null event name", { ...status(full), hook_event_name: null }],
  ])("refuses %s", (_name, payload) => {
    expect(parse(payload)).toBeUndefined();
  });
});

describe("what Claude Code is asked with (VC-02; FR-017, D-4)", () => {
  const COMMAND = "{ /bin/cat '/tmp/a b/k' - | /usr/bin/nc -U '/tmp/a b/s'; } >/dev/null 2>&1; exit 0";

  it("is one session-only settings value with exactly the status line and the four events, each running the command given", () => {
    const [flag, value, ...more] = reporting.arguments(COMMAND);
    expect(flag).toBe("--settings");
    expect(more).toEqual([]);
    const background = [{ hooks: [{ type: "command", command: COMMAND, async: true, timeout: 5 }] }];
    expect(JSON.parse(value ?? "")).toEqual({
      statusLine: { type: "command", command: COMMAND },
      hooks: { SessionStart: background, Stop: background, StopFailure: background, Interrupt: background },
    });
  });

  const identity = { mode: "start" as const, id: "11111111-2222-4333-8444-555555555555" };
  const request: SessionRequest = { prompt: "/rdd-plan x", identity, model: "opus", effort: "high" };

  it("comes first, before every other argument of the session, and changes none of them", () => {
    const without = describeSessionInvocation(claude, request);
    const extra = reporting.arguments(COMMAND);
    expect(describeSessionInvocation(claude, { ...request, reporting: extra })).toEqual({ executable: "claude", arguments: [...extra, ...(without?.arguments ?? [])] });
    expect(describeSessionInvocation(claude, { ...request, reporting: [] })).toEqual(without);
    expect(JSON.stringify(without)).not.toContain("settings");
  });

  it("is never part of an invocation that did not ask for it: `rdd agent` starts what it always started", () => {
    expect(describeInvocation(claude)).toEqual({ executable: "claude", arguments: [] });
    expect(describeInvocation(claude, "/rdd-plan x")).toEqual({ executable: "claude", arguments: ["--", "/rdd-plan x"] });
  });

  it("is declared by Claude Code alone: Codex has none and its arguments are what they were (FR-019, AC-019)", () => {
    expect(AGENT_ADAPTERS.filter((adapter) => adapter.reporting !== undefined).map((adapter) => adapter.id)).toEqual(["claude-code"]);
    expect(codex.reporting).toBeUndefined();
    expect(describeSessionInvocation(codex, { prompt: "$x y", effort: "high", modelId: "gpt-x" })).toEqual({ executable: "codex", arguments: ["--no-daemon", "-c", "model_reasoning_effort=high", "--model=gpt-x", "--", "$x y"] });
  });

  it("places a reporting agent's arguments after its fixed ones", () => {
    const agent = { executable: "other", invocation: { fixedArguments: ["--fixed"], promptPrefix: ["--"], refusePrompt: () => undefined } };
    expect(describeSessionInvocation(agent, { prompt: "p q", reporting: ["--report", "x"] })?.arguments).toEqual(["--fixed", "--report", "x", "--", "p q"]);
  });
});
