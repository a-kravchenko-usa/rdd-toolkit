import type { Rect, View } from "@rdd-toolkit/presentation/windows";
import { MinimizedTerminal, TERMINAL_SCREEN, TerminalTile, type TerminalTileProps } from "@rdd-toolkit/presentation/workbench";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { TerminalPart } from "../layout/props.js";
import { activityOf, headingOf } from "../terminal/TerminalCloud.js";
import { TerminalAnnouncer } from "../terminal/TerminalAnnouncer.js";
import { NAME_MAX, type SessionItem } from "../terminal/protocol.js";
import { RESTART_TEXT, unavailableText } from "../terminal/terminals.js";
import { CLOUD, useSeen } from "../terminal/useSeen.js";
import type { Theme } from "../theme/root.js";
import { SENTENCE_MS } from "../mode/words.js";
import { TILE_LIMITS } from "./arrangement.js";
import { ALL_MINIMIZED, LEAVE_TERMINAL, NO_TERMINAL } from "./words.js";

// THE TERMINALS OF THE WORKBENCH (Story v3.2/002, plan 4.2; FR-028 to FR-035, FR-058): the whole ones (`whole.ts`), and beside them the control that opens one and those out of view. What a terminal
// says and does is Studio's: its body, its header's words, its activity and when a finished one was seen are the world's own modules.

/** This one stands under the terminal it is about. */
const DROPPED = "Earlier output was dropped.";

export interface TerminalsProps {
  readonly part: TerminalPart;
  /** In view, from left to right, and the place of each. */
  readonly whole: readonly string[];
  readonly tiles: readonly Rect[];
  readonly column: Rect;
  readonly view: View;
  readonly theme: Theme;
  readonly onRect: (at: number, next: Rect) => void;
  /** What the pad can do for the terminal at this place. */
  readonly can?: ((at: number) => TerminalTileProps["can"]) | undefined;
  /** What opens a terminal and those out of view stand in a row under the one that is seen. */
  readonly row?: boolean | undefined;
  readonly onMinimize: (id: string) => void;
  /** The user turned to it: bring it into view, if it is not, and choose it. */
  readonly onShow: (id: string) => void;
}

