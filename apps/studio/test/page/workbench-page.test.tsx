import type { Snapshot } from "@rdd-toolkit/presentation/snapshot";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it } from "vitest";
import { ConnectionStatus, ProjectIdentity, STATUS_TEXT } from "../../src/page/components";
import type { ConnectionState } from "../../src/page/connection";
import type { CommandsController, CommandsModel } from "../../src/page/commands/controller.js";
import type { LayoutProps } from "../../src/page/layout/props.js";
import { initialLauncher, type LauncherModel } from "../../src/page/launcher/controller.js";
import type { LauncherView } from "../../src/page/launcher/protocol.js";
import { accessibleName } from "../../src/page/launcher/words.js";
import { STATUS_WORDS, initialObservation, viewOf, type ObservationModel } from "../../src/page/observation.js";
import { initialStop, type StopModel } from "../../src/page/stop/controller.js";
import { RESTART_TEXT, initialTerminals, unavailableText, type TerminalsModel } from "../../src/page/terminal/terminals.js";
import { WorkbenchLayout } from "../../src/page/workbench/WorkbenchLayout.js";
import { COMMANDS } from "./commands/support.js";

// Story v3.2/002, slice 9 (VC-07 in part; FR-043, FR-044, FR-046; AC-040, AC-041): the whole page of the Workbench in every state of the connection, the observation and the capability, with the last
// known state marked, and its launcher and Stop. The window of each is Studio's one component and has its own tests; reconnecting in both engines is `workbench-sc-005`.

beforeAll(() => {
  (globalThis as { document?: unknown }).document ??= { createElement: () => ({ getContext: () => null }) };
});

const nothing = (): void => undefined;
type Node = { name: string; type: string; size?: number; children?: Node[] };
const folder = (name: string, children: Node[] = []): Node => ({ name, type: "directory", children });
const project = {
  snapshot: 1, methodology: { declared: "4.0.0", bundled: "4.0.0", development: false },
  knowledge: { presence: "present", node: folder("knowledge", [folder("fundamental"), folder("ongoing", [folder("v1", [{ name: "v1.md", type: "file", size: 3 }])])]) },
  records: { type: "records", status: "read", development: false, versions: [{ path: "knowledge/ongoing/v1", status: "In Development", released: null, issues: { open: 0 }, blockers: { open: 0 } }], stories: [] },
} as unknown as Snapshot;
const seen: ObservationModel = { ...initialObservation(), received: true, status: { kind: "current" } };
const session = { id: "a".repeat(32), label: "Terminal 1", state: "running" as const };
const terminals = (over: Partial<TerminalsModel> = {}): TerminalsModel => ({ ...initialTerminals(), access: "ready", live: true, sessions: [session], selected: session.id, ...over });

interface State { connection?: ConnectionState; observation?: ObservationModel; terminal?: TerminalsModel; stop?: StopModel; launcher?: Partial<LauncherModel> | undefined; commands?: Partial<CommandsModel> }
function draw({ connection = "connected", observation = seen, terminal = terminals(), stop = initialStop, launcher, commands = {} }: State = {}): string {
  const view = viewOf(observation, connection);
  const any = new Proxy({ available: true }, { get: (own, name) => (name === "available" ? own.available : nothing) });
  const props = {
    now: new Date(2026, 6, 15, 12), identity: <ProjectIdentity name="harbor" root="/work/harbor" />, connection: <ConnectionStatus state={connection} />, observed: view, documents: [], onCloseDocument: nothing, onUnpinDocument: nothing,
    terminal: { model: terminal, bodyOf: () => "", onNew: nothing, onClose: nothing, onSelect: nothing }, city: { view, snapshot: project, onOpen: nothing }, viewport: { width: 1440, height: 900 },
    commands: { model: { serial: 0, connected: connection === "connected", arrived: new Set(), commands: COMMANDS, ...commands }, controller: any as unknown as CommandsController },
    stop: { model: stop, controller: any }, ...(launcher === undefined ? {} : { launcher: { model: { ...initialLauncher, ...launcher }, controller: any, project: "harbor" } }),
    mode: { mode: "workbench", unremembered: 0, arrived: false, onSwitch: nothing },
  } as unknown as LayoutProps;
  return renderToStaticMarkup(<WorkbenchLayout {...props} />);
}
const words = (markup: string): string => markup.replace(/<[^>]*>/g, " ").replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/\s+/g, " ");

