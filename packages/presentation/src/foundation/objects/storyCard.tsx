import type { ReactNode } from "react";
import type { Placed } from "../layout/geometry.js";
import type { SceneContext } from "../look/skin.js";
import { measureText, onPlate } from "../primitives/text.js";
import { lampsOf } from "./documents.js";
import { H, W, WORD, X0, paperOf, sans, serif, stamp } from "./paper.js";
import { StageMark, type BoardMark } from "./storyBoard.js";
import type { StoryStages } from "./states.js";

// A STORY'S HUB DOCUMENT (Story v2/011, FR-027): an inspection card on the framed paper with one stamped box for each of the six stages. The card gets wider, never taller, so that the
// Story's name can be read in full up to `NAME_LIMIT` characters.
/** A longer name is cut here and ends in an ellipsis. */
export const NAME_LIMIT = 50;

const NAMES = ["Specify", "Plan", "Sandbox", "Tasks", "Implement", "Reconcile"] as const;
const INITIALS = ["Sp", "Pl", "Sb", "Ta", "Im", "Re"];
const MARK: Record<StoryStages["floors"][number], BoardMark> = { "completed": "done", "in-progress": "active", "awaiting-approval": "awaiting", "not-started": "none" };
const COLOUR: Record<BoardMark, readonly [light: string, dark: string]> = {
  done: ["#3f8a60", "#7fc59a"], active: ["#b7791f", "#efbc55"], awaiting: ["#3f6fa8", "#8cb8e8"], none: ["#8a7f8e", "#aaa2c0"], skipped: ["#8a7f8e", "#aaa2c0"],
};

const NAME = { size: 7.5, weight: 700, line: 8 };
const widthOf = (text: string) => measureText(text, NAME.size, NAME.weight, sans);

/** The name in lines no wider than `room`, breaking between words. A single word wider than the room keeps a line to itself. */
function linesIn(name: string, room: number): readonly string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of name.split(" ")) {
    const joined = line === "" ? word : `${line} ${word}`;
    if (line === "" || widthOf(joined) <= room) {
      line = joined;
      continue;
    }
    lines.push(line);
    line = word;
  }
  return [...lines, line];
}

/** The narrowest room, never less than `atLeast`, in which the name stands in two lines, and those lines. */
function fitName(name: string, atLeast: number): { room: number; lines: readonly string[] } {
  const shown = name.length > NAME_LIMIT ? `${name.slice(0, NAME_LIMIT - 1).trimEnd()}…` : name;
  let room = Math.max(atLeast, ...shown.split(" ").map(widthOf));
  while (linesIn(shown, room).length > 2) room += 2;
  return { room, lines: linesIn(shown, room) };
}

/** The Story's inspection card. `name` is the Story's name without its number; left out, both come from the file's name. */
/** The name stands beside the number in two lines; the card gets as much wider as those lines need. */
function layoutOf(fileName: string, name: string | undefined) {
  const stem = fileName.replace(/\.md$/i, "");
  const [, number = "", slug = stem] = /^(\d+)-(.*)$/.exec(stem) ?? [];
  const title = name ?? slug.replace(/-/g, " ");
  const nameStart = X0 + 11 + (number === "" ? 0 : measureText(number, 17, 700, serif) + 6);
  const { room, lines } = fitName(title, X0 + W - 8 - nameStart);
  return { number, title, nameStart, lines, width: Math.ceil(nameStart + room + 8 - X0) };
}

/** How wide the card of the Story's hub file is drawn, for what stands beside it. */
export const storyCardWidth = (fileName: string, name: string | undefined): number => layoutOf(fileName, name).width;

export function storyCard(b: Placed, ctx: SceneContext, story: { name: string | undefined; stages: StoryStages | undefined }): ReactNode {
  const { number, title, nameStart, lines, width } = layoutOf(b.name, story.name);
  const top = -H / 2;
  const boxes = top + 35;
  const { k, ink, line, tone, sheet, plate } = paperOf(b, ctx, width);
  const label = (x: number, y: number, size: number, content: string, weight = NAME.weight, anchor: "start" | "middle" = "start") => (
    <text x={x} y={y} textAnchor={anchor} dominantBaseline="central" fontFamily={sans} fontSize={size} fontWeight={weight} style={{ fill: ink, ...onPlate(plate, ink) }}>{content}</text>
  );
  const lamps = lampsOf(story.stages);
  // a Story with no readable stages claims none of them
  const marks = story.stages === undefined ? undefined : lamps.map((lamp) => (lamp === "unused" ? "skipped" as const : MARK[lamp as keyof typeof MARK]));

  return (
    <g transform={k.tf} data-console="1">
      {sheet}
      {label(X0 + 11, top + 10, 6.5, "STORY", 800)}
      <text x={X0 + 11} y={top + 21} dominantBaseline="central" fontFamily={serif} fontSize="17" fontWeight="700" style={{ fill: ink, ...onPlate(plate, ink) }}>{number}</text>
      <g data-story-name={title}>{lines.map((words, i) => <g key={i}>{label(nameStart, lines.length === 1 ? top + 23 : top + 17 + i * NAME.line, NAME.size, words)}</g>)}</g>
      {marks === undefined ? stamp("unreadable", X0 + width / 2, boxes + 8, "NOT RECORDED", tone(...WORD.unrecorded), plate, { dashed: true }) : marks.map((mark, i) => {
        const x = X0 + 9 + i * 16.2;
        const hollow = mark === "none" || mark === "skipped";
        return (
          <g key={NAMES[i]} data-stage={NAMES[i]} data-mark={mark} data-lamp={i} data-state={lamps[i]}>
            <rect x={x} y={boxes} width="14" height="14" rx="2.5" fill="none" stroke={hollow ? line : tone(...COLOUR[mark])} strokeWidth="1.3" strokeDasharray={mark === "skipped" ? "2.4 2" : undefined} />
            {hollow ? null : <g transform={`translate(${String(x + 7)} ${String(boxes + 7)}) scale(1.05)`}><StageMark mark={mark} theme={ctx.theme} sky={ctx.sky} /></g>}
            {label(x + 7, boxes + 19, 5.5, INITIALS[i]!, NAME.weight, "middle")}
          </g>
        );
      })}
    </g>
  );
}