export function Terminals({ part, whole, tiles, column, view, theme, onRect, can, row = false, onMinimize, onShow }: TerminalsProps): ReactNode {
  const { model } = part;
  const wrapping = useSeen(model.activities, part.onSeen);
  const key = whole.join(",");
  const out = model.sessions.filter((session) => !whole.includes(session.id));
  const outKey = out.map((session) => session.id).join(",");
  // out of view, a terminal is seen by being brought into view; one that a larger window draws again was not
  useEffect(() => {
    for (const id of outKey === "" ? [] : outKey.split(",")) wrapping(id, true);
    for (const id of key === "" ? [] : key.split(",")) wrapping(id, false, false);
  }, [key, outKey]);
  // the focus goes where the terminal went: onto its small form, or, by the page's own rule for the chosen one, into its screen
  const small = useRef(new Map<string, HTMLButtonElement>());
  const owed = useRef<string | undefined>(undefined);
  useEffect(() => {
    const button = owed.current === undefined ? undefined : small.current.get(owed.current);
    if (button === undefined) return;
    owed.current = undefined;
    button.focus();
  });

  // the focus of a terminal that was closed goes to one that is in view, else to what opens one
  const open = useRef<HTMLButtonElement | null>(null);
  const listed = useRef(model.sessions);
  useEffect(() => {
    const closed = listed.current.some((session) => !model.sessions.some((item) => item.id === session.id));
    listed.current = model.sessions;
    const { activeElement, body } = globalThis.document;
    if (!closed || (activeElement !== null && activeElement !== body)) return;
    const next = whole.at(-1);
    if (next === undefined) open.current?.focus();
    else part.onSelect(next);
  }, [model.sessions]);

  // what could not be done with a terminal is said where one is opened, for a while
  const { status } = model;
  const [told, setTold] = useState<string | undefined>(undefined);
  const before = useRef(status);
  useEffect(() => {
    if (before.current === status) return undefined;
    before.current = status;
    setTold(status === DROPPED ? undefined : status);
    const timer = setTimeout(() => setTold(undefined), SENTENCE_MS);
    return () => clearTimeout(timer);
  }, [status]);

  const canOpen = model.access === "ready" || model.access === "unknown";
  const reason = model.access === "needs-restart" ? RESTART_TEXT : model.access === "unavailable" ? unavailableText(model.reason) : undefined;
  const rest = tiles[0];
  const said = (session: SessionItem) => {
    const activity = model.activities?.[session.id];
    return { heading: headingOf(session, model.live, activity), activity: activityOf(session, model.live, activity) };
  };
  return (
    <>
      <TerminalAnnouncer model={model} />
      {whole.length === 0 && rest !== undefined ? (
        <div className="wb-empty" style={{ left: rest.x, top: rest.y, width: rest.w, height: rest.h }}>
          <p>{model.sessions.length > 0 ? ALL_MINIMIZED : reason ?? NO_TERMINAL}</p>
        </div>
      ) : null}
      {whole.map((id, at) => {
        const session = model.sessions.find((item) => item.id === id);
        const rect = tiles[at];
        if (session === undefined || rect === undefined) return null;
        return (
          <div key={id} className="wb-terminal" {...{ [CLOUD]: id }}>
            <TerminalTile
              label={session.label}
              {...said(session)}
              bodyTitle={LEAVE_TERMINAL}
              {...(!model.live || part.onRename === undefined ? {} : { rename: { max: NAME_MAX, onSave: (name: string) => part.onRename?.(id, name) === true } })}
              rect={rect}
              onRectChange={(next) => onRect(at, next)}
              view={view}
              limits={TILE_LIMITS}
              scheme={theme}
              z={1062}
              can={can?.(at)}
              onRaise={() => onShow(id)}
              onMinimize={() => { owed.current = id; onMinimize(id); }}
              onClose={() => part.onClose(id)}
            >
              {(closeRef) => part.bodyOf(id, { visible: id === model.selected, wrapped: false, onFocusEscape: () => closeRef.current?.focus() })}
            </TerminalTile>
          </div>
        );
      })}
      <div className="wb-column" data-row={row ? "" : undefined} role="group" aria-label="Terminals out of view" style={{ left: column.x, top: column.y, width: column.w, height: column.h }}>
        <button ref={open} type="button" className="wb-open" disabled={!canOpen} aria-describedby={reason === undefined ? undefined : "wb-no-terminal"} onClick={part.onNew}>
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M8 2.500v11M2.500 8h11" /></svg>
          Open terminal
        </button>
        {reason === undefined ? null : <p id="wb-no-terminal" className="wb-reason">{reason}</p>}
        <p className="wb-reason" role="status">{reason === undefined ? told : ""}</p>
        {out.map((session) => (
          <Small key={session.id} id={session.id} label={session.label} {...said(session)} part={part} theme={theme} screen={rest} held={small.current} onShow={() => { wrapping(session.id, false); onShow(session.id); }} />
        ))}
      </div>
    </>
  );
}

/** One out of view: what it shows is read from its emulator, which is held unseen beside it, at the size it had or, when it was never shown, at that of a terminal in view. */
function Small({ id, label, heading, activity, part, theme, screen, held, onShow }: { id: string; label: string; heading: ReturnType<typeof headingOf>; activity: ReturnType<typeof activityOf>; part: TerminalPart; theme: Theme; screen: Rect | undefined; held: Map<string, HTMLButtonElement>; onShow: () => void }): ReactNode {
  const [tail, setTail] = useState<readonly string[]>([]);
  const size = { width: (screen?.w ?? 700) - TERMINAL_SCREEN.left - TERMINAL_SCREEN.right, height: (screen?.h ?? 400) - TERMINAL_SCREEN.top - TERMINAL_SCREEN.bottom };
  return (
    <div className="wb-small" {...{ [CLOUD]: id }}>
      <MinimizedTerminal
        className="wb-min" label={label} heading={heading} activity={activity} tail={tail} scheme={theme} onShow={onShow}
        buttonRef={(button) => { if (button === null) held.delete(id); else held.set(id, button); }}
      />
      <div className="wb-rest ct-aside" data-porthole="" data-scheme={theme} aria-hidden="true">
        <div className="ct-body" style={size}>{part.bodyOf(id, { visible: false, wrapped: true, resting: true, onFocusEscape: () => undefined, onTail: setTail })}</div>
      </div>
    </div>
  );
}
