import os from "node:os";
import * as headlessModule from "@xterm/headless";
import type { Terminal as HeadlessTerminal } from "@xterm/headless";
import * as serializeModule from "@xterm/addon-serialize";
import * as unicodeModule from "@xterm/addon-unicode11";
import { AnswerBudget, SUPPORT_ANSWER, parseReport } from "./activity/reports.js";
import type { ReportEvent } from "./activity/reports.js";
import { BoundaryCarrier } from "./boundary.js";
import { isValidSize } from "./limits.js";
import type { TerminalLimits } from "./limits.js";
import { running } from "./processes.js";
import type { Listing, ProcessEntry, ProcessesPort } from "./processes.js";
import type { PtyHandle, PtySpawn } from "./pty.js";
import { classifySpawnFailure, projectRootIsLaunchDirectory, resolveShell, terminalEnvironment } from "./shell.js";
import type { CreateFailure, ShellPorts } from "./shell.js";

// Story v2/004, plan PD-5 to PD-8: one terminal session. It owns a pseudo-terminal running the account's login shell in the project
// root, a headless xterm.js emulator that always holds the session's screen (so that a page that attaches later can be given it), the
// bounded input queue, the resize rule, the exit state and the ending. It keeps terminal content only in memory (FR-021, FR-022, BR-8).
// Story v3.1.1/003 (FR-008, BR-3): of what a program prints it reads one thing, its report of its own state (OSC 7501, and the full reset
// that ends it), and the one input it writes of its own is the protocol's fixed answer to the question whether reports are understood. It
// classifies nothing else and answers no other query.

function pick<T>(namespace: unknown, name: string): T {
  const candidate = namespace as Record<string, unknown> & { default?: Record<string, unknown> };
  return (candidate[name] ?? candidate.default?.[name]) as T;
}
const Terminal = pick<new (options: Record<string, unknown>) => HeadlessTerminal>(headlessModule, "Terminal");
const SerializeAddon = pick<new () => { serialize(options?: { scrollback?: number }): string }>(serializeModule, "SerializeAddon");
const Unicode11Addon = pick<new () => object>(unicodeModule, "Unicode11Addon");

export type SessionState = "running" | "ending" | "ended";
export type ExitInfo = { readonly code: number } | { readonly signal: string };
export type EndOutcome = "closed" | "failed";
export type IdleState = "idle" | "busy" | "unknown";
export type WriteOutcome = { readonly ok: true } | { readonly ok: false; readonly reason: "ended" | "too-large" };

/** What a session needs from the machine; a test supplies its own. */
export interface TerminalPorts {
  readonly spawn: PtySpawn;
  readonly processes: ProcessesPort;
  readonly shell: ShellPorts;
  readonly sleep: (ms: number) => Promise<void>;
  readonly now: () => number;
}

/**
 * A program that is the session's process in place of the login shell (Story v2/010, FR-016). It is given only by the server's own
 * command dispatch, never derived from a page message, and no shell reads any of it.
 */
export interface SessionProgram {
  /** An absolute path. */
  readonly executable: string;
  readonly arguments: readonly string[];
  /** The name of what was started, for the page to state as Studio's own fact. */
  readonly started: string;
  /** What else Studio itself knows of the start and the page states: where the command applies, the effort asked for, and whether it carries on a conversation. */
  readonly details?: ProgramDetails;
}

export interface ProgramDetails {
  readonly target?: string;
  /** Given for a Superstory only, which its path cannot tell from a Story (Story v3.1/005). */
  readonly targetKind?: "superstory";
  readonly effort?: string;
  readonly resumed?: boolean;
  /** The integration whose agent was started: what a control for that terminal is looked up by (Story v3/002). */
  readonly agent?: string;
  /**
   * Story v2.1/011: the way the started agent takes an image's path (its adapter's declaration, copied by the command service, the one
   * module that knows adapters). Server-side only: the page is told the boolean `images`, never this value.
   */
  readonly imageDelivery?: "path-per-paste";
}

