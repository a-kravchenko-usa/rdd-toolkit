// Story v3/007: the words of the Session Management window. The state words and the order are the dispatch form's own (`conversationWords`, `listedConversations`); what is said here is only
// what the window itself needs. No word names a function that does not exist: archiving, restoring and deleting sessions are deferred (spec section 4).

export const TITLE = "Session Management";

const UNAVAILABLE: Readonly<Record<string, string>> = {
  "not-initialized": "this folder is not an initialized RDD project",
  "manifest-unreadable": "the project's manifest cannot be read",
  "no-integration": "the project records no agent integration",
  "integration-unregistered": "the project's agent integration is not one this Toolkit supports",
};

export const unavailableWords = (reason: string): string => `Sessions cannot be shown: ${UNAVAILABLE[reason] ?? "the reason is unknown"}.`;
export const NOT_KNOWN_YET = "Whether there are sessions to show is not known yet.";
export const NONE_YET = "Studio has started no session in this project that can be continued yet.";
export const NOTE = "The sessions this Studio started; the dispatch form lists the same";
export const keptNone = (agent: string): string => `${agent}: Studio keeps no sessions for it, so there is nothing to show.`;
export const countWords = (count: number): string => `${String(count)} session${count === 1 ? "" : "s"} in this project`;

// Story v3/007, Slice 2 (FR-006 to FR-008): what a rename says. A refusal changed nothing, and says which class it was, in words; no name, path or output of the agent is in any of them.
export const RENAMING = "Renaming…";
export const NAME_RULE = "A name is 1 to 60 characters, with no line breaks or control characters.";
export const renameWords = (item: string): string => `Rename ${item}`;

const REFUSED: Readonly<Record<string, (agent: string) => string>> = {
  "conversation-unknown": () => "Studio no longer knows this session. Nothing was changed.",
  "conversation-running": () => "It is running again: end it first, or rename it inside the agent with /rename. Nothing was changed.",
  "conversation-reserved": () => "It is being continued or renamed right now. Nothing was changed.",
  "name-unsupported": (agent) => `${agent} has no rename that Studio can use. Nothing was changed.`,
  name: () => `That name is not accepted. ${NAME_RULE} Nothing was changed.`,
  "agent-not-found": (agent) => `${agent} was not found on this computer. Nothing was changed.`,
  "agent-not-usable": (agent) => `${agent} did not answer its version query. Nothing was changed.`,
  "shutting-down": () => "Studio is stopping. Nothing was changed.",
  failed: (agent) => `${agent} could not rename it (its command ended with an error or did not confirm the name). Nothing was changed.`,
  timeout: (agent) => `${agent} took too long to rename it. Nothing was changed.`,
  "not-known": () => "Whether the rename was done is not known: the connection to Studio was lost. Nothing is sent again; look at the list.",
};
export const refusalWords = (reason: string, agent: string): string => (REFUSED[reason] ?? (() => "The rename did not happen, and the reason is not known. Nothing was changed."))(agent);
