import type { ReactNode } from "react";
import type { Placed } from "../layout/geometry.js";
import { mixValue, readable } from "../look/mix.js";
import { paletteOf } from "../look/pastel/palette.js";
import type { SceneContext } from "../look/skin.js";
import { foreshortening, kitOf } from "../primitives/kit.js";
import { fitLabel, measureText, onPlate } from "../primitives/text.js";
import { RAISE, X0, sans, serif } from "./paper.js";
import { StageMark } from "./storyBoard.js";

// A SUPERSTORY'S HUB DOCUMENT (Story v3.1/005, FR-009 to FR-012, FR-014): a list on the framed paper that every flat document of a Story is drawn on, a little broader than a Story's card. It says the
// number and the name, the count and the closure, and the parts in the table's order, each with its mark, number, name and recorded status. Up to twelve parts stand in two columns; with more, the last
// place says how many more there are. As approved in the Sandbox. Like every other paper it lights while it is selected or open.

export const HUB_ROW_STATUSES = ["completed", "in-progress", "paused", "not-started", "no-folder", "proposed", "removed", "unknown"] as const;
export type HubRowStatus = (typeof HUB_ROW_STATUSES)[number];
export interface HubRow {
  readonly number: string;
  readonly name: string;
  readonly status: HubRowStatus;
}
export interface SuperstoryHubState {
  /** The parts in the table's order; `undefined`: the table cannot be read. */
  readonly rows: readonly HubRow[] | undefined;
  /** The count and the closure in words, as the consumer counts and reads them. */
  readonly count: string;
  readonly closure: string;
  /** The part whose row and own hub differ and both statuses, while the table is said to be out of date; `more` other parts differ too. */
  readonly differs?: { readonly number: string; readonly row: string; readonly own: string; readonly more?: number | undefined } | undefined;
}

const H = 102;
const PLACES = 6;
/** A place in the list: closer when all six are taken, more open when few are. */
const lineOf = (longest: number, hinted: boolean): number => (hinted ? 9.4 : longest > 5 ? 9 : longest > 4 ? 10 : 11.4);
const PAD = 12;
/** From a row's left edge to its number, and from there to its name. */
const NUMBER = 11.5;
const AFTER = 5;
/** The words beside a part. A part that is approved but has no folder yet says so, which "not started" would not. */
const WORDS: Readonly<Record<HubRowStatus, string>> = { completed: "finished", "in-progress": "in progress", paused: "paused", "not-started": "not started", "no-folder": "no folder yet", proposed: "your decision", removed: "removed", unknown: "no information" };
const MARK = { completed: "done", "in-progress": "active", proposed: "awaiting", "not-started": "none", "no-folder": "none", unknown: "skipped" } as const;
const NAME = 7.6;
const SMALL = 6.8;
const BETWEEN = 18;
const wide = (text: string, size: number, weight: number, font = sans): number => measureText(text, size, weight, font);

const named = (fileName: string): readonly [number: string, title: string] => {
  const stem = fileName.replace(/\.md$/i, "");
  const [, number = "", rest = stem] = /^(\d+)-(.*)$/.exec(stem) ?? [];
  return [number, rest.replace(/-/g, " ")];
};
const hintOf = ({ differs }: SuperstoryHubState): readonly string[] =>
  differs === undefined ? [] : [`Out of date: ${differs.number} reads ${differs.row}, its own hub ${differs.own}${(differs.more ?? 0) > 0 ? `, and ${String(differs.more)} more` : ""}.`, "/rdd-sync-superstory corrects it."];

function layoutOf(hub: SuperstoryHubState, number: string, title: string) {
  const places = hub.differs === undefined ? PLACES : PLACES - 2;
  const rows = hub.rows ?? [];
  const most = places * 2;
  const shown: (HubRow | number)[] = rows.length <= most ? [...rows] : [...rows.slice(0, most - 1), rows.length - most + 1];
  const columns = shown.length === 0 ? [] : shown.length <= places ? [shown] : [shown.slice(0, places), shown.slice(places)];
  const parts = shown.filter((one): one is HubRow => typeof one !== "number");
  const name = Math.min(74, Math.max(0, ...parts.map((row) => wide(row.name, NAME, 700))));
  const start = NUMBER + Math.max(0, ...parts.map((row) => wide(row.number, NAME, 700))) + AFTER;
  const needs = start + name + 14 + Math.max(0, ...parts.map((row) => wide(WORDS[row.status], SMALL, 600)));
  const head = 11 + wide(number, 16, 700, serif) + 6 + wide(title, 9, 700) + 22 + Math.max(wide(hub.count, NAME, 700), wide(hub.closure, SMALL, 600)) + 11;
  const foot = Math.max(0, ...hintOf(hub).map((words) => wide(words, SMALL, 600) + 2 * PAD));
  const width = Math.ceil(Math.max(150, head, foot, columns.length * needs + (columns.length - 1) * BETWEEN + 2 * PAD));
  // the columns share the whole sheet, so that the statuses end where the head ends
  return { columns, name, start, column: (width - 2 * PAD - Math.max(0, columns.length - 1) * BETWEEN) / Math.max(1, columns.length), width };
}

/** How wide the paper of this hub file is drawn, for what stands beside it. */
export const superstoryHubWidth = (fileName: string, hub: SuperstoryHubState): number => layoutOf(hub, ...named(fileName)).width;

