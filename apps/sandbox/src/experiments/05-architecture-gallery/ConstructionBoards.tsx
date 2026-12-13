// The gallery's section for the Construction Board concept: three architectural variations, each in six mock states of one fictional Story,
// and one row showing it beside the objects a Story's level already holds. Mock only: picking a command says so and does nothing else.

import { useState } from "react";
import { defaultParams, pastelIsometric, planetOf, type Placed, type SceneContext, type Theme } from "../../world.js";
import { renderSymbol } from "../04-two-cities/symbolShapes.js";
import { classifyWorldEntry } from "../04-two-cities/symbols.js";
import { constructionBoard, type BoardState, type BoardVariant, type Command } from "./constructionBoard.js";

const STORY = "007 · world-navigation";

const STATES: readonly { title: string; state: BoardState }[] = [
  { title: "Specify completed: planning is next", state: { marks: ["done", "none", "none", "none", "none", "none"], suggested: ["Plan"], note: "Suggested: Plan" } },
  { title: "Plan completed: Sandbox or Tasks", state: { marks: ["done", "done", "none", "none", "none", "none"], suggested: ["Sandbox", "Tasks"], note: "Suggested: Sandbox or Tasks" } },
  { title: "Implementation in progress", state: { marks: ["done", "done", "skipped", "done", "active", "none"], suggested: ["Implement"], note: "Suggested: continue Implement" } },
  { title: "A second Sandbox round, after Tasks and Implement began", state: { marks: ["done", "done", "active", "done", "active", "none"], rounds: { Sandbox: 2 }, suggested: ["Sandbox"], note: "Suggested: continue Sandbox" } },
  { title: "Awaiting your approval", state: { marks: ["done", "awaiting", "none", "none", "none", "none"], suggested: [], note: "Plan is awaiting your approval" } },
  { title: "Completed Story", state: { marks: ["done", "done", "done", "done", "done", "done"], suggested: [], note: "Story completed" } },
];

const VARIANTS: readonly { id: BoardVariant; name: string }[] = [
  { id: "timber", name: "A · Timber site board" },
  { id: "steel", name: "B · Braced steel board" },
  { id: "shelter", name: "C · Roofed notice stand" },
];

const view = { width: 1440, height: 900 };
const planet = planetOf(defaultParams, view);
const CELL = { w: 282, h: 168 };
const NEIGHBOURS = [
  { id: "@ongoing/v2/stories/007-world-navigation/007-world-navigation.md", name: "007-world-navigation.md" },
  { id: "@ongoing/v2/stories/007-world-navigation/01-spec.md", name: "01-spec.md" },
  { id: "@ongoing/v2/stories/007-world-navigation/02-plan.md", name: "02-plan.md" },
];

export function ConstructionBoards({ theme, lit, angle, zoom, fg }: { theme: Theme; lit: boolean; angle: number; zoom: number; fg: string }) {
  const [hovered, setHovered] = useState<{ key: string; command: Command } | null>(null);
  const [notice, setNotice] = useState("Point at a row, or Tab to it. Picking one only says so here: nothing is run.");
  const placeAt = (id: string, x: number, y: number, kind: "folder" | "file" = "folder"): Placed => ({
    id, kind, index: 0, name: id, docs: 4, empty: false, alpha: 0, behind: false, angle, length: kind === "file" ? 232 : 250, thickness: kind === "file" ? 34 : 46,
    scale: 1, opacity: 1, base: { x, y }, tip: { x: x + 200, y }, ...(kind === "file" ? { parts: { pole: 36, panel: 196 } } : {}),
  });
  const ctxFor = (b: Placed, selected = lit): SceneContext => ({
    theme, view, planet: { cx: b.base.x - planet.r, cy: b.base.y, r: planet.r }, params: defaultParams, offset: 0, spin: 0, longitudeStep: 0, buildings: [], gaps: [], selectedId: selected ? b.id : null, openFileId: null,
  });
  const board = (key: string, variant: BoardVariant, state: BoardState, x: number, y: number) => {
    const b = placeAt(key, x, y);
    return constructionBoard(b, ctxFor(b), {
      variant, story: STORY, state,
      hovered: hovered?.key === key ? hovered.command : null,
      onHover: (command) => setHovered(command === null ? null : { key, command }),
      onPick: (command) => setNotice(`Mock: ${command} was picked for ${STORY}. Nothing is run.`),
    });
  };
  const width = 880;
  const top = 112;
  const height = top + STATES.length * CELL.h + 190;
  return (
    <section aria-label="Construction Board concept">
      <div role="status" style={{ position: "sticky", top: 6, margin: "0 0 0 72px", display: "inline-block", background: theme === "light" ? "#fff8f2" : "#3a3659", padding: "4px 10px", borderRadius: 999, zIndex: 5 }}>{notice}</div>
      <svg width={width * zoom} height={height * zoom} viewBox={`0 0 ${width} ${height}`} style={{ display: "block" }}>
        <text x={24} y={26} fontSize="15" fontWeight="700" fill={fg}>Construction Board (concept, not adopted): the control point of one Story</text>
        {VARIANTS.map((v, c) => <text key={v.id} x={24 + c * CELL.w} y={50} fontSize="11" fontWeight="700" fill={fg}>{v.name}</text>)}
        {STATES.map(({ title, state }, n) => {
          const y = top + n * CELL.h;
          return (
            <g key={title}>
              <text x={24} y={y - 30} fontSize="10.5" fontWeight="700" fill={fg} opacity="0.75">{n + 1}. {title}</text>
              {VARIANTS.map((v, c) => <g key={v.id}>{board(`board-${v.id}-${String(n)}`, v.id, state, 30 + c * CELL.w, y + 50)}</g>)}
            </g>
          );
        })}
        <line x1={24} x2={width - 24} y1={height - 176} y2={height - 176} stroke={fg} opacity="0.15" />
        <text x={24} y={height - 160} fontSize="10.5" fontWeight="700" fill={fg} opacity="0.75">Beside what a Story&#8217;s level already holds (board B; console, specification, plan: unchanged objects)</text>
        {board("board-context", "steel", STATES[1]!.state, 30, height - 82)}
        {NEIGHBOURS.map((item, i) => {
          const b = placeAt(item.id, 330 + (i % 2) * 280, height - 112 + Math.floor(i / 2) * 76, "file");
          return <g key={item.id}>{renderSymbol(classifyWorldEntry({ ...item, kind: "file" }), { ...b, name: item.name }, ctxFor(b), pastelIsometric, 0.85)}</g>;
        })}
      </svg>
    </section>
  );
}
