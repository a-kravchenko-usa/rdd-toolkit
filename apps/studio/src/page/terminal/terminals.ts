import type { Notices } from "./attach/notice";
import { pruneNotices } from "./attach/notice";
import type { Activity, ClientMessage, Exit, ServerMessage, SessionItem } from "./protocol";

// Story v2/004, plan PD-12 (FR-009 to FR-012, FR-020, FR-023, FR-026): the page's model of its terminals: tabs, states, the close confirmation and the
// one polite status line. A pure reducer: no browser, no emulator. Every text is a fact the server reported; nothing is derived from terminal output (FR-021).

export type Access = "unknown" | "ready" | "unavailable" | "needs-restart";

export interface TerminalsModel {
  readonly access: Access;
  /** The reason class when terminals are unavailable here. */
  readonly reason?: string;
  readonly sessions: readonly SessionItem[];
  readonly selected?: string;
  /** The session whose close awaits the user's confirmation. */
  readonly confirm?: string;
  /** The one polite announcement (never output): ended, unavailable, limit, input refused, history dropped, restart needed. */
  readonly status?: string;
  /** Sessions whose latest screen said that older output was dropped. */
  readonly dropped: Readonly<Record<string, true>>;
  /** What each terminal shows of its activity (Story v3.1.1/003); a terminal that shows nothing is not named. */
  readonly activities?: Readonly<Record<string, Activity & { readonly there?: true }>>;
  /** The one notice of a failed image drop for each terminal (Story v2.1/011). */
  readonly notices?: Notices;
  /** Whether the channel is connected and authenticated for terminals: input is disabled otherwise. */
  readonly live: boolean;
}

export const initialTerminals = (): TerminalsModel => ({ access: "unknown", sessions: [], dropped: {}, live: false });

export const RESTART_TEXT = "Terminals and documents can't be used in this browser window. Stop Studio and run `rdd studio` again to use them here.";

const UNAVAILABLE_WORDS: Readonly<Record<string, string>> = {
  platform: "this computer is not supported (terminals need macOS on Apple silicon, or Linux on x64 or arm64)",
  missing: "the terminal component is missing",
  "not-permitted": "the terminal component is not permitted to run",
  failed: "the terminal component could not be loaded",
};
const FAILED_WORDS: Readonly<Record<string, string>> = {
  "no-usable-shell": "no usable shell was found",
  "permission-denied": "permission was denied",
  "resource-limit": "the computer has run out of a resource",
  "project-unavailable": "the project folder is no longer available",
  "invalid-size": "the terminal's size was not valid",
};

export const unavailableText = (reason: string | undefined): string => `Terminals are unavailable here: ${UNAVAILABLE_WORDS[reason ?? ""] ?? "the reason is unknown"}.`;

export function exitText(exit: Exit | undefined): string {
  if (exit === undefined) return "ended";
  return "code" in exit ? `ended with status ${String(exit.code)}` : `ended by the signal ${exit.signal}`;
}

const labelOf = (model: TerminalsModel, id: string): string => model.sessions.find((session) => session.id === id)?.label ?? "That terminal";

/** What happens to the model when the server says something. */
export function applyServer(model: TerminalsModel, message: ServerMessage): TerminalsModel {
  switch (message.type) {
    case "terminals": {
      // (A session that ended is announced by its own window, below its terminal: not by the one status line.)
      const sessions = message.items;
      const selected = model.selected !== undefined && sessions.some((session) => session.id === model.selected) ? model.selected : sessions[0]?.id;
      const confirm = model.confirm !== undefined && sessions.some((session) => session.id === model.confirm) ? model.confirm : undefined;
      const dropped = Object.fromEntries(Object.entries(model.dropped).filter(([id]) => sessions.some((session) => session.id === id))) as Record<string, true>;
      const unavailable = message.status === "unavailable";
      const { confirm: previousConfirm, ...base } = model;
      void previousConfirm;
      return {
        ...base,
        access: unavailable ? "unavailable" : "ready",
        ...(unavailable && message.reason !== undefined ? { reason: message.reason } : {}),
        sessions,
        ...(selected === undefined ? {} : { selected }),
        ...(confirm === undefined ? {} : { confirm }),
        dropped,
        ...(model.activities === undefined ? {} : { activities: Object.fromEntries(Object.entries(model.activities).filter(([id]) => sessions.some((session) => session.id === id))) }),
        ...(model.notices === undefined ? {} : { notices: pruneNotices(model.notices, sessions.map((session) => session.id)) }),
        status: unavailable ? unavailableText(message.reason) : model.status,
        live: true,
      };
    }
    case "snapshot":
      return message.truncated ? { ...model, dropped: { ...model.dropped, [message.session]: true }, status: "Earlier output was dropped." } : model;
    case "create-result":
      switch (message.outcome) {
        case "created":
          return { ...model, selected: message.id };
        case "limit":
          return { ...model, status: "No more terminals can be opened: the limit is reached. Close one first." };
        case "shutting-down":
          return { ...model, status: "Studio is stopping: no terminal can be opened." };
        case "unavailable":
          return { ...model, access: "unavailable", reason: message.reason, status: unavailableText(message.reason) };
        case "failed":
          return { ...model, status: `The terminal could not be started: ${FAILED_WORDS[message.reason] ?? "the reason is unknown"}.` };
      }
      return model;
    case "close-result": {
      if (message.outcome === "needs-confirmation") return { ...model, confirm: message.session };
      if (message.outcome === "failed") return { ...model, status: `${labelOf(model, message.session)} could not be ended and stays open.` };
      return model.confirm === message.session ? cancelConfirm(model) : model;
    }
    case "terminal-activity": {
      const { [message.session]: before, ...others } = model.activities ?? {};
      if (message.activity === null) return before === undefined ? model : { ...model, activities: others };
      return { ...model, activities: { ...others, [message.session]: message.there ? { ...message.activity, there: true } : message.activity } };
    }
    case "input-refused":
      return {
        ...model,
        status: message.reason === "too-large" ? `${labelOf(model, message.session)}: that input was too large and was refused.` : `${labelOf(model, message.session)} has ended: the input was refused.`,
      };
    case "refused":
      return model;
    case "capability":
      return model;
    case "image-ready":
    case "image-result":
      // Answered to the controller's transfer, which says in words what failed; nothing of the model changes here
      return model;
  }
}

/** The channel is not connected: input is disabled and every tab says so; terminals keep running on the server. */
export function channelLost(model: TerminalsModel): TerminalsModel {
  // While the connection is lost, Studio cannot tell what any terminal does: no activity is kept (FR-020); the server says it again after a connection
  const { activities, ...rest } = model;
  void activities;
  return { ...rest, live: false };
}

/** No capability can be had in this browser window (no ticket, nothing stored, or it was refused). */
export const needsRestart = (model: TerminalsModel): TerminalsModel => ({ ...model, access: "needs-restart", sessions: [], activities: {}, live: false, status: RESTART_TEXT });

export const select = (model: TerminalsModel, id: string): TerminalsModel => (model.sessions.some((session) => session.id === id) ? { ...model, selected: id } : model);

/** The user asks to close a tab: the server decides whether that needs a confirmation. */
export const closeRequest = (id: string): ClientMessage => ({ type: "close", session: id, confirmed: false });
export const closeConfirmed = (id: string): ClientMessage => ({ type: "close", session: id, confirmed: true });
export function cancelConfirm(model: TerminalsModel): TerminalsModel {
  const { confirm, ...rest } = model;
  return confirm === undefined ? model : rest;
}