export interface StartRequest {
  readonly id: string;
  readonly label: string;
  /** The instance's canonical project root. */
  readonly root: string;
  /** The root's identity at launch; when given, the root must still be that directory (PD-7). */
  readonly expectedRoot?: { dev: number; ino: number };
  readonly cols: number;
  readonly rows: number;
  readonly ports: TerminalPorts;
  readonly limits: TerminalLimits;
  /** Absent: the session runs the account's login shell. */
  readonly program?: SessionProgram;
}

export type StartResult = { readonly ok: true; readonly session: TerminalSession } | { readonly ok: false; readonly reason: CreateFailure | "invalid-size" };

/** The screen of a session as of the output chunk `atSeq` (the chunks after it follow live). */
export interface Snapshot {
  readonly data: string;
  readonly cols: number;
  readonly rows: number;
  /** True when older history was dropped (the scrollback bound, or the snapshot's size bound). */
  readonly truncated: boolean;
  readonly atSeq: number;
}

export type OutputListener = (chunk: Buffer, seq: number) => void;

const SIGNAL_NAMES = new Map<number, string>(Object.entries(os.constants.signals).map(([name, number]) => [number, name]));

/** What is left on a terminal that is no longer this session's: nothing of its own. */
const NOTHING_LISTED: Listing = { kind: "listed", entries: [] };

const QUESTION_START = Buffer.from("\x1b]7501;", "latin1");
/** The question whether reports are understood, as a whole sequence. */
// eslint-disable-next-line no-control-regex
const QUESTION = /\x1b\]7501; *\? *(?:\x07|\x1b\\)/g;

export class TerminalSession {
  readonly id: string;
  /** The terminal's name: generated at creation, replaceable by the user (`setLabel`); it never reaches the program. */
  #label: string;
  /** What a program session was started with; `undefined` for a shell. */
  readonly started: string | undefined;
  readonly details: ProgramDetails | undefined;
  #endedByStudio = false;
  #state: SessionState = "running";
  #exit: ExitInfo | undefined;
  #exited = false;
  #disposed = false;
  #cols: number;
  #rows: number;
  #seq = 0;
  #scrolled = 0;
  #pendingEmulator = 0;
  #pendingInput = 0;
  #inputQueue: Buffer[] = [];
  #pumpScheduled = false;
  #applications = 0;
  #lastResizeAt = Number.NEGATIVE_INFINITY;
  #wanted: { cols: number; rows: number } | undefined;
  #resizeTimer: NodeJS.Timeout | undefined;
  #pumpTimer: NodeJS.Immediate | undefined;
  #endPromise: Promise<EndOutcome> | undefined;
  readonly #holds = new Set<string>();
  #paused = false;
  readonly #outputListeners = new Set<OutputListener>();
  readonly #endedListeners = new Set<(exit: ExitInfo) => void>();
  readonly #stateListeners = new Set<(state: SessionState) => void>();
  readonly #outputReadListeners = new Set<() => void>();
  readonly #inputListeners = new Set<() => void>();
  readonly #reportListeners = new Set<(event: ReportEvent) => void>();
  readonly #answers: AnswerBudget;
  readonly #exitPromise: Promise<void>;
  #resolveExit: () => void = () => undefined;
  readonly #carrier: BoundaryCarrier;
  readonly #emulator: HeadlessTerminal;
  readonly #serializer: { serialize(options?: { scrollback?: number }): string };

