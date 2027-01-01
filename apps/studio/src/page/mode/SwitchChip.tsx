// Story v3.2/002 (FR-003, FR-007): the control in the world that changes to the other presentation: a chip in the look of the ones beside it, and the sentence that a choice will not last.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { switchLabel } from "../../shared/mode.js";
import type { ModePart } from "../layout/props.js";
import type { SwitchPlace } from "./place.js";
import { NOT_REMEMBERED, SENTENCE_MS } from "./words.js";

/** The failed choice whose sentence stands now; 0 for none. */
export function useNotRemembered(unremembered: number): number {
  const [said, setSaid] = useState(0);
  useEffect(() => {
    setSaid(unremembered);
    if (unremembered === 0) return undefined;
    const timer = setTimeout(() => setSaid(0), SENTENCE_MS);
    return () => clearTimeout(timer);
  }, [unremembered]);
  return said;
}

/**
 * After a switch the control that made it is gone with its presentation, and the focus goes to the one that leads back. It goes there last: a window or a question that is open in the page is drawn anew
 * and would take the focus as if it had just been opened, and a second Enter would then answer it.
 */
export function useArrivedFocus(arrived: boolean) {
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (arrived) queueMicrotask(() => button.current?.focus({ preventScroll: true }));
    // once, as the presentation comes
  }, []);
  return button;
}

export function SwitchChip({ part, place }: { part: ModePart; place: SwitchPlace }): ReactNode {
  const button = useArrivedFocus(part.arrived);
  const said = useNotRemembered(part.unremembered);
  return (
    <div className="mode-switch" style={{ right: place.right, top: place.top }}>
      <button ref={button} type="button" className="mode-chip" onClick={part.onSwitch}>{switchLabel(part.mode)}</button>
      <p className="mode-said" role="status" data-shown={said !== 0}>{said !== 0 ? NOT_REMEMBERED : ""}</p>
    </div>
  );
}
