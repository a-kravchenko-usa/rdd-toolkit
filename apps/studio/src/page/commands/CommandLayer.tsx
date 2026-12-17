import { useEffect, useLayoutEffect, useRef, type CSSProperties, type RefObject } from "react";
import type { Facts } from "../facts";
import { releaseFacts } from "../versions.js";
import type { DocumentStyle } from "../world/index.js";
import { RELEASE_RECORDS_ONLY, releaseRecorded } from "./composer.js";
import type { CommandsController, CommandsModel } from "./controller.js";
import { useFlight } from "./flight.js";
import { PaperComposer } from "./PaperComposer.js";
import { composerMiddle } from "./paperTiming.js";

// Story v2/010 (plan §2.8): the composer as the page lays it over the world: the sheet with its movements, and the sentence of what was
// started. One composer at a time; nothing here sends but the sheet's own Send.

export interface CommandLayerProps {
  model: CommandsModel;
  controller: CommandsController;
  doc: DocumentStyle;
  theme: "light" | "dark";
  view: { width: number; height: number };
  /** Where the sheet comes from, as the entry point that opened it says. */
  origin: { x: number; y: number };
  /** The sheet's text field, so that another entry point can give the composer that is out the focus. */
  field: RefObject<HTMLTextAreaElement | null>;
  /** Gives the focus back to what opened the composer. */
  returnFocus: () => void;
  chips: CSSProperties;
  /** The recorded facts: a release's letter says what they hold about its version. */
  facts: Facts;
}

export function CommandLayer({ model, controller, doc, theme, view, origin, field, returnFocus, chips, facts }: CommandLayerProps) {
  const { flight, controller: movement } = useFlight();
  const draft = model.draft;
  const path = draft?.command === "rdd-release-version" ? draft.target.path : null;
  const notice = path === null ? undefined : [RELEASE_RECORDS_ONLY, releaseRecorded(path.slice(path.lastIndexOf("/") + 1), releaseFacts(facts, path))];
  const serial = draft === undefined ? undefined : model.serial;
  useLayoutEffect(() => {
    if (serial === undefined) movement.reset();
    else movement.play("opening");
  }, [serial, movement]);
  // No movement starts before Studio's answer: the sheet folds and flies only once the start is confirmed.
  const started = draft?.phase === "started";
  useEffect(() => {
    if (started) movement.play("sending", () => controller.sent());
  }, [started, movement, controller]);
  const closing = useRef(false);
  const cancel = (): void => {
    if (closing.current || draft?.phase !== "editing") return;
    closing.current = true;
    returnFocus();
    movement.play("closing", () => {
      closing.current = false;
      controller.cancel();
    });
  };
  return (
    <>
      {draft === undefined ? null : (
        <PaperComposer
          key={model.serial}
          draft={draft}
          commands={model.commands}
          connected={model.connected}
          notice={notice}
          doc={doc}
          stage={{ flight, origin, theme, view, cx: composerMiddle(view.width) }}
          field={field}
          onEdit={(text) => controller.edit(text)}
          onAgent={(agent) => controller.chooseAgent(agent)} onModelId={(id) => controller.typeModel(id)} onModel={(value) => controller.chooseModel(value)}
          onEffort={(value) => controller.chooseEffort(value)}
          onDestination={(value) => controller.chooseDestination(value)}
          onCancel={cancel}
          onSend={() => { if (!closing.current) controller.dispatch(); }}
        />
      )}
      <div className="paper-sentence" style={chips} role="status" aria-live="polite">{model.sentence === undefined ? null : <p>{model.sentence}</p>}</div>
    </>
  );
}
