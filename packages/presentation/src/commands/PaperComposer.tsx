import type { DocumentStyle } from "../foundation/index.js";
import { letterVars, useComposerForm, type ComposerFormProps } from "./ComposerForm.js";
import { PaperFrame, type Stage } from "./PaperFrame.js";

// Story v2/010 (FR-010 to FR-014, FR-023): the composer: a letter on the sheet, ported from the approved case's paper variant. What stands on it is `ComposerForm`'s; here is its order on the sheet.

export { startWriting } from "./ComposerForm.js";

export interface PaperComposerProps extends Omit<ComposerFormProps, "landed"> {
  doc: DocumentStyle;
  stage: Stage;
}

export function PaperComposer(props: PaperComposerProps) {
  const { draft, doc, stage } = props;
  const parts = useComposerForm({ ...props, landed: stage.flight.phase === "open" });
  return (
    <PaperFrame stage={stage} label={`Send /${draft.command}`} style={letterVars(doc, stage.theme)} onKeyDown={(event) => { if (event.key === "Escape" && !event.nativeEvent.isComposing && event.keyCode !== 229) { event.stopPropagation(); props.onCancel(); } }}>
      <div className="paper-body">
        {parts.head}
        {parts.notices}
        {parts.start}
        {parts.text}
        {parts.hint}
        {parts.agents}
        {parts.destination}
        {parts.command}
        {parts.refusal}
        {parts.agentNotice}
        {parts.reason}
        {parts.actions}
      </div>
    </PaperFrame>
  );
}
