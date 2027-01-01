import { factsOf, type Place } from "@rdd-toolkit/presentation/world";
import type { Snapshot } from "@rdd-toolkit/presentation/snapshot";
import { renderToStaticMarkup } from "react-dom/server";
import { captionOf, listOf, worldOfArea } from "../../../../../packages/presentation/src/world/city.js";
import { ConnectionStatus, ProjectIdentity } from "../../../src/page/components";
import type { CommandsController, CommandsModel } from "../../../src/page/commands/controller.js";
import type { ComposerRequest } from "../../../src/page/commands/composer.js";
import type { ConnectionState } from "../../../src/page/connection";
import { DocumentWorkspace, type WorkspaceActions } from "../../../src/page/documents/DocumentWorkspace.js";
import type { SessionView } from "../../../src/page/documents/session.js";
import { Compare } from "../../../src/page/documents/Compare.js";
import { initialLauncher, type LauncherModel } from "../../../src/page/launcher/controller.js";
import { createKept, type Kept } from "../../../src/page/layout/kept.js";
import type { LayoutProps, PageDocument } from "../../../src/page/layout/props.js";
import { initialObservation, viewOf } from "../../../src/page/observation.js";
import { initialSearch, type SearchModel } from "../../../src/page/search/controller.js";
import { initialStop, type StopModel } from "../../../src/page/stop/controller.js";
import { TerminalWindow } from "../../../src/page/terminal/TerminalWindow.js";
import { initialTerminals, type TerminalsModel } from "../../../src/page/terminal/terminals.js";
import { DocumentLine } from "../../../src/page/workbench/DocumentLine.js";
import { WorkbenchLayout } from "../../../src/page/workbench/WorkbenchLayout.js";
import { initialWorkingTree, type WorkingTreeModel } from "../../../src/page/workingTree/controller.js";
import { WorldLayout } from "../../../src/page/WorldLayout.js";
import { COMMANDS, bench } from "../commands/support.js";

// Story v3.2/002, slice 12 (VC-08): one page with something of everything, drawn in either presentation from the same properties.

const nothing = (): void => undefined;
const quiet = new Proxy({ available: true } as Record<string, unknown>, { get: (own, name) => (name === "available" ? true : (own[name as string] ?? nothing)) });

type Node = { name: string; type: string; size?: number; children?: Node[]; unreadable?: true };
const folder = (name: string, children: Node[] = []): Node => ({ name, type: "directory", children: [...children].sort((a, b) => (a.name < b.name ? -1 : 1)) });
const file = (name: string): Node => ({ name, type: "file", size: 9 });
export const V = "knowledge/ongoing/v2";
export const STORY = `${V}/stories/001-lantern`;
export const SUITE = `${V}/stories/003-suite`;
const version = (path: string, status: unknown, released: unknown, issues: unknown, blockers: unknown) => ({ path, status, released, issues, blockers });
export const PROJECT = {
  snapshot: 1, methodology: { declared: "4.0.0", bundled: "4.0.0", development: false },
  knowledge: {
    presence: "present", incomplete: { notRead: ["knowledge/fundamental/deep"], more: 0 },
    node: folder("knowledge", [
      folder("fundamental", [folder("product", [file("overview.md")]), folder("void"), { name: "shut", type: "directory", unreadable: true }]),
      folder("ongoing", [
        folder("v1", [file("v1.md")]),
        folder("v2", [
          file("v2.md"), file("ISSUES.md"), file("RELEASE-BLOCKERS.md"), folder("fixes", [folder("Q-001-slow", [file("notes.md")])]),
          folder("stories", [
            folder("000-migration", [file("000-migration.md")]), folder("001-lantern", [file("001-lantern.md"), file("01-spec.md"), file("02-plan.md"), file("03-tasks.md"), file("data.json")]),
            folder("003-suite", [file("003-suite.md"), folder("001-pool", [file("001-pool.md")])]), folder("005-lost", [folder("001-inner", [file("001-inner.md")])]),
          ]),
        ]),
        folder("vX", [file("vX.md")]),
      ]),
    ]),
  },
  records: {
    type: "records", status: "read", development: false,
    versions: [version("knowledge/ongoing/v1", "Released", "2026-03-04", { open: 0 }, { open: 0 }), version(V, "In Development", null, { open: 2, unknownRows: "ambiguous" }, { open: 1 }), version("knowledge/ongoing/vX", { no: "ambiguous" }, null, { no: "missing" }, { no: "missing" })],
    stories: [
      { path: STORY, stages: ["Completed", "Completed", "Skipped", "Completed", "In Progress", "Not Started"], slices: [true, true, false] },
      { path: `${SUITE}/001-pool`, stages: ["Completed", "In Progress", "Not Started", "Not Started", "Not Started", "Not Started"], slices: { no: "missing" } },
      { path: `${V}/stories/005-lost`, stages: [0, 1, 2, 3, 4, 5].map(() => ({ no: "missing" })), slices: { no: "missing" }, hub: "missing" },
    ],
    superstories: [{ path: SUITE, closed: null, parts: [{ part: { number: "001", name: "pool" }, status: "Paused" }, { part: { number: "002", name: "boards" }, status: "Proposed" }] }],
  },
} as unknown as Snapshot;