export function superstoryHub(b: Placed, ctx: SceneContext, hub: SuperstoryHubState): ReactNode {
  const [number, title] = named(b.name);
  const { columns, name, start, column, width } = layoutOf(hub, number, title);
  const P = paletteOf(ctx.theme, ctx.sky, ctx.season);
  const k = kitOf(b, foreshortening(b, ctx));
  const lit = ctx.selectedId === b.id || ctx.openFileId === b.id;
  const night = ctx.theme === "dark";
  const paper = lit ? P.screen.lit : night ? P.screen.unlit : "#fffaf5";
  const ink = lit ? readable(P.screen.textLit, paper) : night ? readable(P.screen.textUnlit, paper) : "#3d405b";
  const line = night ? (mixValue("#c9b8b4", "#2a2740", 0.4) as string) : "#c9b8b4";
  /** A colour for the paper as it is now: the brighter one only on an unlit sheet at night. Words are read against a paper that dusk may not make as dark as the colours were chosen for. */
  const tone = (light: string, dark: string): string => (night && !lit ? dark : light);
  const muted = readable(tone("#716874", "#bfb9d0"), paper, 4.5);
  const amber = readable(tone("#926119", "#efbc55"), paper, 4.5);
  const slate = tone("#4c5b7e", "#a9b0d6");
  const x0 = RAISE + X0;
  const top = -H / 2;
  const text = (x: number, y: number, size: number, words: string, options: { weight?: number; fill?: string; anchor?: "start" | "end"; font?: string; strike?: boolean } = {}): ReactNode => (
    <text x={x} y={y} dominantBaseline="central" textAnchor={options.anchor ?? "start"} fontFamily={options.font ?? sans} fontSize={size} fontWeight={options.weight ?? 700} textDecoration={options.strike === true ? "line-through" : undefined} fill={options.fill ?? ink} style={onPlate(paper, options.fill ?? ink)}>{words}</text>
  );
  const mark = (status: HubRowStatus): ReactNode => {
    if (status === "removed") return <path d="M-3 0H3" stroke={muted} strokeWidth="1.2" strokeLinecap="round" />;
    if (status === "not-started" || status === "no-folder") return <circle r="4" fill="none" stroke={muted} strokeWidth="1.3" />;
    if (status === "paused") return <g fill="none" stroke={slate} strokeWidth="1.3" strokeLinecap="round"><circle r="4.2" /><path d="M-1.3 -1.6V1.6M1.3 -1.6V1.6" /></g>;
    return <StageMark mark={MARK[status]} theme={ctx.theme} sky={ctx.sky} />;
  };
  const place = lineOf(Math.max(0, ...columns.map((rows) => rows.length)), hub.differs !== undefined);
  const first = top + 37.5 + place / 2;
  return (
    <g transform={k.tf} data-superstory-hub={number}>
      {/* a hit area from the foot to the sheet, so the document opens from anywhere on it */}
      <rect x="0" y={top} width={x0} height={H} fill="transparent" />
      {lit ? <rect x={x0 - 7} y={top - 7} width={width + 14} height={H + 14} rx="6" fill={P.screen.halo} opacity="0.3" /> : null}
      <path d={`M0 -18H${x0}M0 18H${x0}`} stroke={line} strokeWidth="3" strokeLinecap="round" />
      <rect x={x0} y={top} width={width} height={H} fill={paper} stroke={line} strokeWidth="1.4" />
      <rect x={x0 + 4} y={top + 4} width={width - 8} height={H - 8} fill="none" stroke={line} strokeWidth="0.7" />
      {text(x0 + 11, top + 11.5, 6.5, "SUPERSTORY", { weight: 800 })}
      {text(x0 + 11, top + 22, 16, number, { font: serif })}
      {text(x0 + 11 + wide(number, 16, 700, serif) + 6, top + 23.5, 9, title)}
      {text(x0 + width - 11, top + 12, NAME, hub.count, { anchor: "end" })}
      {text(x0 + width - 11, top + 22.5, SMALL, hub.closure, { anchor: "end", weight: 600, fill: muted })}
      <path d={`M${x0 + 11} ${top + 34.5}H${x0 + width - 11}`} stroke={line} strokeWidth="0.8" />
      {hub.rows === undefined ? (
        <g transform={`translate(${x0 + width / 2} ${top + 61})`}>
          <rect x="-45" y="-9" width="90" height="18" rx="3.5" fill="none" stroke={muted} strokeWidth="1.4" strokeDasharray="4 3" />
          <text textAnchor="middle" y="0.5" dominantBaseline="central" fontFamily={sans} fontSize="8.5" fontWeight="800" letterSpacing="0.3" fill={muted} style={onPlate(paper, muted)}>NOT RECORDED</text>
        </g>
      ) : columns.map((rows, c) => {
        const left = x0 + PAD + c * (column + BETWEEN);
        return rows.map((row, i) => {
          const y = first + i * place;
          if (typeof row === "number") return <g key="more" data-more={row}>{text(left + NUMBER, y, NAME, `and ${row} more`, { fill: muted })}</g>;
          const quiet = row.status === "removed";
          return (
            <g key={`${c}.${i}`} data-part={row.number} data-status={row.status}>
              <g transform={`translate(${left + 4} ${y}) scale(0.72)`}>{mark(row.status)}</g>
              {text(left + NUMBER, y, NAME, row.number, { fill: quiet ? muted : ink })}
              {text(left + start, y, NAME, fitLabel(row.name, Number.POSITIVE_INFINITY, name + 0.5, (words) => wide(words, NAME, 700)), { fill: quiet ? muted : ink, strike: quiet })}
              {text(left + column, y, SMALL, WORDS[row.status], { anchor: "end", weight: 600, fill: muted })}
            </g>
          );
        });
      })}
      {hintOf(hub).map((words, i) => <g key={words} data-hint="">{text(x0 + PAD, top + H - 18 + i * 8.6, SMALL, words, { weight: 600, fill: amber })}</g>)}
    </g>
  );
}
