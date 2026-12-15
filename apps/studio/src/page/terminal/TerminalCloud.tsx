import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { FOCUS_ESCAPE_HELP } from "../../shared/terminal-notice.js";
import { targetSegments } from "../../shared/targets.js";
import { Cloud, approved, browserScheduler, clampRect, slimCore, useAnimator, useCloud, wrappedBox, type Box, type CloudStyle, type Rect, type TerminalStyle } from "../world/index.js";
import type { SessionItem } from "./protocol.js";

// One terminal, one cloud (the terminal polish of 2026-12-11): the cloud of a spawned terminal grows out of the placeholder (or, for a terminal that was already running when the page
// connected, is simply there) and holds the emulator. It is moved by its body or header and resized from its rim; its place is page memory only, and each new one starts a little below
// and to the right of the one before so that they do not hide one another. Its frame is the PORTHOLE (Product Owner direction of 2026-12-13): a header that says what the terminal is
// (for one started from a command: the command, where it applies, and the effort it was started with, with a control that puts the agent's own command for changing it at the prompt,
// never sending it), keys to wrap and close it, and, wrapped, a small cloud that repeats the latest rows of the terminal.

/** How the agent's effort is changed, as its adapter declares it. */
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
  /** The state in a word, and its kind for the dot beside it. */
  readonly word: string;
  readonly dot: "running" | "waiting" | "ended";
}

/** Where a command applies, in words: from the shape of its target alone. */
export function appliesTo(command: string, target: string | undefined): string {
  if (target === undefined) return command === "rdd-fix" ? "Defect" : command === "rdd-register-version" ? "New version" : "Project";
  const version = targetSegments("version", target)?.at(-1);
  if (version !== undefined) return `Version ${version}`;
  const story = targetSegments("story", target)?.at(-1);
  if (story !== undefined) return `Story ${story.slice(0, 3)}`;
  return targetSegments("stories", target) === undefined ? "Project" : "New Story";
}

/** The header's words for a session: only facts Studio holds (what it started, and whether the program runs); nothing is read from the terminal. */
export function headingOf(session: SessionItem, live: boolean): Heading {
  const command = session.started;
  const state: Pick<Heading, "word" | "dot"> =
    session.state === "ended" ? { word: session.exit === undefined ? "Ended" : "code" in session.exit ? `Exited · ${String(session.exit.code)}` : `Exited · ${session.exit.signal}`, dot: "ended" }
    : session.state === "ending" ? { word: "Ending…", dot: "waiting" }
    : !live ? { word: "Reconnecting…", dot: "waiting" }
    : { word: "Running", dot: "running" };
  if (command === undefined) return { title: session.label, where: "shell", ...state };
  // a command with no target says by its own name what it is about: only the terminal is left to say
  return { title: `/${command}`, where: session.target === undefined ? session.label : `${appliesTo(command, session.target)} · ${session.label}`, ...state };
}

/** What the cloud hands its body: what the wrapped cloud repeats comes from the emulator, and a line sent at the prompt ends the effort hint. */
export interface BodyHooks {
  readonly onTail: ((rows: string[]) => void) | undefined;
  readonly onSubmit: () => void;
  /** The cloud is wrapped: its emulator is unseen and takes no focus. */
  readonly wrapped: boolean;
}

export interface TerminalCloudProps {
  /** The terminal's name, for assistive technology. */
  label: string;
  /** What the header says; left out, the cloud has none (the Sandbox). */
  heading?: Heading | undefined;
  /** For a running terminal started from a command whose agent declares the control: the effort it started with, and how it is changed. */
  effort?: { readonly started: string | undefined; readonly resumed: boolean; readonly change: EffortChange; readonly onChange: () => void } | undefined;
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

const CASCADE = 30;
/** How long a cloud takes to wrap or unwrap (ms). */
const WRAP_MS = 260;

export function TerminalCloud({ label, heading, effort, confirming = false, index, initial, box, from, top, view, scheme, cloud, term, z, durationMs, fadeTop, fadeBottom, masked = false, watermark, onRaise, onClose, onGone, children }: TerminalCloudProps) {
  const motion = useCloud(durationMs ?? approved.cloud.durationMs, undefined, initial);
  const [moved, setMoved] = useState<Rect | null>(null);
  const [wrapped, setWrapped] = useState(false);
  const [openness, setOpenness] = useState(1);
  const [tail, setTail] = useState<readonly string[]>([]);
  const [hint, setHint] = useState(false);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const wrapRef = useRef<HTMLButtonElement | null>(null);
  const wrappedRef = useRef<HTMLButtonElement | null>(null);
  const animator = useAnimator();
  const w = Math.min(660, view.width - 16);
  const h = Math.min(420, view.height - 24);
  const start: Rect = { w, h, x: box.x + box.w / 2 - w / 2 + index * CASCADE, y: top + index * CASCADE };
  // a wrapped cloud may stand where the whole one would not fit; unwrapped, the whole one is brought back inside
  const rect = wrapped ? (moved ?? start) : clampRect(moved ?? start, view, approved.windows.cloudLimits);

  const last = useRef<{ box: Box; gone: typeof onGone }>({ box, gone: onGone });
  last.current = { box: wrapped ? wrappedBox(rect) : slimCore(rect), gone: onGone };
  useEffect(() => () => last.current.gone?.(last.current.box), []);

  const shape = (next: boolean): void => {
    setMoved(clampNeeded(next));
    setWrapped(next);
    const goal = next ? 0 : 1;
    const begin = openness;
    if (browserScheduler.reducedMotion()) return setOpenness(goal);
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

  const header = heading === undefined ? undefined : (
    <>
      <span className="ct-pill" data-state={heading.dot}><i aria-hidden />{heading.word}</span>
      {/* the location stands under the name, so that neither is cut however long a command's name or a Story's number is */}
      <span className="ct-name">
        <b className="ct-title">{heading.title}</b>
        <span className="ct-where">{heading.where}</span>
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

  return (
    <Cloud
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
      bodyTitle={FOCUS_ESCAPE_HELP}
      masked={masked}
      {...(watermark === undefined ? {} : { watermark })}
      header={header}
      openness={openness}
      onWrap={() => shape(true)}
      wrapRef={wrapRef}
      wrappedRef={wrappedRef}
      onUnwrap={() => shape(false)}
      peekLabel={`Unwrap ${label}${heading === undefined ? "" : `, ${heading.word}`}`}
      peek={
        <>
          <span className="ct-wrapped-head">
            <i aria-hidden data-state={heading?.dot ?? "running"} />
            <b>{heading?.title ?? label}</b>
            <small>{heading === undefined || heading.title === label ? (heading?.word ?? "") : label}</small>
          </span>
          <span className="ct-peek">{tail.map((row, i) => <span key={i}>{row}</span>)}</span>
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
