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
import { ThemeControl } from "../../src/page/documents/ThemeControl.js";
import { initialObservation, viewOf, type ObservationView } from "../../src/page/observation";
import { RESTART_TEXT, initialTerminals, unavailableText, type TerminalsModel } from "../../src/page/terminal/terminals.js";
import { TerminalArea } from "../../src/page/terminal/TerminalArea.js";
import { ProjectState } from "../../src/page/tree";
import { WorldLayout, type WorldLayoutProps } from "../../src/page/WorldLayout.js";
import { WorldBoundary, cloudStyleOf, pastelIsometric, paletteOf, type Theme } from "../../src/page/world/index.js";
import { contrast } from "../../src/page/terminal/palette.js";

// Story v2/007, slice 2 (VC-10 to VC-13; FR-012 to FR-019, FR-024; AC-011 to AC-018, AC-024): the Studio page's composition, rendered statically with fixtures. This checks
// structure and words, not browser behavior; the browser checks are the Product Owner's scenarios SC-001, SC-002, SC-004 and SC-005.

beforeAll(() => {
  // measuring text draws on a canvas in a browser; here a stand-in without one (the world draws no label in Studio, so this is only a safeguard)
  (globalThis as { document?: unknown }).document ??= { createElement: () => ({ getContext: () => null }) };
});

const view = { width: 1440, height: 900 };
const open: WorkspaceModel = { phase: "loading", path: "knowledge/a.md", refusal: undefined, session: undefined, mode: "preview", anchor: undefined, anchorMissing: false, position: undefined, stayed: undefined, linkNote: undefined };
const noActions = { onMode: () => undefined, onEdit: () => undefined, onSaveNow: () => undefined, onComposition: () => undefined, onKeepMine: () => undefined, onUseDisk: () => undefined, onRecreate: () => undefined, onCheck: () => undefined, onDismissStay: () => undefined, onClearDiscarded: () => undefined, linkView: () => ({ kind: "unchecked" as const }) };
const idle = (): void => undefined;
const areaActions = { onNew: idle, onSelect: idle, onClose: idle, onConfirm: idle, onCancel: idle, onTabKey: idle };

const layout = (over: Partial<WorldLayoutProps> & { state?: ConnectionState; terminals?: TerminalsModel; documentModel?: WorkspaceModel | undefined } = {}): string => {
  const terminals = over.terminals ?? { ...initialTerminals(), access: "ready" as const, live: true };
  const documentModel = "documentModel" in over ? over.documentModel : undefined;
  return renderToStaticMarkup(
    <WorldLayout
      theme="system"
      identity={<ProjectIdentity name="my project" root="/work/my project" />}
      connection={<ConnectionStatus state={over.state ?? "connected"} />}
      themeControl={<ThemeControl theme="system" onChange={idle} remembered />}
      knowledge={<ProjectState view={viewOf(initialObservation(), over.state ?? "connected")} onOpen={idle} />}
      document={documentModel === undefined ? undefined : <DocumentWorkspace model={documentModel} actions={noActions} />}
      documentPath={documentModel?.path}
      onCloseDocument={idle}
      terminal={{ model: terminals, area: <TerminalArea model={terminals} actions={areaActions} />, onNew: idle, onCloseSelected: () => false }}
      viewport={view}
      {...over}
    />,
  );
};
const worldLayerOf = (markup: string): string => /<div class="world-layer" aria-hidden="true">([\s\S]*?)<\/svg><\/div>/.exec(markup)?.[1] ?? "";

