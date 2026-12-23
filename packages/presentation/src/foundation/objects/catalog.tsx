import type { ReactNode } from "react";
import type { Placed } from "../layout/geometry.js";
import { paletteOf } from "../look/pastel/palette.js";
import { makePaletteOf } from "../look/mix.js";
import type { SceneContext, Theme, WorldSkin } from "../look/skin.js";
import { clamp, frameOf } from "../primitives/box.js";
import { onPlate } from "../primitives/text.js";
import { ghostBuilding, launchpad, unbuiltWorkshop } from "./actions.js";
import { cargoTerminal } from "./cargo.js";
import { blueprint } from "./blueprint.js";
import { targetMonument } from "./documents.js";
import { sandboxEasel } from "./easel.js";
import { factory } from "./factory.js";
import { headquarters } from "./headquarters.js";
import { acceptanceCertificate, implementationJournal, noticeBoard, tasksStation, warningBeacon } from "./records.js";
import { hubPermit } from "./hubPermit.js";
import { raised } from "./paper.js";
import { pausedBanner } from "./pausedBanner.js";
import { citySign, type CitySign } from "./sign.js";
import { constructionSite } from "./site.js";
import { STAGE_STATUSES, type BlockerState, type StoryStages, type VersionState } from "./states.js";
import { storyCard } from "./storyCard.js";
import { FLAG_ICONS, superstoryBuilding, type SuperstoryFlag } from "./superstory.js";
import { HUB_ROW_STATUSES, superstoryHub, type SuperstoryHubState } from "./superstoryHub.js";
import { observationTower } from "./tower.js";
import { unknownHubBuilding } from "./unknownHub.js";
import { repairBay, repairWorkshop } from "./workshop.js";

// THE OBJECT CATALOGUE (Story v2/007): which object stands for an entry, and in what state, as the CONSUMER says it. The foundation does not recognize anything:
// a consumer that recognizes an entry passes a `WorldObject`; one that does not passes nothing, and the entry is the generic building (folder) or billboard (file).
//
// Recognition failure and state failure are different things (plan C-1):
//  - an entry the consumer does NOT recognize is generic by design;
//  - an entry it recognizes whose state is unavailable keeps its specialized geometry in a neutral, indeterminate state (`undefined` is "no information");
//  - a malformed state is treated as unavailable;
//  - a drawing that throws is redrawn once in its neutral state, and only a throw there too falls back to the generic building or billboard, the last resort
//    that keeps the entry visible.
// The objects are plain drawing functions; no class hierarchy, no registry.

export type WorldObject =
  | { kind: "city-sign"; sign: CitySign }
  | { kind: "headquarters" }
  /** A version's hub document: a permit stamped with the recorded state, or "not recorded" for no information. */
  | { kind: "version-craft"; state: VersionState | undefined }
  | { kind: "factory" }
  /** A Story. `paused` hangs the "paused" banner on its front (Story v3.1/005). */
  | { kind: "construction-site"; stages: StoryStages | undefined; paused?: boolean | undefined }
  /** A Superstory (Story v3.1/005): its flag, one icon or none and a short text or none; `undefined` is "no information". */
  | { kind: "superstory"; flag: SuperstoryFlag | undefined }
  /** A Superstory's hub document (Story v3.1/005): its parts, count and closure; `undefined` is "no information". */
  | { kind: "superstory-hub"; hub: SuperstoryHubState | undefined }
  /** A folder whose hub cannot be used, so that it is neither a Story nor a Superstory. */
  | { kind: "unknown-hub" }
  | { kind: "cargo-terminal" }
  /** A Story's hub document. `story` is the Story's name without its number; left out, the drawing takes it from the file's name. */
  | { kind: "control-console"; stages: StoryStages | undefined; story?: string | undefined }
  | { kind: "target-monument" }
  | { kind: "drafting-station" }
  | { kind: "glass-laboratory" }
  | { kind: "tasks-station"; slices: readonly boolean[] | undefined }
  | { kind: "implementation-journal" }
  | { kind: "acceptance-certificate"; stages: StoryStages | undefined }
  | { kind: "notice-board"; open: number | undefined }
  /** `open` is the number of open Release Blockers, given only when it is known exactly. */
  | { kind: "warning-beacon"; state: BlockerState | undefined; open?: number | undefined }
  | { kind: "ghost-building" }
  | { kind: "launchpad" }
  | { kind: "unbuilt-workshop" }
  | { kind: "repair-workshop" }
  | { kind: "repair-bay" }
  | { kind: "observation-tower" }
  /** A file that is not Markdown: a small neutral marker with its extension. */
  | { kind: "file-marker" };

export type WorldObjectKind = WorldObject["kind"];

// ---- the neutral file marker --------------------------------------------------------------------------------------------------------

const font = "ui-rounded, 'SF Pro Rounded', 'Nunito', system-ui, sans-serif";

interface MarkerColors {
  marker: { tag: string; edge: string; pole: string; text: string };
}

