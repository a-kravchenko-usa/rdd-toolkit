import { TEXT_BYTES, TYPED_MODEL, isBlank, needsText, textProblem } from "@rdd-toolkit/agents/invocation";
import type { CommandId } from "@rdd-toolkit/agents/invocation";
import { carriedVersion, isNestedPath, targetWords } from "../../../core/src/shared/targets.js";
import type { Count, ReleaseFacts } from "../world/index.js";
import { holdsNothing } from "./carried.js";
import { RENAME, RENAME_BLANK, renameName, renamePrefix } from "./rename.js";
import type { Agent, Commands, Conversation, Destination, DispatchResult, PreviewResult, Target } from "./types.js";

// Story v2/010 (FR-010 to FR-014, FR-018, FR-020; plan §2.5): the composer's state and every word it says, as pure functions. It composes no
// command: the exact text shown is the server's answer for the current revision of the text (PD-4). It decides nothing about a Story's
// stages, holds no model or effort word of its own, and never changes the destination or a choice the user made.

/** What an entry point asks the composer to be opened for. */
export interface ComposerRequest {
  readonly command: CommandId;
  readonly target: Target;
}

export interface Draft {
  readonly command: CommandId;
  readonly target: Target;
  readonly text: string;
  /**
   * A New Story in a Superstory (Story v3.1/005, FR-024): the approved parts that have no folder yet, by their folders' names, or `undefined` where the parts table cannot be read; and what was
   * chosen, a part's folder name or another Story. Nothing is chosen for the user while there is a list. The text holds only the user's own words.
   */
  readonly superstory?: { readonly parts: readonly string[] | undefined; readonly choice: string | undefined } | undefined;
  /** The text's revision: a preview is shown only for this one. */
  readonly revision: number;
  readonly preview?: PreviewResult | undefined;
  /** The agent the command is for, by its integration id; `null` while there is a choice the user has not made (Story v3/002, FR-014). */
  readonly agent: string | null;
  readonly destination: "new" | { readonly conversation: string };
  readonly model: string | null;
  /** The model id as typed, for an agent that takes one. Empty means the agent's default. */
  readonly modelId: string;
  readonly effort: string | null;
  /** `sending` until Studio answers or the connection goes; `started` once it confirmed, while the sheet leaves. */
  readonly phase: "editing" | "sending" | "started";
  readonly request?: string | undefined;
  /** Why the last Send did not start anything, or that its outcome is not known. */
  readonly words?: string | undefined;
}

/** Whether a letter starts a new Story in a Superstory: its command's beginning is composed from the choice, and not written into the text. */
const isNewPart = ({ command, target }: ComposerRequest): boolean => command === "rdd-specify" && target.kind === "superstory";
/** The choice that is no part: a Story that the user describes. No folder can have this name. */
export const ANOTHER_STORY = "another";
/** Without a list there is nothing to choose between: the letter is for another Story. */
const withoutList = (parts: readonly string[] | undefined): boolean => parts === undefined || parts.length === 0;

/** A Story's commands are offered its path, the identity the methodology uses; Specify in its registered-Story form. A defect report and a New Story of a version are offered that version's path (Story v3.1.1/004), a release its version's name. Nothing else is pre-filled. */
export function prefillOf(request: ComposerRequest): string {
  const { command, target } = request;
  const carried = carriedVersion(command, target.kind, target.path);
  if (carried !== undefined) return carried;
  if (target.kind === "version" && target.path !== null) {
    const version = target.path.slice(target.path.lastIndexOf("/") + 1);
    // Story v3/010: the text of a version rename is `<source> to <name>`; the source is the pencil's version, never typed, and the user writes only the name that follows
    return command === RENAME ? renamePrefix(version) : version;
  }
  if ((target.kind !== "story" && target.kind !== "superstory") || target.path === null || isNewPart(request)) return "";
  // Story v3.1/005 (FR-022): a Superstory's two commands start with its path
  return command === "rdd-specify" ? `--story ${target.path}` : target.path;
}

