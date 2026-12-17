import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { TERMINAL_NOTICE } from "../../src/shared/terminal-notice.js";
import { ConnectionStatus, PRODUCT_NAME, ProjectIdentity, STATUS_TEXT } from "../../src/page/components";
import type { ConnectionState } from "../../src/page/connection";
import { DocumentWorkspace, EMPTY_WORKSPACE_TEXT } from "../../src/page/documents/DocumentWorkspace.js";
import type { WorkspaceModel } from "../../src/page/documents/controller.js";
import { STATUS_WORDS, initialObservation, reduce, viewOf, type Entry, type ObservationView } from "../../src/page/observation";
import { RESTART_TEXT, initialTerminals, unavailableText, type TerminalsModel } from "../../src/page/terminal/terminals.js";
import { ActivityNotes } from "@rdd-toolkit/presentation/world";
import { snapshotOf } from "@rdd-toolkit/presentation/snapshot";
import { WorldLayout, type WorldLayoutProps } from "../../src/page/WorldLayout.js";
import { WorldBoundary, approved, cloudStyleOf, pastelIsometric, paletteOf, type Theme } from "@rdd-toolkit/presentation/foundation";
import { contrast } from "../../src/page/terminal/palette.js";

// Story v2/007, slice 2 (VC-10 to VC-13; FR-012 to FR-019, FR-024; AC-011 to AC-018, AC-024): the Studio page's composition, rendered statically with fixtures. This checks
// structure and words, not browser behavior; the browser checks are the Product Owner's scenarios SC-001, SC-002, SC-004 and SC-005.

beforeAll(() => {
  // measuring text draws on a canvas in a browser; here a stand-in without one (the world draws no label in Studio, so this is only a safeguard)
  (globalThis as { document?: unknown }).document ??= { createElement: () => ({ getContext: () => null }) };
});

const view = { width: 1440, height: 900 };
/** A summer noon on the user's clock: the sky is day, the season is summer. */
const NOON_IN_SUMMER = new Date(2026, 6, 15, 12, 0, 0);
const open: WorkspaceModel = { phase: "loading", path: "knowledge/a.md", refusal: undefined, session: undefined, mode: "preview", anchor: undefined, anchorMissing: false, position: undefined, stayed: undefined, linkNote: undefined, asking: undefined };
const noActions = { onMode: () => undefined, onEdit: () => undefined, onSaveNow: () => undefined, onComposition: () => undefined, onKeepMine: () => undefined, onUseDisk: () => undefined, onRecreate: () => undefined, onCheck: () => undefined, onDismissStay: () => undefined, onClearDiscarded: () => undefined, onDiscardText: () => undefined, onConfirm: () => undefined, onKeepText: () => undefined, linkView: () => ({ kind: "unchecked" as const }) };
const idle = (): void => undefined;

const layout = (over: Partial<WorldLayoutProps> & { state?: ConnectionState; terminals?: TerminalsModel; documentModel?: WorkspaceModel | undefined } = {}): string => {
  const terminals = over.terminals ?? { ...initialTerminals(), access: "ready" as const, live: true };
  const documentModel = "documentModel" in over ? over.documentModel : undefined;
  return renderToStaticMarkup(
    <WorldLayout
      now={NOON_IN_SUMMER}
      identity={<ProjectIdentity name="my project" root="/work/my project" />}
      connection={<ConnectionStatus state={over.state ?? "connected"} />}
      observed={viewOf(initialObservation(), over.state ?? "connected")}
      documents={documentModel === undefined ? [] : [{ key: 1, pinned: true, path: documentModel.path, canUnpin: documentModel.phase === "open", body: <DocumentWorkspace model={documentModel} actions={noActions} /> }]}
      onCloseDocument={idle}
      onUnpinDocument={idle}
      terminal={{ model: terminals, bodyOf: (id) => `<BODY ${id}>`, onNew: idle, onClose: idle, onSelect: idle }}
      viewport={view}
      {...over}
    />,
  );
};
const worldLayerOf = (markup: string): string => /<div class="world-layer" aria-hidden="true">([\s\S]*?)<\/svg><\/div>/.exec(markup)?.[1] ?? "";

