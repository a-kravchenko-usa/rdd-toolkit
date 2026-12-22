// Story v2.2/005: every word of the Stop control and its confirmation, in one place (the approved Sandbox is the reference).

import type { StopCounts } from "./protocol.js";

export const KEY_LABEL = "Stop Studio";
export const TITLE = "Stop Studio?";
export const DIALOG_LABEL = "Stop Studio";
export const CANCEL = "Cancel";
export const CLOSE_LABEL = "Cancel and close";
export const CHANGED = "The running terminals changed while this was open. Check the numbers, then confirm again.";
export const OUTSIDE = "Programs a terminal started outside itself may keep running.";
export const NOTHING_RUNS = "Nothing is running in Studio. It will stop and its address will stop answering.";
/** The command between these two is shown as code. */
export const AFTERWARDS = "Your browser tabs stay open and say “Studio has stopped.” Open the project again with ";
/** The same where the project has a launcher that is in place (Issue Q-065). */
export const AFTERWARDS_WITH_LAUNCHER = "Your browser tabs stay open and say “Studio has stopped.” Open the project again from its launcher, or with ";
export const COMMAND = "rdd studio";
export const ALL_IDLE = "All of them are idle.";

const plural = (n: number, one: string, many: string): string => `${String(n)} ${n === 1 ? one : many}`;

export const running = (counts: StopCounts): string => plural(counts.terminals, "terminal is running", "terminals are running");
export const AND_WILL_END = " and will end with Studio.";

export function details(counts: StopCounts): readonly string[] {
  const lines = [
    ...(counts.agents > 0 ? [`${plural(counts.agents, "of them runs an agent", "of them run agents")} that a command started.`] : []),
    ...(counts.busy > 0 ? [`${plural(counts.busy, "shell is", "shells are")} busy, not idle.`] : []),
  ];
  return lines.length > 0 ? lines : [ALL_IDLE];
}

export const confirmLabel = (counts: StopCounts): string => (counts.terminals > 0 ? `End ${plural(counts.terminals, "terminal", "terminals")} and stop Studio` : KEY_LABEL);