/** What stands after "At" in the letter's head: the target's path, and before it, where the path alone does not say it at a glance, what it is (Story v3.1/005, FR-028). */
export function targetLine(command: CommandId, target: Target): string | undefined {
  if (target.path === null) return undefined;
  const words = target.kind === "superstory" || (target.kind === "story" && isNestedPath(target.path)) ? targetWords(command, target.path, target.kind) : undefined;
  return words === undefined ? target.path : `${words} · ${target.path}`;
}

/** The agent a new letter is for before the user has chosen: the only one there is, or the one last sent to; otherwise none. */
export function preselectedAgent(commands: Commands | undefined): string | null {
  if (commands?.status !== "available") return null;
  if (commands.agents.length === 1) return (commands.agents[0] as Agent).id;
  return commands.agents.some((agent) => agent.id === commands.lastAgent) ? commands.lastAgent : null;
}

/**
 * The text as it is previewed and sent. Line breaks at its end are not part of the command: the letter adds one after a prefill so that the caret starts on a new
 * line (`openDraft`), and whatever the user leaves after the last word is not sent either. Nothing else in the text is changed.
 */
export function sentText(draft: Draft): string {
  const text = draft.text.replace(/\n+$/, "");
  if (draft.superstory === undefined) return text;
  const { choice } = draft.superstory;
  return [`--superstory ${draft.target.path ?? ""}`, choice === undefined || choice === ANOTHER_STORY ? "" : choice, text].filter((piece) => piece !== "").join(" ");
}

/**
 * The text a letter opens with. A prefilled path or version is followed by one line break, so that the caret starts on a new line and what the user types
 * begins there; Rename Version's `<source> to ` is not, because its name follows on the same line. Nothing is prefilled: the text stays empty.
 */
export function openingText(request: ComposerRequest): string {
  const prefill = prefillOf(request);
  return prefill === "" || request.command === RENAME ? prefill : `${prefill}\n`;
}

/** `parts` is what a New Story in a Superstory can be started for now; it is asked for by no other letter. */
export function openDraft(request: ComposerRequest, commands?: Commands | undefined, parts?: readonly string[] | undefined): Draft {
  return { command: request.command, target: request.target, text: openingText(request), ...(isNewPart(request) ? { superstory: { parts, choice: withoutList(parts) ? ANOTHER_STORY : undefined } } : {}), revision: 0, agent: preselectedAgent(commands), destination: "new", model: null, modelId: "", effort: null, phase: "editing" };
}

/** The agent the draft is for, as the project offers it now; `undefined` when none is chosen or the chosen one is not offered. */
export function agentOf(draft: Draft, commands: Commands | undefined): Agent | undefined {
  return commands?.status === "available" ? commands.agents.find((agent) => agent.id === draft.agent) : undefined;
}

/** Another agent: its choices, its conversations and its preview are others, so nothing chosen for the one before is kept. The text is. */
export function chooseAgent(draft: Draft, agent: string): Draft {
  if (draft.phase !== "editing" || agent === draft.agent) return draft;
  return { ...draft, agent, destination: "new", model: null, modelId: "", effort: null, revision: draft.revision + 1, preview: undefined, words: undefined };
}

export const typeModel = (draft: Draft, modelId: string): Draft => (draft.phase !== "editing" ? draft : { ...draft, modelId, words: undefined });

/** What was chosen to start: another preview, with the text kept. */
const chosen = (draft: Draft, superstory: Draft["superstory"], words?: string): Draft => ({ ...draft, superstory, revision: draft.revision + 1, preview: undefined, words });

/** One of the listed parts, or another Story (FR-024). */
export function choosePart(draft: Draft, choice: string): Draft {
  const { superstory } = draft;
  if (draft.phase !== "editing" || superstory === undefined || choice === superstory.choice || (choice !== ANOTHER_STORY && superstory.parts?.includes(choice) !== true)) return draft;
  return chosen(draft, { ...superstory, choice });
}

/**
 * The parts that can be started, as the records say it now. The choice is followed live: a chosen part that can no longer be started is given up, the letter says so and Send waits, and the user's
 * own words stay.
 */
