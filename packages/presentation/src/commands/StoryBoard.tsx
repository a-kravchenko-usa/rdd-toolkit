import type { CommandId } from "@rdd-toolkit/agents/invocation";
import type { Facts, StageTerm } from "../world/index.js";
import { isPaused } from "../world/superstory.js";
import { isNestedPath, targetWords } from "../../../core/src/shared/targets.js";
import { MARK_WORDS, StageMark, type BoardMark, type SkyState } from "../foundation/index.js";
import { BoardFrame, type BoardFrameProps } from "./BoardFrame.js";
import { guide, guidedInput, type Guidance, type GuidedRow } from "./guided.js";

// Story v2/010 (FR-006, FR-023, FR-029), Story v2/011 (FR-032): the Story Actions Board: the six stages of one Story with a Run each, on the board's frame (`BoardFrame.tsx`). This is the one
// module that reads the guidance.

/** The guidance for one Story as the records and the project's commands give it now. */
export const guidanceFor = (facts: Facts, story: string, unavailable: (command: CommandId) => string | undefined): Guidance => ({ ...guide(guidedInput(facts, story, unavailable)), ...(isPaused(facts, story) ? { paused: true } : {}) });

/** What a board calls its Story: "Story", and for one in a Superstory its numbers too, so that it is told apart from an ordinary Story with the same number (Story v3.1/005, FR-028). */
const storyWords = (story: string): string => (isNestedPath(story) ? targetWords("", story) : undefined) ?? "Story";

/** The name of the board's button and of its row in the entries' list: "Story actions for 003-export-reports; Plan suggested". */
export function boardLabel(story: string, guidance: Guidance): string {
  const name = story.split("/").at(-1) ?? story;
  return `Story actions for ${name}${isNestedPath(story) ? ` (${storyWords(story)})` : ""}${guidance.paused === true ? "; paused" : ""}${guidance.suggested.length === 0 ? "" : `; ${guidance.suggested.join(" and ")} suggested`}`;
}

const MARKS: Readonly<Record<StageTerm, BoardMark>> = { "Not Started": "none", "In Progress": "active", "Awaiting Approval": "awaiting", Completed: "done", Skipped: "skipped" };

/** A Run button's whole name (§5): its stage, its command, and why it is suggested, needs direction or is unavailable. */
export function runName(row: GuidedRow): string {
  const reason = row.access.kind === "withheld" ? `; unavailable: ${row.access.why}` : row.access.kind === "direction" ? `; needs your direction: ${row.access.why}` : "";
  return `Run ${row.stage}: starts /${row.command}${row.suggested === undefined ? "" : `; suggested: ${row.suggested}`}${reason}`;
}

export interface PanelProps {
  story: string;
  guidance: Guidance;
  theme: "light" | "dark";
  sky?: SkyState | undefined;
  onRun: (command: CommandId) => void;
}

/** What stands on the unfolded board. */
export function BoardPanel({ story, guidance, theme, sky, onRun }: PanelProps) {
  const name = story.split("/").at(-1) ?? story;
  return (
    <>
      <div className="sab-kicker">{storyWords(story)}{guidance.paused === true ? " · paused" : ""}</div>
      <h2>{name.replace("-", " · ")}</h2>
      <ul className="sab-stages">
        {guidance.rows.map((row) => {
          const why = row.access.kind === "offered" ? "" : row.access.kind === "direction" ? `Needs you: ${row.access.why}` : row.access.why;
          return (
            <li key={row.stage} data-access={row.access.kind} data-suggested={row.suggested !== undefined}>
              <svg width="22" height="22" viewBox="-6 -6 12 12" aria-hidden><StageMark mark={row.state === undefined ? "none" : MARKS[row.state]} theme={theme} sky={sky} /></svg>
              <div className="sab-what">
                <div>
                  <b>{row.stage}</b>
                  <span className="sab-state">{row.state === undefined ? "cannot be read" : MARK_WORDS[MARKS[row.state]]}</span>
                  {row.suggested === undefined ? null : <span className="sab-next">suggested</span>}
                </div>
                {why === "" ? null : <div className="sab-why">{why}</div>}
              </div>
              <button type="button" disabled={row.access.kind === "withheld"} aria-label={runName(row)} onClick={() => onRun(row.command)}>Run</button>
            </li>
          );
        })}
      </ul>
      <div className="sab-note" data-suggested={guidance.suggested.length > 0}>{guidance.note}</div>
    </>
  );
}

export interface StoryBoardProps extends Omit<BoardFrameProps, "name" | "children"> {
  sky?: SkyState | undefined;
  story: string;
  guidance: Guidance;
}

export function StoryBoard({ story, guidance, sky, ...frame }: StoryBoardProps) {
  return <BoardFrame {...frame} name="Story actions">{(run) => <BoardPanel story={story} guidance={guidance} theme={frame.theme} sky={sky} onRun={run} />}</BoardFrame>;
}