const light: MarkerColors = { marker: { tag: "#e9e3dc", edge: "#b9b0a8", pole: "#a39a92", text: "#6a625c" } };
const dark: MarkerColors = { marker: { tag: "#4b4766", edge: "#6a6590", pole: "#6a6590", text: "#cfc8e0" } };
const colorsOf = makePaletteOf({ light, dark } as Readonly<Record<Theme, MarkerColors>>);

/** The text on a generic file marker: its extension, short, or nothing when it has none. */
export function extensionOf(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot <= 0 || dot === name.length - 1 ? "" : name.slice(dot + 1, dot + 5).toLowerCase();
}

/** Any file that is not Markdown: a small neutral marker on a short post, with its extension. Unknown is allowed to be modest, never absent. */
function marker(b: Placed, ctx: SceneContext): ReactNode {
  const P = paletteOf(ctx.theme, ctx.sky, ctx.season);
  const C = colorsOf(ctx.theme, ctx.sky);
  const lit = ctx.selectedId === b.id || ctx.openFileId === b.id;
  const f = frameOf({ ...b, thickness: b.thickness * 0.6 }, clamp(b.thickness * 0.6 * 0.55, 10, 44));
  const T = b.thickness;
  const pole = clamp((b.parts?.pole ?? 36) * 0.8, 16, 36);
  const q = clamp(T * 1.1, 26, 44);
  const w = clamp(T * 0.62, 16, 26);
  const ext = extensionOf(b.name);
  return (
    <g transform={f.transform}>
      <rect x="0" y="-1.8" width={pole + 3} height="3.6" fill={C.marker.pole} />
      <rect x="0" y="-3" width="4" height="6" fill={C.marker.pole} />
      <rect x={pole - 4} y={-w / 2 - 4} width={q + 8} height={w + 8} rx="4" fill={P.screen.halo} opacity={lit ? 0.28 : 0} style={{ transition: "opacity 420ms ease-out" }} />
      <rect x={pole} y={-w / 2} width={q} height={w} rx="3" fill={C.marker.tag} stroke={C.marker.edge} strokeWidth="2" />
      {ext === "" ? null : <text x={pole + q / 2} y="0.5" textAnchor="middle" dominantBaseline="central" opacity={b.opacity} fontFamily={font} fontWeight="700" fontSize="9" style={{ fill: C.marker.text, ...onPlate(C.marker.tag, C.marker.text) }}>{ext}</text>}
      <title>{b.name}</title>
    </g>
  );
}

// ---- states a consumer might get wrong ---------------------------------------------------------------------------------------------

const validStatus = (value: unknown): boolean => typeof value === "string" && (STAGE_STATUSES as readonly string[]).includes(value);

/** A well-formed set of stage states, or `undefined` (a malformed one is "no information", never a guess). */
function stagesOf(stages: unknown): StoryStages | undefined {
  const s = stages as StoryStages | null | undefined;
  if (s === null || s === undefined || !Array.isArray(s.floors) || s.floors.length !== 5 || !s.floors.every(validStatus)) return undefined;
  if (s.sandbox !== undefined && !validStatus(s.sandbox)) return undefined;
  return s;
}
const slicesOf = (slices: unknown): readonly boolean[] | undefined => (Array.isArray(slices) && slices.every((slice) => typeof slice === "boolean") ? (slices as readonly boolean[]) : undefined);
const countOf = (open: unknown): number | undefined => (typeof open === "number" && Number.isInteger(open) && open >= 0 ? open : undefined);
const blockerOf = (state: unknown): BlockerState => (state === "open" || state === "clear" ? state : "unknown");
const versionOf = (state: unknown): VersionState | undefined => (state === "in-development" || state === "released" ? state : undefined);
const nameOf = (story: unknown): string | undefined => (typeof story === "string" && story !== "" ? story : undefined);

/** The longest text a flag is asked to carry: "no information" has 14 characters. */
const MAX_FLAG_TEXT = 20;
const NO_INFORMATION: SuperstoryFlag = { text: "no information" };
/** A flag as it is told, or the one that says there is no information: a flag with nothing on it, or with something it does not know, claims nothing. */
function flagOf(flag: unknown): SuperstoryFlag {
  const { icon, text } = (flag ?? {}) as SuperstoryFlag;
  const known = (icon === undefined || (FLAG_ICONS as readonly unknown[]).includes(icon)) && (text === undefined || (typeof text === "string" && text !== "" && text.length <= MAX_FLAG_TEXT));
  return known && (icon ?? text) !== undefined ? { icon, text } : NO_INFORMATION;
}

const NO_HUB: SuperstoryHubState = { rows: undefined, count: "parts: no information", closure: "closure: no information" };
const isRow = (row: unknown): boolean => {
  const { number, name, status } = (row ?? {}) as { number?: unknown; name?: unknown; status?: unknown };
  return typeof number === "string" && typeof name === "string" && (HUB_ROW_STATUSES as readonly unknown[]).includes(status);
};
/** A well-formed state of a Superstory's hub, or the one that says there is no information. */
export function hubOf(hub: unknown): SuperstoryHubState {
  const { rows, count, closure, differs } = (hub ?? {}) as Partial<Record<keyof SuperstoryHubState, unknown>>;
  if (typeof count !== "string" || typeof closure !== "string" || (rows !== undefined && !(Array.isArray(rows) && rows.every(isRow)))) return NO_HUB;
  const { number, row, own } = (differs ?? {}) as { number?: unknown; row?: unknown; own?: unknown };
  return differs === undefined || [number, row, own].every((word) => typeof word === "string") ? (hub as SuperstoryHubState) : NO_HUB;
}