export function offerParts(draft: Draft, parts: readonly string[] | undefined): Draft {
  const { superstory } = draft;
  if (draft.phase !== "editing" || superstory === undefined) return draft;
  const before = superstory.parts;
  if (before === parts || (before !== undefined && parts !== undefined && before.length === parts.length && before.every((part, at) => part === parts[at]))) return draft;
  const gone = superstory.choice !== undefined && superstory.choice !== ANOTHER_STORY && parts?.includes(superstory.choice) !== true ? superstory.choice : undefined;
  if (gone !== undefined) return chosen(draft, { parts, choice: withoutList(parts) ? ANOTHER_STORY : undefined }, `${gone} can no longer be started here${withoutList(parts) ? "" : ": choose again"}.`);
  // a list that goes leaves another Story; one that comes asks for the choice, unless the user already describes a Story
  if (withoutList(parts)) return superstory.choice === undefined ? chosen(draft, { parts, choice: ANOTHER_STORY }) : { ...draft, superstory: { ...superstory, parts } };
  return withoutList(before) && isBlank(draft.text) ? chosen(draft, { parts, choice: undefined }) : { ...draft, superstory: { ...superstory, parts } };
}

/** Whether a New Story letter of a version offers to start a Superstory instead (FR-025): only where at least one offered agent has the command. One that was chosen can always be given up. */
export const offersSuperstory = (draft: Draft, commands: Commands | undefined): boolean =>
  draft.target.kind === "stories" && (draft.command === "rdd-superstory" || (commands?.status === "available" && commands.agents.some((agent) => availableFor(agent, "rdd-superstory"))));

/** "Story" or "Superstory" in a version's New Story letter: another command for the same text. */
export function chooseSuperstory(draft: Draft, superstory: boolean): Draft {
  const command = superstory ? "rdd-superstory" : "rdd-specify";
  return draft.phase !== "editing" || draft.target.kind !== "stories" || draft.command === command ? draft : { ...draft, command, revision: draft.revision + 1, preview: undefined, words: undefined };
}

/** Whether the letter that is out is the one asked for. A version's New Story letter is, whichever of its two commands was chosen in it. */
export const sameRequest = (draft: Draft, request: ComposerRequest): boolean => (draft.command === request.command || draft.target.kind === "stories") && draft.target.kind === request.target.kind && draft.target.path === request.target.path;

export const edit = (draft: Draft, text: string): Draft => (draft.phase !== "editing" || text === draft.text ? draft : { ...draft, text, revision: draft.revision + 1, words: undefined });

export const chooseModel = (draft: Draft, model: string | null): Draft => (draft.phase !== "editing" ? draft : { ...draft, model, words: undefined });
export const chooseEffort = (draft: Draft, effort: string | null): Draft => (draft.phase !== "editing" ? draft : { ...draft, effort, words: undefined });
export const chooseDestination = (draft: Draft, destination: Draft["destination"]): Draft => (draft.phase !== "editing" ? draft : { ...draft, destination, words: undefined });

export const previewed = (draft: Draft, result: PreviewResult): Draft => (result.revision === draft.revision ? { ...draft, preview: result } : draft);

/** The preview of the current text, or `undefined` while it is being composed. */
export const currentPreview = (draft: Draft): PreviewResult | undefined => (draft.preview?.revision === draft.revision ? draft.preview : undefined);

/** A conversation can be chosen unless a dispatch is already continuing it: one that ended is resumed in a new terminal, one that runs is typed into (no one asks whether its agent is busy). */
export const continuable = (conversation: Conversation): boolean => conversation.state !== "reserved";

/** The earlier conversations as the letter lists them: the newest that ended by itself first, marked as suggested, then the others, newest first. Nothing is chosen for the user. */
export function listedConversations(conversations: readonly Conversation[]): { readonly listed: readonly Conversation[]; readonly suggested: string | undefined } {
  const newest = [...conversations].reverse();
  const suggested = newest.find((item) => item.state === "ended-normally");
  return { listed: suggested === undefined ? newest : [suggested, ...newest.filter((item) => item !== suggested)], suggested: suggested?.id };
}

