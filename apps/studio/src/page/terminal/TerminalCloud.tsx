import { TerminalCloudFrame, type Heading, type TerminalCloudFrameProps } from "@rdd-toolkit/presentation/windows";
import { FOCUS_ESCAPE_HELP } from "../../shared/terminal-notice.js";
import { targetSegments } from "@rdd-toolkit/presentation/commands";
import type { SessionItem } from "./protocol.js";

// Studio's terminal cloud: the presentation package's frame (Story v3/005, Slice 12), with what only Studio knows: what a session's header says, and how the keyboard leaves its emulator.

export type { BodyHooks, Heading } from "@rdd-toolkit/presentation/windows";

/** Where a command applies, in words: from the shape of its target alone. */
export function appliesTo(command: string, target: string | undefined): string {
  if (target === undefined) return command === "rdd-fix" ? "Defect" : command === "rdd-register-version" ? "New version" : "Project";
  const version = targetSegments("version", target)?.at(-1);
  if (version !== undefined) return `Version ${version}`;
  const story = targetSegments("story", target)?.at(-1);
  if (story !== undefined) return `Story ${story.slice(0, 3)}`;
  return targetSegments("stories", target) === undefined ? "Project" : "New Story";
}

/** The header's words for a session: only facts Studio holds (what it started, and whether the program runs); nothing is read from the terminal. */
export function headingOf(session: SessionItem, live: boolean): Heading {
  const command = session.started;
  const state: Pick<Heading, "word" | "dot"> =
    session.state === "ended" ? { word: session.exit === undefined ? "Ended" : "code" in session.exit ? `Exited · ${String(session.exit.code)}` : `Exited · ${session.exit.signal}`, dot: "ended" }
    : session.state === "ending" ? { word: "Ending…", dot: "waiting" }
    : !live ? { word: "Reconnecting…", dot: "waiting" }
    : { word: "Running", dot: "running" };
  const name = (lead?: string) => ({ text: session.label, in: lead === undefined ? "title" : "where", ...(lead === undefined || lead === "" ? {} : { lead }) }) as const;
  if (command === undefined) return { title: session.label, where: "shell", name: name(), ...state };
  // a command with no target says by its own name what it is about: only the terminal is left to say
  return { title: `/${command}`, where: session.target === undefined ? session.label : `${appliesTo(command, session.target)} · ${session.label}`, name: name(session.target === undefined ? "" : `${appliesTo(command, session.target)} · `), ...state };
}

export function TerminalCloud(props: TerminalCloudFrameProps) {
  return <TerminalCloudFrame bodyTitle={FOCUS_ESCAPE_HELP} {...props} />;
}
