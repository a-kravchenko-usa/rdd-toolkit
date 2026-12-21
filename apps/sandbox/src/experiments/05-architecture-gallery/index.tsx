import { useState } from "react";
import type { ExperimentMeta } from "../../shell/types.js";
import { acceptanceOf, defaultParams, pastelIsometric, planetOf, type Placed, type SceneContext, type StoryStages } from "../../world.js";
import { renderSymbol } from "../04-two-cities/symbolShapes.js";
import { blockerStateOf, openBlockersOf, openIssuesOf, storyStagesOf, taskSlicesOf, versionOfHub, versionStateOf } from "../04-two-cities/stages.js";
import { classifyWorldEntry } from "../04-two-cities/symbols.js";
import { blockersBoard } from "./blockersBoard.js";
import { headquartersBuilding } from "./headquartersBuilding.js";
import { issuesBoard } from "./issuesBoard.js";
import { repairShop, repairShopLabel } from "./repairShop.js";
import { lookoutBuilding } from "./lookoutBuilding.js";
import { journalBoard } from "./journalBoard.js";
import { KiteDemo } from "./KiteDemo.js";
import { planBoard } from "./planBoard.js";
import { RocketDemo } from "./RocketDemo.js";
import { CloseDemo } from "./CloseDemo.js";
import { LauncherDemo } from "./launcher/LauncherDemo.js";
import { readmeScroll } from "./readmeScroll.js";
import { certificateBoard } from "./certificateBoard.js";
import { patchedHouse, patchedHouseLabel } from "./patchedHouse.js";
import { sandboxEasel } from "./sandboxEasel.js";
import { storyHubBoard } from "./storyHubBoard.js";
import { tasksBoard } from "./tasksBoard.js";
import { versionHubBoard, type HubState } from "./versionHubBoard.js";

export const meta: ExperimentMeta = {
  title: "Architecture gallery",
  description: "inspection scene: every specialised object of the two-cities world (every state it can be in) beside the generic skyscraper or billboard it replaces; mock data only",
};

// A flat inspection scene: no navigation, no scrolling. Each row is one reserved concept, drawn by the very same `renderSymbol` the city uses (left),
// and the generic building or billboard an unrecognised entry gets (right), at the same size, so silhouettes can be compared directly.
// Thirteen objects are redrawn here and in the Sandbox's cities (`chosen.tsx`), not yet in Studio: a version's headquarters (`headquartersBuilding.tsx`), its hub document
// (`versionHubBoard.tsx`), a Story's hub document (`storyHubBoard.tsx`), its plan (`planBoard.tsx`), its sandbox notes
// (`sandboxEasel.tsx`), its tasks (`tasksBoard.tsx`), its implementation log (`journalBoard.tsx`), its reconcile document
// (`certificateBoard.tsx`), a version's Issues registry (`issuesBoard.tsx`), its Release Blockers (`blockersBoard.tsx`), its `fixes`
// folder (`repairShop.tsx`), one fix workspace in it (`patchedHouse.tsx`) and the `show-runners` folder (`lookoutBuilding.tsx`).
// Lit shows the selected state (windows, doors, lamps, halos); the angle slider tilts every object the way the planet's curve does.

