import type { CSSProperties, RefObject } from "react";
import { releaseFacts, type Facts } from "@rdd-toolkit/presentation/world";
import { Letter } from "@rdd-toolkit/presentation/commands";
import type { DocumentStyle } from "@rdd-toolkit/presentation/foundation";
import { RELEASE_RECORDS_ONLY, SEND_LIMIT, releaseRecorded } from "./composer.js";
import type { CommandsController, CommandsModel } from "./controller.js";

// The Paper composer over the world (Story v2/010, PD-8): the presentation package's letter (Story v3/005, Slice 13) with Studio's controller behind its handlers. The letter flies in when a
// draft opens, folds away when it is cancelled, and flies off only when Studio has confirmed a start. A polite sentence says what was started. It is a sibling of the world's boundary.

export interface CommandLayerProps {
  readonly model: CommandsModel;
  readonly controller: CommandsController;
  readonly doc: DocumentStyle;
  readonly theme: "light" | "dark";
  readonly view: { readonly width: number; readonly height: number };
  readonly origin: { readonly x: number; readonly y: number };
  readonly field: RefObject<HTMLTextAreaElement | null>;
  readonly returnFocus: () => void;
  readonly chips: CSSProperties;
  /** What the records say of the versions, for the release sheet's words (Story v2/011). */
  readonly facts: Facts;
}

export function CommandLayer({ model, controller, doc, theme, view, origin, field, returnFocus, chips, facts }: CommandLayerProps) {
  const draft = model.draft;
  const path = draft?.command === "rdd-release-version" ? draft.target.path : null;
  const notice = path === null ? undefined : [RELEASE_RECORDS_ONLY, releaseRecorded(path.slice(path.lastIndexOf("/") + 1), releaseFacts(facts, path))];
  return (
    <Letter
      draft={draft} serial={model.serial} commands={model.commands} connected={model.connected} limit={SEND_LIMIT} notice={notice}
      doc={doc} theme={theme} view={view} origin={origin} field={field} returnFocus={returnFocus} sentence={model.sentence} chips={chips}
      onEdit={(text) => controller.edit(text)}
      onAgent={(agent) => controller.chooseAgent(agent)} onModelId={(id) => controller.typeModel(id)} onModel={(value) => controller.chooseModel(value)}
      onEffort={(value) => controller.chooseEffort(value)}
      onDestination={(value) => controller.chooseDestination(value)}
      onSend={() => controller.dispatch()}
      onCancel={() => controller.cancel()}
      onSent={() => controller.sent()}
    />
  );
}
