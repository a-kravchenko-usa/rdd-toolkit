import type { ReactNode } from "react";
import type { WorkingTreePart } from "../layout/props.js";
import { reviewParts } from "../workingTree/ReviewWindow.js";
import { NO_DIFFERENCE, ONLY_READS } from "./words.js";

// UNCOMMITTED CHANGES IN THE WORKBENCH (Story v3.2/002, plan 4.2; FR-042, FR-058), as in the approved case: the files and the question in the Knowledge window, the difference where the documents stand.
// What is listed, said, refused and discarded is Working Tree Review's; here is only where each part stands.

const Name = ({ path }: { path: string }): ReactNode => {
  const cut = path.lastIndexOf("/");
  return <span title={path}><b>{path.slice(cut + 1)}</b>{cut < 0 ? null : <small>{path.slice(0, cut)}</small>}</span>;
};

/** `shown`: the difference stands among the documents, and so its file is marked. */
export function Changes({ part, shown, onChoose }: { part: WorkingTreePart; shown: boolean; onChoose: () => void }): ReactNode {
  const { model, controller } = part;
  const parts = reviewParts(model, { refresh: () => controller.refresh(), askDiscard: () => controller.askDiscard(), keep: () => controller.keep(), discard: () => controller.discard(), choose: (path) => { controller.choose(path); onChoose(); } }, {
    name: (path) => <Name path={path} />, marked: { path: shown ? model.review?.chosen : undefined },
  });
  if (parts === undefined) return null;
  return (
    <div className="review wb-changes">
      <div className="review-bar"><span>{parts.summary}</span><span className="review-buttons">{parts.refresh}</span></div>
      <div className="wb-changed">{parts.notices}{parts.question}{parts.none}{parts.files}</div>
      <footer>{parts.discard === null ? null : <p>{ONLY_READS}</p>}{parts.foot}{parts.discard === null ? null : <span className="review-buttons">{parts.discard}</span>}</footer>
    </div>
  );
}

export function Difference({ part }: { part: WorkingTreePart }): ReactNode {
  const nothing = (): void => undefined;
  const parts = reviewParts(part.model, { refresh: nothing, choose: nothing, askDiscard: nothing, keep: nothing, discard: nothing });
  return <div className="review wb-difference">{parts?.difference ?? <p className="wb-none">{NO_DIFFERENCE}</p>}</div>;
}
