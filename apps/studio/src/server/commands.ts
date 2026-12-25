import crypto from "node:crypto";
import { lstat, realpath } from "node:fs/promises";
import path from "node:path";
import { AGENT_ADAPTERS, composeCommand, describeSessionInvocation, detectAgent, findAgentAdapter, offeredAgent, runAgentCommand } from "@rdd-toolkit/agents";
import type { AgentAdapter, CommandLocation } from "@rdd-toolkit/agents";
import { readProjectManifest } from "@rdd-toolkit/core";
import { COMMAND_IDS, isBlank, needsText, textProblem } from "@rdd-toolkit/agents";
import type { CommandId } from "@rdd-toolkit/agents";
import { ONGOING_SEGMENTS, STORIES_LEVEL, carriedVersion, isNestedPath, targetSegments } from "@rdd-toolkit/core";
import { ConversationBook } from "./conversations.js";
import type { Conversation } from "./conversations.js";
import type { AgentItem, CommandsMessage, DispatchMessage, DispatchResult, PreviewMessage, PreviewResult, RefusalClass, RenameMessage, RenameRefusal, RenameResult, Target, UnavailableCommands } from "./commands-protocol.js";
import { DEFAULT_INTERVALS } from "./observation/types.js";
import type { Scheduler } from "./observation/types.js";
import { readRecordedFolder, readVersionStatus } from "./records.js";
import type { ContextReporting, ReportingSlot } from "./reporting/index.js";
import { terminalNameOf } from "./terminal/protocol.js";
import type { TerminalRegistry } from "./terminal/registry.js";

// What the protocol and the conversation book need of the command contract, through this module, which alone imports the Agents package.
export { COMMAND_TARGETS, DISPATCH_MESSAGE_BYTES, TEXT_BYTES, TYPED_MODEL, isCommandId, utf8Bytes } from "@rdd-toolkit/agents";
export type { CommandId, ContextUsage, ReportFact } from "@rdd-toolkit/agents";

// The command dispatch (Story v2/010, plan section 2.3): which of this Story's commands the project's recorded agent integration can be
// asked to run, what a command's text becomes, and the start of that agent in a terminal of its own. It is the ONE Studio module that
// imports the Agents package: the integration, the prompt, the arguments and the agent's detection are the adapter's and that package's,
// never a copy here. It parses no Skill and opens none (a Skill's presence is all that is asked), writes no file, ends no session, holds
// no guidance about stages (no dispatch is refused on one, UD-1) and names no model, effort or flag.

/** Test seams of the command dispatch. The shipped command passes none. */
export interface CommandHooks {
  /** Other adapters than the shipped registry. */
  adapters?: readonly AgentAdapter[];
  /** The agent's search path. Absent, detection uses the environment's `PATH`, as `rdd agent` does. A test always sets it (VC-18). */
  searchPath?: string;
  /** How long the agent's version query may take. */
  timeLimitMs?: number;
  /** The pause between periodic readings. */
  periodMs?: number;
  scheduler?: Scheduler;
  /** The reading of a version's recorded status. */
  versionStatus?: (root: string, versionPath: string) => Promise<string | undefined>;
  /** How long an agent's name change command may take, and how long it is given to end after that (Story v3/007). */
  renameLimitMs?: number;
  renameGraceMs?: number;
  /** Switches the dispatch off: nothing is read or sent, and its messages are refused (a harness that tests other parts of the channel). */
  disabled?: boolean;
}

export interface CommandOptions {
  /** The instance's canonical project root. */
  readonly root: string;
  readonly registry: TerminalRegistry;
  /** The instance's context reporting (Story v3/006). Absent, no agent is asked to report. */
  readonly reporting?: ContextReporting | undefined;
  readonly hooks?: CommandHooks | undefined;
}

/** What a dispatching connection is told, and, when a terminal started, its session. */
export type Respond = (result: DispatchResult, session?: string) => void;