/** The generic symbols the world always had: a building for a folder, a billboard for a file. The fallback of everything below. */
export const genericObject = (b: Placed, ctx: SceneContext, skin: WorldSkin): ReactNode => (b.kind === "file" ? skin.billboard(b, ctx) : skin.building(b, ctx));

/** The same object with its state taken away: what is drawn when the real state cannot be drawn. A neutral drawing of an object without a state is itself. */
function neutral(object: WorldObject): WorldObject {
  switch (object.kind) {
    case "version-craft": return { kind: "version-craft", state: undefined };
    case "construction-site": return { kind: "construction-site", stages: undefined, paused: object.paused };
    case "superstory": return { kind: "superstory", flag: undefined };
    case "superstory-hub": return { kind: "superstory-hub", hub: undefined };
    case "control-console": return { kind: "control-console", stages: undefined, story: object.story };
    case "tasks-station": return { kind: "tasks-station", slices: undefined };
    case "acceptance-certificate": return { kind: "acceptance-certificate", stages: undefined };
    case "notice-board": return { kind: "notice-board", open: undefined };
    case "warning-beacon": return { kind: "warning-beacon", state: undefined };
    default: return object;
  }
}

/** Draw one object in the state it carries (a malformed state counts as unavailable). Returns undefined for a kind it does not know. */
function drawObject(object: WorldObject, b: Placed, ctx: SceneContext): ReactNode | undefined {
  switch (object.kind) {
    case "city-sign": return citySign(b, ctx, object.sign);
    case "headquarters": return headquarters(b, ctx);
    // every flat document but the easel, which stands on its own legs, is raised to where a billboard's panel begins
    case "version-craft": return raised(b, ctx, (at) => hubPermit(at, ctx, versionOf(object.state)));
    case "factory": return factory(b, ctx);
    case "construction-site": return object.paused === true ? <>{constructionSite(b, ctx, stagesOf(object.stages))}{pausedBanner(b, ctx)}</> : constructionSite(b, ctx, stagesOf(object.stages));
    case "superstory": return superstoryBuilding(b, ctx, flagOf(object.flag));
    case "superstory-hub": return superstoryHub(b, ctx, hubOf(object.hub));
    case "unknown-hub": return unknownHubBuilding(b, ctx);
    case "cargo-terminal": return cargoTerminal(b, ctx);
    case "control-console": return raised(b, ctx, (at) => storyCard(at, ctx, { name: nameOf(object.story), stages: stagesOf(object.stages) }));
    case "target-monument": return raised(b, ctx, (at) => targetMonument(at, ctx));
    case "drafting-station": return raised(b, ctx, (at) => blueprint(at, ctx));
    case "glass-laboratory": return sandboxEasel(b, ctx);
    case "tasks-station": return raised(b, ctx, (at) => tasksStation(at, ctx, slicesOf(object.slices)));
    case "implementation-journal": return raised(b, ctx, (at) => implementationJournal(at, ctx));
    case "acceptance-certificate": return raised(b, ctx, (at) => acceptanceCertificate(at, ctx, stagesOf(object.stages)));
    case "notice-board": return raised(b, ctx, (at) => noticeBoard(at, ctx, countOf(object.open)));
    case "warning-beacon": return raised(b, ctx, (at) => warningBeacon(at, ctx, blockerOf(object.state), blockerOf(object.state) === "open" ? countOf(object.open) || undefined : undefined));
    case "ghost-building": return ghostBuilding(b, ctx);
    case "launchpad": return launchpad(b, ctx);
    case "unbuilt-workshop": return unbuiltWorkshop(b, ctx);
    case "repair-workshop": return repairWorkshop(b, ctx);
    case "repair-bay": return repairBay(b, ctx);
    case "observation-tower": return observationTower(b, ctx);
    case "file-marker": return marker(b, ctx);
    default: return undefined;
  }
}

/**
 * What to draw for an entry. `object` is the consumer's recognition (`undefined`: not recognized, so generic). Total: it never throws. A drawing that throws is
 * redrawn once in its neutral state; only a throw there too, or a kind this catalogue does not know, gives the generic building or billboard.
 */
export function renderObject(object: WorldObject | undefined, b: Placed, ctx: SceneContext, skin: WorldSkin): ReactNode {
  if (object === undefined || object === null) return genericObject(b, ctx, skin);
  for (const candidate of [object, neutral(object)]) {
    try {
      const drawn = drawObject(candidate, b, ctx);
      if (drawn !== undefined) return drawn;
      break; // an unknown kind has no neutral state either
    } catch {
      // try the neutral state next
    }
  }
  return genericObject(b, ctx, skin);
}
