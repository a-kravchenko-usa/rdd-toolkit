import { useState, type ReactNode } from "react";
import { InlineName } from "./InlineName.js";

// The pieces that say what a terminal is (Story v3.2/002, plan 3.7), out of `TerminalCloudFrame.tsx`: what its header says, with its name that can be replaced, and what a minimized one repeats. The
// cloud draws them, and so does the terminal that stands in a plain window (`workbench/TerminalTile.tsx`): there is one of each.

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

/** Lets the user replace the heading's `name` in place; `onSave` says whether the name was taken. */
export interface Rename {
  readonly max: number;
  readonly onSave: (name: string) => boolean;
}

/**
 * A terminal's name in the header, with a pencil that turns it into a text field (prefilled and focused). Enter or the tick saves it, Escape or the cross discards it; a name that is empty or only
 * white space is not saved. What is typed here stays here: the keys of the field go nowhere else, so neither the terminal's program nor the window's own keys receive them.
 */
function TerminalName({ name, label, rename }: { name: string; label: string; rename: Rename | undefined }) {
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

export interface TerminalHeadProps {
  readonly heading: Heading;
  readonly label: string;
  readonly activity?: TerminalActivity | undefined;
  readonly rename?: Rename | undefined;
  /** What stands after the name. */
  readonly children?: ReactNode;
}

/** The state's word, and the name over the place. */
export function TerminalHead({ heading, label, activity, rename, children }: TerminalHeadProps) {
  const nameNode = heading.name === undefined ? undefined : <TerminalName name={heading.name.text} label={label} rename={rename} />;
  return (
    <>
      {heading.word === undefined ? null : (
        <span className="ct-pill" data-state={heading.dot} data-activity={activity?.state}>{heading.dot === undefined ? null : <i aria-hidden />}{heading.word}</span>
      )}
      {/* the location stands under the name, so that neither is cut however long a command's name or a Story's number is */}
      <span className="ct-name">
        <b className="ct-title">{heading.name?.in === "title" ? <>{heading.name.lead}{nameNode}</> : heading.title}</b>
        <span className="ct-where">{heading.name?.in === "where" ? <>{heading.name.lead}{nameNode}</> : heading.where}</span>
      </span>
      {children}
    </>
  );
}

/** What a minimized terminal is called for assistive technology. */
export const unwrapLabel = (label: string, heading: Heading | undefined): string => `Unwrap ${label}${heading?.word === undefined ? "" : `, ${heading.word}`}`;

/** What a minimized terminal shows: its title with its state or name, and the last rows of its screen, with the ring. */
export function TerminalPeek({ heading, label, tail, activity }: { heading: Heading | undefined; label: string; tail: readonly string[]; activity: TerminalActivity | undefined }) {
  // a word with no dot is all that says the state, so it takes the minimized line also where the terminal's name stands there
  const wordOnly = heading?.dot === undefined ? heading?.word : undefined;
  return (
    <>
      <span className="ct-wrapped-head">
        {heading !== undefined && heading.dot === undefined ? null : <i aria-hidden data-state={heading?.dot ?? "running"} />}
        <b>{heading?.title ?? label}</b>
        {wordOnly === undefined ? <small>{heading === undefined || heading.title === label ? (heading?.word ?? "") : label}</small> : <small data-word>{wordOnly}</small>}
      </span>
      <span className="ct-peek-box">
        <span className="ct-peek">{tail.map((row, i) => <span key={i}>{row}</span>)}</span>
        {activity === undefined ? null : <span aria-hidden className="ct-ring" data-activity={activity.state} {...(activity.pulse === true ? { "data-pulse": true } : {})} />}
      </span>
    </>
  );
}
