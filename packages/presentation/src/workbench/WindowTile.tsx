import type { CSSProperties, ReactNode } from "react";
import { ArrangeCan, FloatingWindow, TitleBar, documentVars, pastelIsometric, type ArrangeAction, type Limits, type Rect, type Theme, type View } from "../foundation/index.js";
import { MARKER } from "../windows/marker.js";

// A WINDOW THAT IS TOLD ITS PLACE (Story v3.2/002, plan 3.8; FR-010): the frame, the title bar and the body of Studio's document window, for everything of the Workbench that is not a terminal.

export interface WindowTileProps {
  /** Its name, for assistive technology. */
  readonly label: string;
  /** What the title bar says; left out, its name. An empty one leaves the bar to `controls`. */
  readonly title?: string | undefined;
  /** What stands in the title bar after the title, before the move and resize key. */
  readonly controls?: ReactNode;
  readonly closeLabel?: string | undefined;
  readonly onClose?: (() => void) | undefined;
  readonly rect: Rect;
  readonly onRectChange: (rect: Rect) => void;
  readonly view: View;
  readonly limits: Limits;
  readonly scheme: Theme;
  readonly z: number;
  readonly className?: string | undefined;
  readonly onRaise?: (() => void) | undefined;
  /** What the move and resize pad can do for this tile; `false` where it can do nothing at all, and has no key. */
  readonly can?: ((action: ArrangeAction) => boolean) | false | undefined;
  /** The body lays out its parts itself, and they scroll, not it. */
  readonly parts?: boolean | undefined;
  readonly children: ReactNode;
}

/** What a body in a document window reads its colors from. */
export function windowVars(scheme: Theme): CSSProperties {
  const doc = pastelIsometric.chrome[scheme].document;
  return { ...documentVars(doc), "--background": doc.bodyBackground, "--foreground": doc.bodyText } as CSSProperties;
}

export function WindowTile({ label, title = label, controls, closeLabel, onClose, rect, onRectChange, view, limits, scheme, z, className, onRaise = () => undefined, can, parts = false, children }: WindowTileProps) {
  const look = pastelIsometric.chrome[scheme].document;
  return (
    <ArrangeCan.Provider value={can === false ? undefined : can}>
    <FloatingWindow marker={MARKER} arrange={can !== false} rect={rect} onRect={onRectChange} view={view} limits={limits} z={z} onRaise={onRaise} frame={look} scheme={scheme} className={`world-window ${className ?? ""}`} label={label}>
      <TitleBar style={look} title={title} controls={controls} {...(closeLabel === undefined ? {} : { closeLabel })} {...(onClose === undefined ? {} : { onClose })} />
      <div className="world-window-body" data-parts={parts ? "" : undefined} style={windowVars(scheme)}>{children}</div>
    </FloatingWindow>
    </ArrangeCan.Provider>
  );
}