describe("the state of the page", () => {
  it("is said in words for every connection, with the last known project still shown and marked where it may be out of date", () => {
    for (const connection of ["connecting", "connected", "disconnected", "gave-up", "stopped"] as const) {
      const markup = draw({ connection });
      expect(words(markup), connection).toContain(STATUS_TEXT[connection]);
      expect(markup, connection).toContain('aria-label="v1, version folder, in development (recorded)"');
      const reason = viewOf(seen, connection).possiblyOutOfDate;
      expect(words(markup).includes("Possibly out of date"), connection).toBe(reason !== undefined);
      if (reason !== undefined) expect(words(markup.replace(/title="([^"]*)"/g, "> $1 <")), connection).toContain(reason);
    }
  });
  it("is said for every state of the observation, and nothing is shown as a project before there is one", () => {
    for (const [key, said] of Object.entries(STATUS_WORDS)) {
      const [kind, reason] = key.split(":");
      const markup = draw({ observation: { ...seen, status: { kind, ...(reason === undefined ? {} : { reason }) } as ObservationModel["status"] } });
      expect(words(markup), key).toContain(said);
      expect(markup.includes('role="treegrid"'), key).toBe(kind === "current" || kind === "not-current");
    }
    expect(words(draw({ observation: initialObservation() }))).toContain("Waiting for Studio…");
  });
  it("says of a terminal that it is reconnecting, and of a page that may open none why it cannot", () => {
    expect(words(draw({ connection: "disconnected", terminal: terminals({ live: false }) }))).toContain("Reconnecting…");
    const without = words(draw({ terminal: terminals({ access: "needs-restart", sessions: [], live: false }) }));
    expect(without).toContain(RESTART_TEXT.replace(/\s+/g, " "));
    const none = draw({ terminal: terminals({ access: "unavailable", sessions: [], reason: "pty" }) });
    expect(words(none)).toContain(unavailableText("pty").replace(/\s+/g, " "));
    expect(none).toMatch(/class="wb-open" disabled=""/);
  });
});

describe("the launcher", () => {
  const VIEWS: LauncherView[] = [{ state: "none", place: "~/Applications" }, { state: "present", name: "harbor", place: "~/Applications" }, { state: "attention", reason: "missing", name: "harbor", place: "~/Applications" }, { state: "working", place: "~/Applications" }, { state: "unavailable", reason: "platform", place: "~/Applications" }] as unknown as LauncherView[];
  it("has a key that says each of its states", () => {
    const shown = VIEWS.map((view) => {
      const markup = draw({ launcher: { view } });
      const key = markup.split("<button").find((part) => part.includes(`aria-label="${accessibleName(view)}"`));
      expect(key, view.state).toBeDefined();
      return words(`<button${key!.split("</button>")[0]!}`).trim();
    });
    expect(shown).toEqual(["Make a launcher", "Launcher", "Needs attention: missing", "Working", "Launcher unavailable"]);
    expect(draw({ launcher: {} })).not.toContain("Project launcher");
  });
  it("opens Studio's own window, for each of its three interfaces", () => {
    expect(words(draw({ launcher: { view: VIEWS[0]!, panel: "create" } }))).toContain("Create launcher");
    expect(words(draw({ launcher: { view: VIEWS[2]!, panel: "info" } }))).toContain("Needs attention: missing");
    expect(words(draw({ launcher: { view: VIEWS[4]!, panel: "why" } }))).toContain("Studio itself works as usual");
    expect(draw({ launcher: { view: VIEWS[0]!, panel: "create" } })).toMatch(/class="[^"]*world-launcher[^"]*"/);
  });
});

describe("Stop Studio", () => {
  const asked = (over: object = {}): StopModel => ({ phase: "confirming", counts: { terminals: 2, agents: 1, busy: 1 }, ticket: "t", changed: false, sent: false, ...over }) as StopModel;
  it("has its key, and its question says what would end, that the counts changed, and a launcher only when there is one in place", () => {
    expect(words(draw())).toContain("Stop Studio");
    expect(draw()).not.toContain("alertdialog");
    const markup = draw({ stop: asked() });
    expect(markup).toMatch(/role="alertdialog" aria-modal="true"/);
    expect(words(markup)).toContain("End 2 terminals and stop Studio");
    expect(words(draw({ stop: asked({ changed: true }) }))).not.toBe(words(markup));
    const place = { launcher: { view: { state: "present", name: "harbor", place: "~/Applications" } as unknown as LauncherView } };
    expect(words(draw({ stop: asked(), ...place }))).toMatch(/launcher/i);
    expect(words(markup)).not.toMatch(/launcher/i);
  });
});
