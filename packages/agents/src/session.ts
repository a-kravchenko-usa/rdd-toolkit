import { isRddFailure, readProjectManifest } from "@rdd-toolkit/core";
import type { AgentAdapter } from "./contract.js";
import { describeInvocation } from "./contract.js";
import { detectAgent } from "./detection.js";
import type { DetectionOptions } from "./detection.js";
import { hasControllingTerminal, startAgentProcess } from "./process.js";
import type { AgentProcess } from "./process.js";
import { AGENT_ADAPTERS, findAgentAdapter, listAgentAdapters } from "./registry.js";

export type InterruptionSignal = "SIGINT" | "SIGTERM";

/** Where the session learns of the signals the Toolkit receives. The listener is called for every one. */
export interface SignalSource {
  subscribe(listener: (signal: InterruptionSignal) => void): void;
}

export interface AgentSessionOptions {
  /** The canonical absolute project root: the agent's working directory. */
  root: string;
  id: string;
  /** The initial prompt, passed as exactly one argument. Absent means start without one. */
  prompt?: string;
  /** The adapters. Defaults to the shipped registry; the test seam. */
  adapters?: readonly AgentAdapter[];
  /** The interruption signals the Toolkit receives from the moment the session begins. Without it, none is observed. */
  signals?: SignalSource;
  /** Test seams for the detection that precedes the start. */
  searchPath?: string;
  timeLimitMs?: number;
  graceMs?: number;
  /** Test seam: whether the Toolkit has a controlling terminal. Defaults to opening `/dev/tty`. */
  controllingTerminal?: () => boolean | Promise<boolean>;
  /** Test seams that run at the two points where a signal can arrive between the last check and the start. */
  hooks?: {
    /** Runs after detection, immediately before the last check for a received signal. */
    beforeStartCheck?: () => void;
    /** Runs after that check, immediately before the agent is started. */
    beforeStart?: () => void;
  };
}

export type AgentSessionResult =
  /** The request is malformed (an unknown id, an empty or refused prompt). Nothing was read or started. */
  | { status: "usage"; message: string }
  /** A valid request that cannot be fulfilled. Nothing was started. */
  | { status: "refused"; message: string }
  /** A signal arrived before the agent was started: nothing was started and any version query was ended (C-11). */
  | { status: "interrupted"; displayName: string; signal: InterruptionSignal }
  /**
   * The agent was started and ended. `exitCode` is `null` when a signal ended it. `interruptedBy`
   * is the first signal the Toolkit received while the agent ran (C-7).
   */
  | { status: "ended"; displayName: string; exitCode: number | null; signal: NodeJS.Signals | null; interruptedBy?: InterruptionSignal }
  /** The agent could not be started although it was found. */
  | { status: "failed"; message: string };

/**
 * FR-018, FR-019: starts an agent in an initialized project. It checks, in this order and
 * before starting anything: the id, the prompt, the project and its manifest, the integration
 * and the agent's availability. It repairs nothing, checks no installed file, and reads and
 * writes nothing of the agent's.
 *
 * Signals (plan §1.6, D-5, C-11): from the moment the manifest is read, every SIGINT and
 * SIGTERM is recorded. One that arrives before the agent starts ends any version query, starts
 * nothing and ends the run as interrupted. Once the agent runs, the session never ends before it
 * and never forces it: SIGTERM is relayed once; SIGINT is relayed once only when the Toolkit has
 * no controlling terminal, because with one the terminal has already delivered it to the agent
 * (it shares the Toolkit's foreground process group).
 */
export async function startAgentSession(options: AgentSessionOptions): Promise<AgentSessionResult> {
  const adapters = options.adapters ?? AGENT_ADAPTERS;
  const adapter = findAgentAdapter(options.id, adapters);
  if (adapter === undefined) {
    const supported = listAgentAdapters(adapters).map((a) => a.id).join(", ");
    return { status: "usage", message: `unknown integration id ${JSON.stringify(options.id)}; supported: ${supported}` };
  }
  if (options.prompt === "") return { status: "usage", message: 'option "--prompt" requires a non-empty prompt' };
  if (options.prompt !== undefined) {
    const reason = adapter.invocation.refusePrompt(options.prompt);
    if (reason !== undefined) return { status: "usage", message: reason };
  }

  // Every signal from here on is recorded; before the start it also aborts the detection.
  const received: InterruptionSignal[] = [];
  const detectionAbort = new AbortController();
  const started: { agent?: AgentProcess } = {};
  let relays = Promise.resolve();
  const onSignal = (signal: InterruptionSignal): void => {
    received.push(signal);
    const running = started.agent;
    if (running === undefined) {
      detectionAbort.abort();
      return;
    }
    relays = relays.then(async () => {
      if (signal === "SIGTERM" || !(await (options.controllingTerminal ?? hasControllingTerminal)())) running.send(signal);
    });
  };
  options.signals?.subscribe(onSignal);
  const interrupted = (): AgentSessionResult | undefined => {
    const first = received[0];
    return first === undefined ? undefined : { status: "interrupted", displayName: adapter.displayName, signal: first };
  };

  let reading;
  try {
    reading = await readProjectManifest(options.root);
  } catch (error) {
    if (isRddFailure(error) && error.category === "operational") return interrupted() ?? { status: "refused", message: error.message };
    throw error;
  }
  const early = interrupted();
  if (early !== undefined) return early;
  if (reading.status === "absent") return { status: "refused", message: "the working directory is not an initialized RDD project" };
  if (!reading.manifest.integrations.some((i) => i.id === adapter.id)) {
    return { status: "refused", message: `the project was initialized without the ${adapter.id} integration` };
  }

  const detectionOptions: DetectionOptions = {
    adapters,
    signal: detectionAbort.signal,
    ...(options.searchPath === undefined ? {} : { searchPath: options.searchPath }),
    ...(options.timeLimitMs === undefined ? {} : { timeLimitMs: options.timeLimitMs }),
    ...(options.graceMs === undefined ? {} : { graceMs: options.graceMs }),
  };
  const detection = await detectAgent(adapter, detectionOptions);
  options.hooks?.beforeStartCheck?.();
  const afterDetection = interrupted();
  if (afterDetection !== undefined) return afterDetection;
  if (detection.state === "interrupted") return { status: "refused", message: `${adapter.displayName} detection was interrupted` };
  if (detection.state !== "available") return { status: "refused", message: `${adapter.displayName} is not available: ${detection.reason}` };

  // The last check before the start. The start itself is synchronous, so a signal can only be handled after the child exists.
  const invocation = describeInvocation(adapter, options.prompt);
  options.hooks?.beforeStart?.();
  const agent = startAgentProcess(detection.executable, invocation.arguments, { cwd: options.root, argv0: adapter.executable });

  started.agent = agent;
  const result = await agent.result;
  await relays;
  if (result.kind === "spawn-error") return { status: "failed", message: `cannot start ${adapter.displayName}: ${result.code}` };
  const interruptedBy = received[0];
  return {
    status: "ended",
    displayName: adapter.displayName,
    exitCode: result.exitCode,
    signal: result.signal,
    ...(interruptedBy === undefined ? {} : { interruptedBy }),
  };
}
