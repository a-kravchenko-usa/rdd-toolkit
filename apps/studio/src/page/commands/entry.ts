import { RELEASE_RECORDS_ONLY, guidanceFor, releaseRecorded, superstoryGuidance, unavailableWords, type ComposerRequest, type Draft, type Guidance, type SuperstoryGuidance } from "@rdd-toolkit/presentation/commands";
import { factsOf, initialFacts, releaseFacts, startableParts, type Facts, type PartDifference } from "@rdd-toolkit/presentation/world";
import { useCallback, useEffect, useMemo, useRef, type RefObject } from "react";
import type { LayoutProps } from "../layout/props.js";
import type { CommandsController } from "./controller.js";

// THE WAY INTO A COMMAND (Story v3.2/002, plan 3.2; FR-002, FR-036, FR-037), the same for both presentations: which composer opens and with what, the reason a command is not available, and the guidance
// of a Story or Superstory from the records as last delivered. Out of `WorldLayout.tsx`, which keeps the place its letter flies from. Pressing an action only opens the composer: nothing is sent here.

/** The parts a New Story in the Superstory at `path` can be started for, or `undefined` where its table cannot be read. */
export function partsOf(facts: Facts, path: string): readonly string[] | undefined {
  const parts = startableParts(facts, path);
  return "no" in parts ? undefined : parts;
}

/** What the records give an open composer: the parts of its Superstory, followed live while it is out (Story v3.1/005, FR-024), and the sentences a release begins with (Story v2/011). */
export function useDraftFacts({ draft, controller, facts }: { readonly draft: Draft | undefined; readonly controller: CommandsController | undefined; readonly facts: Facts }): readonly string[] | undefined {
  const superstory = draft?.superstory === undefined ? null : draft.target.path;
  useEffect(() => {
    if (superstory !== null) controller?.offerParts(partsOf(facts, superstory));
  }, [controller, facts, superstory]);
  const path = draft?.command === "rdd-release-version" ? draft.target.path : null;
  return path === null ? undefined : [RELEASE_RECORDS_ONLY, releaseRecorded(path.slice(path.lastIndexOf("/") + 1), releaseFacts(facts, path))];
}

export interface CommandEntry {
  /** The composer's text, for the focus. */
  readonly field: RefObject<HTMLTextAreaElement | null>;
  /** The records as last delivered; `undefined` before there are any. */
  readonly facts: Facts | undefined;
  /** Gives the focus back to what opened the composer. */
  readonly returnFocus: RefObject<() => void>;
  /** Opens a composer for a request; `opening` is called first when one opens. One at a time: with another one out, that one takes the focus and keeps what was typed. */
  readonly open: (request: ComposerRequest, back: () => void, opening?: () => void) => void;
  readonly composerOut: () => boolean;
  readonly focusComposer: () => void;
  /** Why a command cannot be started here, in today's words, or `undefined`. */
  readonly unavailable: (command: ComposerRequest["command"]) => string | undefined;
  readonly guidance: (story: string) => Guidance;
  /** `outOfDate` are the differences that are said of the Superstory's table now. */
  readonly superstoryGuidance: (superstory: string, outOfDate: readonly PartDifference[]) => SuperstoryGuidance;
}

/** `home` is where the focus goes when a composer is cancelled whose opener went with the other presentation. */
export function useCommandEntry({ commands, city }: Pick<LayoutProps, "commands" | "city">, home: string): CommandEntry {
  const controller = commands?.controller;
  const field = useRef<HTMLTextAreaElement | null>(null);
  const returnFocus = useRef<() => void>(() => globalThis.document.querySelector<HTMLElement>(home)?.focus({ preventScroll: true }));
  const records = city?.snapshot?.records;
  const facts = records === undefined ? undefined : factsOf(records);
  /** The facts as last delivered, for a composer that is opened from them. */
  const latest = useRef(initialFacts());
  latest.current = facts ?? initialFacts();
  const composerOut = useCallback(() => controller?.model.draft !== undefined, [controller]);
  const focusComposer = useCallback(() => field.current?.focus(), []);
  const open = useCallback(
    (request: ComposerRequest, back: () => void, opening?: () => void): void => {
      if (controller === undefined) return;
      if (controller.model.draft !== undefined) return focusComposer();
      opening?.();
      returnFocus.current = back;
      // a New Story in a Superstory opens with the parts it can be started for (Story v3.1/005)
      const { target } = request;
      controller.open(request, request.command === "rdd-specify" && target.kind === "superstory" && target.path !== null ? partsOf(latest.current, target.path) : undefined);
    },
    [controller, focusComposer],
  );
  const said = commands?.model.commands;
  const unavailable = useCallback((command: ComposerRequest["command"]) => (said === undefined ? undefined : unavailableWords(command, said)), [said]);
  const guidance = useCallback((story: string) => guidanceFor(facts ?? initialFacts(), story, unavailable), [facts, unavailable]);
  const ofSuperstory = useCallback((superstory: string, outOfDate: readonly PartDifference[]) => superstoryGuidance(facts ?? initialFacts(), superstory, outOfDate, unavailable), [facts, unavailable]);
  return useMemo(
    () => ({ field, facts, returnFocus, open, composerOut, focusComposer, unavailable, guidance, superstoryGuidance: ofSuperstory }),
    [facts, open, composerOut, focusComposer, unavailable, guidance, ofSuperstory],
  );
}
