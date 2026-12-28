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
// number and the name, the count and the closure, and the parts in the table's order, each with its number, its name and the mark of its recorded status. Up to twelve parts stand in two columns; with
// more, the last place says how many more there are. The sheet is as wide as what is drawn on it needs (v3.1.1): the statuses in words are in the entries' list, and a long name of the Superstory is cut
// rather than given room. Like every other paper it lights while it is selected or open.

export const HUB_ROW_STATUSES = ["completed", "in-progress", "paused", "not-started", "no-folder", "proposed", "removed", "unknown"] as const;
export type HubRowStatus = (typeof HUB_ROW_STATUSES)[number];
export interface HubRow {
  readonly number: string;
  /** Empty: it cannot be read, and the row says so in its place. */
  readonly name: string;
  readonly status: HubRowStatus;
}
export interface SuperstoryHubState {
  /** The parts in the table's order; `undefined`: the table cannot be read. */
  readonly rows: readonly HubRow[] | undefined;
  /** The count, short, and the closure in words, as the consumer counts and reads them; without a count, the words for that. */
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
const MARK = { completed: "done", "in-progress": "active", proposed: "awaiting" } as const;
const NAME = 7.6;
const SMALL = 6.8;
const BETWEEN = 18;
/** The least width of the sheet, the longest a part's name is drawn, the head's inset from the edge, and the room between two things on one line of it. */
const LEAST = 150;
const LONGEST = 74;
const INSET = 11;
const APART = 6;
/** The room the Superstory's name has at least, whatever the name is: beside long words for the closure the sheet would otherwise leave it none. */
const TITLE_ROOM = 40;
const KIND = { words: "SUPERSTORY", size: 6.5, weight: 800 } as const;
const TITLE = 9;
const wide = (text: string, size: number, weight: number, font = sans): number => measureText(text, size, weight, font);

const named = (fileName: string): readonly [number: string, title: string] => {
  const stem = fileName.replace(/\.md$/i, "");
  const [, number = "", rest = stem] = /^(\d+)-(.*)$/.exec(stem) ?? [];
  return [number, rest.replace(/-/g, " ")];
};
const hintOf = ({ differs }: SuperstoryHubState): readonly string[] =>
  differs === undefined ? [] : [`Out of date: ${differs.number} reads ${differs.row}, its own hub ${differs.own}${(differs.more ?? 0) > 0 ? `, and ${String(differs.more)} more` : ""}.`, "/rdd-sync-superstory corrects it."];

const nameOf = (row: HubRow): string => (row.name === "" ? "no information" : row.name);
const moreOf = (count: number): string => `and ${count} more`;

function layoutOf(hub: SuperstoryHubState, number: string, title: string) {
  const places = hub.differs === undefined ? PLACES : PLACES - 2;
  const rows = hub.rows ?? [];
  const most = places * 2;
  const shown: (HubRow | number)[] = rows.length <= most ? [...rows] : [...rows.slice(0, most - 1), rows.length - most + 1];
  const lists = shown.length === 0 ? [] : shown.length <= places ? [shown] : [shown.slice(0, places), shown.slice(places)];
  // each column is as wide as its own rows are drawn
  const columns = lists.map((list) => {
    const parts = list.filter((one): one is HubRow => typeof one !== "number");
    const start = NUMBER + Math.max(0, ...parts.map((row) => wide(row.number, NAME, 700))) + AFTER;
    const names = parts.map((row) => fitLabel(nameOf(row), Number.POSITIVE_INFINITY, LONGEST, (words) => wide(words, NAME, 700)));
    const ends = list.map((one) => (typeof one === "number" ? NUMBER + wide(moreOf(one), NAME, 700) : 0));
    return { rows: list, start, names, needs: Math.max(...ends, ...names.map((name) => start + wide(name, NAME, 700))) };
  });
  const needs = columns.reduce((sum, column) => sum + column.needs, Math.max(0, columns.length - 1) * BETWEEN) + 2 * PAD;
  // the head's two lines: the kind and the count, and below them the number, the name and the closure. The name never asks for room; it is cut to what is left of its line.
  const titleAt = INSET + wide(number, 16, 700, serif) + 6;
  const closure = APART + wide(hub.closure, SMALL, 600) + INSET;
  const head = Math.max(INSET + wide(KIND.words, KIND.size, KIND.weight) + APART + wide(hub.count, NAME, 700) + INSET, titleAt + TITLE_ROOM + closure);
  const foot = Math.max(0, ...hintOf(hub).map((words) => wide(words, SMALL, 600) + 2 * PAD));
  const width = Math.ceil(Math.max(LEAST, head, foot, needs));
  // what the sheet has beyond its parts' need stands evenly after the columns
  const spare = (width - needs) / Math.max(1, columns.length);
  const lefts = columns.map((_, at) => PAD + columns.slice(0, at).reduce((sum, column) => sum + column.needs + BETWEEN + spare, 0));
  return { columns, lefts, titleAt, title: fitLabel(title, Number.POSITIVE_INFINITY, width - titleAt - closure, (words) => wide(words, TITLE, 700)), width };
}

/** How wide the paper of this hub file is drawn, for what stands beside it. */
export const superstoryHubWidth = (fileName: string, hub: SuperstoryHubState): number => layoutOf(hub, ...named(fileName)).width;

export function superstoryHub(b: Placed, ctx: SceneContext, hub: SuperstoryHubState): ReactNode {
  const [number, full] = named(b.name);
  const { columns, lefts, titleAt, title, width } = layoutOf(hub, number, full);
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
    // the board's own ring for "skipped" is too faint to say alone that a status cannot be read
    if (status === "unknown") return <circle data-mark="unknown" r="4" fill="none" stroke={muted} strokeWidth="1.3" strokeDasharray="2 1.9" />;
    if (status === "not-started" || status === "no-folder") return <circle r="4" fill="none" stroke={muted} strokeWidth="1.3" />;
    if (status === "paused") return <g fill="none" stroke={slate} strokeWidth="1.3" strokeLinecap="round"><circle r="4.2" /><path d="M-1.3 -1.6V1.6M1.3 -1.6V1.6" /></g>;
    return <StageMark mark={MARK[status]} theme={ctx.theme} sky={ctx.sky} />;
  };
  const place = lineOf(Math.max(0, ...columns.map(({ rows }) => rows.length)), hub.differs !== undefined);
  const first = top + 37.5 + place / 2;
  return (
    <g transform={k.tf} data-superstory-hub={number}>
      {/* a hit area from the foot to the sheet, so the document opens from anywhere on it */}
      <rect x="0" y={top} width={x0} height={H} fill="transparent" />
      {lit ? <rect x={x0 - 7} y={top - 7} width={width + 14} height={H + 14} rx="6" fill={P.screen.halo} opacity="0.3" /> : null}
      <path d={`M0 -18H${x0}M0 18H${x0}`} stroke={line} strokeWidth="3" strokeLinecap="round" />
      <rect x={x0} y={top} width={width} height={H} fill={paper} stroke={line} strokeWidth="1.4" />
      <rect x={x0 + 4} y={top + 4} width={width - 8} height={H - 8} fill="none" stroke={line} strokeWidth="0.7" />
      {text(x0 + INSET, top + 11.5, KIND.size, KIND.words, { weight: KIND.weight })}
      {text(x0 + INSET, top + 22, 16, number, { font: serif })}
      {text(x0 + titleAt, top + 23.5, TITLE, title)}
      {text(x0 + width - INSET, top + 12, NAME, hub.count, { anchor: "end" })}
      {text(x0 + width - INSET, top + 22.5, SMALL, hub.closure, { anchor: "end", weight: 600, fill: muted })}
      <path d={`M${x0 + INSET} ${top + 34.5}H${x0 + width - INSET}`} stroke={line} strokeWidth="0.8" />
      {hub.rows === undefined ? (
        <g transform={`translate(${x0 + width / 2} ${top + 61})`}>
          <rect x="-45" y="-9" width="90" height="18" rx="3.5" fill="none" stroke={muted} strokeWidth="1.4" strokeDasharray="4 3" />
          <text textAnchor="middle" y="0.5" dominantBaseline="central" fontFamily={sans} fontSize="8.5" fontWeight="800" letterSpacing="0.3" fill={muted} style={onPlate(paper, muted)}>NOT RECORDED</text>
        </g>
      ) : columns.map(({ rows, start, names }, c) => {
        const left = x0 + lefts[c]!;
        return rows.map((row, i) => {
          const y = first + i * place;
          if (typeof row === "number") return <g key="more" data-more={row}>{text(left + NUMBER, y, NAME, moreOf(row), { fill: muted })}</g>;
          const quiet = row.status === "removed";
          return (
            <g key={`${c}.${i}`} data-part={row.number} data-status={row.status}>
              <g transform={`translate(${left + 4} ${y}) scale(0.72)`}>{mark(row.status)}</g>
              {text(left + NUMBER, y, NAME, row.number, { fill: quiet ? muted : ink })}
              {text(left + start, y, NAME, names[i]!, { fill: quiet ? muted : ink, strike: quiet })}
            </g>
          );
        });
      })}
      {hintOf(hub).map((words, i) => <g key={words} data-hint="">{text(x0 + PAD, top + H - 18 + i * 8.6, SMALL, words, { weight: 600, fill: amber })}</g>)}
    </g>
  );
}