interface Read {
  readonly message: CommandsMessage;
  /** The adapters of the recorded integrations that have one, by id. Empty when no command can be offered at all. */
  readonly adapters: ReadonlyMap<string, AgentAdapter>;
  /** Per integration, the recorded project-relative path of each command's Skill file, whether or not the file is there now (Story v3/002). */
  readonly skills: ReadonlyMap<string, ReadonlyMap<CommandId, string>>;
}

const defaultScheduler: Scheduler = {
  set(callback, ms) {
    const timer = setTimeout(callback, ms);
    timer.unref();
    return timer;
  },
  clear(handle) {
    clearTimeout(handle as NodeJS.Timeout);
  },
};

const IN_DEVELOPMENT = "In Development";
const RELEASED = "Released";

/** Whether the text of a New Story in a Superstory names that Superstory and then says something: which part, or what the Story is (Story v3.1/005, plan 5.2). */
const namesNewPart = (text: string, superstory: string): boolean => {
  const start = `--superstory ${superstory}`;
  return text.startsWith(start) && /^\s+\S/.test(text.slice(start.length));
};

/** Story v3/007: the time an agent's name change command is given, and the grace after it. A name change is one file write: far less than this. */
const RENAME_LIMIT_MS = 15_000;
const RENAME_GRACE_MS = 1_000;

const directory = async (absolute: string): Promise<boolean> => (await lstat(absolute)).isDirectory();

export class CommandService {
  readonly #root: string;
  readonly #registry: TerminalRegistry;
  readonly #reporting: ContextReporting | undefined;
  readonly #adapters: readonly AgentAdapter[];
  readonly #hooks: CommandHooks;
  readonly #scheduler: Scheduler;
  readonly #listeners = new Set<(message: CommandsMessage) => void>();
  readonly #disposal = new AbortController();
  /** The conversations this instance started (FR-013): a change of one is a change of the list the pages hold. */
  readonly #book = new ConversationBook(() => this.#republish());
  /** The last reading, and what was last told of it. */
  #reading: Read | undefined;
  #last: { message: CommandsMessage; text: string; adapters: ReadonlyMap<string, AgentAdapter>; skills: Read["skills"] } | undefined;
  /** The integration a command was last sent to: this instance's own fact, in memory only (Story v3/002, FR-014). */
  #lastAgent: string | null = null;
  #first: Promise<void> | undefined;
  #refreshing = false;
  #again = false;
  #timer: unknown;

  constructor(options: CommandOptions) {
    this.#root = options.root;
    this.#registry = options.registry;
    this.#reporting = options.reporting;
    this.#hooks = options.hooks ?? {};
    this.#adapters = this.#hooks.adapters ?? AGENT_ADAPTERS;
    this.#scheduler = this.#hooks.scheduler ?? defaultScheduler;
  }