interface Item { group: string; id: string; name: string; kind: "folder" | "file"; length?: number; note: string; /** Stages, slices or an Issue count for a mock the tables do not know. */ stages?: StoryStages; slices?: readonly boolean[]; open?: number }
const S = "@ongoing/v2/stories/";
/** A mock Story hub with a name of any length, under way, to see the card widen. */
const longName = (folder: string, note: string): Item => ({ group: "Story documents", id: `${S}${folder}/${folder}.md`, name: `${folder}.md`, kind: "file", note, stages: { floors: ["completed", "completed", "in-progress", "not-started", "not-started"] } });
const ITEMS: readonly Item[] = [
  { group: "City entrances", id: "@sign/ongoing", name: "Ongoing", kind: "file", note: "entrance sign (approved, unchanged)" },
  { group: "Versions", id: "@ongoing/v2", name: "v2", kind: "folder", length: 300, note: "version headquarters: the AT&T Building (Sandbox only)" },
  { group: "Versions", id: "@ongoing/v2/v2.md", name: "v2.md", kind: "file", note: "version board: in development (Sandbox only)" },
  { group: "Versions", id: "@ongoing/v1/v1.md", name: "v1.md", kind: "file", note: "version board: released (Sandbox only)" },
  { group: "Versions", id: "@ongoing/v9/v9.md", name: "v9.md", kind: "file", note: "version board: state not recorded (Sandbox only)" },
  { group: "Versions", id: "@action/new-version", name: "New Version", kind: "file", note: "mock action: empty launchpad" },
  { group: "Stories", id: "@ongoing/v2/stories", name: "stories", kind: "folder", length: 330, note: "Stories factory" },
  { group: "Stories", id: S + "008-time-of-day-sky", name: "008-time-of-day-sky", kind: "folder", length: 250, note: "construction: Specify in progress, four floors not started" },
  { group: "Stories", id: S + "007-world-navigation", name: "007-world-navigation", kind: "folder", length: 250, note: "construction: one completed, one awaiting approval, three not started" },
  { group: "Stories", id: S + "006-agent-sessions", name: "006-agent-sessions", kind: "folder", length: 250, note: "construction: two completed, Tasks in progress, two not started" },
  { group: "Stories", id: S + "005-document-viewer-and-editor", name: "005-document-viewer-and-editor", kind: "folder", length: 250, note: "construction: three completed, Implement in progress" },
  { group: "Stories", id: S + "004-terminal-integration", name: "004-terminal-integration", kind: "folder", length: 250, note: "construction: four completed, Reconcile awaiting approval" },
  { group: "Stories", id: "@ongoing/v2.1/stories/001-skin-system", name: "001-skin-system", kind: "folder", length: 250, note: "construction: non-monotonic (Plan in progress, Tasks completed)" },
  { group: "Stories", id: S + "003-project-state-and-file-system", name: "003-project-state-and-file-system", kind: "folder", length: 250, note: "all five floors completed: finished, no crane" },
  { group: "Stories", id: S + "009-agent-handbook", name: "009-agent-handbook", kind: "folder", length: 250, note: "no stage information: neutral tarp scaffold" },
  { group: "Stories", id: "@ongoing/v1/stories/000-migration", name: "000-migration", kind: "folder", length: 250, note: "Story 000: cargo terminal" },
  { group: "Stories", id: "@action/new-story/v2", name: "New Story", kind: "file", note: "mock action: ghost building" },
  { group: "Story documents", id: S + "006-agent-sessions/006-agent-sessions.md", name: "006-agent-sessions.md", kind: "file", note: "inspection card: Tasks in progress, Sandbox unused (Sandbox only)" },
  { group: "Story documents", id: S + "007-world-navigation/007-world-navigation.md", name: "007-world-navigation.md", kind: "file", note: "inspection card: Plan awaiting approval, Sandbox in progress" },
  { group: "Story documents", id: S + "003-project-state-and-file-system/003-project-state-and-file-system.md", name: "003-project-state-and-file-system.md", kind: "file", note: "inspection card: every mandatory stage completed" },
  { group: "Story documents", id: S + "009-agent-handbook/009-agent-handbook.md", name: "009-agent-handbook.md", kind: "file", note: "inspection card: stages not recorded" },
  longName("012-release-notes-from-reconciled-stories-and-fixes", "inspection card: a name of 46 characters, shown in full"),
  longName("013-keep-the-knowledge-tree-readable-while-many-agents-write-to-it", "inspection card: a name over 50 characters, cut with an ellipsis"),
  { group: "Story documents", id: S + "006-agent-sessions/01-spec.md", name: "01-spec.md", kind: "file", note: "target monument" },
  { group: "Story documents", id: S + "006-agent-sessions/02-plan.md", name: "02-plan.md", kind: "file", note: "blueprint drawing sheet (Sandbox only)" },
  { group: "Story documents", id: S + "007-world-navigation/02b-sandbox-notes.md", name: "02b-sandbox-notes.md", kind: "file", note: "sketch on a wooden easel (Sandbox only)" },
  { group: "Story documents", id: S + "006-agent-sessions/03-tasks.md", name: "03-tasks.md", kind: "file", note: "flat checklist station: two of five slices done (Sandbox only)" },
  { group: "Story documents", id: S + "004-terminal-integration/03-tasks.md", name: "03-tasks.md", kind: "file", note: "flat checklist station: all slices done" },
  { group: "Story documents", id: S + "007-world-navigation/03-tasks.md", name: "03-tasks.md", kind: "file", note: "flat checklist station: no slice data, not recorded" },
  { group: "Story documents", id: S + "010-long-breakdown/03-tasks.md", name: "03-tasks.md", kind: "file", note: "flat checklist station: nine of fourteen slices done", slices: Array.from({ length: 14 }, (_, i) => i < 9) },
  { group: "Story documents", id: S + "002-studio-foundation/03-implementation-log.md", name: "03-implementation-log.md", kind: "file", note: "open book, flat (Sandbox only)" },
  { group: "Story documents", id: S + "003-project-state-and-file-system/04-reconcile.md", name: "04-reconcile.md", kind: "file", note: "large seal: Reconcile completed, stamped and ticked (Sandbox only)" },
  { group: "Story documents", id: S + "004-terminal-integration/04-reconcile.md", name: "04-reconcile.md", kind: "file", note: "large seal: awaiting approval, open ring" },
  { group: "Story documents", id: S + "006-agent-sessions/04-reconcile.md", name: "04-reconcile.md", kind: "file", note: "large seal: nothing recorded, empty dashed place" },
  { group: "Registries", id: "@ongoing/v2/ISSUES.md", name: "ISSUES.md", kind: "file", note: "flat notice board: 5 open Issues (Sandbox only)" },
  { group: "Registries", id: "@ongoing/v1/ISSUES.md", name: "ISSUES.md", kind: "file", note: "flat notice board: clean registry, 0" },
  { group: "Registries", id: "@ongoing/v2.1/ISSUES.md", name: "ISSUES.md", kind: "file", note: "flat notice board: registry unavailable, a dash (never 0)" },
  { group: "Registries", id: "@ongoing/v3/ISSUES.md", name: "ISSUES.md", kind: "file", note: "flat notice board: more Issues than notes fit", open: 23 },
  { group: "Registries", id: "@ongoing/v2/RELEASE-BLOCKERS.md", name: "RELEASE-BLOCKERS.md", kind: "file", note: "flat beacon: two open Release Blockers (Sandbox only)" },
  { group: "Registries", id: "@ongoing/v1/RELEASE-BLOCKERS.md", name: "RELEASE-BLOCKERS.md", kind: "file", note: "flat beacon: valid and empty, dark" },
  { group: "Registries", id: "@ongoing/v2.1/RELEASE-BLOCKERS.md", name: "RELEASE-BLOCKERS.md", kind: "file", note: "flat beacon: unavailable, indeterminate" },
  { group: "Fixes", id: "@ongoing/v2/fixes", name: "fixes", kind: "folder", length: 120, note: "repair shop with an awning, carrying the folder name (Sandbox only)" },
  { group: "Fixes", id: "@ongoing/v2/fixes/P-007-breadcrumb-overflow", name: "P-007-breadcrumb-overflow", kind: "folder", length: 60, note: "patched house: the problem's number on the plaster (Sandbox only)" },
  { group: "Documents outside knowledge", id: "@project/README.md", name: "README.md", kind: "file", note: "project README scroll: a parchment sheet with a roll at each end, on two stays, only while the root README.md is available (Story v3/008; Sandbox only)" },
  { group: "Fundamental", id: "show-runners", name: "show-runners", kind: "folder", length: 250, note: "building with a lookout deck (Sandbox only)" },
];