const A = "a".repeat(32);
const B = "b".repeat(32);
export const TERMINALS: TerminalsModel = {
  ...initialTerminals(), access: "ready", live: true, selected: A,
  sessions: [{ id: A, label: "Terminal 1", state: "running", started: "rdd-plan", target: STORY, agent: "claude-code", images: true }, { id: B, label: "Terminal 2", state: "running" }],
  activities: { [A]: { state: "waiting" } },
} as unknown as TerminalsModel;
export const SESSIONS = {
  ...COMMANDS, agents: COMMANDS.agents.map((agent) => ({ ...agent, canRename: true })),
  conversations: [{ id: "c1", agent: "claude-code", label: "Terminal 7", started: "rdd-plan", state: "ended-normally" }],
} as unknown as CommandsModel["commands"];

const actions = new Proxy({} as Record<string, unknown>, { get: (_own, name) => (name === "compare" ? (pageText: string, diskText: string) => <Compare pageText={pageText} diskText={diskText} /> : nothing) }) as unknown as WorkspaceActions;
export const session = (over: Record<string, unknown> = {}): SessionView =>
  ({ path: `${STORY}/01-spec.md`, header: { path: `${STORY}/01-spec.md`, kind: "knowledge-document", language: "markdown", lineEnding: "lf" }, text: "# Spec", status: { kind: "saved" }, editable: true, released: false, held: false, ...over }) as unknown as SessionView;

export interface Scene {
  readonly place?: Place;
  readonly unfolded?: readonly string[];
  readonly connection?: ConnectionState;
  readonly snapshot?: Snapshot;
  /** What the first document holds; `none`: no document is open. */
  readonly document?: SessionView | "none";
  readonly terminals?: TerminalsModel;
  readonly search?: Partial<SearchModel>;
  readonly tree?: Partial<WorkingTreeModel>;
  readonly stop?: StopModel;
  readonly launcher?: Partial<LauncherModel>;
  readonly commands?: Partial<CommandsModel>;
  /** A composer is out for this. */
  readonly draft?: ComposerRequest;
  /** The parts of its Superstory that can be started. */
  readonly parts?: readonly string[];
  readonly sessions?: true;
  readonly remembered?: false;
}

/** What the world's folders list and say at a place, as it is given to keyboard and screen: the world goes there only once it is on a page. */
export function worldAt(place: Place, snapshot: Snapshot = PROJECT): string {
  const world = worldOfArea(true, snapshot.knowledge as never, factsOf(snapshot.records))[place.city];
  const items = listOf(world, place.path, undefined);
  return [...items.map(({ label }) => label), ...captionOf(world, place.path, null), ...items.flatMap(({ id }) => captionOf(world, place.path, id))].join("\n");
}

