// A Story's hub document as the Product Owner chose it (2026-12-13): an inspection card on the framed paper, with one stamped box for each
// of the six stages. The card gets wider so that the Story's name can be read in full up to `NAME_LIMIT` characters. Drawn in the
// Sandbox only: Studio's foundation still draws the control console.

import type { ReactNode } from "react";
import { StageMark, measureText, type BoardMark, type Placed, type SceneContext, type StoryStages } from "../../world.js";
import { H, W, X0, paperOf, sans, serif, stamp } from "./paper.js";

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

/** The name stands beside the number in two lines; the card gets as much wider as those lines need. */
function layoutOf(folder: string) {
  const [, number = "", slug = folder] = /^(\d+)-(.*)$/.exec(folder) ?? [];
  const nameStart = X0 + 11 + (number === "" ? 0 : measureText(number, 17, 700, serif) + 6);
  const { room, lines } = fitName(slug.replace(/-/g, " "), X0 + W - 8 - nameStart);
  return { number, slug, nameStart, room, lines, width: Math.ceil(nameStart + room + 8 - X0) };
}

/** How wide the hub card of the Story in `folder` is drawn. */
export const storyHubWidth = (folder: string): number => layoutOf(folder).width;

export function storyHubBoard(b: Placed, ctx: SceneContext, story: { folder: string; stages: StoryStages | undefined }): ReactNode {
  const { number, slug, nameStart, lines, width } = layoutOf(story.folder);
  const top = -H / 2;
  const boxes = top + 35;
  const { k, ink, line, tone, sheet } = paperOf(b, ctx, width);
  const label = (x: number, y: number, size: number, content: string, weight = NAME.weight, anchor: "start" | "middle" = "start") => (
    <text x={x} y={y} textAnchor={anchor} dominantBaseline="central" fontFamily={sans} fontSize={size} fontWeight={weight} style={{ fill: ink }}>{content}</text>
  );
  const marks = story.stages === undefined ? undefined : (() => {
    const [specify, plan, tasks, implement, reconcile] = story.stages.floors;
    return [MARK[specify], MARK[plan], story.stages.sandbox === undefined ? "skipped" as const : MARK[story.stages.sandbox], MARK[tasks], MARK[implement], MARK[reconcile]];
  })();

  return (
    <g transform={k.tf}>
      {sheet}
      {label(X0 + 11, top + 10, 6.5, "STORY", 800)}
      <text x={X0 + 11} y={top + 21} dominantBaseline="central" fontFamily={serif} fontSize="17" fontWeight="700" style={{ fill: ink }}>{number}</text>
      <g data-name={slug}>{lines.map((words, i) => <g key={i}>{label(nameStart, lines.length === 1 ? top + 23 : top + 17 + i * NAME.line, NAME.size, words)}</g>)}</g>
      {marks === undefined ? stamp("unreadable", X0 + width / 2, boxes + 8, "NOT RECORDED", tone("#8a7f8e", "#aaa2c0"), { dashed: true }) : marks.map((mark, i) => {
        const x = X0 + 9 + i * 16.2;
        const hollow = mark === "none" || mark === "skipped";
        return (
          <g key={NAMES[i]} data-stage={NAMES[i]} data-mark={mark}>
            <rect x={x} y={boxes} width="14" height="14" rx="2.5" fill="none" stroke={hollow ? line : tone(...COLOUR[mark])} strokeWidth="1.3" strokeDasharray={mark === "skipped" ? "2.4 2" : undefined} />
            {hollow ? null : <g transform={`translate(${String(x + 7)} ${String(boxes + 7)}) scale(1.05)`}><StageMark mark={mark} theme={ctx.theme} sky={ctx.sky} /></g>}
            {label(x + 7, boxes + 19, 5.5, INITIALS[i]!, NAME.weight, "middle")}
          </g>
        );
      })}
    </g>
  );
}
