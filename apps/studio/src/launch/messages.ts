// Story v2.2/005, plan PD-12 (FR-020, AC-018): every failure a launch can report, in one place. A text may name the project's folder and the launcher as the user knows them; it holds no
// other path, no trace and no credential.

export const TITLE = "RDD Studio";

export type FailureClass =
  | "node-missing"
  | "toolkit-missing"
  | "record-missing"
  | "outdated"
  | "project-missing"
  | "project-moved"
  | "not-initialized"
  | "studio-failed"
  | "not-ready"
  | "unresponsive-holder"
  | "no-graphical-session"
  | "browser-open-failed"
  | "reentry-unavailable";

export interface FailureFacts {
  /** The project folder's name, never its path. */
  readonly project?: string | undefined;
  /** A class word of Studio or of the channel, never a message or a path. */
  readonly reason?: string | undefined;
  readonly pid?: number | undefined;
}

export function failureText(failure: FailureClass, facts: FailureFacts = {}): string {
  const project = facts.project === undefined ? "this project" : `“${facts.project}”`;
  switch (failure) {
    case "node-missing":
      return "The Node.js this launcher uses is not there any more. Run `rdd studio` in the project, then repair the launcher there.";
    case "toolkit-missing":
      return "RDD Toolkit is not where this launcher expects it. Run `rdd studio` in the project, then repair the launcher there.";
    case "record-missing":
      return "What this launcher needs to open its project is gone or cannot be read. Run `rdd studio` in the project, then remove this launcher there and create it again.";
    case "outdated":
      return "This launcher was made for another version of RDD Toolkit, or for another Node.js. Run `rdd studio` in the project, then repair the launcher there.";
    case "project-moved":
      return `${project} is not where this launcher expects it: the folder was moved, renamed or deleted. Run \`rdd studio\` at its new place and create a new launcher there.`;
    case "project-missing":
      return `The folder of ${project} cannot be read. Check that it is there and that you may open it.`;
    case "not-initialized":
      return `The folder of ${project} is not an RDD project any more. Run \`rdd validate\` in it.`;
    case "studio-failed":
      return `Studio could not start for ${project} (${facts.reason ?? "unknown"}). Run \`rdd studio\` in the project for the full message.`;
    case "not-ready":
      return `Studio did not become ready for ${project} within 15 seconds. Try again; if it happens again, run \`rdd studio\` in the project.`;
    case "unresponsive-holder":
      return `A Studio already holds ${project} but does not answer (${facts.pid === undefined ? "its process identifier cannot be read" : `process ${String(facts.pid)}`}). End that process, then try again.`;
    case "no-graphical-session":
      return "There is no graphical session to open a browser in. Start the launcher from your desktop.";
    case "browser-open-failed":
      return `The browser could not be opened for ${project}. Run \`rdd studio\` in the project and use the address it prints.`;
    case "reentry-unavailable":
      return `Studio is running for ${project} but cannot be entered from here (${facts.reason ?? "unknown"}). Use the page it was opened with, or stop it and try again.`;
  }
}
