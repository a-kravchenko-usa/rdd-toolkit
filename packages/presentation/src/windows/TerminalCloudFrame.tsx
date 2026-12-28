import { useContext, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { Cloud, ReducedMotionContext, approved, browserScheduler, clampRect, pastelIsometric, slimCore, useAnimator, useCloud, wrappedBox, type Box, type CloudStyle, type Rect, type TerminalStyle } from "../foundation/index.js";
import { cloudPlace } from "./arrangement.js";
import { InlineName } from "./InlineName.js";
import { MARKER } from "./marker.js";

// One terminal, one cloud (the terminal polish of 2026-12-11; the frame is the presentation package's since Story v3/005, Slice 12): the cloud grows out of the placeholder (or is simply
// there) and holds the consumer's body. It is moved by its body or header and resized from its rim, and each new one starts a little below and to the right of the one before. Its frame
// is the PORTHOLE (Product Owner direction of 2026-12-13): a header that says what the terminal is, keys to wrap and close it, and, wrapped, a small cloud that repeats the latest rows the
// body reports. What the header says, and what stands in the body, are the consumer's; no terminal emulator is part of the frame.

/** How the agent's effort is changed, in the consumer's words. */
export interface EffortChange {
  readonly prompt: string;
  readonly hint: string;
}

/** What the header says of one terminal. */
export interface Heading {
  /** The command that started it, or the terminal's own name. */
  readonly title: string;
  /** For a command: where it applies and the terminal's name; for a shell: that it is one. */
  readonly where: string;
  /** The state in a word; left out, none is said. */
  readonly word?: string | undefined;
  /** Its kind, for a dot beside the word; left out, no dot is drawn, and a minimized terminal shows the word also where it shows the terminal's name. */
  readonly dot?: "running" | "waiting" | "ended" | undefined;
  /** The terminal's own name, where one stands in the header (the title of a shell, the second line of a command): with `rename`, it is the part the user may replace. */
  readonly name?: { readonly text: string; readonly in: "title" | "where"; /** What stands before the name on its line. */ readonly lead?: string } | undefined;
}

/** What goes on in a terminal, for its color: the consumer decides it, the frame only draws it. */
export interface TerminalActivity {
  readonly state: "working" | "waiting" | "finished";
  /** The color breathes gently; with reduced motion it is still. */
  readonly pulse?: boolean | undefined;
}

/** What the cloud hands its body: what the wrapped cloud repeats comes from the emulator, and a line sent at the prompt ends the effort hint. */
export interface BodyHooks {
  readonly onTail: ((rows: string[]) => void) | undefined;
  readonly onSubmit: () => void;
  /** The cloud is wrapped: its emulator is unseen and takes no focus. */
  readonly wrapped: boolean;
}

export interface TerminalCloudFrameProps {
  /** The terminal's name, for assistive technology. */
  label: string;
  /** Said of the body to assistive technology and as its title: how a keyboard user leaves what stands in it. */
  bodyTitle?: string | undefined;
  /** Where the cloud stands, when the consumer holds that itself; left out, the frame keeps it. */
  rect?: Rect | undefined;
  /** Told every place the cloud is dragged, resized or brought to. */
  onRectChange?: ((rect: Rect) => void) | undefined;
  /** Where the whole cloud starts, until the user moves it, instead of `cloudPlace` (smart placement, Story v3/009); the consumer chose it. Left out, `cloudPlace` as always. */
  startAt?: Rect | undefined;
  /**
   * Asked when the cloud is wrapped, with its whole rectangle: the whole rectangle that puts the small cloud where the consumer wants it, or `undefined` to leave it as it is (Story v3/009). The frame
   * remembers the rectangle it had and, if the cloud is unwrapped without having been moved since, puts the whole cloud back there.
   */
  placeWrapped?: ((rect: Rect) => Rect | undefined) | undefined;
  /** Told when the cloud is wrapped or unwrapped. */
  onWrappedChange?: ((wrapped: boolean) => void) | undefined;
  /** What the header says; left out, the cloud has none (the Sandbox). */
  heading?: Heading | undefined;
  /** Colors the ring round the screen, open and minimized, and the word's pill; left out, there is no color. It changes no size. */
  activity?: TerminalActivity | undefined;
  /** For a running terminal started from a command whose agent declares the control: the effort it started with, and how it is changed. */
  effort?: { readonly started: string | undefined; readonly resumed: boolean; readonly change: EffortChange; readonly onChange: () => void } | undefined;
  /** Lets the user replace the heading's `name` in place; it says whether the name was taken (false: it stays open, for another). Left out, the name is only read. */
  rename?: { readonly max: number; readonly onSave: (name: string) => boolean } | undefined;
  /** The close of this terminal awaits the user's answer: a wrapped cloud unwraps to show the question. */
  confirming?: boolean;
  /** How many clouds came before this one: it starts that much further down and to the right. */
  index: number;
  /** "opening" for a terminal just spawned (it grows out of the placeholder), "open" for one that was already running. */
  initial: "opening" | "open";
  /** The placeholder's box: where the cloud grows from. */
  box: Box;
  /** A box this cloud grows out of instead of the placeholder (where its place is still taken from). */
  from?: Box | undefined;
  /** Where the first cloud starts (its top), below the placeholder and the words under it. */
  top: number;
  view: { width: number; height: number };
  scheme: "light" | "dark";
  cloud: CloudStyle;
  term: TerminalStyle;
  z: number;
  /** The user took hold of this cloud: bring it to the front and give its terminal the focus. */
  onRaise: () => void;
  /** The close key: the page asks the server, which says whether a confirmation is needed. */
  onClose: () => void;
  /** The cloud was taken away, its terminal closed: where it was seen last, for the puff it leaves. */
  onGone?: ((box: Box) => void) | undefined;
  /** The shape's and the text's timing and softness; left out, the approved values (the Sandbox tunes them). */
  durationMs?: number;
  fadeTop?: number;
  fadeBottom?: number;
  /** Dissolve the whole text region at its top and bottom edges (the Sandbox, whose body is the emulator alone); Studio leaves it off. */
  masked?: boolean;
  /** A small word in the header where there is no heading (the Sandbox shows "MOCK"). */
  watermark?: string;
  /** The body: the terminal and what is said below it; the close key's element is given so that the keyboard escape can hand focus to it. */
  children: (closeRef: RefObject<HTMLButtonElement | null>, hooks: BodyHooks) => ReactNode;
}

/**
 * A terminal's name in the header, with a pencil that turns it into a text field (prefilled and focused). Enter or the tick saves it, Escape or the cross discards it; a name that is empty or only
 * white space is not saved. What is typed here stays here: the keys of the field go nowhere else, so neither the terminal's program nor the window's own keys receive them.
 */
function TerminalName({ name, label, rename }: { name: string; label: string; rename: TerminalCloudFrameProps["rename"] }) {
  const [editing, setEditing] = useState(false);
  if (rename === undefined) return <>{name}</>;
  // A name that is empty or only white space is not one. The editing itself (the field, its keys, its focus) is `InlineName`'s, which a session's name in a list also uses.
  const accept = (text: string): string | undefined => (text.trim() === "" ? undefined : text.trim());
  return (
    <InlineName
      shown={name}
      editLabel={`Rename ${label}`}
      editTitle="Rename this terminal"
      fieldLabel={`Name of ${label}`}
      max={rename.max}
      accept={accept}
      editable
      editing={editing}
      onBegin={() => setEditing(true)}
      onSave={rename.onSave}
      onLeave={() => setEditing(false)}
    />
  );
}

const sameRect = (a: Rect, b: Rect): boolean => a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h;

/** How long a cloud takes to wrap or unwrap (ms). */
const WRAP_MS = 260;

export function TerminalCloudFrame({ label, bodyTitle, rect: given, onRectChange, startAt, placeWrapped, onWrappedChange, heading, activity, effort, rename, confirming = false, index, initial, box, from, top, view, scheme, cloud, term, z, durationMs, fadeTop, fadeBottom, masked = false, watermark, onRaise, onClose, onGone, children }: TerminalCloudFrameProps) {
  const motion = useCloud(durationMs ?? approved.cloud.durationMs, undefined, initial);
  const [own, setOwn] = useState<Rect | null>(null);
  const moved = given ?? own;
  const setMoved = (next: Rect): void => {
    setOwn(next);
    onRectChange?.(next);
  };
  const forcedStill = useContext(ReducedMotionContext);
  const [wrapped, setWrapped] = useState(false);
  const [openness, setOpenness] = useState(1);
  const [tail, setTail] = useState<readonly string[]>([]);
  const [hint, setHint] = useState(false);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const wrapRef = useRef<HTMLButtonElement | null>(null);
  const wrappedRef = useRef<HTMLButtonElement | null>(null);
  const animator = useAnimator();
  const start: Rect = startAt ?? cloudPlace(box, index, top, view);
  // what a smart minimize remembers: the whole rectangle before, and the one it gave, so that unwrapping can put the cloud back unless the small cloud was moved since
  const kept = useRef<{ before: Rect; placed: Rect } | null>(null);
  // a wrapped cloud may stand where the whole one would not fit; unwrapped, the whole one is brought back inside
  const rect = wrapped ? (moved ?? start) : clampRect(moved ?? start, view, approved.windows.cloudLimits);

  const last = useRef<{ box: Box; gone: typeof onGone }>({ box, gone: onGone });
  last.current = { box: wrapped ? wrappedBox(rect) : slimCore(rect), gone: onGone };
  useEffect(() => () => last.current.gone?.(last.current.box), []);

  const shape = (next: boolean): void => {
    const asked = next ? placeWrapped?.(rect) : undefined;
    const remembered = kept.current;
    kept.current = null;
    if (asked !== undefined) kept.current = { before: rect, placed: asked };
    setMoved(asked ?? (!next && remembered !== null && sameRect(rect, remembered.placed) ? clampRect(remembered.before, view, approved.windows.cloudLimits) : clampNeeded(next)));
    setWrapped(next);
    onWrappedChange?.(next);
    const goal = next ? 0 : 1;
    const begin = openness;
    if (forcedStill || browserScheduler.reducedMotion()) return setOpenness(goal);
    animator.tween("wrap", WRAP_MS, (raw) => setOpenness(begin + (goal - begin) * raw));
  };
  /** The place to keep as the shape changes: unwrapping, the whole cloud must fit; wrapping, it stays where it is. */
  const clampNeeded = (next: boolean): Rect => (next ? rect : clampRect(rect, view, approved.windows.cloudLimits));

  // the focus follows the shape, once the shape is there: onto the small cloud when wrapped, back onto the wrap key when unwrapped
  const was = useRef(wrapped);
  const owed = useRef(false);
  useEffect(() => {
    if (was.current !== wrapped) {
      was.current = wrapped;
      owed.current = true;
    }
    const target = wrapped ? wrappedRef.current : wrapRef.current;
    if (!owed.current || target === null) return;
    owed.current = false;
    target.focus({ preventScroll: true });
  });
  // a question about closing is never left unseen
  useEffect(() => {
    if (confirming && wrapped) shape(false);
  }, [confirming]);

  const nameNode = heading?.name === undefined ? undefined : <TerminalName name={heading.name.text} label={label} rename={rename} />;
  const header = heading === undefined ? undefined : (
    <>
      {heading.word === undefined ? null : (
        <span className="ct-pill" data-state={heading.dot} data-activity={activity?.state}>{heading.dot === undefined ? null : <i aria-hidden />}{heading.word}</span>
      )}
      {/* the location stands under the name, so that neither is cut however long a command's name or a Story's number is */}
      <span className="ct-name">
        <b className="ct-title">{heading.name?.in === "title" ? <>{heading.name.lead}{nameNode}</> : heading.title}</b>
        <span className="ct-where">{heading.name?.in === "where" ? <>{heading.name.lead}{nameNode}</> : heading.where}</span>
      </span>
      {effort === undefined ? null : (
        <span className="ct-effort" onPointerDown={(event) => event.stopPropagation()}>
          {effort.resumed ? (
            <span title="A continued conversation keeps its own effort.">Effort <b>as before</b></span>
          ) : (
            <span title="The effort this terminal was started with. Studio does not see a change made inside the agent.">Effort at start <b>{effort.started ?? "default"}</b></span>
          )}
          <button type="button" title={`Put ${effort.change.prompt} at the prompt. Nothing is sent until you press Enter.`} onClick={() => { setHint(true); effort.onChange(); }}>Change</button>
        </span>
      )}
    </>
  );

  // reduced motion asked for by the consumer stops the breathing as the system's setting does (the stylesheet's)
  const drawn = activity === undefined ? undefined : { state: activity.state, pulse: activity.pulse === true && !forcedStill };
  // a word with no dot is all that says the state, so it takes the minimized line also where the terminal's name stands there
  const wordOnly = heading?.dot === undefined ? heading?.word : undefined;

  return (
    <Cloud
      {...(drawn === undefined ? {} : { activity: drawn })}
      cloud={cloud}
      term={term}
      box={box}
      slim
      from={from}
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
      {...(heading?.word === undefined ? {} : { description: heading.word })}
      marker={MARKER}
      arrange={pastelIsometric.chrome[scheme].document}
      {...(bodyTitle === undefined ? {} : { bodyTitle })}
      masked={masked}
      {...(watermark === undefined ? {} : { watermark })}
      header={header}
      openness={openness}
      onWrap={() => shape(true)}
      wrapRef={wrapRef}
      wrappedRef={wrappedRef}
      onUnwrap={() => shape(false)}
      peekLabel={`Unwrap ${label}${heading?.word === undefined ? "" : `, ${heading.word}`}`}
      peek={
        <>
          <span className="ct-wrapped-head">
            {heading !== undefined && heading.dot === undefined ? null : <i aria-hidden data-state={heading?.dot ?? "running"} />}
            <b>{heading?.title ?? label}</b>
            {wordOnly === undefined ? <small>{heading === undefined || heading.title === label ? (heading?.word ?? "") : label}</small> : <small data-word>{wordOnly}</small>}
          </span>
          <span className="ct-peek-box">
            <span className="ct-peek">{tail.map((row, i) => <span key={i}>{row}</span>)}</span>
            {drawn === undefined ? null : <span aria-hidden className="ct-ring" data-activity={drawn.state} {...(drawn.pulse ? { "data-pulse": true } : {})} />}
          </span>
        </>
      }
      closeRef={closeRef}
      onOpen={() => undefined}
      onClose={onClose}
      onRaise={onRaise}
      buttonRef={buttonRef}
    >
      {children(closeRef, { onTail: wrapped ? (rows) => setTail(rows) : undefined, onSubmit: () => setHint(false), wrapped })}
      {hint && effort !== undefined ? <p className="ct-hint" role="status">{effort.change.hint}</p> : null}
    </Cloud>
  );
}
