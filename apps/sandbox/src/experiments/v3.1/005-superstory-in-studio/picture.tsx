import type { ReactNode } from "react";
import {
  GROUND_MARGIN, approved, constructionSite, cornerLayout, ghostBuilding, labelSpot, pastelIsometric, skyAt, withLabelSpot,
  type Placed, type SceneContext, type StoryStages, type WorldEntry,
} from "./foundation.js";
import { nameSpot, superstoryBuilding, type Kind } from "./building.js";
import { flagHeight } from "./flag.js";
import { hubReach, superstoryHub, type Hub } from "./hub.js";
import { COUNTS, bannerOf, type Superstory } from "./mock.js";
import { neutralBuilding, neutralNameSpot } from "./neutral.js";
import { pausedBanner } from "./paused.js";

// The pictures of this case: entries placed on the planet by the world's own layout and drawn with the foundation's own objects beside the new ones.

export type Theme = "light" | "dark";
export const THEMES: readonly { theme: Theme; name: string }[] = [{ theme: "light", name: "Day" }, { theme: "dark", name: "Night" }];
const VIEW = { width: 1440, height: 900 };
export const SKY: Record<Theme, string> = { light: "#f6ddd4", dark: "#2a2740" };
const GROUND: Record<Theme, string> = { light: "#a9d597", dark: "#46604f" };
const RAD = Math.PI / 180;

export const stages = (...floors: StoryStages["floors"]): StoryStages => ({ floors });
export const DONE = stages("completed", "completed", "completed", "completed", "completed");
export const SITE = stages("completed", "completed", "in-progress", "not-started", "not-started");
export const LATE = stages("completed", "completed", "completed", "awaiting-approval", "not-started");

export type Is =
  | { readonly as: "story"; readonly stages: StoryStages | undefined; readonly paused?: boolean }
  | { readonly as: "superstory"; readonly state: Superstory; readonly banner?: Kind }
  | { readonly as: "hub"; readonly hub: Hub }
  | { readonly as: "folder" | "neutral" | "new-story" };
export interface Entry { readonly id: string; readonly docs: number; readonly is: Is }
export const story = (id: string, docs: number, of: StoryStages | undefined, paused = false): Entry => ({ id, docs, is: { as: "story", stages: of, paused } });
export const superstory = (id: string, docs: number, state: Superstory): Entry => ({ id, docs, is: { as: "superstory", state } });
export const count = (id: string): Superstory => COUNTS.find((one) => one.id === id)!.story;

const worldEntry = ({ id, docs, is }: Entry): WorldEntry => (is.as === "hub" ? { kind: "file", id, name: id } : { kind: "folder", id, name: id, docs, children: [], files: [{ kind: "file", id: `${id}/a.md`, name: "a.md" }] });
/** How far the drawing reaches past an entry's length. */
const reach = (is: Is, length: number): number => (is.as === "superstory" ? flagHeight(bannerOf(is.state)) : is.as === "hub" ? hubReach(is.hub) - length : 30);

export function draw(is: Is, b: Placed, ctx: SceneContext): ReactNode {
  switch (is.as) {
    case "story": return is.paused === true ? <>{constructionSite(b, ctx, is.stages)}{pausedBanner(b, ctx)}</> : constructionSite(b, ctx, is.stages);
    case "superstory": return superstoryBuilding(b, ctx, is.banner ?? "flag", bannerOf(is.state));
    case "hub": return superstoryHub(b, ctx, is.hub);
    case "neutral": return neutralBuilding(b, ctx);
    case "new-story": return ghostBuilding({ ...b, name: "New Story" }, ctx);
    default: return pastelIsometric.building(b, ctx);
  }
}
const nameOf = (is: Is, b: Placed, ctx: SceneContext): ReactNode => {
  if (is.as === "hub" || is.as === "new-story") return null;
  const spot = is.as === "superstory" ? nameSpot(b, ctx) : is.as === "neutral" ? neutralNameSpot : is.as === "story" ? labelSpot("construction-site", b, ctx) : { across: 0, along: 0 };
  return pastelIsometric.label(withLabelSpot(b, spot), ctx, b.name);
};