describe("the composition (VC-10; FR-012, FR-015, FR-018, BR-7)", () => {
  it("shows the project's name and root, the connection state in words, the theme control and the season switch", () => {
    const markup = layout();
    expect(markup).toContain("<h1>my project</h1>");
    expect(markup).toContain("<code>/work/my project</code>");
    expect(markup).toContain(`>${STATUS_TEXT.connected}<`);
    expect(markup).toContain('role="radiogroup" aria-label="Theme"');
    expect(markup).toContain('role="group" aria-label="Season"');
  });

  it("says every connection state in its words, among them that Studio has stopped", () => {
    for (const state of ["connecting", "connected", "disconnected", "stopped", "gave-up"] as const) {
      const markup = layout({ state });
      expect(markup, state).toContain(`data-state="${state}"`);
      expect(markup, state).toContain(STATUS_TEXT[state].replace(/`/g, "`"));
    }
    expect(STATUS_TEXT.stopped).toMatch(/^Studio has stopped/);
  });

  it("holds the observed view, with its status words and the way to open a document, in a window named Knowledge that has no close control", () => {
    const markup = layout();
    const knowledge = /<aside class="fw world-window world-knowledge"[\s\S]*?<\/aside>/.exec(markup)?.[0] ?? "";
    expect(knowledge).toContain('aria-label="Knowledge"');
    expect(knowledge).toContain('aria-label="Project state"');
    expect(knowledge).not.toContain("Close");
    expect(knowledge).toContain(EMPTY_WORKSPACE_TEXT);
    const withFile: ObservationView = { status: "Current", possiblyOutOfDate: undefined, showTree: true, areas: [{ name: "knowledge", view: { presence: "present", node: { name: "knowledge", type: "directory", children: [{ name: "a.md", type: "file", size: 3 }] } } }], activity: [] };
    expect(layout({ knowledge: <ProjectState view={withFile} onOpen={idle} /> })).toContain('class="name open-entry"');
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
  });

  it("puts the terminal behind the placeholder cloud, with the permission notice word for word in its caption, whenever a terminal can be opened", () => {
    for (const access of ["ready", "unknown"] as const) {
      const markup = layout({ terminals: { ...initialTerminals(), access, live: access === "ready" } });
      expect(markup).toContain('aria-label="Open terminal"');
      expect(markup).not.toMatch(/aria-label="Open terminal"[^>]*disabled/);
      expect(markup).toContain(`<p class="cloud-caption" data-notice="terminal"`);
      expect(markup.replace(/&#x27;/g, "'").replace(/&quot;/g, '"')).toContain(TERMINAL_NOTICE);
    }
  });

  it("disables the placeholder and says why in words when terminals are unavailable or the page must be restarted", () => {
    const unavailable = layout({ terminals: { ...initialTerminals(), access: "unavailable", reason: "platform" } });
    expect(unavailable).toMatch(/aria-label="Open terminal"[^>]*disabled|disabled=""[^>]*aria-label="Open terminal"/);
    expect(unavailable.replace(/&#x27;/g, "'")).toContain(unavailableText("platform"));
    const restart = layout({ terminals: { ...initialTerminals(), access: "needs-restart" } });
    expect(restart.replace(/&#x27;/g, "'").replace(/`/g, "`")).toContain(RESTART_TEXT.replace(/`/g, "`"));
  });

  it("draws nothing for the project in the world, and has no tuning control, time-of-day slider, index link, mock label or sample text", () => {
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
    for (const region of ['aria-label="Knowledge"', 'aria-label="Document"', 'aria-label="Open terminal"', 'aria-label="Theme"', 'aria-label="Season"', "world-identity", "world-connection", "cloud-caption"]) {
      expect(markup, region).toContain(region);
      expect(world, region).not.toContain(region);
    }
  });
});

describe("accessibility and contrast of Studio's presentation (VC-12; FR-024)", () => {
  it("names the placeholder, the windows and the close control, and uses native controls", () => {
    const markup = layout({ documentModel: open });
    expect(markup).toMatch(/<button type="button" class="tc-button" aria-label="Open terminal"/);
    expect(markup.match(/role="complementary" aria-label="[^"]+"/g)).toEqual(expect.arrayContaining(['role="complementary" aria-label="Knowledge"', 'role="complementary" aria-label="Document"']));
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
    expect(app.match(/documents\?*\.setTheme|documents\.setTheme/g)).toHaveLength(1); // the theme is still the one thing the page remembers, and only as before
  });
});