  /** The first reading and the periodic ones. */
  start(): void {
    if (this.#first !== undefined || this.#disposal.signal.aborted) return;
    this.#first = this.#refresh().then(() => undefined);
    this.#arm();
  }

  dispose(): void {
    this.#disposal.abort();
    if (this.#timer !== undefined) this.#scheduler.clear(this.#timer);
    this.#timer = undefined;
    this.#listeners.clear();
  }

  /** The last message sent, for a connection that authenticates later. */
  message(): CommandsMessage | undefined {
    return this.#last?.message;
  }

  /** Calls `listener` with each new `commands` message. */
  subscribe(listener: (message: CommandsMessage) => void): () => void {
    this.#listeners.add(listener);
    return () => void this.#listeners.delete(listener);
  }

  /** The observed project changed: what it records about the commands may have. */
  notice(): void {
    if (this.#first !== undefined) void this.#refresh();
  }

  /** FR-003: the command text that the named agent's adapter composes for `text`, or its reason to refuse it. Nothing else composes it. */
  async preview(message: PreviewMessage): Promise<PreviewResult> {
    const { request, revision, command, text } = message;
    await this.#first;
    const answer = { type: "preview-result", request, revision } as const;
    const adapter = this.#last?.adapters.get(message.agent);
    if (adapter === undefined) {
      const current = this.#last?.message;
      return { ...answer, outcome: "refused", reason: current?.status === "unavailable" ? current.reason : current?.status === "available" ? "command-unavailable" : "manifest-unreadable" };
    }
    return { ...answer, ...composeCommand(adapter.invocation, command, text, this.#location(this.#last?.skills, message.agent, command)) };
  }

  /**
   * Story v3/007 (FR-006 to FR-010): renames one of the conversations this instance started, with the agent's own command declared by its adapter, as one short process that ends with
   * the operation. Everything is checked again here from the instance's own facts: the adapter declares a name change, the name follows the rule, and the conversation is known, of that
   * agent, has ended and is neither being continued nor being renamed. The name is shown only after the agent said that it stored exactly that name. It never rejects: every
   * outcome is told to `respond`; it ends no session, signals nothing but its own command, and makes no model request (the command is the agent's local one).
   */
  async nameSession(message: RenameMessage, respond: (result: RenameResult) => void): Promise<void> {
    const { request } = message;
    const refuse = (reason: RenameRefusal): void => respond({ type: "session-name-result", request, outcome: "refused", reason });
    let begun: string | undefined;
    try {
      await this.#first;
      const adapter = this.#last?.adapters.get(message.agent);
      const naming = adapter?.invocation.sessionRename;
      if (adapter === undefined || naming === undefined) return refuse("name-unsupported");
      if (terminalNameOf(message.name) !== message.name) return refuse("name");
      const taken = this.#book.beginRename(message.conversation, adapter.id);
      if (!taken.ok) return refuse(taken.reason);
      begun = message.conversation;
      const detection = await detectAgent(adapter, {
        signal: this.#disposal.signal,
        ...(this.#hooks.searchPath === undefined ? {} : { searchPath: this.#hooks.searchPath }),
        ...(this.#hooks.timeLimitMs === undefined ? {} : { timeLimitMs: this.#hooks.timeLimitMs }),
      });
      if (detection.state === "interrupted") return refuse("shutting-down");
      if (detection.state !== "available") return refuse(detection.state === "not-found" ? "agent-not-found" : "agent-not-usable");
      const result = await runAgentCommand(detection.executable, naming.arguments(taken.conversation.identity as string, message.name), {
        cwd: this.#root,
        signal: this.#disposal.signal,
        timeLimitMs: this.#hooks.renameLimitMs ?? RENAME_LIMIT_MS,
        graceMs: this.#hooks.renameGraceMs ?? RENAME_GRACE_MS,
      });
      switch (result.kind) {
        case "timeout":
          return refuse("timeout");
        case "aborted":
          return refuse("shutting-down");
        case "spawn-error":
          return refuse("failed");
        case "ended":
          if (result.exitCode !== 0 || !naming.confirmed(Buffer.from(result.output).toString("utf8"), message.name)) return refuse("failed");
          this.#book.renamed(message.conversation, message.name);
          respond({ type: "session-name-result", request, outcome: "renamed" });
          return;
      }
    } catch {
      refuse("failed");
    } finally {
      if (begun !== undefined) this.#book.endRename(begun);
    }
  }

  /** Where `command`'s Skill is recorded for the integration `agent`, for an adapter whose command text names it. */
  #location(skills: Read["skills"] | undefined, agent: string, command: CommandId): CommandLocation | undefined {
    const skillPath = skills?.get(agent)?.get(command);
    return skillPath === undefined ? undefined : { root: this.#root, skillPath };
  }

  /**
   * FR-015 to FR-018: checks everything again from the project and the instance's own facts, then starts the agent in a new terminal.
   * It runs to its end whatever happens to the page that asked. It never rejects: every outcome is told to `respond`.
   */
  async dispatch(message: DispatchMessage, respond: Respond): Promise<void> {
    const { request } = message;
    let answered = false;
    const refuse = (reason: RefusalClass): void => {
      if (!answered) respond({ type: "dispatch-result", request, outcome: "refused", reason });
      answered = true;
    };
    try {
      const reason = await this.#start(message, (result, session) => {
        answered = true;
        respond(result, session);
      });
      if (reason !== undefined) refuse(reason);
    } catch {
      refuse("start-failed");
    }
  }

  /** The ordered checks of a dispatch. Answers the refusal class, or `undefined` once the started result was told. */
  async #start(message: DispatchMessage, respond: Respond): Promise<RefusalClass | undefined> {
    const { target, destination } = message;
    if (this.#registry.shuttingDown) return "shutting-down";
    await this.#registry.ready;
    if (this.#registry.availability?.available === false) return "terminals-unavailable";
    if (!(await this.#observed(target))) return "target-gone";
    // A running conversation is reserved by nothing: the command is typed into its terminal in one synchronous step, once everything else is checked.
    if (destination.kind === "new" || destination.kind === "running") return this.#checked(message, respond, undefined);
    // Reserved in one synchronous step, held through the remaining checks and the start, and released when nothing was started.
    if (!(await this.#refresh()).adapters.has(message.agent)) return "command-unavailable";
    const reservation = this.#book.reserve(destination.conversation, message.agent);
    if (!reservation.ok) return reservation.reason;
    let started = false;
    try {
      const reason = await this.#checked(message, respond, reservation.conversation);
      started = reason === undefined;
      return reason;
    } finally {
      if (!started) this.#book.unreserve(reservation.conversation.id);
    }
  }

  /** The checks a dispatch makes once its destination is settled, and the start: a new conversation, or `continued`'s. */
  async #checked(message: DispatchMessage, respond: Respond, continued: Conversation | undefined): Promise<RefusalClass | undefined> {
    const { command, target, destination, text } = message;
    if (target.kind === STORIES_LEVEL || target.kind === "version") {
      // Read from disk now: a delivered reading is never enough for this decision (FR-005; Story v2/011, PD-2: a release is recorded, and by Story v3.1.1/004 a defect reported, only for a version in development).
      const segments = targetSegments(target.kind, target.path as string) as readonly string[];
      const status = await (this.#hooks.versionStatus ?? readVersionStatus)(this.#root, segments.slice(0, 3).join("/"));
      if (status !== IN_DEVELOPMENT) return status === undefined ? "version-unreadable" : "version-not-in-development";
    }
    if (target.kind === "story") {
      // What the folder is now, from the records on disk (Story v3.1/005, FR-026). A nested Story is one only while its Superstory reads as one; for an ordinary Story, records that cannot be read
      // refuse nothing, as before.
      const recorded = await readRecordedFolder(this.#root, target.path as string);
      if (isNestedPath(target.path as string) ? recorded?.nested !== true : recorded?.kind === "superstory") return "target-changed";
    }
    if (target.kind === "superstory") {
      const recorded = await readRecordedFolder(this.#root, target.path as string);
      if (recorded?.kind !== "superstory") return "target-changed";
      if (command === "rdd-specify") {
        // a new Story in it: only in a version recorded In Development, and never without saying which (FR-023, FR-024)
        if (recorded.versionStatus !== IN_DEVELOPMENT) return recorded.versionStatus === undefined ? "version-unreadable" : "version-not-in-development";
        if (!namesNewPart(text, target.path as string)) return "blank";
      } else if (recorded.versionStatus === RELEASED) return "version-not-in-development";
    }
    const read = await this.#refresh();
    // The agent the user named, and no other: one that is no longer offered is a refusal, never a substitution (Story v3/002, FR-014).
    const adapter = read.adapters.get(message.agent);
    const offered = read.message.status === "available" ? read.message.agents.find((item) => item.id === message.agent) : undefined;
    if (adapter === undefined || offered === undefined) return "command-unavailable";
    const item = offered.commands.find((candidate) => candidate.id === command);
    if (item?.available !== true) return item?.reason === "not-supported" ? "prompt-refused" : "command-unavailable";
    if (textProblem(text) !== undefined) return "text";
    // a text that is only the version's path its letter carries describes nothing (Story v3.1.1/004, FR-007)
    if (needsText(target.kind, command) && (isBlank(text) || text.trim() === carriedVersion(command, target.kind, target.path))) return "blank";
    // A continued conversation is given no model and no effort: it keeps the agent's own.
    const { model, effort } = destination.kind === "new" ? destination : { model: null, effort: null };
    if (destination.kind === "running" && (model !== null || effort !== null)) return "choice";
    const modelId = destination.kind === "new" ? destination.modelId : undefined;
    const declared = adapter.invocation.sessionChoices;
    if ((model !== null && declared?.models.some((choice) => choice.id === model) !== true) || (effort !== null && declared?.efforts.some((choice) => choice.id === effort) !== true)) return "choice";
    if (modelId !== undefined && (model !== null || adapter.invocation.modelInput?.arguments(modelId) === undefined)) return "choice";
    const prompt = adapter.invocation.commandPrompt?.(command, text, this.#location(read.skills, message.agent, command));
    if (prompt === undefined || adapter.invocation.refusePrompt(prompt) !== undefined) return "prompt-refused";
    // The agent already runs: no detection, no new terminal, no new process. What the agent does with the input is its own (Studio never asks whether it is busy).
    if (destination.kind === "running") return this.#typed(message, adapter.id, prompt, respond);
    const detection = await detectAgent(adapter, {
      signal: this.#disposal.signal,
      ...(this.#hooks.searchPath === undefined ? {} : { searchPath: this.#hooks.searchPath }),
      ...(this.#hooks.timeLimitMs === undefined ? {} : { timeLimitMs: this.#hooks.timeLimitMs }),
    });
    if (detection.state === "interrupted") return "shutting-down";
    if (detection.state !== "available") return detection.state === "not-found" ? "agent-not-found" : "agent-not-usable";
    if (continued !== undefined && (continued.agent !== adapter.id || adapter.invocation.sessionIdentity === undefined)) return "conversation-unknown";
    const identity =
      adapter.invocation.sessionIdentity === undefined ? undefined : continued === undefined ? { mode: "start" as const, id: crypto.randomUUID() } : continued.identity === undefined ? undefined : { mode: "resume" as const, id: continued.identity };
    if (continued !== undefined && identity === undefined) return "conversation-unknown";
    const reporting = await this.#reportingOf(adapter);
    const invocation = describeSessionInvocation(adapter, { prompt, ...(reporting === undefined ? {} : { reporting: reporting.arguments }), ...(identity === undefined ? {} : { identity }), ...(model === null ? {} : { model }), ...(modelId === undefined ? {} : { modelId }), ...(effort === null ? {} : { effort }) });
    if (invocation === undefined) {
      reporting?.slot.revoke();
      return "choice";
    }
    const outcome = await this.#registry.create(message.cols, message.rows, { executable: detection.executable, arguments: invocation.arguments, started: command, details: { agent: adapter.id, ...(target.path === null ? {} : { target: target.path }), ...(target.kind === "superstory" ? { targetKind: target.kind } : {}), ...(effort === null ? {} : { effort }), ...(continued === undefined ? {} : { resumed: true }), ...(adapter.invocation.imageAttachment === undefined ? {} : { imageDelivery: adapter.invocation.imageAttachment.delivery }) } }, (session) => {
      reporting?.slot.bind(session.id);
      respond(
        {
          type: "dispatch-result",
          request: message.request,
          outcome: "started",
          session: session.id,
          label: session.label,
          agent: adapter.id,
          command,
          ...(model === null ? {} : { model }),
          ...(modelId === undefined ? {} : { modelId }),
          ...(effort === null ? {} : { effort }),
          continued: continued !== undefined,
        },
        session.id,
      );
      // Recorded in the step that adds the terminal, so that no page can see it without its conversation.
      if (continued !== undefined) this.#book.continued(continued.id, command, session);
      else this.#book.add(adapter.id, identity?.id, command, session);
      if (this.#lastAgent !== adapter.id) {
        this.#lastAgent = adapter.id;
        this.#republish();
      }
    });
    if (outcome.outcome !== "created") reporting?.slot.revoke();
    switch (outcome.outcome) {
      case "created":
        return undefined;
      case "limit":
      case "shutting-down":
        return outcome.outcome;
      case "unavailable":
        return "terminals-unavailable";
      case "failed":
        return "start-failed";
    }
  }

  /**
   * The composed prompt goes to the terminal of a conversation that still runs, through the session's own input (the path of the user's keystrokes): bracketed as a paste when the program
   * asked for that, so that its line breaks stay in the text, then Enter. Synchronous from the check that the conversation still runs to the write, so that one that ended meanwhile is
   * refused, and never replaced by a new one.
   */
  #typed(message: DispatchMessage, agent: string, prompt: string, respond: Respond): RefusalClass | undefined {
    if (message.destination.kind !== "running") return "conversation-unknown";
    const found = this.#book.running(message.destination.conversation, agent);
    if (!found.ok) return found.reason;
    const session = this.#registry.get(found.session);
    if (session === undefined) return "conversation-ended";
    const written = session.write(session.bracketedPaste ? `\x1b[200~${prompt}\x1b[201~\r` : `${prompt}\r`);
    if (!written.ok) return written.reason === "ended" ? "conversation-ended" : "start-failed";
    respond({ type: "dispatch-result", request: message.request, outcome: "delivered", session: session.id, label: session.label, agent, command: message.command }, session.id);
    return undefined;
  }

  /**
   * Story v3/006 (FR-016, FR-018, NFR-4): a way for the agent about to be started to report its context, when its adapter declares one and
   * says that the user's own configuration leaves room for it. Whatever is missing or fails, the agent starts as it would without it.
   */
  async #reportingOf(adapter: AgentAdapter): Promise<{ slot: ReportingSlot; arguments: readonly string[] } | undefined> {
    const { reporting } = adapter;
    if (reporting === undefined || this.#reporting === undefined) return undefined;
    let slot: ReportingSlot | undefined;
    try {
      if (!(await reporting.available(this.#root))) return undefined;
      slot = await this.#reporting.slot((payload) => reporting.parse(payload));
      return slot === undefined ? undefined : { slot, arguments: reporting.arguments(slot.command) };
    } catch {
      slot?.revoke();
      return undefined;
    }
  }

  /**
   * Whether the target is there now, as directories and never through a link, inside the root: Ongoing for a command with no target;
   * otherwise every folder on the way, and the version's own hub, which is what makes its folder a version (Story v2/009, SD-3).
   */
  async #observed(target: Target): Promise<boolean> {
    const segments = target.kind === "none" ? ONGOING_SEGMENTS : targetSegments(target.kind, target.path as string);
    if (segments === undefined) return false;
    try {
      for (let length = 1; length <= segments.length; length++) if (!(await directory(path.join(this.#root, ...segments.slice(0, length))))) return false;
      if (target.kind === "none") return true;
      const version = segments[2] as string;
      return (await lstat(path.join(this.#root, ...segments.slice(0, 3), `${version}.md`))).isFile();
    } catch {
      return false;
    }
  }

  // Availability (FR-002) -----------------------------------------------------------------------------------------------------------------

  /** Whether the recorded Skill file `recorded` is a regular file inside the project now. It is never opened. */
  async #installed(recorded: string | undefined): Promise<boolean> {
    if (recorded === undefined) return false;
    const file = path.join(this.#root, ...recorded.split("/"));
    try {
      return (await lstat(file)).isFile() && (await realpath(file)).startsWith(this.#root + path.sep);
    } catch {
      return false;
    }
  }

  async #read(): Promise<Read> {
    const unavailable = (reason: UnavailableCommands): Read => ({ message: { type: "commands", status: "unavailable", reason }, adapters: new Map(), skills: new Map() });
    let reading;
    try {
      reading = await readProjectManifest(this.#root);
    } catch {
      return unavailable("manifest-unreadable");
    }
    if (reading.status === "absent") return unavailable("not-initialized");
    const { integrations } = reading.manifest;
    if (integrations.length === 0) return unavailable("no-integration");
    // Every recorded integration that has an adapter is offered, each with its own Skills and its own declarations (Story v3/002, FR-013).
    const adapters = new Map<string, AgentAdapter>();
    const agents: AgentItem[] = [];
    const skills = new Map<string, ReadonlyMap<CommandId, string>>();
    for (const record of integrations) {
      const adapter = findAgentAdapter(record.id, this.#adapters);
      if (adapter === undefined) continue;
      adapters.set(adapter.id, adapter);
      const recorded = new Map<CommandId, string>();
      for (const id of COMMAND_IDS) {
        const resource = record.resources.find((entry) => entry.kind === "skill" && entry.path.endsWith(`/${id}/SKILL.md`));
        if (resource !== undefined) recorded.set(id, resource.path);
      }
      skills.set(adapter.id, recorded);
      agents.push(await this.#offered(adapter, recorded));
    }
    if (agents.length === 0) return unavailable("integration-unregistered");
    return { adapters, skills, message: { type: "commands", status: "available", agents, lastAgent: null, conversations: [] } };
  }

  /** What the page is told about one agent: each command from the integration's own installed Skills, and what the adapter declares. */
  async #offered(adapter: AgentAdapter, recorded: ReadonlyMap<CommandId, string>): Promise<AgentItem> {
    const commands: { id: CommandId; location: CommandLocation | undefined }[] = [];
    for (const id of COMMAND_IDS) {
      const skillPath = recorded.get(id);
      commands.push({ id, location: skillPath !== undefined && (await this.#installed(skillPath)) ? { root: this.#root, skillPath } : undefined });
    }
    return offeredAgent(adapter, commands);
  }

  /** Sends the message, with the book's conversations, when it differs from the last one. */
  #publish(read: Read): void {
    this.#reading = read;
    const offered = [...read.adapters.keys()];
    const message = read.message.status === "available" ? { ...read.message, lastAgent: this.#lastAgent !== null && offered.includes(this.#lastAgent) ? this.#lastAgent : null, conversations: this.#book.items(offered) } : read.message;
    const text = JSON.stringify(message);
    const changed = text !== this.#last?.text;
    this.#last = { message, text, adapters: read.adapters, skills: read.skills };
    if (changed && !this.#disposal.signal.aborted) for (const listener of [...this.#listeners]) listener(message);
  }

  /** The book changed: the same reading with the new list. */
  #republish(): void {
    if (this.#reading !== undefined && !this.#disposal.signal.aborted) this.#publish(this.#reading);
  }

  /** Reads now and publishes. Readings are coalesced: one asked while one runs is made again after it. */
  async #refresh(): Promise<Read> {
    if (this.#refreshing) {
      // A reading for this caller alone, and one more for everyone once the running one ends.
      this.#again = true;
      return this.#read();
    }
    this.#refreshing = true;
    try {
      let read: Read;
      do {
        this.#again = false;
        read = await this.#read();
        this.#publish(read);
      } while (this.#again && !this.#disposal.signal.aborted);
      return read;
    } finally {
      this.#refreshing = false;
    }
  }

  #arm(): void {
    if (this.#disposal.signal.aborted) return;
    this.#timer = this.#scheduler.set(() => {
      this.#timer = undefined;
      void this.#refresh();
      this.#arm();
    }, this.#hooks.periodMs ?? DEFAULT_INTERVALS.fullMs);
  }
}
