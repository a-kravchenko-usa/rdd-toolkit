import type { ReactNode } from "react";
import type { Placed } from "../03-world-layout/geometry.js";
import type { SceneContext, Theme, WorldSkin } from "../03-world-layout/skin.js";
import { paletteOf } from "../03-world-layout/skins/pastel-isometric/palette.js";
import { clamp, frameOf } from "../03-world-layout/skins/shared/box.js";
import { makePaletteOf } from "../03-world-layout/skins/shared/mix.js";
import { storyStagesOf } from "./stages.js";
import { ghostBuilding, launchpad } from "./architecture/actions.js";
import { acceptanceCertificate, implementationJournal, noticeBoard, tasksStation, warningBeacon } from "./architecture/records.js";
import { cargoTerminal } from "./architecture/terminal.js";
import { constructionSite } from "./architecture/site.js";
import { controlConsole, draftingStation, glassLaboratory, targetMonument } from "./architecture/documents.js";
import { factory } from "./architecture/factory.js";
import { headquarters } from "./architecture/headquarters.js";
import { versionSatellite } from "./architecture/satellite.js";
import { observationTower } from "./architecture/tower.js";
import { repairBay, repairWorkshop } from "./architecture/workshop.js";
import { versionOfHub, versionStateOf } from "./stages.js";
import { citySign, versionRocket } from "./objects.js";
import { symbolOf } from "./symbolMap.js";
import { extensionOf, type Classification } from "./symbols.js";

// The symbol renderers of the two-cities world, in the same Pastel Isometric manner (flat shading, no outlines, soft shapes).
//
// Two families live here:
//  - the ARCHITECTURAL COLLECTION (`architecture/`): genuinely different objects with their own geometry, built from a small solid-geometry
//    kit, never a generic building with something added (headquarters, factory, construction sites, workshop and bays, cargo terminal,
//    observation tower, satellite, the Story's records and the two mocked actions). They keep the world's behaviour: a
//    folder's object has a door, windows that light when it is selected, an empty state and its name label; a document's object opens its
//    Markdown and shows its filename.
//  - the neutral file marker drawn here: any file that is not Markdown, a small, modest tag.
//
// `renderSymbol` is total: an unknown kind, or any error while drawing a symbol, falls back to the generic building or billboard.
//
// Drawing frame: x runs along the object from its base radially OUTWARD ("up"), y across it. The roof of a building is therefore at x = length.

const font = "ui-rounded, 'SF Pro Rounded', 'Nunito', system-ui, sans-serif";

interface SymbolColors {
  marker: { tag: string; edge: string; pole: string; text: string };
}

const light: SymbolColors = {
  marker: { tag: "#e9e3dc", edge: "#b9b0a8", pole: "#a39a92", text: "#6a625c" },
};

const dark: SymbolColors = {
  marker: { tag: "#4b4766", edge: "#6a6590", pole: "#6a6590", text: "#cfc8e0" },
};

const colorsOf = makePaletteOf({ light, dark } as Readonly<Record<Theme, SymbolColors>>);

/** What every symbol needs: the placed item, its palette, and whether it is selected (hovered) or its document is open. */
function lookOf(b: Placed, ctx: SceneContext) {
  const P = paletteOf(ctx.theme, ctx.sky, ctx.season);
  const C = colorsOf(ctx.theme, ctx.sky);
  const lit = ctx.selectedId === b.id || ctx.openFileId === b.id;
  const night = ctx.sky === undefined ? (ctx.theme === "dark" ? 1 : 0) : 1 - ctx.sky.daylight;
  return { P, C, lit, night };
}

/** The frame of a building, with the same extrusion depth the Pastel Isometric building uses (the small whole objects sit on it). */
const buildingFrame = (b: Placed) => frameOf(b, clamp(b.thickness * 0.55, 10, 44));

// ---- whole objects, positioned like billboards ---------------------------------------------------------------------------------------

/** Any file that is not Markdown: a small neutral marker on a short post, with its extension. Unknown is allowed to be modest, never absent. */
function marker(b: Placed, ctx: SceneContext): ReactNode {
  const { C, P, lit } = lookOf(b, ctx);
  const f = buildingFrame({ ...b, thickness: b.thickness * 0.6 });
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

// ---- the dispatcher ---------------------------------------------------------------------------------------------------------------

/** The generic symbols the world always had: a building for a folder, a billboard for a file. The fallback of everything below. */
export const genericSymbol = (b: Placed, ctx: SceneContext, skin: WorldSkin): ReactNode => (b.kind === "file" ? skin.billboard(b, ctx) : skin.building(b, ctx));

/**
 * What to draw for a classified entry. Reserved symbols have their own geometry; anything unknown, and anything that fails to draw,
 * is the generic building or billboard, so nothing ever disappears.
 */
/** A Story's stage states for the symbols that show them. Enrichment must never remove the object: any failure here is just "no stage information". */
function stagesOf(storyId: string) {
  try {
    return storyStagesOf(storyId);
  } catch {
    return undefined;
  }
}

export function renderSymbol(cls: Classification, b: Placed, ctx: SceneContext, skin: WorldSkin, rocketUnit: number): ReactNode {
  try {
    const entry = symbolOf(cls.kind);
    switch (entry?.symbol) {
      case "city-sign":
        return citySign(b, ctx);
      case "headquarters":
        return headquarters(b, ctx);
      case "version-craft":
        // in development: the rocket (a mission being prepared); released: the satellite (the craft now in orbit)
        return versionStateOf(versionOfHub(b.id) ?? "") === "released" ? versionSatellite(b, ctx, rocketUnit) : versionRocket(b, ctx, rocketUnit);
      case "factory":
        return factory(b, ctx);
      case "construction-site":
        return constructionSite(b, ctx, stagesOf(b.id));
      case "cargo-terminal":
        return cargoTerminal(b, ctx);
      case "control-console":
        return controlConsole(b, ctx, stagesOf(b.id.slice(0, b.id.lastIndexOf("/"))));
      case "target-monument":
        return targetMonument(b, ctx);
      case "drafting-station":
        return draftingStation(b, ctx);
      case "glass-laboratory":
        return glassLaboratory(b, ctx);
      case "repair-workshop":
        return repairWorkshop(b, ctx);
      case "repair-bay":
        return repairBay(b, ctx);
      case "observation-tower":
        return observationTower(b, ctx);
      case "tasks-station":
        return tasksStation(b, ctx);
      case "implementation-journal":
        return implementationJournal(b, ctx);
      case "acceptance-certificate":
        return acceptanceCertificate(b, ctx, stagesOf(b.id.slice(0, b.id.lastIndexOf("/"))));
      case "notice-board":
        return noticeBoard(b, ctx);
      case "warning-beacon":
        return warningBeacon(b, ctx);
      case "ghost-building":
        return ghostBuilding(b, ctx);
      case "launchpad":
        return launchpad(b, ctx);
      case "file-marker":
        return marker(b, ctx);
      default:
        break; // "skyscraper", "billboard", or a kind the map does not know
    }
  } catch {
    // a symbol that fails to draw is replaced by the generic one
  }
  return genericSymbol(b, ctx, skin);
}
