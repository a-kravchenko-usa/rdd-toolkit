import { FloatingWindow, TitleBar, type Rect } from "@rdd-toolkit/presentation/windows";
import type { CSSProperties, ReactNode } from "react";
import type { State } from "../bench.js";
import { bodyVars, lookOf } from "./look.js";

// ONE WINDOW. The frame and the title bar are the package's own `FloatingWindow` and `TitleBar`, the ones Studio's document window is made of, with its style; the body is its
// `.world-window-body`. A tile is such a window that is told where to stand.

const LIMITS = { minW: 200, minH: 100, margin: 8, top: 40 } as const;

interface FrameProps {
  readonly state: State;
  readonly rect: Rect;
  readonly view: { readonly width: number; readonly height: number };
  readonly onRect: (rect: Rect) => void;
  readonly label: string;
  readonly title: string;
  readonly controls?: ReactNode;
  readonly closeLabel?: string;
  readonly onClose?: () => void;
  readonly onRaise?: () => void;
  readonly className?: string;
  readonly z?: number;
  /** The body lays its parts out itself and scrolls inside them. */
  readonly parts?: boolean;
  readonly children: ReactNode;
}

export function Frame({ state, rect, view, onRect, label, title, controls, closeLabel, onClose, onRaise, className, z = 1060, parts = false, children }: FrameProps): ReactNode {
  const look = lookOf(state.theme).document;
  return (
    <FloatingWindow rect={rect} onRectChange={onRect} view={view} limits={LIMITS} z={z} onRaise={onRaise ?? (() => undefined)} frame={look} scheme={state.theme} className={`world-window d-window ${className ?? ""}`} label={label}>
      <TitleBar style={look} title={title} controls={controls} {...(closeLabel === undefined ? {} : { closeLabel })} {...(onClose === undefined ? {} : { onClose })} />
      <div className="world-window-body" data-parts={parts ? "" : undefined} style={bodyVars(state.theme) as CSSProperties}>{children}</div>
    </FloatingWindow>
  );
}

/** A round control of the title bar. COPIED from the package (`DocumentWindows.tsx`, `Copy` and `Pin`, which it does not export): the measures are theirs, in `d.css` (`.d-control`). */
export function Control({ label, title, pressed, count, disabled, onPress, children }: { label: string; title?: string; pressed?: boolean | undefined; count?: number | undefined; disabled?: boolean; onPress: () => void; children: ReactNode }): ReactNode {
  return (
    <button type="button" className="w-control d-control" aria-label={label} title={title ?? label} {...(pressed === undefined ? {} : { "aria-pressed": pressed })} disabled={disabled} onClick={onPress}>
      {children}{count === undefined ? null : <em aria-hidden="true">{count}</em>}
    </button>
  );
}

export const PinMark = (): ReactNode => (
  <svg aria-hidden width="14" height="14" viewBox="0 0 12 12" fill="currentColor" style={{ display: "block" }}>
    <path d="M3.6 1h4.8v1.2l-.8.5v2.7l1.7 1.6v1H6.6V11L6 11.8 5.4 11V8H2.7V7l1.7-1.6V2.7l-.8-.5z" />
  </svg>
);
export const CopyMark = (): ReactNode => (
  <svg aria-hidden width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" style={{ display: "block" }}>
    <rect x="4.5" y="4.5" width="7.5" height="7.5" rx="1.2" />
    <path d="M9.5 4.5V3a1 1 0 0 0-1-1H3a1 1 0 0 0-1 1v5.5a1 1 0 0 0 1 1h1.5" />
  </svg>
);
export const CheckMark = (): ReactNode => (
  <svg aria-hidden width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ display: "block" }}>
    <path d="M2.8 7.4 5.8 10.4 11.2 3.8" />
  </svg>
);
/** The minimized terminal's mark. COPIED from the package (`Cloud.tsx`, `UnwrapMark`). */
export const UnwrapMark = (): ReactNode => (
  <svg aria-hidden width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" style={{ display: "block" }}>
    <polyline points="7 1.8 10.2 1.8 10.2 5" /><polyline points="5 10.2 1.8 10.2 1.8 7" /><line x1="10" y1="2" x2="6.8" y2="5.2" /><line x1="2" y1="10" x2="5.2" y2="6.8" />
  </svg>
);
