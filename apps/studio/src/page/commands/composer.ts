import { DISPATCH_MESSAGE_BYTES, blocker as letterBlocker, destinationOf, sentText, textWords as letterTextWords, utf8Bytes, type Commands, type Draft, type SendLimit } from "@rdd-toolkit/presentation/commands";

// Studio's letter rules: the presentation package's (Story v3/005, Slice 13), with the one thing that is Studio's: how large the message a Send makes is, on Studio's channel.

export {
  AWAITING_PREVIEW, CHOOSE_AGENT, NOT_CONNECTED, RELEASE_RECORDS_ONLY, UNKNOWN_OUTCOME,
  agentOf, answered, chooseAgent, chooseDestination, chooseEffort, chooseModel, choosePart, chooseSuperstory, continuable, conversationWords, currentPreview, destinationOf, draftUnavailableWords, edit, effortChangeFor,
  listedConversations, lost, offerParts, openDraft, openingText, prefillOf, preselectedAgent, previewed, refusalWords, releaseRecorded, sameRequest, sending, sentText, shownPreview, stale, startedSentence, typeModel, unavailableWords, visibleText,
} from "@rdd-toolkit/presentation/commands";
export type { ComposerRequest, Draft } from "@rdd-toolkit/presentation/commands";

/** The size of the message a Send would make: a text within its own bound can still exceed it once encoded, and is then refused here, never sent. */
export function messageBytes(draft: Draft): number {
  return utf8Bytes(JSON.stringify({ type: "dispatch", request: "0".repeat(32), agent: draft.agent ?? "", command: draft.command, target: draft.target, destination: destinationOf(draft), text: sentText(draft), cols: 500, rows: 200 }));
}

export const SEND_LIMIT: SendLimit = { bytesOf: messageBytes, max: DISPATCH_MESSAGE_BYTES };

/** Why the text cannot be sent as it is (FR-012), or `undefined`. It is never altered. */
export const textWords = (draft: Draft): string | undefined => letterTextWords(draft, SEND_LIMIT);

/** Why Send does nothing now, in words, or `undefined` when a press would send (FR-011). */
export const blocker = (draft: Draft, commands: Commands | undefined, connected: boolean): string | undefined => letterBlocker(draft, commands, connected, SEND_LIMIT);