  private constructor(
    request: StartRequest,
    private readonly pty: PtyHandle,
  ) {
    this.id = request.id;
    this.#label = request.label;
    this.started = request.program?.started;
    this.details = request.program?.details;
    this.#cols = request.cols;
    this.#rows = request.rows;
    this.#ports = request.ports;
    this.#limits = request.limits;
    this.#carrier = new BoundaryCarrier(request.limits.carryOverBytes);
    this.#exitPromise = new Promise((resolve) => {
      this.#resolveExit = resolve;
    });
    this.#emulator = new Terminal({ cols: request.cols, rows: request.rows, scrollback: request.limits.scrollbackLines, allowProposedApi: true });
    this.#emulator.loadAddon(new Unicode11Addon() as never);
    this.#emulator.unicode.activeVersion = "11";
    this.#serializer = new SerializeAddon();
    this.#emulator.loadAddon(this.#serializer as never);
    // History scrolled out of the normal screen: counted to say, truthfully, when older history was dropped.
    this.#emulator.onScroll(() => {
      if (this.#emulator.buffer.active.type === "normal") this.#scrolled += 1;
    });
    this.#answers = new AnswerBudget(request.ports.now);
    this.#emulator.parser.registerOscHandler(7501, (body) => {
      this.#onReport(body);
      return true;
    });
    // A full reset removes every record; the emulator then resets as it always does
    this.#emulator.parser.registerEscHandler({ final: "c" }, () => {
      this.#tellReport({ kind: "reset" });
      return false;
    });
    pty.onData((chunk) => this.#onData(chunk));
    pty.onExit((event) => this.#onExit(event));
  }

  readonly #ports: TerminalPorts;
  readonly #limits: TerminalLimits;

  /**
   * Starts a session: the shell, or the given program, in the project root on a pseudo-terminal (FR-002; Story v2/010, FR-016).
   * Nothing is left behind on failure.
   */
  static start(request: StartRequest): StartResult {
    const { ports, limits, program } = request;
    if (!isValidSize(request.cols, request.rows, limits)) return { ok: false, reason: "invalid-size" };
    if (!projectRootIsLaunchDirectory(request.root, request.expectedRoot, ports.shell)) return { ok: false, reason: "project-unavailable" };
    const shell = program === undefined ? resolveShell(ports.shell) : program.executable;
    if (shell === undefined) return { ok: false, reason: "no-usable-shell" };
    const env = terminalEnvironment(ports.shell.environment());
    const where = { cwd: request.root, env, cols: request.cols, rows: request.rows };
    let handle: PtyHandle;
    try {
      handle = ports.spawn(program === undefined ? { shell, args: ["-l"], ...where } : { shell, args: program.arguments, ...where });
    } catch (error) {
      const reason = classifySpawnFailure(error);
      return { ok: false, reason: program !== undefined && reason === "no-usable-shell" ? "program-not-started" : reason };
    }
    return { ok: true, session: new TerminalSession(request, handle) };
  }

  get label(): string {
    return this.#label;
  }

  /** Replaces the name; the program, its input and its output are not touched. */
  setLabel(label: string): void {
    this.#label = label;
  }

  get state(): SessionState {
    return this.#state;
  }
  get exit(): ExitInfo | undefined {
    return this.#exit;
  }
  get cols(): number {
    return this.#cols;
  }
  get rows(): number {
    return this.#rows;
  }
  get pid(): number {
    return this.pty.pid;
  }
  /** The terminal's device name without `/dev/`. */
  get tty(): string {
    return this.pty.tty;
  }
  /** The number of times a size was applied to the pseudo-terminal (a test counts it; a burst is coalesced). */
  get resizeApplications(): number {
    return this.#applications;
  }
  /** The count of output chunks emitted so far. */
  get seq(): number {
    return this.#seq;
  }
  get disposed(): boolean {
    return this.#disposed;
  }
  /** Whether Studio ended the program while it was still running (Story v2/010, FR-013): an ending it did not choose itself. */
  get endedByStudio(): boolean {
    return this.#endedByStudio;
  }

  onOutput(listener: OutputListener): () => void {
    this.#outputListeners.add(listener);
    return () => void this.#outputListeners.delete(listener);
  }
  onEnded(listener: (exit: ExitInfo) => void): () => void {
    this.#endedListeners.add(listener);
    return () => void this.#endedListeners.delete(listener);
  }
  /** Told that input was accepted for the program, never what it was. */
  onInput(listener: () => void): () => void {
    this.#inputListeners.add(listener);
    return () => void this.#inputListeners.delete(listener);
  }
  /** Calls `listener` after the process ended and everything it wrote has been read (Story v3.1.1/003). */
  onOutputRead(listener: () => void): () => void {
    this.#outputReadListeners.add(listener);
    return () => void this.#outputReadListeners.delete(listener);
  }

  onState(listener: (state: SessionState) => void): () => void {
    this.#stateListeners.add(listener);
    return () => void this.#stateListeners.delete(listener);
  }

  /** Told each report of a program's state, and each full reset, as the emulator reaches it. */
  onReport(listener: (event: ReportEvent) => void): () => void {
    this.#reportListeners.add(listener);
    return () => void this.#reportListeners.delete(listener);
  }

  /** What this session still holds: nothing may remain after a confirmed end (FR-016). */
  leftovers(): { timers: number; listeners: number; pty: boolean; emulator: boolean } {
    return {
      timers: (this.#resizeTimer === undefined ? 0 : 1) + (this.#pumpTimer === undefined ? 0 : 1),
      listeners: this.#outputListeners.size + this.#endedListeners.size + this.#stateListeners.size + this.#inputListeners.size + this.#reportListeners.size,
      pty: !this.#exited,
      emulator: !this.#disposed,
    };
  }

  // Reports -----------------------------------------------------------------------------------------------------------------

  /** A report, as the emulator reaches it; a question about support is answered earlier, as the output arrives. */
  #onReport(body: string): void {
    const parsed = parseReport(body);
    if (parsed?.kind === "report") this.#tellReport(parsed);
  }

  /** The answer is the server's, so it comes also with no page open and once however many pages are; it is not input of the user. */
  #answerQuestions(data: Buffer): void {
    // Output is cut at complete sequences, so a question is never split between two pieces
    if (!data.includes(QUESTION_START)) return;
    for (let count = data.toString("latin1").match(QUESTION)?.length ?? 0; count > 0; count -= 1) {
      if (this.#state === "running" && !this.#disposed && this.#answers.take()) this.#queue(Buffer.from(SUPPORT_ANSWER, "utf8"));
    }
  }

  #tellReport(event: ReportEvent): void {
    for (const listener of [...this.#reportListeners]) listener(event);
  }

  // Output ------------------------------------------------------------------------------------------------------------------

  #onData(chunk: Buffer): void {
    if (this.#disposed) return;
    this.#emit(this.#carrier.push(chunk));
  }

  #emit(data: Buffer): void {
    if (data.length === 0) return;
    // Before anyone else sees it: a program may ask what the terminal is right after, which a page answers, and ours must be there first
    this.#answerQuestions(data);
    this.#seq += 1;
    this.#pendingEmulator += data.length;
    this.#emulator.write(data, () => {
      this.#pendingEmulator -= data.length;
      this.#backlog();
    });
    this.#backlog();
    for (const listener of [...this.#outputListeners]) listener(data, this.#seq);
  }

  /** Pseudo-terminal to emulator flow control: pause above the high mark, resume below the low one (PD-6). */
  #backlog(): void {
    if (this.#pendingEmulator > this.#limits.backlogHigh) this.holdOutput("backlog");
    else if (this.#pendingEmulator < this.#limits.backlogLow) this.releaseOutput("backlog");
  }

  /** Holds the program back (the pseudo-terminal's kernel buffer fills and the program waits) for `reason`, until every reason is released. */
  holdOutput(reason: string): void {
    this.#holds.add(reason);
    this.#applyHolds();
  }
  releaseOutput(reason: string): void {
    this.#holds.delete(reason);
    this.#applyHolds();
  }
  #applyHolds(): void {
    if (this.#exited) return;
    const wanted = this.#holds.size > 0;
    if (wanted === this.#paused) return;
    this.#paused = wanted;
    try {
      if (wanted) this.pty.pause();
      else this.pty.resume();
    } catch {
      // The descriptor is gone: the exit follows.
    }
  }

  #onExit(event: { exitCode: number; signal: number | undefined }): void {
    this.#exited = true;
    // What was held at an incomplete character or escape is part of what the program wrote.
    if (!this.#disposed) this.#emit(this.#carrier.flush());
    const signal = event.signal !== undefined && event.signal > 0 ? (SIGNAL_NAMES.get(event.signal) ?? `signal ${String(event.signal)}`) : undefined;
    this.#exit = signal === undefined ? { code: event.exitCode } : { signal };
    this.#setState("ended");
    this.#clearTimers();
    this.#inputQueue = [];
    this.#pendingInput = 0;
    this.#resolveExit();
    for (const listener of [...this.#endedListeners]) listener(this.#exit);
    // The emulator reads in order: once it reaches this, it has read everything the program wrote, its last reports with it
    if (!this.#disposed) this.#emulator.write("", () => [...this.#outputReadListeners].forEach((listener) => listener()));
  }

  #setState(state: SessionState): void {
    if (this.#state === state) return;
    this.#state = state;
    for (const listener of [...this.#stateListeners]) listener(state);
  }

  /** Whether the program asked for pasted text to be bracketed, as the page's emulator would then bracket a paste (read from the emulator that always holds the screen). */
  get bracketedPaste(): boolean {
    return this.#emulator.modes.bracketedPasteMode;
  }

  // Input -------------------------------------------------------------------------------------------------------------------

  /** Queues input for the program, in order and byte-exact. Beyond the bound it is refused whole, never truncated (FR-005). */
  write(data: Buffer | string): WriteOutcome {
    if (this.#state !== "running" || this.#disposed) return { ok: false, reason: "ended" };
    const bytes = typeof data === "string" ? Buffer.from(data, "utf8") : data;
    if (bytes.length === 0) return { ok: true };
    if (!this.#queue(bytes)) return { ok: false, reason: "too-large" };
    for (const listener of [...this.#inputListeners]) listener();
    return { ok: true };
  }

  /** Queues bytes for the program, within the bound; `false` when they do not fit. */
  #queue(bytes: Buffer): boolean {
    if (this.#pendingInput + bytes.length > this.#limits.inputPendingBytes) return false;
    this.#pendingInput += bytes.length;
    this.#inputQueue.push(bytes);
    this.#pump();
    return true;
  }

  #pump(): void {
    if (this.#pumpScheduled) return;
    this.#pumpScheduled = true;
    this.#pumpTimer = setImmediate(() => {
      this.#pumpTimer = undefined;
      this.#pumpScheduled = false;
      if (this.#exited || this.#disposed) return;
      let budget = 64 * 1024;
      while (budget > 0 && this.#inputQueue.length > 0) {
        const head = this.#inputQueue[0] as Buffer;
        const slice = head.length <= budget ? head : head.subarray(0, budget);
        try {
          this.pty.write(slice);
        } catch {
          // The descriptor is gone: the exit follows.
        }
        budget -= slice.length;
        this.#pendingInput -= slice.length;
        if (slice.length === head.length) this.#inputQueue.shift();
        else this.#inputQueue[0] = head.subarray(slice.length);
      }
      if (this.#inputQueue.length > 0) this.#pump();
    });
  }

  // Resize ------------------------------------------------------------------------------------------------------------------

  /** Applies a size. At most one application per interval; a burst ends at the latest size (FR-007). An invalid size has no effect. */
  resize(cols: number, rows: number): "ok" | "invalid" | "ended" {
    if (!isValidSize(cols, rows, this.#limits)) return "invalid";
    if (this.#state !== "running") return "ended";
    this.#wanted = { cols, rows };
    const wait = this.#lastResizeAt + this.#limits.resizeIntervalMs - this.#ports.now();
    if (wait <= 0 && this.#resizeTimer === undefined) this.#applyResize();
    else if (this.#resizeTimer === undefined) this.#resizeTimer = setTimeout(() => this.#applyResize(), Math.max(0, wait));
    return "ok";
  }

  #applyResize(): void {
    if (this.#resizeTimer !== undefined) clearTimeout(this.#resizeTimer);
    this.#resizeTimer = undefined;
    const wanted = this.#wanted;
    this.#wanted = undefined;
    if (wanted === undefined || this.#exited || this.#disposed) return;
    this.#lastResizeAt = this.#ports.now();
    if (wanted.cols === this.#cols && wanted.rows === this.#rows) return;
    try {
      this.pty.resize(wanted.cols, wanted.rows);
      this.#emulator.resize(wanted.cols, wanted.rows);
    } catch {
      return;
    }
    this.#cols = wanted.cols;
    this.#rows = wanted.rows;
    this.#applications += 1;
  }

  #clearTimers(): void {
    if (this.#resizeTimer !== undefined) clearTimeout(this.#resizeTimer);
    this.#resizeTimer = undefined;
    if (this.#pumpTimer !== undefined) clearImmediate(this.#pumpTimer);
    this.#pumpTimer = undefined;
    this.#pumpScheduled = false;
  }

  // Screen ------------------------------------------------------------------------------------------------------------------

  /**
   * The screen as of every chunk emitted before this call (PD-5): the emulator is asked after it has parsed all earlier writes, and
   * serialization happens inside that callback, before the next chunk is parsed, so the snapshot is exactly the screen at `atSeq`.
   */
  snapshot(): Promise<Snapshot> {
    return new Promise((resolve) => {
      if (this.#disposed) {
        resolve({ data: "", cols: this.#cols, rows: this.#rows, truncated: false, atSeq: this.#seq });
        return;
      }
      const atSeq = this.#seq;
      this.#emulator.write("", () => resolve(this.#serialize(atSeq)));
    });
  }

  #serialize(atSeq: number): Snapshot {
    let lines = this.#limits.scrollbackLines;
    let trimmed = this.#scrolled > this.#limits.scrollbackLines;
    let data = this.#serializer.serialize({ scrollback: lines });
    while (Buffer.byteLength(data) > this.#limits.snapshotBytes && lines > 0) {
      lines = Math.floor(lines / 2);
      trimmed = true;
      data = this.#serializer.serialize({ scrollback: lines });
    }
    return { data, cols: this.#emulator.cols, rows: this.#emulator.rows, truncated: trimmed, atSeq };
  }

  // Processes ---------------------------------------------------------------------------------------------------------------

  /**
   * What of a listing by terminal name may be signalled (RB-006). macOS hands a freed name to the next terminal at once, so the name is
   * this session's only while its shell is running on it: a listing counts only when it holds that running shell and no exit has been
   * reported. Anything else under the name may be another terminal's and is left alone. An `unknown` listing stays `unknown`.
   */
  #own(listing: Listing): Listing {
    if (listing.kind !== "listed") return listing;
    const held = !this.#exited && running(listing)?.some((item) => item.pid === this.pty.pid) === true;
    return held ? listing : NOTHING_LISTED;
  }

  /** The processes of this session that still have its terminal (PD-8). */
  listProcesses(): Promise<Listing> {
    return this.#ports.processes.list(this.pty.tty, this.pty.pid);
  }

  /** Idle only when a successful listing holds exactly the shell's own process; a failed listing is `unknown` (D-8). */
  async idle(): Promise<IdleState> {
    if (this.#state !== "running") return "unknown";
    // A program that is the session's own process is never idle: closing it while it runs is always confirmed (Story v2/010, AC-016).
    if (this.started !== undefined) return "busy";
    const live = running(await this.listProcesses());
    if (live === undefined) return "unknown";
    return live.length === 1 && live[0]?.pid === this.pty.pid ? "idle" : "busy";
  }

  /**
   * Ends the session as closing a terminal window does, then makes sure (PD-8). In two stages, because a shell that exits takes the
   * terminal with it (the platform stops listing what is left by terminal, R-14), so the shell must outlive its jobs:
   * 1. the jobs (every listed process but the shell): hang them up (SIGHUP then SIGCONT, so stopped jobs can handle it), wait out the
   *    grace period, kill what is still listed, confirm that none is left;
   * 2. the shell: hang it up, wait out the grace period, kill it if it is still listed, wait for it to exit and be reaped; then release.
   * `failed` when that cannot be confirmed: the session then stays.
   */
  end(): Promise<EndOutcome> {
    if (this.#endPromise !== undefined) return this.#endPromise;
    const attempt = this.#end().then((outcome) => {
      if (outcome === "failed") {
        this.#endPromise = undefined;
        if (!this.#exited) {
          this.#endedByStudio = false;
          this.#setState("running");
        }
      }
      return outcome;
    });
    this.#endPromise = attempt;
    return attempt;
  }

  async #end(): Promise<EndOutcome> {
    if (this.#disposed) return "closed";
    if (!this.#exited) {
      this.#endedByStudio = true;
      this.#setState("ending");
    }
    // The program must be able to finish writing and exit: nothing holds it back now.
    this.#holds.clear();
    this.#applyHolds();
    this.#inputQueue = [];
    this.#pendingInput = 0;
    const { processes, sleep, now } = this.#ports;
    const limits = this.#limits;
    const tty = this.pty.tty;
    const shellPid = this.pty.pid;
    const others = (listing: Listing): readonly ProcessEntry[] | undefined => running(listing)?.filter((item) => item.pid !== shellPid);
    // The only listing this ending uses: once the shell has exited, the name is not even looked at.
    const list = async (): Promise<Listing> => (this.#exited ? NOTHING_LISTED : this.#own(await processes.list(tty, shellPid)));

    let first = await list();
    if (first.kind === "unknown") first = await list();
    const initial = running(first);
    if (initial === undefined) return "failed";
    const shellGroup = initial.find((item) => item.pid === shellPid)?.pgid ?? shellPid;

    // Stage 1: the jobs.
    let jobs = others(first) ?? [];
    if (jobs.length > 0) {
      const groups = [...new Set(jobs.filter((item) => item.pgid !== shellGroup).map((item) => item.pgid))];
      const inShellGroup = jobs.filter((item) => item.pgid === shellGroup).map((item) => item.pid);
      processes.signalGroups(groups, ["SIGHUP", "SIGCONT"]);
      processes.signalPids(inShellGroup, ["SIGHUP", "SIGCONT"]);
      const graceEnd = now() + limits.graceMs;
      while (jobs.length > 0 && now() < graceEnd) {
        await sleep(limits.gracePollMs);
        jobs = others(await list()) ?? jobs;
      }
      if (jobs.length > 0) {
        const fresh = others(await list());
        if (fresh !== undefined && fresh.length > 0) processes.killPids(fresh.map((item) => item.pid));
      }
      const confirmEnd = now() + limits.confirmMs;
      for (;;) {
        const left = others(await list());
        if (left !== undefined && left.length === 0) break;
        if (now() >= confirmEnd) return "failed";
        await sleep(limits.gracePollMs);
      }
    }

    // Stage 2: the shell.
    if (!this.#exited) {
      processes.signalGroups([shellGroup], ["SIGHUP", "SIGCONT"]);
      await this.#waitForExit(limits.graceMs);
      if (!this.#exited) {
        const fresh = running(await list());
        if (fresh?.some((item) => item.pid === shellPid) === true) processes.killPids([shellPid]);
        await this.#waitForExit(limits.exitWaitMs);
      }
    }
    if (!this.#exited) return "failed";
    this.#dispose();
    return "closed";
  }

  async #waitForExit(ms: number): Promise<void> {
    let timer: NodeJS.Timeout | undefined;
    await Promise.race([this.#exitPromise, new Promise<void>((resolve) => (timer = setTimeout(resolve, ms)))]);
    if (timer !== undefined) clearTimeout(timer);
  }

  /**
   * The forced ending of a second signal (PD-8, FR-014): synchronous, no waiting. List the terminal's processes, kill them, close the
   * descriptor. If the synchronous listing fails, only the hang-up of closing the descriptor applies, as when Studio is killed. A shell
   * that has exited no longer holds the terminal's name, so nothing is listed or killed by it (RB-006).
   */
  endSync(): void {
    if (this.#disposed) return;
    if (!this.#exited) {
      const live = running(this.#own(this.#ports.processes.listSync(this.pty.tty, this.pty.pid)));
      if (live !== undefined && live.length > 0) this.#ports.processes.killPids(live.map((entry) => entry.pid));
      this.#endedByStudio = true;
      try {
        this.pty.destroy();
      } catch {
        // Already closing.
      }
    }
    this.#clearTimers();
    this.#dispose();
  }

  /** Releases the timers, the listeners and the emulator. The pseudo-terminal itself closed when the shell exited. */
  #dispose(): void {
    if (this.#disposed) return;
    this.#disposed = true;
    this.#clearTimers();
    this.#inputQueue = [];
    this.#pendingInput = 0;
    this.#outputListeners.clear();
    this.#stateListeners.clear();
    this.#endedListeners.clear();
    this.#inputListeners.clear();
    this.#reportListeners.clear();
    this.#setStateEnded();
    try {
      this.#emulator.dispose();
    } catch {
      // Already disposed.
    }
  }

  #setStateEnded(): void {
    this.#state = "ended";
  }

  /** Releases a session whose process ended by itself, when its tab is closed and nothing is left to end. */
  release(): void {
    this.#dispose();
  }
}