/** The mock state a version board shows: `v9` stands for a hub whose state cannot be read. */
const hubStateOf = (id: string): HubState => {
  const version = versionOfHub(id) ?? "";
  return version === "v9" ? "unknown" : versionStateOf(version) === "released" ? "released" : "development";
};

/** The chosen redrawings, and for everything else the city's own. */
function drawingOf(item: Item, cls: ReturnType<typeof classifyWorldEntry>, b: Placed, ctx: SceneContext) {
  if (item.group === "Documents outside knowledge") return readmeScroll(b, ctx);
  if (cls.kind === "version") return headquartersBuilding(b, ctx);
  if (cls.kind === "version-hub") return versionHubBoard(b, ctx, { name: item.name.replace(/\.md$/i, ""), state: hubStateOf(item.id) });
  if (cls.kind === "story-hub") {
    const story = item.id.slice(0, item.id.lastIndexOf("/"));
    return storyHubBoard(b, ctx, { folder: item.name.replace(/\.md$/i, ""), stages: item.stages ?? storyStagesOf(story) });
  }
  if (cls.kind === "plan-doc") return planBoard(b, ctx);
  if (cls.kind === "implementation-log") return journalBoard(b, ctx);
  if (cls.kind === "issues") return issuesBoard(b, ctx, item.open ?? openIssuesOf(versionOfHub(item.id)));
  if (cls.kind === "show-runners") return lookoutBuilding(b, ctx);
  if (cls.kind === "fixes") return <>{repairShop(b, ctx)}{repairShopLabel(b, ctx)}</>;
  if (cls.kind === "fix-workspace") return <>{patchedHouse(b, ctx)}{patchedHouseLabel(b, ctx)}</>;
  if (cls.kind === "blockers") return blockersBoard(b, ctx, blockerStateOf(versionOfHub(item.id)), openBlockersOf(versionOfHub(item.id)));
  if (cls.kind === "reconcile-doc") return certificateBoard(b, ctx, acceptanceOf(storyStagesOf(item.id.slice(0, item.id.lastIndexOf("/")))));
  if (cls.kind === "sandbox-notes") return sandboxEasel(b, ctx);
  if (cls.kind === "tasks-doc") return tasksBoard(b, ctx, item.slices ?? taskSlicesOf(item.id.slice(0, item.id.lastIndexOf("/"))));
  return renderSymbol(cls, b, ctx, pastelIsometric);
}