/** The page of a scene in one of the presentations. */
export function drawPage(mode: "world" | "workbench", scene: Scene = {}): string {
  const connection = scene.connection ?? "connected";
  const view = viewOf({ ...initialObservation(), received: true, status: { kind: "current" }, activity: [] }, connection);
  const kept: Kept = createKept();
  if (scene.place !== undefined) kept.shared.place = scene.place;
  kept.workbench.knowledge.unfolded = new Set(["knowledge/ongoing", "knowledge/fundamental", V, `${V}/stories`, STORY, SUITE, ...(scene.unfolded ?? [])]);
  if (scene.sessions === true) { kept.world.open = new Set(["sessions"]); kept.workbench.view = { part: "sessions", searching: false, reviewing: false }; }
  let model: CommandsModel = { serial: 0, connected: connection === "connected", arrived: new Set(), commands: SESSIONS, ...scene.commands };
  if (scene.draft !== undefined) {
    const b = bench({ commands: model.commands ?? null });
    b.controller.open(scene.draft, scene.parts);
    if (b.sent.some((message) => message["type"] === "preview")) b.compose();
    model = { ...b.controller.model, ...scene.commands };
  }
  const body = (own: SessionView) => (
    <DocumentWorkspace
      model={{ path: own.path, phase: "open", session: own } as never} actions={actions}
      {...(mode === "workbench" ? { arrange: DocumentLine } : {})}
    />
  );
  const first = scene.document === undefined ? session() : scene.document;
  const second = `${STORY}/02-plan.md`;
  const documents: PageDocument[] = first === "none" ? [] : [
    { key: 1, path: second, pinned: false, canUnpin: false, body: body(session({ path: second })), onCopy: async () => true },
    { key: 2, path: first.path, pinned: true, canUnpin: true, body: body(first), onCopy: async () => true },
  ];
  const props = {
    now: new Date(2026, 6, 15, 12), identity: <ProjectIdentity name="harbor" root="/work/harbor" />, connection: <ConnectionStatus state={connection} />, observed: view, documents, onCloseDocument: nothing, onUnpinDocument: nothing,
    documentFront: { key: 2, serial: 1 }, readme: { onOpen: nothing }, city: { view, snapshot: scene.snapshot ?? PROJECT, onOpen: nothing }, viewport: { width: 1440, height: 900 },
    terminal: { model: scene.terminals ?? TERMINALS, bodyOf: (id: string) => <TerminalWindow model={scene.terminals ?? TERMINALS} id={id} actions={quiet as never} droppable pane={<pre>{`screen of ${id.slice(0, 1)}`}</pre>} />, onNew: nothing, onClose: nothing, onSelect: nothing, onRename: () => true },
    commands: { model, controller: quiet as unknown as CommandsController },
    workingTree: { model: { ...initialWorkingTree, live: true, at: 0, state: { kind: "changes", total: 2, files: [] }, ...scene.tree }, controller: quiet },
    search: { model: { ...initialSearch, live: true, ...scene.search }, controller: quiet }, stop: { model: scene.stop ?? initialStop, controller: quiet },
    launcher: { model: { ...initialLauncher, view: { state: "present", name: "harbor", place: "~/Applications", icon: { kind: "builtin", id: "studio" } }, ...scene.launcher }, controller: quiet, project: "harbor" },
    theme: { theme: "light", light: "day", choice: "auto", unremembered: 0, onChoose: nothing },
    mode: { mode, unremembered: scene.remembered === false ? 1 : 0, arrived: false, onSwitch: nothing }, kept,
  } as unknown as LayoutProps;
  return renderToStaticMarkup(mode === "world" ? <WorldLayout {...props} /> : <WorkbenchLayout {...props} />);
}
