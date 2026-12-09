import type { StudioEvent, StudioSignal } from "@rdd-toolkit/studio";
import { display } from "./validate-output.js";

// The wording of `rdd studio`: pure functions from Studio's structured results to text (plan §5).
// Every filesystem-derived value is escaped with `display`, so each message stays on one line, and
// no message names a stack trace or an internal path other than the project root.

/** The printed stop notice after a requested stop (exit 0). */
export const STOPPED_MESSAGE = "Studio stopped.\n";

/** Shown by `--port` when its value is not a whole number from 1 to 65535. */
export const PORT_USAGE_MESSAGE = 'option "--port" must be a whole number from 1 to 65535';

/** The installation lacks Studio's page, so nothing was started. */
export function notInstalledMessage(reason: string): string {
  return `Studio cannot start: its page is missing from this installation (${display(reason)})`;
}

export function interruptedMessage(signal: StudioSignal): string {
  return `Studio was not started: the run was interrupted (${signal})`;
}

/** A second launch for a project whose instance is serving (with its address) or still starting (without one). */
export function alreadyRunningMessage(pid: number | undefined, address: string | undefined): string {
  if (pid === undefined) return "Studio is already running or starting for this project";
  if (address === undefined) return `Studio is already starting for this project (process ${pid})`;
  return `Studio is already running for this project at ${display(address)} (process ${pid})`;
}

export function portUnavailableMessage(port: number): string {
  return `port ${port} is not available; omit --port to let the system choose a port, or choose another one`;
}

export function noPortMessage(code: string): string {
  return `no port could be obtained (${display(code)})`;
}

export function exclusivityMessage(reason: string): string {
  return `Studio cannot ensure that it is the only instance for this project: ${reason}`;
}

export function failureAfterStartMessage(code: string): string {
  return `Studio stopped because of an unexpected server failure (${display(code)})`;
}

const launchLine = (launchAddress: string): string => `Open this address in your browser to start (it works once): ${launchAddress}`;

/**
 * The lines printed while the instance runs (FR-014, FR-015). The credential-bearing launch address appears
 * only when the browser is not opened (`--no-open`) or could not be opened, so that the secret is not left
 * in the terminal's scrollback when it is not needed.
 */
export function renderEvent(event: StudioEvent, root: string): string {
  switch (event.kind) {
    case "ready":
      return [`Studio is running for the project at "${display(root)}".`, `Address: ${event.address}`, ...(event.launchAddress === undefined ? [] : [launchLine(event.launchAddress)]), "Press Ctrl-C to stop Studio.", ""].join("\n");
    case "opened":
      return "The browser was opened.\n";
    case "open-failed":
      return [`The browser could not be opened (${display(event.reason)}).`, launchLine(event.launchAddress), ""].join("\n");
  }
}