/** A window of one size about a place on the first entry: a share of its length outward, px further, px across, and the window's size. */
export interface Close { readonly share: number; readonly further: number; readonly across: number; readonly width: number; readonly height: number }
interface PictureProps { entries: readonly Entry[]; theme: Theme; label: string; tilt?: number; scale?: number; names?: boolean; largest?: number; close?: Close }

/** Entries on the planet, their middle tilted by `tilt` degrees; `largest` is a folder outside the picture that every height is measured against. */
export function Picture({ entries, theme, label, tilt = -27, scale = 1, names = true, largest = 0, close }: PictureProps) {
  const params = approved.layout;
  const placing = [...entries.map(worldEntry), ...(largest > 0 ? [worldEntry({ id: "", docs: largest, is: { as: "folder" } })] : [])];
  const at = ((entries.length - 1) / 2) * params.spacing;
  // the arc's middle stands at this angle; scrolling carries the row's middle from there
  const middle = cornerLayout.place(placing, params, VIEW, 0)[0]!.angle;
  const placed = cornerLayout.place(placing, params, VIEW, at - (tilt * RAD - middle) * params.radius).filter((b) => b.id !== "");
  const planet = cornerLayout.planetOf(params, VIEW);
  const ctx: SceneContext = { theme, season: "summer", sky: skyAt(theme === "light" ? 13 : 23, VIEW, planet), view: VIEW, planet, params, offset: 0, spin: 0, longitudeStep: 0, buildings: placed, gaps: [], selectedId: null, openFileId: null };
  const isOf = (id: string): Is => entries.find((entry) => entry.id === id)!.is;
  const point = (b: Placed, x: number, y: number): { x: number; y: number } => ({ x: b.base.x + Math.cos(b.angle) * x - Math.sin(b.angle) * y, y: b.base.y + Math.sin(b.angle) * x + Math.cos(b.angle) * y });
  const corners = placed.flatMap((b) => [-16, b.length + reach(isOf(b.id), b.length)].flatMap((x) => [-60, 54].map((y) => point(b, x, y))));
  const spot = close === undefined ? undefined : point(placed[0]!, placed[0]!.length * close.share + close.further, close.across);
  const left = spot === undefined ? Math.min(...corners.map((p) => p.x)) : spot.x - close!.width / 2;
  const top = spot === undefined ? Math.min(...corners.map((p) => p.y)) : spot.y - close!.height / 2;
  const width = close?.width ?? Math.max(...corners.map((p) => p.x)) - left;
  const height = close?.height ?? Math.max(...corners.map((p) => p.y)) - top;
  return (
    <svg width={width * scale} height={height * scale} viewBox={`${left} ${top} ${width} ${height}`} role="img" aria-label={label} style={{ display: "block", background: SKY[theme], borderRadius: 10 }}>
      <circle cx={planet.cx} cy={planet.cy} r={planet.r + GROUND_MARGIN} fill={GROUND[theme]} />
      {(pastelIsometric.sortItems?.(placed) ?? placed).map((b) => <g key={b.id}>{draw(isOf(b.id), b, ctx)}</g>)}
      {names ? placed.map((b) => <g key={b.id}>{nameOf(isOf(b.id), b, ctx)}</g>) : null}
    </svg>
  );
}

export const Pictures = ({ title, children }: { title?: string; children: ReactNode }) => (
  <section>{title === undefined ? null : <h3 style={{ fontSize: 14, margin: "14px 0 6px" }}>{title}</h3>}<div style={{ display: "flex", flexWrap: "wrap", gap: 14, alignItems: "flex-start" }}>{children}</div></section>
);
export const Named = ({ name, children }: { name: string; children: ReactNode }) => <figure style={{ margin: 0 }}>{children}<figcaption style={{ paddingTop: 5, fontSize: 13 }}>{name}</figcaption></figure>;