export function destinationOf(draft: Draft, commands?: Commands): Destination {
  if (draft.destination !== "new") {
    const { conversation } = draft.destination;
    const found = commands?.status === "available" ? commands.conversations.find((item) => item.id === conversation) : undefined;
    return { kind: found?.state === "running" ? "running" : "continue", conversation };
  }
  const modelId = draft.modelId.trim();
  return { kind: "new", model: draft.model, effort: draft.effort, ...(modelId === "" ? {} : { modelId }) };
}

const BLANK_WORDS: Partial<Readonly<Record<CommandId, string>>> = {
  "rdd-specify": "Describe the Story first",
  "rdd-superstory": "Describe what the Superstory is for first",
  "rdd-fix": "Describe the defect first",
  "rdd-register-version": "Describe the version to register first",
  "rdd-release-version": "Name the version first",
  "rdd-rename-version": RENAME_BLANK,
};

const UNAVAILABLE_WORDS: Readonly<Record<string, string>> = {
  "not-initialized": "this folder is not an initialized RDD project",
  "manifest-unreadable": "the project's manifest cannot be read",
  "no-integration": "the project records no agent integration",
  "integration-unregistered": "the project's agent integration is not one this Toolkit supports",
};

const notInstalled = (command: CommandId): string => `/${command} is not installed in this project`;
const notSupported = (agent: Agent): string => `Studio cannot send a command to ${agent.displayName} yet`;
const availableFor = (agent: Agent, command: CommandId): boolean => agent.commands.find((item) => item.id === command)?.available === true;
/** The agent integration's own words, when it says it cannot be sent `command` where this project is (Story v3/002). */
const limitationOf = (agent: Agent, command: CommandId): string | undefined => {
  const item = agent.commands.find((candidate) => candidate.id === command);
  return item?.reason === "limited" ? (item.explanation ?? `Studio cannot send /${command} to ${agent.displayName} in this project`) : undefined;
};

/** Why `command` cannot be run here at all, or `undefined` when at least one offered agent can be asked to run it (FR-002; Story v3/002, FR-013). */
export function unavailableWords(command: CommandId, commands: Commands | undefined): string | undefined {
  if (commands === undefined) return "whether it can be run is not known yet";
  if (commands.status === "unavailable") return UNAVAILABLE_WORDS[commands.reason] ?? "the reason is unknown";
  if (commands.agents.some((agent) => availableFor(agent, command))) return undefined;
  for (const agent of commands.agents) {
    const limitation = limitationOf(agent, command);
    if (limitation !== undefined) return limitation;
  }
  const unsupported = commands.agents.find((agent) => agent.commands.find((item) => item.id === command)?.reason === "not-supported");
  return unsupported === undefined ? notInstalled(command) : notSupported(unsupported);
}

/** Why this letter's command cannot go to this letter's agent, or `undefined`. Another agent is never suggested in its place. */
export function draftUnavailableWords(draft: Draft, commands: Commands | undefined): string | undefined {
  if (commands === undefined || commands.status === "unavailable") return unavailableWords(draft.command, commands);
  const agent = agentOf(draft, commands);
  if (agent === undefined) return draft.agent === null ? undefined : "the agent this letter is for is no longer offered in this project";
  if (availableFor(agent, draft.command)) return undefined;
  if (agent.commands.find((item) => item.id === draft.command)?.reason === "not-supported") return notSupported(agent);
  const limitation = limitationOf(agent, draft.command);
  if (limitation !== undefined) return limitation;
  return commands.agents.length === 1 ? notInstalled(draft.command) : `/${draft.command} is not installed for ${agent.displayName}`;
}

/** How the effort of a terminal that runs `agent` is changed, when that agent's adapter says how. */
export function effortChangeFor(commands: Commands | undefined, agent: string | undefined): Agent["effortChange"] {
  return commands?.status === "available" ? commands.agents.find((offered) => offered.id === agent)?.effortChange : undefined;
}

export const CHOOSE_AGENT = "Choose an agent";

/** Why Send waits in a New Story letter of a Superstory while there is a list and nothing is chosen. */
export const CHOOSE_PART = "Choose which Story to start.";

