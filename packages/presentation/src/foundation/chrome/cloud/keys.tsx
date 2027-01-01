import type { CSSProperties, ReactNode, RefObject } from "react";
import type { CloudStyle, TerminalStyle } from "../../look/skin.js";
import { CrossMark } from "../TitleBar.js";

// The Porthole's round keys and the variables what stands in it reads its colors from: out of `Cloud.tsx` (Story v3.2/002, plan 3.7), so that a terminal that stands in a plain window has the very same.

const WrapMark = () => (
  <svg aria-hidden width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" style={{ display: "block" }}>
    <polyline points="10.2 5 7 5 7 1.8" />
    <polyline points="1.8 7 5 7 5 10.2" />
    <line x1="7" y1="5" x2="10.6" y2="1.4" />
    <line x1="5" y1="7" x2="1.4" y2="10.6" />
  </svg>
);
/** The mark of a minimized terminal. */
export const UnwrapMark = () => (
  <svg aria-hidden width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" style={{ display: "block" }}>
    <polyline points="7 1.8 10.2 1.8 10.2 5" />
    <polyline points="5 10.2 1.8 10.2 1.8 7" />
    <line x1="10" y1="2" x2="6.8" y2="5.2" />
    <line x1="2" y1="10" x2="5.2" y2="6.8" />
  </svg>
);

export interface CloudKeysProps {
  readonly label: string;
  /** The key that opens the move and resize pad; none where the frame offers none. */
  readonly arrange: ReactNode;
  readonly onWrap: (() => void) | undefined;
  readonly wrapRef?: RefObject<HTMLButtonElement | null> | undefined;
  readonly closeRef: RefObject<HTMLButtonElement | null>;
  readonly onClose: () => void;
}

export function CloudKeys({ label, arrange, onWrap, wrapRef, closeRef, onClose }: CloudKeysProps) {
  return (
    <span className="ct-keys" onPointerDown={(event) => event.stopPropagation()}>
      {arrange}
      {onWrap === undefined ? null : (
        <button ref={wrapRef} type="button" className="ct-key-wrap" aria-label={`Wrap ${label}`} title="Wrap" onClick={onWrap}>
          <WrapMark />
        </button>
      )}
      <button ref={closeRef} type="button" className="ct-close" aria-label="Close terminal" title="Close" onClick={onClose}>
        <CrossMark />
      </button>
    </span>
  );
}

/** The dissolve of the text at its top and bottom edges. */
export const maskOf = (top: number, bottom: number): string => `linear-gradient(to bottom, transparent 0, #000 ${String(top)}px, #000 calc(100% - ${String(bottom)}px), transparent 100%)`;

export const cloudVars = (cloud: CloudStyle, term: TerminalStyle, scheme: "light" | "dark", mask: string): CSSProperties =>
  ({
    "--ct-fg": term.foreground, "--ct-bg": cloud.fill, "--ct-cursor": term.cursor, "--ct-selection": term.selection, "--ct-bar": cloud.stroke, "--ct-puff-hover": cloud.hoverFill,
    "--ct-mask": mask, colorScheme: scheme,
  }) as CSSProperties;
