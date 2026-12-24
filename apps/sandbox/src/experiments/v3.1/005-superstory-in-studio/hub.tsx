import type { ReactNode } from "react";
import { PAPER_START, RAISE, StageMark, fitLabel, foreshortening, kitOf, measureText, mixValue, onSurface, paletteOf, readable, releaseTab, type Placed, type SceneContext } from "./foundation.js";

// THE SUPERSTORY'S HUB OBJECT: a list on the framed paper that every flat document of a Story is drawn on, a little broader than a Story's card. It says the number and the name, the count and the closure,
// and the parts in the table's order, each with its mark, number, name and recorded status. Up to twelve parts stand in two columns; with more, the last place says how many more there are.

export type RowStatus = "completed" | "in-progress" | "paused" | "not-started" | "no-folder" | "proposed" | "removed" | "unknown";
export interface HubRow { readonly number: string; readonly name: string; readonly status: RowStatus }
export interface Hub {
  readonly id: string;
  readonly title: string;
  /** `undefined`: the table cannot be read. */
  readonly rows: readonly HubRow[] | undefined;
  readonly closed: boolean;
  /** The part whose row and own hub differ, and both statuses. */
  readonly differs?: { readonly number: string; readonly row: string; readonly own: string };
}

const sans = "ui-rounded, 'SF Pro Rounded', 'Nunito', system-ui, sans-serif";
const serif = "ui-serif, 'New York', Georgia, serif";
const H = 102;
const PLACES = 6;
/** A place in the list: closer when all six are taken, more open when few are. */
const lineOf = (longest: number, hinted: boolean): number => (hinted ? 9.4 : longest > 5 ? 9 : longest > 4 ? 10 : 11.4);
const PAD = 12;
/** From a row's left edge to its number, and from there to its name. */
const NUMBER = 11.5;
const AFTER = 5;
/** The words beside a part. A part that is approved but has no folder yet says so, which "not started" would not. */
const WORDS: Readonly<Record<RowStatus, string>> = { completed: "finished", "in-progress": "in progress", paused: "paused", "not-started": "not started", "no-folder": "no folder yet", proposed: "your decision", removed: "removed", unknown: "no information" };
const MARK = { completed: "done", "in-progress": "active", proposed: "awaiting", "not-started": "none", "no-folder": "none", unknown: "skipped" } as const;
const NAME = 7.6;
const BETWEEN = 18;
const wide = (text: string, size: number, weight: number, font = sans): number => measureText(text, size, weight, font);

interface Layout { columns: readonly (readonly (HubRow | number)[])[]; name: number; start: number; column: number; width: number }
function layoutOf(hub: Hub, number: string, title: string): Layout {
  const places = hub.differs === undefined ? PLACES : PLACES - 2;
  const rows = hub.rows ?? [];
  const most = places * 2;
  const shown: (HubRow | number)[] = rows.length <= most ? [...rows] : [...rows.slice(0, most - 1), rows.length - most + 1];
  const columns = shown.length === 0 ? [] : shown.length <= places ? [shown] : [shown.slice(0, places), shown.slice(places)];
  const parts = rows.length === 0 ? [] : shown.filter((one): one is HubRow => typeof one !== "number");
  const name = Math.min(74, Math.max(0, ...parts.map((row) => wide(row.name, NAME, 700))));
  const start = NUMBER + Math.max(0, ...parts.map((row) => wide(row.number, NAME, 700))) + AFTER;
  const needs = start + name + 14 + Math.max(0, ...parts.map((row) => wide(WORDS[row.status], 6.8, 600)));
  const head = 11 + wide(number, 16, 700, serif) + 6 + wide(title, 9, 700) + 22 + wide(countOf(hub), NAME, 700) + 11;
  const foot = hub.differs === undefined ? 0 : wide(hintOf(hub)[0]!, 6.8, 600) + 2 * PAD;
  const width = Math.ceil(Math.max(150, head, foot, columns.length * needs + (columns.length - 1) * BETWEEN + 2 * PAD));
  // the columns share the whole sheet, so that the statuses end where the head ends
  return { columns, name, start, column: (width - 2 * PAD - Math.max(0, columns.length - 1) * BETWEEN) / Math.max(1, columns.length), width };
}
function countOf(hub: Hub): string {
  const rows = hub.rows;
  if (rows === undefined || rows.some((row) => row.status === "unknown")) return "parts: no information";
  const total = rows.filter((row) => row.status !== "removed" && row.status !== "proposed").length;
  return total === 0 ? "no part is approved yet" : `${rows.filter((row) => row.status === "completed").length} of ${total} parts finished`;
}
const hintOf = (hub: Hub): readonly string[] => (hub.differs === undefined ? [] : [`Out of date: ${hub.differs.number} reads ${hub.differs.row}, its own hub ${hub.differs.own}.`, "/rdd-sync-superstory corrects it."]);
const named = (id: string): [string, string] => { const [, number = "", rest = id] = /^(\d+)-(.*)$/.exec(id) ?? []; return [number, rest.replace(/-/g, " ")]; };