export const NOT_CONNECTED = "Not connected: nothing was sent";

/**
 * How large a message the application's own Send would make of a draft, and the bound it accepts. A text within its own bound can still exceed it once encoded, and is then refused here,
 * never sent. Left out, only the text's own rules apply.
 */
export interface SendLimit {
  readonly bytesOf: (draft: Draft) => number;
  readonly max: number;
}

/** Why the text cannot be sent as it is (FR-012), or `undefined`. It is never altered. */
export function textWords(draft: Draft, limit?: SendLimit): string | undefined {
  // what a New Story in a Superstory sends is longer than what was typed
  const problem = textProblem(draft.superstory === undefined ? draft.text : sentText(draft));
  if (problem === "too-long") return `The text is longer than ${TEXT_BYTES.toLocaleString("en-US")} bytes`;
  if (problem === "control") return "The text holds a control character";
  if (problem === "invalid") return "The text is not valid text";
  if (draft.command === RENAME && isBlank(renameName(draft))) return RENAME_BLANK;
  if (draft.superstory !== undefined) {
    if (draft.superstory.choice === undefined) return CHOOSE_PART;
    if (draft.superstory.choice === ANOTHER_STORY && isBlank(draft.text)) return "Describe the Story.";
  } else if (needsText(draft.target.kind, draft.command) && (isBlank(draft.text) || holdsNothing(draft))) return BLANK_WORDS[draft.command] ?? "Describe it first";
  return limit !== undefined && limit.bytesOf(draft) > limit.max ? "The text is too long to send in one message" : undefined;
}

/**
 * What the letter shows as the command: the current text's preview; while that one is being composed, the one before, so that the letter does not empty and change its height at every letter
 * typed. Nothing where the text cannot be previewed at all, or none has arrived yet. It is for the eye only: Send waits for the current one.
 */
export function shownPreview(draft: Draft, limit?: SendLimit): PreviewResult | undefined {
  const current = currentPreview(draft);
  if (current !== undefined) return current;
  return (!holdsNothing(draft) || draft.superstory !== undefined) && textWords(draft, limit) !== undefined ? undefined : draft.preview;
}

/** Why Send does nothing while the preview of the current text is on its way. */
export const AWAITING_PREVIEW = "Waiting for the preview of the current text";

/** Why Send does nothing now, in words, or `undefined` when a press would send (FR-011). */
export function blocker(draft: Draft, commands: Commands | undefined, connected: boolean, limit?: SendLimit): string | undefined {
  if (draft.phase !== "editing") return "Sending";
  if (!connected) return NOT_CONNECTED;
  const unavailable = draftUnavailableWords(draft, commands);
  if (unavailable !== undefined) return unavailable;
  if (draft.agent === null) return CHOOSE_AGENT;
  if (draft.destination !== "new") {
    const id = draft.destination.conversation;
    const found = commands?.status === "available" ? commands.conversations.find((item) => item.id === id && item.agent === draft.agent) : undefined;
    if (found === undefined || !continuable(found)) return "Choose a conversation that can be continued";
  }
  const modelId = draft.destination === "new" ? draft.modelId.trim() : "";
  if (modelId !== "" && !TYPED_MODEL.test(modelId)) return "A model id has no spaces and at most 256 characters";
  const text = textWords(draft, limit);
  if (text !== undefined) return text;
  const preview = currentPreview(draft);
  if (preview === undefined) return AWAITING_PREVIEW;
  return preview.outcome === "refused" ? preview.reason : undefined;
}

export const sending = (draft: Draft, request: string): Draft => ({ ...draft, phase: "sending", request, words: undefined });

export const UNKNOWN_OUTCOME =
  "The connection was lost after Send: whether the terminal started is not known. If it started, it is listed among the terminals once Studio reconnects. Check there before sending again.";

/** What composed the preview is no longer what would compose it: it is dropped, to be asked for again. */
export const stale = (draft: Draft): Draft => ({ ...draft, revision: draft.revision + 1, preview: undefined });

