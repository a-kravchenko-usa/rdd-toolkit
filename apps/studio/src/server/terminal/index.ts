import { createSystemForeground } from "./activity/foreground.js";
import type { ForegroundPort } from "./activity/foreground.js";
import { loadFacility } from "./facility.js";
import type { Facility } from "./facility.js";
import { resolveLimits } from "./limits.js";
import type { TerminalTuning } from "./limits.js";
import { createSystemProcesses } from "./processes.js";
import type { ProcessesPort } from "./processes.js";
import { TerminalRegistry } from "./registry.js";
import { systemShellPorts } from "./shell.js";
import type { ShellPorts } from "./shell.js";

export { TerminalRegistry } from "./registry.js";
export type { Availability, CloseOutcome, CreateOutcome, SessionSummary } from "./registry.js";
export type { Facility, UnavailableReason } from "./facility.js";

/** Test seams of the terminal (Story v2/004). The shipped command passes none. */
export interface TerminalHooks {
  /** Replaces the loading of the native component (for example to report it missing or not permitted). */
  facility?: () => Promise<Facility> | Facility;
  /** Replaces parts of the machine's shell facts (the user database, the environment, the filesystem checks). */
  shell?: Partial<ShellPorts>;
  /** Replaces parts of the process listing and signalling (for example to make a listing unreliable). */
  processes?: Partial<ProcessesPort>;
  /** Replaces parts of what the system is asked for terminal activity (for example to make it give no answer). */
  foreground?: Partial<ForegroundPort>;
  /** Makes the first N process listings fail (so that idleness cannot be determined), then lets them work. */
  failFirstListings?: number;
  /** Lowers or changes bounds so that a test need not produce the real volume. */
  tuning?: TerminalTuning;
  /** The clock and the sleep the ending uses. */
  clock?: { now(): number; sleep(ms: number): Promise<void> };
  /** Gives a test the registry of the instance once it exists. */
  control?: (registry: TerminalRegistry) => void;
}

/** The port with its first `count` listings failing (a test seam of the idleness rule). */
function failing(port: ProcessesPort, count: number): ProcessesPort {
  if (count <= 0) return port;
  let remaining = count;
  const fails = (): boolean => remaining-- > 0;
  return { ...port, list: (tty, leader) => (fails() ? Promise.resolve({ kind: "unknown" as const }) : port.list(tty, leader)), listSync: (tty, leader) => (fails() ? { kind: "unknown" as const } : port.listSync(tty, leader)) };
}

/** The facts of the machine the terminal needs about the project root, taken at the start of Phase B. */
export function terminalRootIdentity(root: string, hooks: TerminalHooks | undefined): { dev: number; ino: number } | undefined {
  return { ...systemShellPorts, ...hooks?.shell }.directoryIdentity(root);
}

/** Creates the instance's terminal registry; the native component loads in the background and never delays anything. */
export function createTerminals(options: { root: string; expectedRoot: { dev: number; ino: number } | undefined; hooks?: TerminalHooks | undefined }): TerminalRegistry {
  const hooks = options.hooks;
  const limits = resolveLimits(hooks?.tuning);
  const facility = Promise.resolve().then(() => (hooks?.facility === undefined ? loadFacility() : hooks.facility()));
  return new TerminalRegistry({
    facility,
    ports: {
      processes: { ...failing(createSystemProcesses(limits.listingTimeoutMs, limits.listingSyncTimeoutMs, limits.listingOutputBytes), hooks?.failFirstListings ?? 0), ...hooks?.processes },
      shell: { ...systemShellPorts, ...hooks?.shell },
      sleep: hooks?.clock?.sleep ?? ((ms) => new Promise((resolve) => setTimeout(resolve, ms))),
      now: hooks?.clock?.now ?? (() => Date.now()),
    },
    limits,
    foreground: { ...createSystemForeground(limits.listingTimeoutMs, limits.listingOutputBytes), ...hooks?.foreground },
    root: options.root,
    ...(options.expectedRoot === undefined ? {} : { expectedRoot: options.expectedRoot }),
  });
}
