import type { RefObject } from "react";
import { UnwrapMark, type Theme } from "../foundation/index.js";
import { TerminalPeek, unwrapLabel, type Heading, type TerminalActivity } from "../windows/TerminalParts.js";
import { terminalFrame, terminalVars } from "./terminalLook.js";

// A TERMINAL OUT OF VIEW (Story v3.2/002, plan 3.8; FR-032): the small Porthole without its outline: a button with the title, the state's word and the last rows, that brings the terminal back.

export interface MinimizedTerminalProps {
  readonly label: string;
  readonly heading: Heading;
  readonly activity?: TerminalActivity | undefined;
  readonly tail: readonly string[];
  readonly scheme: Theme;
  readonly className?: string | undefined;
  readonly buttonRef?: RefObject<HTMLButtonElement | null> | ((button: HTMLButtonElement | null) => void) | undefined;
  readonly onShow: () => void;
}

export function MinimizedTerminal({ label, heading, activity, tail, scheme, className, buttonRef, onShow }: MinimizedTerminalProps) {
  // the frame of one in view, without its depth
  const { frameBackground, frameBorder, frameRadius } = terminalFrame(scheme);
  return (
    <div className={className} data-porthole="" data-scheme={scheme} style={{ ...terminalVars(scheme), background: frameBackground, borderRadius: frameRadius, boxShadow: `inset 0 0 0 1px ${frameBorder}, inset 0 0 0 4px var(--ct-rim)` }}>
      <button ref={buttonRef} type="button" className="ct-wrapped" aria-label={unwrapLabel(label, heading)} title="Unwrap" onClick={onShow}>
        <TerminalPeek heading={heading} label={label} tail={tail} activity={activity} />
        <span className="ct-unwrap"><UnwrapMark /></span>
      </button>
    </div>
  );
}
