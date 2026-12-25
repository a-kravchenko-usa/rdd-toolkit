import { TerminalCloudFrame, type Heading, type TerminalActivity, type TerminalCloudFrameProps } from "@rdd-toolkit/presentation/windows";
import { FOCUS_ESCAPE_HELP } from "../../shared/terminal-notice.js";
import { targetWords } from "@rdd-toolkit/presentation/commands";
import type { Activity, SessionItem } from "./protocol.js";

// Studio's terminal cloud: the presentation package's frame (Story v3/005, Slice 12), with what only Studio knows: what a session's header says, and how the keyboard leaves its emulator.

export type { BodyHooks, Heading } from "@rdd-toolkit/presentation/windows";

/** Where a command applies, in words: from the shape of its target, and for a Superstory from what Studio recorded with it. */
export function appliesTo(command: string, target: string | undefined, kind?: "superstory"): string {
  if (target === undefined) return command === "rdd-fix" ? "Defect" : command === "rdd-register-version" ? "New version" : "Project";
  return targetWords(command, target, kind) ?? "Project";
}

const activityWord = (activity: Activity): string => (activity.state === "working" ? "Working" : activity.state === "waiting" ? "Your turn" : activity.failed ? "Done, with error" : "Done");

/** The activity the frame draws: only while Studio can tell, and of an ended terminal only that it finished (Story v3.1.1/003, FR-017, FR-020). */
export function activityOf(session: SessionItem, live: boolean, activity: Activity | undefined): TerminalActivity | undefined {
  if (session.state === "ending" || !live || activity === undefined || (session.state === "ended" && activity.state !== "finished")) return undefined;
  return activity.state === "working" ? { state: "working", pulse: activity.pulse } : { state: activity.state };
}

/** The header's words for a session: only facts Studio holds (what it started, whether the program runs, and its activity as the server worked it out); nothing is read from the terminal. */
export function headingOf(session: SessionItem, live: boolean, activity?: Activity): Heading {
  const command = session.started;
  const word =
    session.state === "ended" ? (session.exit === undefined ? "Ended" : "code" in session.exit ? `Exited · ${String(session.exit.code)}` : `Exited · ${session.exit.signal}`)
    : session.state === "ending" ? "Ending…"
    : !live ? "Reconnecting…"
    : activity === undefined ? undefined : activityWord(activity);
  const state: Pick<Heading, "word"> = word === undefined ? {} : { word };
  const name = (lead?: string) => ({ text: session.label, in: lead === undefined ? "title" : "where", ...(lead === undefined || lead === "" ? {} : { lead }) }) as const;
  if (command === undefined) return { title: session.label, where: "shell", name: name(), ...state };
  // a command with no target says by its own name what it is about: only the terminal is left to say
  return { title: `/${command}`, where: session.target === undefined ? session.label : `${appliesTo(command, session.target, session.targetKind)} · ${session.label}`, name: name(session.target === undefined ? "" : `${appliesTo(command, session.target, session.targetKind)} · `), ...state };
}

export function TerminalCloud(props: TerminalCloudFrameProps) {
  return <TerminalCloudFrame bodyTitle={FOCUS_ESCAPE_HELP} {...props} />;
}
