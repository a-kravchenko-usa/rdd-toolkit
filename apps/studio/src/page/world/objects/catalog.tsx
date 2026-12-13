import type { ReactNode } from "react";
import type { Placed } from "../layout/geometry.js";
import { paletteOf } from "../look/pastel/palette.js";
import { makePaletteOf } from "../look/mix.js";
import type { SceneContext, Theme, WorldSkin } from "../look/skin.js";
import { clamp, frameOf } from "../primitives/box.js";
import { ghostBuilding, launchpad, unbuiltWorkshop } from "./actions.js";
import { cargoTerminal } from "./cargo.js";
import { controlConsole, draftingStation, glassLaboratory, targetMonument } from "./documents.js";
import { factory } from "./factory.js";
import { headquarters } from "./headquarters.js";
import { acceptanceCertificate, implementationJournal, noticeBoard, tasksStation, warningBeacon } from "./records.js";
import { versionRocket } from "./rocket.js";
import { versionSatellite } from "./satellite.js";
import { citySign, type CitySign } from "./sign.js";
import { constructionSite } from "./site.js";
import { STAGE_STATUSES, type BlockerState, type StoryStages, type VersionState } from "./states.js";
import { observationTower } from "./tower.js";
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
  /** A version's hub: the rocket while in development (also for an unknown state: the one baseline craft without a neutral drawing), the satellite once released. */
  | { kind: "version-craft"; state: VersionState | undefined }
  | { kind: "factory" }
  | { kind: "construction-site"; stages: StoryStages | undefined }
  | { kind: "cargo-terminal" }
  | { kind: "control-console"; stages: StoryStages | undefined }
  | { kind: "target-monument" }
  | { kind: "drafting-station" }
  | { kind: "glass-laboratory" }
  | { kind: "tasks-station"; slices: readonly boolean[] | undefined }
  | { kind: "implementation-journal" }
  | { kind: "acceptance-certificate"; stages: StoryStages | undefined }
  | { kind: "notice-board"; open: number | undefined }
  | { kind: "warning-beacon"; state: BlockerState | undefined }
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
      {ext === "" ? null : <text x={pole + q / 2} y="0.5" textAnchor="middle" dominantBaseline="central" opacity={b.opacity} fontFamily={font} fontWeight="700" fontSize="9" style={{ fill: C.marker.text }}>{ext}</text>}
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

/** The generic symbols the world always had: a building for a folder, a billboard for a file. The fallback of everything below. */
export const genericObject = (b: Placed, ctx: SceneContext, skin: WorldSkin): ReactNode => (b.kind === "file" ? skin.billboard(b, ctx) : skin.building(b, ctx));

/** The same object with its state taken away: what is drawn when the real state cannot be drawn. A neutral drawing of an object without a state is itself. */
function neutral(object: WorldObject): WorldObject {
  switch (object.kind) {
    case "version-craft": return { kind: "version-craft", state: undefined };
    case "construction-site": return { kind: "construction-site", stages: undefined };
    case "control-console": return { kind: "control-console", stages: undefined };
    case "tasks-station": return { kind: "tasks-station", slices: undefined };
    case "acceptance-certificate": return { kind: "acceptance-certificate", stages: undefined };
    case "notice-board": return { kind: "notice-board", open: undefined };
    case "warning-beacon": return { kind: "warning-beacon", state: undefined };
    default: return object;
  }
}

/** Draw one object in the state it carries (a malformed state counts as unavailable). Returns undefined for a kind it does not know. */
function drawObject(object: WorldObject, b: Placed, ctx: SceneContext, rocketUnit: number): ReactNode | undefined {
  switch (object.kind) {
    case "city-sign": return citySign(b, ctx, object.sign);
    case "headquarters": return headquarters(b, ctx);
    case "version-craft": return object.state === "released" ? versionSatellite(b, ctx, rocketUnit) : versionRocket(b, ctx, rocketUnit);
    case "factory": return factory(b, ctx);
    case "construction-site": return constructionSite(b, ctx, stagesOf(object.stages));
    case "cargo-terminal": return cargoTerminal(b, ctx);
    case "control-console": return controlConsole(b, ctx, stagesOf(object.stages));
    case "target-monument": return targetMonument(b, ctx);
    case "drafting-station": return draftingStation(b, ctx);
    case "glass-laboratory": return glassLaboratory(b, ctx);
    case "tasks-station": return tasksStation(b, ctx, slicesOf(object.slices));
    case "implementation-journal": return implementationJournal(b, ctx);
    case "acceptance-certificate": return acceptanceCertificate(b, ctx, stagesOf(object.stages));
    case "notice-board": return noticeBoard(b, ctx, countOf(object.open));
    case "warning-beacon": return warningBeacon(b, ctx, blockerOf(object.state));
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
export function renderObject(object: WorldObject | undefined, b: Placed, ctx: SceneContext, skin: WorldSkin, rocketUnit: number): ReactNode {
  if (object === undefined || object === null) return genericObject(b, ctx, skin);
  for (const candidate of [object, neutral(object)]) {
    try {
      const drawn = drawObject(candidate, b, ctx, rocketUnit);
      if (drawn !== undefined) return drawn;
      break; // an unknown kind has no neutral state either
    } catch {
      // try the neutral state next
    }
  }
  return genericObject(b, ctx, skin);
}
