import { useRef, type ReactNode, type RefObject } from "react";
import { ArrangeCan, CloudArrangement, CloudKeys, FloatingWindow, pastelIsometric, type ArrangeAction, type Limits, type Rect, type Theme, type View } from "../foundation/index.js";
import { MARKER } from "../windows/marker.js";
import { TerminalHead, type Heading, type Rename, type TerminalActivity } from "../windows/TerminalParts.js";
import { TERMINAL_SCREEN, terminalFrame, terminalVars } from "./terminalLook.js";

// A TERMINAL IN A PLAIN WINDOW (Story v3.2/002, plan 3.8): the package's floating window with the look of the cloud's core, round the pieces of the Porthole: its header, its round keys, its screen
// and its ring. It holds no state of a terminal and no emulator; the body is the consumer's.

export { TERMINAL_SCREEN } from "./terminalLook.js";

export interface TerminalTileProps {
  /** The terminal's name, for assistive technology. */
  readonly label: string;
  readonly heading: Heading;
  readonly activity?: TerminalActivity | undefined;
  readonly rename?: Rename | undefined;
  /** Said of the body as its title: how a keyboard user leaves it. */
  readonly bodyTitle?: string | undefined;
  readonly rect: Rect;
  readonly onRectChange: (rect: Rect) => void;
  readonly view: View;
  readonly limits: Limits;
  readonly scheme: Theme;
  readonly z: number;
  readonly className?: string | undefined;
  /** What the move and resize pad can do for this tile; `false` where it can do nothing at all, and has no key. */
  readonly can?: ((action: ArrangeAction) => boolean) | false | undefined;
  readonly onRaise: () => void;
  readonly onMinimize: () => void;
  readonly onClose: () => void;
  /** The body; the close key's element is given, so that leaving the terminal by keyboard can hand the focus to it. */
  readonly children: (closeRef: RefObject<HTMLButtonElement | null>) => ReactNode;
}

export function TerminalTile({ label, heading, activity, rename, bodyTitle, rect, onRectChange, view, limits, scheme, z, className, can, onRaise, onMinimize, onClose, children }: TerminalTileProps) {
  const closeRef = useRef<HTMLButtonElement | null>(null);
  return (
    <div data-porthole="" data-scheme={scheme} style={{ display: "contents", ...terminalVars(scheme) }}>
      <ArrangeCan.Provider value={can === false ? undefined : can}>
      <FloatingWindow marker={MARKER} arrange={can !== false} rect={rect} onRect={onRectChange} view={view} limits={limits} z={z} onRaise={onRaise} frame={terminalFrame(scheme)} scheme={scheme} className={`ct-aside ${className ?? ""}`} label={label} description={heading.word}>
        <div className="ct-head" data-window-handle="" style={{ position: "absolute", left: 18, right: 18, top: 12 }}>
          <span className="ct-head-words"><TerminalHead heading={heading} label={label} activity={activity} rename={rename} /></span>
          <CloudKeys label={label} arrange={can === false ? null : <CloudArrangement look={pastelIsometric.chrome[scheme].document} />} onWrap={onMinimize} closeRef={closeRef} onClose={onClose} />
        </div>
        <div className="ct-body" title={bodyTitle} style={{ position: "absolute", ...TERMINAL_SCREEN, overflow: "hidden" }}>
          {children(closeRef)}
        </div>
        {activity === undefined ? null : <div aria-hidden className="ct-ring" data-activity={activity.state} {...(activity.pulse === true ? { "data-pulse": true } : {})} style={{ position: "absolute", ...TERMINAL_SCREEN }} />}
      </FloatingWindow>
      </ArrangeCan.Provider>
    </div>
  );
}