export const hubWidth = (hub: Hub): number => layoutOf(hub, ...named(hub.id)).width;
/** How far the drawing reaches from the ground, with its actions button. */
export const hubReach = (hub: Hub): number => RAISE + PAPER_START + hubWidth(hub) + 48;

export function superstoryHub(b: Placed, ctx: SceneContext, hub: Hub, actions = true): ReactNode {
  const [number, title] = named(hub.id);
  const { columns, name, start, column, width } = layoutOf(hub, number, title);
  const P = paletteOf(ctx.theme, ctx.sky, ctx.season);
  const k = kitOf(b, foreshortening(b, ctx));
  const night = ctx.theme === "dark";
  const paper = night ? P.screen.unlit : "#fffaf5";
  const ink = night ? readable(P.screen.textUnlit, paper) : "#3d405b";
  const line = night ? (mixValue("#c9b8b4", "#2a2740", 0.4) as string) : "#c9b8b4";
  const muted = night ? "#bfb9d0" : "#716874";
  const amber = night ? "#efbc55" : "#926119";
  const slate = night ? "#a9b0d6" : "#4c5b7e";
  const x0 = RAISE + PAPER_START;
  const top = -H / 2;
  const text = (x: number, y: number, size: number, words: string, options: { weight?: number; fill?: string; anchor?: "start" | "end"; font?: string; strike?: boolean } = {}): ReactNode => (
    <text x={x} y={y} dominantBaseline="central" textAnchor={options.anchor ?? "start"} fontFamily={options.font ?? sans} fontSize={size} fontWeight={options.weight ?? 700} textDecoration={options.strike === true ? "line-through" : undefined} fill={options.fill ?? ink} style={onSurface(paper, options.fill ?? ink)}>{words}</text>
  );
  const mark = (status: RowStatus): ReactNode => {
    if (status === "removed") return <path d="M-3 0H3" stroke={muted} strokeWidth="1.2" strokeLinecap="round" />;
    if (status === "not-started" || status === "no-folder") return <circle r="4" fill="none" stroke={muted} strokeWidth="1.3" />;
    if (status === "paused") return <g fill="none" stroke={slate} strokeWidth="1.3" strokeLinecap="round"><circle r="4.2" /><path d="M-1.3 -1.6V1.6M1.3 -1.6V1.6" /></g>;
    return <StageMark mark={MARK[status]} theme={ctx.theme} sky={ctx.sky} />;
  };
  const line_ = lineOf(Math.max(0, ...columns.map((rows) => rows.length)), hub.differs !== undefined);
  const first = top + 37.5 + line_ / 2;
  const hint = hintOf(hub);
  return (
    <>
      <g transform={k.tf} data-superstory-hub={hub.id}>
        <path d={`M0 -18H${x0}M0 18H${x0}`} stroke={line} strokeWidth="3" strokeLinecap="round" />
        <rect x={x0} y={top} width={width} height={H} fill={paper} stroke={line} strokeWidth="1.4" />
        <rect x={x0 + 4} y={top + 4} width={width - 8} height={H - 8} fill="none" stroke={line} strokeWidth="0.7" />
        {text(x0 + 11, top + 11.5, 6.5, "SUPERSTORY", { weight: 800 })}
        {text(x0 + 11, top + 22, 16, number, { font: serif })}
        {text(x0 + 11 + wide(number, 16, 700, serif) + 6, top + 23.5, 9, title)}
        {text(x0 + width - 11, top + 12, NAME, countOf(hub), { anchor: "end" })}
        {text(x0 + width - 11, top + 22.5, 6.8, hub.closed ? "closed" : "not closed", { anchor: "end", weight: 600, fill: muted })}
        <path d={`M${x0 + 11} ${top + 34.5}H${x0 + width - 11}`} stroke={line} strokeWidth="0.8" />
        {hub.rows === undefined ? (
          <g transform={`translate(${x0 + width / 2} ${top + 61})`}>
            <rect x="-45" y="-9" width="90" height="18" rx="3.5" fill="none" stroke={muted} strokeWidth="1.4" strokeDasharray="4 3" />
            <text textAnchor="middle" y="0.5" dominantBaseline="central" fontFamily={sans} fontSize="8.5" fontWeight="800" letterSpacing="0.3" fill={muted} style={onSurface(paper, muted)}>NOT RECORDED</text>
          </g>
        ) : columns.map((rows, c) => {
          const left = x0 + PAD + c * (column + BETWEEN);
          return rows.map((row, i) => {
            const y = first + i * line_;
            if (typeof row === "number") return <g key="more" data-more={row}>{text(left + NUMBER, y, NAME, `and ${row} more`, { fill: muted })}</g>;
            const quiet = row.status === "removed";
            return (
              <g key={i} data-part={row.number} data-status={row.status}>
                <g transform={`translate(${left + 4} ${y}) scale(0.72)`}>{mark(row.status)}</g>
                {text(left + NUMBER, y, NAME, row.number, { fill: quiet ? muted : ink })}
                {text(left + start, y, NAME, fitLabel(row.name, Number.POSITIVE_INFINITY, name + 0.5, (words) => wide(words, NAME, 700)), { fill: quiet ? muted : ink, strike: quiet })}
                {text(left + column, y, 6.8, WORDS[row.status], { anchor: "end", weight: 600, fill: muted })}
              </g>
            );
          });
        })}
        {hint.map((words, i) => <g key={words}>{text(x0 + PAD, top + H - 18 + i * 8.6, 6.8, words, { weight: 600, fill: amber })}</g>)}
      </g>
      {actions ? releaseTab(b, ctx, false, "actions", width) : null}
    </>
  );
}

