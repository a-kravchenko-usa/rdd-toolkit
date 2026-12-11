import { useRef, useState, type ReactNode, type RefObject } from "react";
import { FOCUS_ESCAPE_HELP } from "../../shared/terminal-notice.js";
import { Cloud, approved, clampRect, useCloud, type Box, type CloudStyle, type Rect, type TerminalStyle } from "../world/index.js";

// One terminal, one cloud (the terminal polish of 2026-12-11): the cloud of a spawned terminal grows out of the placeholder (or, for a terminal that was already running when the page
// connected, is simply there), holds the emulator in its middle and has its own close puff. It is moved by its body and resized from its rim; its place is page memory only, and each
// new one starts a little below and to the right of the one before so that they do not hide one another.

export interface TerminalCloudProps {
  /** The terminal's name, for assistive technology. */
  label: string;
  /** How many clouds came before this one: it starts that much further down and to the right. */
  index: number;
  /** "opening" for a terminal just spawned (it grows out of the placeholder), "open" for one that was already running. */
  initial: "opening" | "open";
  /** The placeholder's box: where the cloud grows from. */
  box: Box;
  /** Where the first cloud starts (its top), below the placeholder and the words under it. */
  top: number;
  view: { width: number; height: number };
  scheme: "light" | "dark";
  cloud: CloudStyle;
  term: TerminalStyle;
  z: number;
  /** The user took hold of this cloud: bring it to the front and give its terminal the focus. */
  onRaise: () => void;
  /** The close puff: the page asks the server, which says whether a confirmation is needed. */
  onClose: () => void;
  /** The shape's and the text's timing and softness; left out, the approved values (the Sandbox tunes them). */
  durationMs?: number;
  fadeTop?: number;
  fadeBottom?: number;
  /** Dissolve the whole text region at its top and bottom edges (the Sandbox, whose body is the emulator alone); Studio leaves it off and masks the emulator by its own rule. */
  masked?: boolean;
  /** A small word under the text (the Sandbox shows "MOCK"). */
  watermark?: string;
  /** The body: the terminal and what is said below it; the close puff's element is given so that the keyboard escape can hand focus to it. */
  children: (closeRef: RefObject<HTMLButtonElement | null>) => ReactNode;
}

const CASCADE = 30;

export function TerminalCloud({ label, index, initial, box, top, view, scheme, cloud, term, z, durationMs, fadeTop, fadeBottom, masked = false, watermark, onRaise, onClose, children }: TerminalCloudProps) {
  const motion = useCloud(durationMs ?? approved.cloud.durationMs, undefined, initial);
  const [moved, setMoved] = useState<Rect | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const w = Math.min(660, view.width - 16);
  const h = Math.min(420, view.height - 24);
  const start: Rect = { w, h, x: box.x + box.w / 2 - w / 2 + index * CASCADE, y: top + index * CASCADE };
  const rect = clampRect(moved ?? start, view, approved.windows.cloudLimits);
  return (
    <Cloud
      cloud={cloud}
      term={term}
      box={box}
      rect={rect}
      onRect={setMoved}
      phase={motion.state.phase}
      p={motion.state.p}
      view={view}
      limits={approved.windows.cloudLimits}
      scheme={scheme}
      z={z}
      fadeTop={fadeTop ?? approved.cloud.fadeTop}
      fadeBottom={fadeBottom ?? approved.cloud.fadeBottom}
      label={label}
      bodyTitle={FOCUS_ESCAPE_HELP}
      masked={masked}
      {...(watermark === undefined ? {} : { watermark })}
      closeRef={closeRef}
      onOpen={() => undefined}
      onClose={onClose}
      onRaise={onRaise}
      buttonRef={buttonRef}
    >
      {children(closeRef)}
    </Cloud>
  );
}