/** The connection went: a Send in flight has an outcome that is NOT KNOWN, never a failure; the preview is composed again once it is back. */
export function lost(draft: Draft): Draft {
  const dropped = stale(draft);
  return draft.phase === "sending" ? { ...dropped, phase: "editing", request: undefined, words: UNKNOWN_OUTCOME } : dropped;
}

const nameOf = (commands: Commands | undefined, agent: string | null): string => (commands?.status === "available" ? commands.agents.find((offered) => offered.id === agent)?.displayName : undefined) ?? "The agent";

/** The words of a confirmed refusal (FR-018): nothing was started, and why. */
export function refusalWords(reason: string, draft: Draft, commands: Commands | undefined): string {
  const agent = nameOf(commands, draft.agent);
  const version = draft.target.path?.split("/")[2] ?? "the version";
  const folder = draft.target.path?.split("/").at(-1) ?? "the folder";
  const chosen = draft.destination === "new" || commands?.status !== "available" ? undefined : commands.conversations.find((item) => draft.destination !== "new" && item.id === draft.destination.conversation);
  const preview = currentPreview(draft);
  const words: Readonly<Record<string, string>> = {
    "terminals-unavailable": "terminals are unavailable here",
    limit: "no more terminals can be opened: the limit is reached. Close one first",
    "shutting-down": "Studio is stopping",
    "command-unavailable": draftUnavailableWords(draft, commands) ?? `/${draft.command} is not available in this project now`,
    "target-gone": draft.target.kind === "story" ? "the Story is no longer there" : draft.target.kind === "superstory" ? "the Superstory is no longer there" : draft.target.kind === "stories" ? "the stories folder is no longer there" : draft.target.kind === "version" ? `${version} is no longer there` : "Ongoing is no longer there",
    "target-changed": draft.target.kind === "superstory" ? `${folder} is no longer a Superstory` : draft.target.path !== null && isNestedPath(draft.target.path) ? `${folder} is no longer recorded as a Story of a Superstory` : `${folder} is a Superstory now, and no longer a Story`,
    "version-not-in-development": `${version} is not recorded In Development`,
    "version-unreadable": `${version}'s status cannot be read`,
    text: textWords(draft) ?? "the text cannot be sent",
    blank: draft.superstory !== undefined ? "the Story is not described" : (BLANK_WORDS[draft.command] ?? "the text is empty"),
    choice: draft.modelId.trim() === "" ? "that model or effort is no longer offered" : `that model id cannot be passed to ${agent}, or that effort is no longer offered`,
    "prompt-refused": preview?.outcome === "refused" ? preview.reason : "the agent's integration refuses this prompt",
    "conversation-unknown": "that conversation is no longer known",
    "conversation-running": `${chosen?.label ?? "that terminal"} runs ${agent} again: choose it again to type the command into it`,
    "conversation-reserved": "that conversation is already being continued",
    "conversation-ended": `${chosen?.label ?? "that terminal"} ended before the command reached it: nothing was typed, and no new session was started. Choose its conversation again to continue it`,
    "agent-not-found": `${agent} is not available: not found on the search path`,
    "agent-not-usable": `${agent} is not available: it did not answer its version query`,
    "start-failed": "the terminal could not be started",
  };
  const why = words[reason] ?? "the reason is unknown";
  // An agent integration's own words are whole sentences already.
  return `Nothing was started: ${why}${why.endsWith(".") ? "" : "."}`;
}

export function answered(draft: Draft, result: DispatchResult, commands: Commands | undefined): Draft {
  if (draft.phase !== "sending" || result.request !== draft.request) return draft;
  if (result.outcome === "started" || result.outcome === "delivered") return { ...draft, phase: "started" };
  return { ...draft, phase: "editing", request: undefined, words: refusalWords(result.reason, draft, commands) };
}