// ---- the five cases ------------------------------------------------------------------------------------------------------------------------------------------------------------------------

const NAMES = ["first screen", "snake moves", "high scores", "sound", "levels", "online play", "help page", "settings", "themes", "tournaments", "replays", "printing"];
const rowsOf = (...states: readonly RowStatus[]): readonly HubRow[] => states.map((status, i) => ({ number: String(i + 1).padStart(3, "0"), name: NAMES[i % NAMES.length]!, status }));
export const HUBS: readonly Hub[] = [
  { id: "004-snake-game", title: "4 parts", closed: false, rows: rowsOf("completed", "completed", "in-progress", "not-started") },
  { id: "004-snake-game", title: "12 parts, in every status", closed: false, rows: rowsOf("completed", "completed", "completed", "completed", "completed", "in-progress", "paused", "not-started", "no-folder", "no-folder", "proposed", "removed") },
  { id: "004-snake-game", title: "Approved parts without a folder yet", closed: false, rows: rowsOf("completed", "in-progress", "no-folder", "no-folder") },
  { id: "004-snake-game", title: "The table is out of date", closed: false, rows: rowsOf("completed", "completed", "not-started", "not-started"), differs: { number: "003", row: "Not Started", own: "In Progress" } },
  { id: "004-snake-game", title: "The table cannot be read", closed: false, rows: undefined },
];
/** Not asked for, but the table may be longer than the object can hold (FR-011). */
export const LONG: Hub = { id: "004-snake-game", title: "30 parts", closed: false, rows: rowsOf(...Array.from({ length: 30 }, (_, i): RowStatus => (i < 9 ? "completed" : i === 9 ? "in-progress" : "no-folder"))) };