const view = { width: 1440, height: 900 };
const planet = planetOf(defaultParams, view);
const CELL = { w: 400, h: 150 };

export default function ArchitectureGallery() {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [lit, setLit] = useState(false);
  const [angle, setAngle] = useState(0);
  const [zoom, setZoom] = useState(1.4);
  const [only, setOnly] = useState("");
  const items = ITEMS.filter((item) => only === "" || `${item.group} ${item.id} ${item.note}`.toLowerCase().includes(only.toLowerCase()));
  const rows = items.length;
  const bg = theme === "light" ? "#f4d9d0" : "#2a2740";
  const fg = theme === "light" ? "#3d405b" : "#e6dcea";
  const place = (item: Item, n: number, column: 0 | 1): Placed => {
    const file = item.kind === "file";
    const base = { x: 24 + column * (CELL.w + 40), y: 104 + n * CELL.h };
    return {
      id: item.id, kind: item.kind, index: n, name: item.name, docs: 4, empty: false, alpha: 0, behind: false, angle, length: item.length ?? 232, thickness: file ? 34 : 46,
      scale: 1, opacity: 1, base, tip: { x: base.x + 200, y: base.y }, ...(file ? { parts: { pole: 36, panel: 196 } } : {}),
    };
  };
  const ctxFor = (b: Placed): SceneContext => ({
    theme, view, planet: { cx: b.base.x - planet.r, cy: b.base.y, r: planet.r }, params: defaultParams, offset: 0, spin: 0, longitudeStep: 0, buildings: [], gaps: [], selectedId: lit ? b.id : null, openFileId: null,
  });
  const width = CELL.w * 2 + 80;
  const height = rows * CELL.h + 124;
  return (
    <div style={{ background: bg, minHeight: "100vh", paddingTop: 36, color: fg, font: "12px system-ui, sans-serif" }}>
      <div style={{ position: "fixed", top: 6, right: 8, zIndex: 9, background: "#fff", color: "#222", padding: 6, borderRadius: 6, display: "flex", gap: 10, alignItems: "center" }}>
        <button type="button" onClick={() => setTheme(theme === "light" ? "dark" : "light")}>theme: {theme}</button>
        <button type="button" onClick={() => setLit(!lit)}>selected (lit): {lit ? "on" : "off"}</button>
        <label>angle <input type="range" min={-0.6} max={0.6} step={0.05} value={angle} onChange={(event) => setAngle(Number(event.target.value))} /></label>
        <label>zoom <input type="range" min={0.8} max={2.4} step={0.1} value={zoom} onChange={(event) => setZoom(Number(event.target.value))} /></label>
        <input placeholder="filter" value={only} onChange={(event) => setOnly(event.target.value)} style={{ width: 90 }} />
        <a href="#/index">index</a>
      </div>
      {only === "" || "project launcher native app icon stop studio balloon flag pin parcel tile".includes(only.toLowerCase()) ? <LauncherDemo theme={theme} /> : null}
      {only === "" || "close terminal animation melt dissolve grains ink water".includes(only.toLowerCase()) ? <CloseDemo theme={theme} /> : null}
      {only === "" || "current version rocket launch".includes(only.toLowerCase()) ? <RocketDemo theme={theme} lit={lit} /> : null}
      {only === "" || "search kite square sail results".includes(only.toLowerCase()) ? <KiteDemo theme={theme} zoom={zoom} fg={fg} /> : null}
      <svg width={width * zoom} height={height * zoom} viewBox={`0 0 ${width} ${height}`} style={{ display: "block" }}>
        <text x={24} y={30} fontSize="15" fontWeight="700" fill={fg}>Specialised object (left) / generic fallback (right)</text>
        {items.map((item, n) => {
          const cls = classifyWorldEntry(item);
          const mine = place(item, n, 0);
          const generic = place(item, n, 1);
          const gc = ctxFor(generic);
          return (
            <g key={`${item.id}#${n}`}>
              {n === 0 || items[n - 1]!.group !== item.group ? <text x={24} y={mine.base.y - 52} fontSize="11" fontWeight="700" letterSpacing="1" fill={fg} opacity="0.7">{item.group.toUpperCase()}</text> : null}
              <line x1={mine.base.x - 10} x2={width - 24} y1={mine.base.y + 62} y2={mine.base.y + 62} stroke={fg} opacity="0.12" />
              <g>{drawingOf(item, cls, mine, ctxFor(mine))}</g>
              <g>{item.kind === "file" ? pastelIsometric.billboard(generic, gc) : pastelIsometric.building(generic, gc)}</g>
              <text x={mine.base.x} y={mine.base.y + 56} fontSize="10.5" fill={fg}>{cls.kind} · {item.note}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
