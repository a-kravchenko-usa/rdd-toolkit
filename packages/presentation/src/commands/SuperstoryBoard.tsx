import type { CommandId } from "@rdd-toolkit/agents/invocation";
import { targetWords } from "../../../core/src/shared/targets.js";
import { BoardFrame, type BoardFrameProps } from "./BoardFrame.js";
import type { SuperstoryGuidance, SuperstoryRow } from "./superstoryGuide.js";

// THE SUPERSTORY'S ACTIONS BOARD (Story v3.1/005, FR-021): a Story's own board and movement, with the Superstory's two commands on it, as approved in the Sandbox.

const nameOf = (superstory: string): string => superstory.split("/").at(-1) ?? superstory;

/** The name of the board's button and of its row in the entries' list. */
export const superstoryBoardLabel = (superstory: string, guidance: SuperstoryGuidance): string =>
  `Superstory actions for ${nameOf(superstory)}${guidance.rows.flatMap((row) => (row.suggested === undefined ? [] : [`; /${row.command} suggested`])).join("")}`;

/** A Run button's whole name: what it does, its command, and why it is suggested or unavailable. */
export const superstoryRunName = (row: SuperstoryRow): string =>
  `Run ${row.name}: starts /${row.command}${row.suggested === undefined ? "" : `; suggested: ${row.suggested}`}${row.access.kind === "offered" ? "" : `; unavailable: ${row.access.why}`}`;

export function SuperstoryPanel({ superstory, guidance, onRun }: { superstory: string; guidance: SuperstoryGuidance; onRun: (command: CommandId) => void }) {
  const suggested = guidance.rows.some((row) => row.suggested !== undefined);
  return (
    <>
      <div className="sab-kicker">Superstory</div>
      <h2>{nameOf(superstory).replace("-", " · ")}</h2>
      <div className="sab-summary">{guidance.summary}</div>
      <ul className="sab-stages sab-commands" aria-label={targetWords("", superstory, "superstory")}>
        {guidance.rows.map((row) => (
          <li key={row.command} data-access={row.access.kind} data-suggested={row.suggested !== undefined}>
            <div className="sab-what">
              <div><b>{row.name}</b>{row.suggested === undefined ? null : <span className="sab-next">suggested</span>}</div>
              <div className="sab-why">{row.access.kind === "offered" ? (row.suggested ?? row.what) : row.access.why}</div>
              <div className="sab-why sab-command">/{row.command}</div>
            </div>
            <button type="button" disabled={row.access.kind === "withheld"} aria-label={superstoryRunName(row)} onClick={() => onRun(row.command)}>Run</button>
          </li>
        ))}
      </ul>
      <div className="sab-note" data-suggested={suggested}>{guidance.note}</div>
    </>
  );
}

export type SuperstoryBoardProps = Omit<BoardFrameProps, "name" | "children"> & { superstory: string; guidance: SuperstoryGuidance };

export function SuperstoryBoard({ superstory, guidance, ...frame }: SuperstoryBoardProps) {
  return <BoardFrame {...frame} name="Superstory actions">{(run) => <SuperstoryPanel superstory={superstory} guidance={guidance} onRun={run} />}</BoardFrame>;
}