describe("the composition (VC-10; FR-012, FR-015, FR-018, BR-7)", () => {
  it("shows the project's name and root and the connection state in words, and offers no theme control and no season switch (the page follows the user's clock and calendar)", () => {
    const markup = layout();
    expect(markup).toContain("<h1>my project</h1>");
    expect(markup).toContain("<code>/work/my project</code>");
    expect(markup).toContain(`>${STATUS_TEXT.connected}<`);
    expect(markup).not.toContain('aria-label="Theme"');
    expect(markup).not.toContain('aria-label="Season"');
    expect(markup).not.toContain("world-controls");
  });

  it("says every connection state in its words, among them that Studio has stopped", () => {
    for (const state of ["connecting", "connected", "disconnected", "stopped", "gave-up"] as const) {
      const markup = layout({ state });
      expect(markup, state).toContain(`data-state="${state}"`);
      expect(markup, state).toContain(STATUS_TEXT[state].replace(/`/g, "`"));
    }
    expect(STATUS_TEXT.stopped).toMatch(/^Studio has stopped/);
  });

  it("has no Knowledge window: no window, collapse control, nested list, per-file button or sentence of it, and the observation's status stands in words beside the connection (Story v2/009, FR-022, FR-024; AC-022)", () => {
    const markup = layout();
    for (const remnant of ["world-knowledge", 'aria-label="Knowledge"', "Expand Knowledge", "Collapse Knowledge", 'aria-label="Project state"', "open-entry", EMPTY_WORKSPACE_TEXT, "Documents open from the project view"]) expect(markup, remnant).not.toContain(remnant);
    expect(markup).toContain('<p class="world-observation-status" role="status" aria-live="polite">');
    // the status is one polite live region of the chips; every status of the observation is said in its words, "current" included
    for (const [key, words] of Object.entries(STATUS_WORDS)) {
      if (key === "scanning") continue;
      const [kind, reason] = key.split(":");
      const observed = viewOf(reduce(initialObservation(), { type: "state", seq: 1, status: (reason === undefined ? { kind } : { kind, reason }) as never, areas: {} }).model, "connected");
      expect(layout({ observed }), key).toContain(`>${words.replace(/'/g, "&#x27;")}</p>`);
    }
  });

  it("shows the activity in words only when the instance reports any, and nothing misleading when it reports none", () => {
    const quiet = viewOf(initialObservation(), "connected");
    expect(layout({ observed: quiet })).not.toContain("world-activity");
    const busy = viewOf(reduce(reduce(initialObservation(), { type: "state", seq: 1, status: { kind: "current" }, areas: {} }).model, { type: "activity", items: [{ id: 1, kind: "command", label: "running a thing" }] }).model, "connected");
    const markup = layout({ observed: busy });
    expect(markup).toContain('<section aria-label="Activity" class="world-activity world-chip"><ul><li>command: running a thing</li></ul></section>');
    expect(renderToStaticMarkup(<ActivityNotes items={[]} />)).toBe("");
  });

  it("shows no document window until a document is open, then names it and its close control and holds the document workspace", () => {
    expect(layout()).not.toContain("world-document");
    const markup = layout({ documentModel: open });
    const window = /<aside class="fw world-window world-document"[\s\S]*?<\/aside>/.exec(markup)?.[0] ?? "";
    expect(window).toContain('aria-label="Document"');
    expect(window).toContain('aria-label="Close document"');
    expect(window).toContain("Loading…");
    expect(window).toContain("knowledge/a.md");
    expect(layout({ documentModel: open })).not.toContain(EMPTY_WORKSPACE_TEXT);
    expect(layout()).not.toContain(EMPTY_WORKSPACE_TEXT);
  });

  it("puts the terminal behind the placeholder cloud whenever a terminal can be opened, with no permission notice over the world (removed by the PO on 2026-12-11)", () => {
    for (const access of ["ready", "unknown"] as const) {
      const markup = layout({ terminals: { ...initialTerminals(), access, live: access === "ready" } });
      expect(markup).toContain('aria-label="Open terminal"');
      expect(markup).not.toMatch(/aria-label="Open terminal"[^>]*disabled/);
      expect(markup).not.toContain("cloud-caption");
      expect(markup.replace(/&#x27;/g, "'").replace(/&quot;/g, '"')).not.toContain("Terminals run with your normal user permissions");
    }
  });

  it("keeps the placeholder on the page whatever is running, and gives every running terminal a cloud of its own with nothing above its emulator", () => {
    const items = [{ id: "ab".repeat(16), label: "Terminal 1", state: "running" as const }, { id: "cd".repeat(16), label: "Terminal 2", state: "ended" as const, exit: { code: 1 } }];
    const markup = layout({ terminals: { ...initialTerminals(), access: "ready", live: true, sessions: items, selected: items[0]!.id } });
    // the placeholder stays, and the page shows no permission notice anywhere
    expect(markup).toContain('aria-label="Open terminal"');
    expect(markup.replace(/&#x27;/g, "'")).not.toContain(TERMINAL_NOTICE);
    // one cloud per terminal, each named for its terminal and holding its body
    for (const item of items) {
      const cloud = new RegExp(`<aside class="ct-aside" role="complementary" aria-label="${item.label}"[\\s\\S]*?<\\/aside>`).exec(markup)?.[0] ?? "";
      expect(cloud, item.label).toContain(`&lt;BODY ${item.id}&gt;`);
      expect(cloud, item.label).toContain('aria-label="Close terminal"');
      expect(cloud, item.label).not.toMatch(/Terminals run with|New terminal|role="tablist"/);
    }
    expect(markup.match(/<aside class="ct-aside"/g)).toHaveLength(2);
  });

  it("shows the server's word that is not about one terminal (a limit, a failed start) under the placeholder, in a polite status line, and not twice", () => {
    const markup = layout({ terminals: { ...initialTerminals(), access: "ready", live: true, status: "No more terminals can be opened: the limit is reached. Close one first." } });
    expect(markup).toContain('<p role="status" aria-live="polite" class="cloud-status">No more terminals can be opened: the limit is reached. Close one first.</p>');
    expect(layout({ terminals: { ...initialTerminals(), access: "ready", live: true } })).not.toContain("cloud-status");
    // an unavailable terminal's reason is the caption itself: it is not repeated as a status
    const unavailable = layout({ terminals: { ...initialTerminals(), access: "unavailable", reason: "platform", status: unavailableText("platform") } });
    expect(unavailable).not.toContain("cloud-status");
  });

  it("disables the placeholder and says why in words when terminals are unavailable or the page must be restarted", () => {
    const unavailable = layout({ terminals: { ...initialTerminals(), access: "unavailable", reason: "platform" } });
    expect(unavailable).toMatch(/aria-label="Open terminal"[^>]*disabled|disabled=""[^>]*aria-label="Open terminal"/);
    expect(unavailable.replace(/&#x27;/g, "'")).toContain(unavailableText("platform"));
    const restart = layout({ terminals: { ...initialTerminals(), access: "needs-restart" } });
    expect(restart.replace(/&#x27;/g, "'").replace(/`/g, "`")).toContain(RESTART_TEXT.replace(/`/g, "`"));
  });

  it("draws nothing for the project in the world when the page gives it no city (Story v2/008 keeps this statement for that case), and has no tuning control, time-of-day slider, index link, mock label or sample text", () => {
    const markup = layout();
    const world = worldLayerOf(markup);
    expect(world.length).toBeGreaterThan(200);
    expect(world).toContain("w-scene");
    expect(world).not.toMatch(/data-role=|data-object=|data-name=|<text|<title/);
    for (const forbidden of ["type=\"range\"", "<details", "☰", "#/index", "Time of day", "MOCK", "simulate", "Sample", "Mock", "Two cities controls"]) expect(markup, forbidden).not.toContain(forbidden);
  });

  it("is not tied to the Sandbox's page title: the product name stays Studio's", () => {
    expect(PRODUCT_NAME).toBe("RDD Studio");
  });
});

describe("the world is presentation only (VC-11; FR-019, plan PI-2: structure and logic, not browser behavior)", () => {
  it("turns any error into the failed state and draws nothing in it, and draws its children otherwise", () => {
    expect(WorldBoundary.getDerivedStateFromError()).toEqual({ failed: true });
    const failed = new WorldBoundary({ children: "world" });
    failed.state = { failed: true };
    expect(failed.render()).toBeNull();
    const fine = new WorldBoundary({ children: "world" });
    expect(fine.render()).toBe("world");
  });

  it("keeps every capability region outside the world's subtree: the observed view, the document window, the cloud and the controls are siblings of the world layer", () => {
    const markup = layout({ documentModel: open });
    const world = worldLayerOf(markup);
    expect(world).not.toBe("");
    for (const region of ['aria-label="Document"', 'aria-label="Open terminal"', "world-identity", "world-connection", "world-observation"]) {
      expect(markup, region).toContain(region);
      expect(world, region).not.toContain(region);
    }
  });
});

describe("accessibility and contrast of Studio's presentation (VC-12; FR-024)", () => {
  it("names the placeholder, the windows and the close control, and uses native controls", () => {
    const markup = layout({ documentModel: open });
    expect(markup).toMatch(/<button type="button" class="tc-button" aria-label="Open terminal"/);
    expect(markup.match(/role="complementary" aria-label="[^"]+"/g)).toEqual(expect.arrayContaining(['role="complementary" aria-label="Document"']));
    expect(markup).toMatch(/<button type="button" class="w-control" aria-label="Close document"/);
  });

  const chromeOf = (theme: Theme) => paletteOf(theme, undefined, "summer").chrome;
  const hexOf = (color: string): string => {
    const rgb = /^rgba?\(\s*(\d+)[ ,]+(\d+)[ ,]+(\d+)/i.exec(color);
    return rgb === null ? color : `#${[rgb[1], rgb[2], rgb[3]].map((part) => Number(part).toString(16).padStart(2, "0")).join("")}`;
  };
  // The page's status colors (studio.css) in each theme.
  const status = { light: { ok: "#0b6b2c", warn: "#8a5a00", stopped: "#a11a1a" }, dark: { ok: "#62d68a", warn: "#e8b64c", stopped: "#ff8f8f" } } as const;

  for (const theme of ["light", "dark"] as const) {
    const chrome = chromeOf(theme);
    const d = chrome.document;
    it(`${theme}: the status colors are at least 3 to 1 on the window body and on the chips (non-text indicators)`, () => {
      for (const [name, color] of Object.entries(status[theme])) {
        expect(contrast(color, d.bodyBackground), `${theme} ${name} on the body`).toBeGreaterThanOrEqual(3);
        expect(contrast(color, hexOf(chrome.chipBackground)), `${theme} ${name} on a chip`).toBeGreaterThanOrEqual(3);
      }
    });

    it(`${theme}: highlighting colors on the window body and on code are at least 4.5 to 1 (adjusted by the Product Owner's consolidated review, DEP-5)`, () => {
      const failing: string[] = [];
      for (const [name, color] of Object.entries(d.token)) {
        for (const [where, background] of [["body", d.bodyBackground], ["code", d.codeBackground]] as const) {
          if (contrast(color, background) < 4.5) failing.push(`${theme}: ${name} on ${where}`);
        }
      }
      expect(failing).toEqual([]);
    });
  }

  it("keeps the cloud's caption legible: its text on its chip background is at least 4.5 to 1 in both themes", () => {
    for (const theme of ["light", "dark"] as const) {
      const chrome = chromeOf(theme);
      expect(contrast(hexOf(chrome.chipText), hexOf(chrome.chipBackground))).toBeGreaterThanOrEqual(4.5);
      expect(cloudStyleOf(chrome).fill).toBeTruthy();
    }
    expect(pastelIsometric.chrome.light.font).toBeTruthy();
  });
});

describe("nothing new is stored (VC-13; FR-017, BR-8)", () => {
  const source = (file: string): string => readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../src/page", file), "utf8");

  it("keeps the season, the window rectangles and the cloud in the page's memory: the layout touches no storage, no channel and no setting", () => {
    const code = source("WorldLayout.tsx").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    expect(code).not.toMatch(/localStorage|sessionStorage|indexedDB|document\.cookie|fetch\s*\(|WebSocket|setTheme|\.send\(|history\.|location/);
    const app = source("App.tsx");
    expect(app).not.toMatch(/season/i);
    expect(app).not.toMatch(/setTheme|ThemeControl/); // no control and nothing remembered: the page is light by day and dark by night by the user's clock
  });
});


// ---- Story v2/008, slice 1 (plan VC-06, the composition: FR-001 to FR-004, FR-012, FR-013, FR-023 to FR-027; AC-001, AC-003, AC-015, AC-027, AC-028) -------------------------------
// The city, rendered statically at 1280 by 800 with fixtures. This checks structure and words, not browser behavior: the look, the movement and the opening of a document are the Product
// Owner's scenarios SC-001 and SC-002.

const viewport = { width: 1280, height: 800 };
const dirEntry = (name: string, ...children: Entry[]): Entry => ({ name, type: "directory", children: [...children].sort((a, b) => (a.name < b.name ? -1 : 1)) });
const fileEntry = (name: string): Entry => ({ name, type: "file", size: 5 });
// Story v3/005 (Slice 10): the layout's city is a view and the snapshot of its `knowledge` area, as the page gives it (the fixtures' folders are listed in the snapshot contract's order).
const cityOf = (view: ObservationView) => ({ view, snapshot: snapshotOf(view.areas[0]!.view, "pending", { declared: null, bundled: null }), onOpen: idle });
const cityView = (fundamental: Entry | undefined, showTree = true): ObservationView => ({
  status: "Current", possiblyOutOfDate: undefined, showTree, activity: [],
  areas: [{ name: "knowledge", view: { presence: "present", node: dirEntry("knowledge", ...(fundamental === undefined ? [] : [fundamental])) } }],
});
const todays = (): Entry => dirEntry("fundamental", fileEntry("README.md"), dirEntry("methodology", fileEntry("a.md")), dirEntry("product", fileEntry("b.md")), dirEntry("technical", fileEntry("c.md")), dirEntry("testing", fileEntry("d.md")));
const cityLayout = (fundamental: Entry | undefined, over: NonNullable<Parameters<typeof layout>[0]> = {}, showTree = true): string =>
  layout({ viewport, city: cityOf(cityView(fundamental, showTree)), ...over });
const sceneOf = (markup: string): string => /<div class="world-layer world-layer-live"[^>]*>([\s\S]*?)<\/svg><\/div>/.exec(markup)?.[1] ?? "";
const namesIn = (scene: string): string[] => [...scene.matchAll(/data-role="(?:folder|file)"[^>]*data-name="([^"]*)"/g)].map((m) => m[1]!);

describe("the city in the world (Story v2/008, VC-06)", () => {
  it("draws the sign and, of the root level, only entries that are observed: today's Fundamental, with no excerpt, count or date", () => {
    const markup = cityLayout(todays());
    const scene = sceneOf(markup);
    expect(scene).toContain('data-role="sign"');
    expect(scene).toContain('data-object="city-sign"');
    expect(scene).toContain("FUNDAMENTAL");
    expect(scene).toContain("knowledge/fundamental");
    const drawn = namesIn(scene);
    expect(drawn.length).toBeGreaterThanOrEqual(3);
    for (const name of drawn) expect(["methodology", "product", "technical", "testing", "README.md"], name).toContain(name);
    expect(scene).not.toMatch(/Sample|Mock|MOCK|lorem/i);
    // the world's scene is hidden from assistive technology; the way back and the breadcrumbs are not inside that hidden group
    expect(markup).toMatch(/<g aria-hidden="true"><g class="w-scene"/);
  });

  it("names the path in the breadcrumbs, the first chip being the city in view, with one sign in the scene and the journey as a control of the list (Story v2/009: two cities)", () => {
    const markup = cityLayout(todays());
    expect(markup).toContain('<nav aria-label="Folder path"');
    expect(markup).toMatch(/aria-current="location"[^>]*>Fundamental<|>Fundamental<\/button>/);
    expect(markup.match(/data-role="sign"/g)).toHaveLength(1);
    // the other city is reached by the approved journey, and for the keyboard and assistive technology by one control of the list; it draws no second sign and no ONGOING word in the scene
    expect(markup).toContain(">Ongoing, the other city: go there<");
    expect(sceneOf(markup)).not.toMatch(/ONGOING|Ongoing/);
  });

  it("draws no project object when no city can be drawn (before any state, absent Fundamental), and the open country stays", () => {
    for (const markup of [cityLayout(todays(), {}, false), cityLayout(undefined), cityLayout({ name: "fundamental", type: "symbolic" })]) {
      const scene = sceneOf(markup);
      expect(scene).toContain("w-scene");
      expect(scene).not.toMatch(/data-role="(?:sign|folder|file)"/);
    }
  });

  it("states an unreadable observation tower in the caption, in words, and says nothing when nothing needs saying", () => {
    const locked: Entry = { name: "show-runners", type: "directory", unreadable: true };
    expect(cityLayout(dirEntry("fundamental", locked, dirEntry("a", fileEntry("a.md"))))).toMatch(/<div class="world-caption" role="status" aria-live="polite"><p>show-runners: contents not readable\.<\/p><\/div>/);
    expect(cityLayout(todays())).not.toContain("world-caption");
    expect(cityLayout(dirEntry("fundamental"))).toContain("knowledge/fundamental has no entries.");
  });

  it("leaves the planet, the sign and the first level's bases uncovered at 1280 by 800: the document window opens at the right, beyond the buildings' tips, and nothing else stands over the cities by default", () => {
    const documentRule = /<aside class="fw world-window world-document"[^>]*style="([^"]*)"/.exec(cityLayout(todays(), { documentModel: open }))?.[1] ?? "";
    expect(Number(/left:([\d.]+)px/.exec(documentRule)?.[1])).toBeGreaterThanOrEqual(approved.layout.edge + viewport.width * 0.25);
    expect(cityLayout(todays())).not.toContain("world-window");
  });

  it("keeps every capability region a sibling of the world: the identity, the connection, the theme, the season, the observed view, the cloud and the document window", () => {
    const markup = cityLayout(todays(), { documentModel: open });
    const scene = sceneOf(markup);
    for (const region of ['class="world-observation-status"', "world-document", 'aria-label="Open terminal"']) {
      expect(markup, region).toContain(region);
      expect(scene, region).not.toContain(region);
    }
  });
});


// ---- Story v2/008, slice 2 (plan VC-06, the status parts: FR-021, FR-022, FR-025; AC-022, AC-023, AC-026) ---------------------------------------------------------------------------

const withStatus = (over: Partial<ObservationView>, fundamental: Entry | null = todays()): string =>
  layout({ viewport, city: cityOf({ ...cityView(fundamental ?? undefined), ...over }) });
const captionOf = (markup: string): string => /<div class="world-caption"[^>]*>([\s\S]*?)<\/div>/.exec(markup)?.[1]?.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " ").trim() ?? "";

describe("the world says what it knows about the project and the connection (Story v2/008, VC-06 status)", () => {
  it("before any state and while scanning: the page's sentence, and no project object", () => {
    for (const status of ["Waiting for Studio…", "Reading the project's knowledge folder…"]) {
      const markup = withStatus({ status, showTree: false });
      expect(captionOf(markup)).toBe(status);
      expect(sceneOf(markup)).not.toMatch(/data-role="(?:sign|folder|file)"/);
    }
  });

  it("when the observation is unavailable: the reason, and no project object", () => {
    const status = "Project unavailable: the project folder is no longer the one Studio was started for";
    const markup = withStatus({ status, showTree: false });
    expect(captionOf(markup)).toBe(status);
    expect(sceneOf(markup)).not.toMatch(/data-role="(?:sign|folder|file)"/);
  });

  it("when the state may be out of date: the last state is drawn and labelled in words", () => {
    const markup = withStatus({ possiblyOutOfDate: "Studio has stopped. This is the last state it reported, not a live view." });
    expect(captionOf(markup)).toBe("Possibly out of date. Studio has stopped. This is the last state it reported, not a live view.");
    expect(sceneOf(markup)).toContain('data-role="sign"');
  });

  it("when no city can be drawn: the open country and the reason for the city in view (Ongoing, the opening city), never an empty city", () => {
    const markup = withStatus({}, null);
    expect(captionOf(markup)).toBe("No Ongoing city: knowledge/ongoing is absent.");
    expect(sceneOf(markup)).not.toMatch(/data-role="(?:sign|folder|file)"/);
    // the journey still reaches Fundamental's place, which is open country with its own reason (FR-003)
    expect(markup).toContain(">Fundamental, the other city: go there<");
  });

  it("when Fundamental is read and empty: the sign alone, with its words", () => {
    const markup = withStatus({}, dirEntry("fundamental"));
    expect(captionOf(markup)).toBe("knowledge/fundamental has no entries.");
    expect(sceneOf(markup)).toContain('data-role="sign"');
    expect(namesIn(sceneOf(markup))).toEqual([]);
  });
});

// ---- Story v2/008, slice 3 (plan VC-06 list and focus structure, VC-12; FR-006, FR-014; AC-016, NFR-3) --------------------------------------------------------------------------

describe("every way to operate: the level list and its focused-entry chip (Story v2/008, PD-7, DEP-2)", () => {
  const hostile = "a\u202Eb.md";
  // drawn lazily: the stand-in for the canvas is installed by `beforeAll`, which runs after this block is collected
  let drawn: string | undefined;
  const markup = (): string => (drawn ??= cityLayout(dirEntry("fundamental", fileEntry("README.md"), dirEntry("methodology", fileEntry("a.md")), dirEntry("empty"), fileEntry(hostile))));
  const list = (): string => /<ul class="world-levels"[\s\S]*?<\/ul>/.exec(markup())?.[0] ?? "";

  it("lists the entries of the level as native buttons, one tab stop with a roving focus, each named by its full display name, kind and state in words", () => {
    expect(list()).toContain('aria-label="Entries in Fundamental"');
    // the four entries and, first at Fundamental's root, the control for the journey to the other city (Story v2/009, FR-026)
    expect(list().match(/<button type="button" class="world-level"/g)).toHaveLength(5);
    expect(list().match(/tabindex="0"/g)).toHaveLength(1);
    expect(list().match(/tabindex="-1"/g)).toHaveLength(4);
    expect(list()).toContain(">Ongoing, the other city: go there<");
    expect(list()).toContain(">methodology, folder<");
    expect(list()).toContain(">empty, folder, empty<");
    expect(list()).toContain(">README.md, document<");
    // a name with a direction override is shown with the replacement character, in full, and nothing else of the page is reordered
    expect(list()).toContain(">a\uFFFDb.md, document<");
    expect(list()).not.toContain("\u202E");
  });

  it("is outside the scene's hidden drawing, so it is exposed to assistive technology once, and the scene is hidden", () => {
    expect(sceneOf(markup())).not.toContain("world-levels");
    expect(markup()).toMatch(/<g aria-hidden="true"><g class="w-scene"/);
    expect(markup().indexOf('class="world-notes"')).toBeGreaterThan(markup().indexOf("</svg>"));
    expect(markup().indexOf('class="world-levels"')).toBeGreaterThan(markup().indexOf('class="world-notes"'));
  });

  it("lists no entry when there is nothing to list (no city, or a city with no entries): only the control for the journey to the other city (Story v2/009)", () => {
    for (const markup of [cityLayout(undefined), cityLayout(dirEntry("fundamental"))]) {
      const only = /<ul class="world-levels"[\s\S]*?<\/ul>/.exec(markup)?.[0] ?? "";
      expect(only.match(/<button type="button" class="world-level"/g)).toHaveLength(1);
      expect(only).toMatch(/the other city: go there</);
    }
  });

  it("styles the caption and the focused chip with the chip tokens already checked at 4.5 to 1 in both themes, hides every other entry, and gives the chip a visible outline", () => {
    const css = readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../packages/presentation/src/world/world.css"), "utf8");
    const rule = (selector: string): string => new RegExp(`^${selector.replace(/[.:]/g, "\\$&")} \\{([^}]*)\\}`, "m").exec(css)?.[1] ?? "";
    for (const selector of [".world-caption", ".world-level:focus"]) {
      expect(rule(selector), selector).toContain("var(--chip-bg)");
      expect(rule(selector), selector).toContain("var(--chip-text)");
    }
    expect(rule(".world-level:focus")).toMatch(/outline: 0\.125rem solid var\(--chip-text\)/);
    expect(rule(".world-level")).toMatch(/clip-path: inset\(50%\)/);
    expect(rule(".world-level:focus")).toContain("clip-path: none");
    // the tokens' own contrast (chip text on the chip background, at least 4.5 to 1 in both themes) is asserted once, in `world/chrome.test.tsx`; the rules above use exactly those tokens
  });
});
