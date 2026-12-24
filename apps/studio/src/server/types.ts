import type { CommandHooks } from "./commands.js";
import type { DocumentHooks } from "./documents/index.js";
import type { GitHost } from "./workingTree/git.js";
import type { ObservationHooks } from "./observation/types.js";
import type { RecordsHooks } from "./records.js";
import type { AttachmentHooks } from "./attachments/index.js";
import type { ReportingHooks } from "./reporting/index.js";
import type { Locations, Machine } from "./launcher/locations.js";
import type { CreationStep } from "./launcher/service.js";
import type { TerminalHooks } from "./terminal/index.js";

/** The signals that end a Studio run (the CLI routes all three; SIGHUP is the terminal closing). */
export type StudioSignal = "SIGINT" | "SIGTERM" | "SIGHUP";

export interface StudioOutput {
  write(text: string): void;
}

/** The startup steps at which a test can pause the run (test seam, never reached by the shipped command). */
export type StudioPausePoint = "before-claim" | "claimed" | "bound" | "ready-before-open";

/** What a test can do with a serving instance (test seam). */
export interface StudioInstanceControl {
  /** Registers a resource with the instance's cleanup point, as a later Story's resource would. */
  own(name: string, dispose: () => void | Promise<void>): void;
  /** Injects a failure of the server after it started. */
  fail(error: Error): void;
}

/** The outcome of asking the system to open the browser. A failure is reported in one line and never stops the instance (FR-015). */
export type OpenResult = { ok: true } | { ok: false; reason: string };

/** Asks the system to open the browser at `launchAddress`. Never waited on by the run; tests supply their own. */
export type Opener = ((launchAddress: string) => Promise<OpenResult>) & {
  /** Ends what the opener started, when the instance ends. Optional: a stand-in has nothing to end. */
  end?(): void;
  /** Ends it at once, for a forced ending, which can run nothing asynchronous. */
  kill?(): void;
};

/** Test seams of the project's launcher (Story v2.2/005). The shipped command passes none, so that no environment or setting can move what Studio reads or writes. */
export interface LauncherHooks {
  /** Another place for the per-user records and log. */
  readonly locations?: Locations | undefined;
  /** Another temporary directory for the re-entry channel. */
  readonly temporary?: string | undefined;
  /** The clock of the launch keys and of the channel's rate. */
  readonly now?: (() => number) | undefined;
  readonly watchdogMs?: number | undefined;
  /** Facts about the computer, so that a test can stand in another home or platform. */
  readonly machine?: Partial<Machine> | undefined;
  /** The launch entry a launcher runs. */
  readonly toolkit?: string | undefined;
  /** Makes a step of a creation fail, or ends it there as a killed process would. */
  readonly fail?: ((step: CreationStep) => boolean | "abandon") | undefined;
}

/** Test seams. The shipped command passes none. */
export interface StudioHooks {
  /** Test seams of the project's launcher (Story v2.2/005). */
  launcher?: LauncherHooks;
  /** Another folder for the user's settings (Story v3.1/007): every test that runs Studio in its process gives one, so that none reads or writes the developer's own. */
  settingsFolder?: string;
  /** Another directory to load the page from (to prove that nothing outside the assets is served). */
  assetsDirectory?: string;
  /** Lower bounds and intervals, so that a test need not wait for the real ones. */
  tuning?: {
    limits?: Partial<{ maxHeaderSize: number; headersTimeout: number; requestTimeout: number; keepAliveTimeout: number; maxConnections: number; checkingInterval: number }>;
    heartbeatMs?: number;
    graceMs?: number;
    /** Lower thresholds of the per-client backlog (Story v2/003). */
    backlog?: { high: number; low: number };
    /** A lower message limit for an authenticated connection (Story v2/005), so that a test need not send 2 MiB. */
    authenticatedPayload?: number;
  };
  /** Awaited at each startup step; a test can hold the run there until it releases it or the run is interrupted. */
  pause?(point: StudioPausePoint, signal: AbortSignal): Promise<void> | void;
  /** Called once the instance serves. */
  serving?(instance: StudioInstanceControl): void;
  /** Test seams of the project observation (Story v2/003). */
  observation?: ObservationHooks;
  /** Test seams of the records delivery (Story v2/009). */
  records?: RecordsHooks;
  /** Test seams of the terminals (Story v2/004). */
  terminal?: TerminalHooks;
  /** Test seams of the documents (Story v2/005). */
  documents?: DocumentHooks;
  /** Test seams of the command dispatch (Story v2/010). */
  commands?: CommandHooks;
  /** Test seams of the context reporting (Story v3/006). Reporting is switched off without them, so also in the shipped command. */
  reporting?: ReportingHooks;
  /** Test seams of image attachments (Story v2.1/011). */
  attachments?: AttachmentHooks;
  /** Test seams of Working Tree Review's Git runs (Story v2/011). */
  git?: GitHost;
  /** Test seam of the launch-connection check on Linux (Story v2.2/004): stands in for the kernel's two connection tables. */
  peerTables?: (table: string) => string | undefined;
}

/** Facts the command words for the user while the instance runs. */
export type StudioEvent =
  | {
      kind: "ready";
      /** The credential-free address of the instance, `http://127.0.0.1:<port>/`. */
      address: string;
      /** The launch address that carries the credential, present only when the browser will not be opened (`--no-open`). */
      launchAddress: string | undefined;
    }
  /** The browser was asked to open and the system accepted. */
  | { kind: "opened" }
  /** The browser could not be opened; the launch address is given so that the user can open it by hand. */
  | { kind: "open-failed"; reason: string; launchAddress: string };

export interface StudioRequest {
  /** The canonical project root (Phase A is complete: the project is initialized). */
  readonly root: string;
  /** The explicit port, or undefined to let the operating system assign one. */
  readonly port: number | undefined;
  /** Whether the browser is to be opened (false for `--no-open`). */
  readonly open: boolean;
  /** Aborted by the CLI on SIGINT, SIGTERM or SIGHUP; its reason is the signal name. */
  readonly signal: AbortSignal;
  readonly report: (event: StudioEvent) => void;
  /** Opens the browser. The shipped command uses the system's opener; a test supplies its own. */
  readonly opener?: Opener;
  /** Registers a listener that runs synchronously when a second signal ends the process; returns its remover. */
  readonly onForcedEnding: (listener: () => void) => () => void;
  readonly hooks?: StudioHooks;
}

export type StudioResult =
  /** A requested stop completed (graceful shutdown): exit 0. */
  | { status: "stopped" }
  /** The run was interrupted before the instance was serving. */
  | { status: "interrupted"; signal: StudioSignal }
  /** Another instance holds the project: its process and, once it serves, its credential-free address. */
  | { status: "already-running"; pid: number | undefined; address: string | undefined }
  | { status: "port-unavailable"; port: number; code: string }
  | { status: "no-port"; code: string }
  /** Exclusivity could not be established; `reason` is a complete, display-safe clause. */
  | { status: "exclusivity-unavailable"; reason: string }
  /** The server failed after it started and was shut down: exit 1. */
  | { status: "failed"; code: string }
  /** The installation lacks its page, so Studio cannot start (nothing was acquired). */
  | { status: "not-installed"; reason: string };