/** The sentence of a confirmed start (FR-020): only what Studio did. */
export function startedSentence(result: Extract<DispatchResult, { outcome: "started" }>, commands: Commands | undefined, continuedFrom: string | undefined): string {
  if (result.continued) return `Continued ${continuedFrom ?? "a"}'s conversation in ${result.label} with /${result.command}`;
  const choices = commands?.status === "available" ? commands.agents.find((offered) => offered.id === result.agent)?.choices : undefined;
  const asked = [
    result.model === undefined ? undefined : `model requested: ${choices?.models.find((item) => item.id === result.model)?.label ?? result.model}`,
    result.modelId === undefined ? undefined : `model requested: ${result.modelId}`,
    result.effort === undefined ? undefined : `effort requested: ${choices?.efforts.find((item) => item.id === result.effort)?.label ?? result.effort}`,
  ].filter((part) => part !== undefined);
  return `Started ${nameOf(commands, result.agent)} with /${result.command} in ${result.label}${asked.length === 0 ? "" : ` (${asked.join(", ")})`}`;
}

/** The state of a conversation in words (FR-013). */
export function conversationWords(conversation: Conversation, agent: string): string {
  switch (conversation.state) {
    case "running":
      return `${conversation.label} is still running ${agent}: Send types the command into it`;
    case "reserved":
      return `${conversation.label} is already being continued`;
    case "ended-normally": {
      const code = conversation.exit !== undefined && "code" in conversation.exit ? conversation.exit.code : 0;
      return code === 0 ? "ended by itself" : `ended by itself (exit code ${String(code)})`;
    }
    case "ended-forcibly":
      return `${conversation.label} was ended forcibly${conversation.exit !== undefined && "signal" in conversation.exit ? ` (${conversation.exit.signal})` : " (closed while running)"}: its last turn may be incomplete`;
  }
}

/** Characters that can reorder or hide text are shown in the preview as their code points; the text sent is unchanged (FR-012). */
export function visibleText(text: string): string {
  return text.replace(/[\u00ad\u061c\u180e\u200b-\u200f\u2028-\u202e\u2060-\u2064\u2066-\u2069\ufeff]/g, (character) => `\u27e8U+${(character.codePointAt(0) as number).toString(16).toUpperCase().padStart(4, "0")}\u27e9`);
}

/** The first line at the head of a release's letter (Story v2/011, FR-006, BR-5). */
export const RELEASE_RECORDS_ONLY = "This command records a release your team has already performed. Studio releases, deploys and publishes nothing.";

const counted = (count: Count, one: string, many: string, unknown: string): string =>
  count.kind === "known" ? `${count.count} ${count.count === 1 ? one : many}`
  : count.kind === "at-least" && count.count > 0 ? `at least ${count.count} ${count.count === 1 ? one : many}, some not readable`
  : `${unknown}: unknown`;

/** The Superstories that are not closed, first (Story v3.1/005, FR-030): one with its count, several each by its number. */
function superstoriesRecorded(all: NonNullable<ReleaseFacts["superstories"]>): string[] {
  const open = all.filter((one) => one.closure === "not-closed");
  const unknown = all.length - open.length;
  const counts = open.length === 1 ? open[0]!.parts : open.map((one) => `${one.number}: ${one.parts}`).join(", ");
  return [
    ...(open.length === 0 ? [] : [`${open.length} ${open.length === 1 ? "Superstory" : "Superstories"} not closed (${counts})`]),
    ...(unknown === 0 ? [] : [`${unknown} ${unknown === 1 ? "Superstory" : "Superstories"} whose closure is unknown`]),
  ];
}

/** What the records say about the version, in one sentence (FR-007): unknown is said as unknown, never as zero. It informs and disables nothing. */
export function releaseRecorded(version: string, facts: ReleaseFacts): string {
  const parts = [
    ...(facts.superstories === undefined
      ? [counted(facts.unclosed, "Story not completed", "Stories not completed", "Stories not completed")]
      : [...superstoriesRecorded(facts.superstories), counted(facts.unclosed, "other Story not completed", "other Stories not completed", "other Stories not completed")]),
    counted(facts.blockers, "Release Blocker open", "Release Blockers open", "open Release Blockers"),
    counted(facts.issues, "Issue open", "Issues open", "open Issues"),
  ];
  return `Recorded for ${version}: ${parts.join("; ")}.`;
}
