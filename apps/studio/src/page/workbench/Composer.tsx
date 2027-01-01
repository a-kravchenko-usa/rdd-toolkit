import { initialFacts } from "@rdd-toolkit/presentation/world";
import type { Draft } from "@rdd-toolkit/presentation/commands";
import type { Rect, View } from "@rdd-toolkit/presentation/windows";
import { RENAME, WindowTile, letterVars, renameText, useComposerForm, useRenameForm, type WindowTileProps } from "@rdd-toolkit/presentation/workbench";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { SEND_LIMIT } from "../commands/composer.js";
import { useDraftFacts, type CommandEntry } from "../commands/entry.js";
import { useKeptFocus } from "../keptFocus.js";
import type { CommandsPart } from "../layout/props.js";
import type { Theme } from "../theme/root.js";
import { TILE_LIMITS } from "./arrangement.js";
import { lookOf } from "./look.js";

// THE COMPOSER OF THE WORKBENCH (Story v3.2/002, plan 3.6 and 4.2; FR-038, FR-039, FR-058), as in the approved case: a document window beside the document in front, which takes no room from the terminals.
// Its parts, their words, what is preselected and what refuses are the letter's; here they stand in two halves that scroll by themselves, so that the text and the exact command stay in view together.
// It is not modal. A command that has started has no letter to fly off: its terminal is shown at once.

export interface ComposerProps {
  readonly part: CommandsPart;
  readonly entry: CommandEntry;
  readonly rect: Rect;
  readonly onRect: (next: Rect) => void;
  readonly view: View;
  readonly theme: Theme;
  readonly can?: WindowTileProps["can"];
}

export function Composer({ part, entry, rect, onRect, view, theme, can }: ComposerProps): ReactNode {
  const { model, controller } = part;
  const { draft } = model;
  const started = draft?.phase === "started";
  const form = useRef<HTMLDivElement | null>(null);
  const focus = useKeptFocus(form);
  useLayoutEffect(() => {
    if (started) controller.sent();
  }, [started, controller]);
  if (draft === undefined) return null;
  const cancel = (): void => {
    if (draft.phase !== "editing") return;
    entry.returnFocus.current();
    controller.cancel();
  };
  const rename = draft.command === RENAME;
  const title = rename ? "Rename Version" : `Send /${draft.command}`;
  const Form = rename ? RenameParts : ComposerParts;
  return (
    <WindowTile label={title} closeLabel="Cancel" onClose={cancel} rect={rect} onRectChange={onRect} view={view} limits={TILE_LIMITS} scheme={theme} z={1060} className="wb-window wb-composer" can={can} parts>
      <div
        className="wb-form" role="dialog" aria-label={title} ref={form} {...focus} style={letterVars(lookOf(theme).document, theme)}
        onKeyDown={(event) => {
          if (event.key !== "Escape" || event.nativeEvent.isComposing || event.keyCode === 229) return;
          event.stopPropagation();
          cancel();
        }}
      >
        <Form key={model.serial} part={part} entry={entry} draft={draft} onCancel={cancel} />
      </div>
    </WindowTile>
  );
}

type PartsProps = Pick<ComposerProps, "part" | "entry"> & { readonly draft: Draft; readonly onCancel: () => void };

function ComposerParts({ part: { model, controller }, entry, draft, onCancel }: PartsProps): ReactNode {
  const notice = useDraftFacts({ draft, controller, facts: entry.facts ?? initialFacts() });
  const parts = useComposerForm({
    draft, commands: model.commands, connected: model.connected, limit: SEND_LIMIT, notice, landed: true, field: entry.field,
    onEdit: (text) => controller.edit(text), onAgent: (agent) => controller.chooseAgent(agent), onModel: (value) => controller.chooseModel(value), onModelId: (id) => controller.typeModel(id),
    onEffort: (value) => controller.chooseEffort(value), onDestination: (value) => controller.chooseDestination(value), onSuperstory: (superstory) => controller.chooseSuperstory(superstory),
    onPart: (choice) => controller.choosePart(choice), onCancel, onSend: () => controller.dispatch(),
  });
  return (
    <>
      <div className="wb-halves">
        <section>{parts.target === undefined ? null : <p className="wb-target" title={parts.target}>{parts.target}</p>}{parts.notices}{parts.start}{parts.text}{parts.command}{parts.refusal}</section>
        <section>{parts.agents}{parts.destination}{parts.agentNotice}</section>
      </div>
      <footer>{parts.reason}{parts.hint}{parts.actions}</footer>
    </>
  );
}

function RenameParts({ part: { model, controller }, entry, draft, onCancel }: PartsProps): ReactNode {
  const parts = useRenameForm({
    draft, commands: model.commands, connected: model.connected, limit: SEND_LIMIT, field: entry.field,
    onEditName: (name) => controller.edit(renameText(draft, name)), onAgent: (agent) => controller.chooseAgent(agent), onCancel, onSend: () => controller.dispatch(),
  });
  return (
    <>
      <div className="wb-halves">
        <section>{parts.name}</section>
        <section>{parts.agents}</section>
      </div>
      <footer>{parts.reason}{parts.actions}</footer>
    </>
  );
}
