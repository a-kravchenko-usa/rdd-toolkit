import { useEffect, useRef, useState, type CSSProperties } from "react";
import { sampleText } from "../documents/samples.js";
import { fileById } from "../folders.js";
import { ongoingRoot } from "../ongoing/data.js";
import type { ChromeStyle, Theme } from "../skin.js";
import type { SkyState } from "../sky.js";
import type { ShellEnv } from "../terminal/mockShell.js";
import { regionsOf } from "./layout.js";
import { MissionControls } from "./MissionControls.js";
import { modulesOf } from "./modules.js";
import { missionPaletteOf } from "./palette.js";
import { Panorama } from "./Panorama.js";
import { Ribbon } from "./Ribbon.js";
import type { MissionState } from "./useMission.js";
import { Workspace } from "./Workspace.js";
import { closeDoc, closeTerminal, isSplit, openDoc, openTerminal, setMode, setRatio, swapSides, toggleTerminal } from "./workspaceState.js";

// Ongoing 2 — Mission Control. Three horizontal regions that always fill the viewport: the panoramic window (the world outside, with the
// rocket and its version), the central working display (the editor area: a document and/or a terminal), and the navigation and operations
// ribbon (the current Ongoing directory as modules). The window and the ribbon take a share of the height; the display takes the rest.
//
// Hard cut: the page shows this INSTEAD of the world (the world stays mounted underneath, hidden, so coming back is exactly where you left it).
// There is no flight, no turn, no zoom.

export interface MissionControlProps {
  mission: MissionState;
  chrome: ChromeStyle;
  theme: Theme;
  sky: SkyState | undefined;
  themeChoice: string;
  onThemeChoice: (choice: string) => void;
  baseTheme: string;
  hour: number;
  onHour: (hour: number) => void;
  onReturn: () => void;
}

/** The viewport's height, kept current. */
function useViewHeight(): number {
  const [height, setHeight] = useState(globalThis.innerHeight);
  useEffect(() => {
    const update = (): void => setHeight(globalThis.innerHeight);
    globalThis.addEventListener("resize", update);
    return () => globalThis.removeEventListener("resize", update);
  }, []);
  return height;
}

export function MissionControl({ mission, chrome, theme, sky, themeChoice, onThemeChoice, baseTheme, hour, onHour, onReturn }: MissionControlProps) {
  const { layout, patch, reset, path, setPath, here, workspace, setWorkspace, drafts, setDrafts, controlsOpen, setControlsOpen } = mission;
  const viewHeight = useViewHeight();
  const regions = regionsOf(viewHeight, layout);
  const M = missionPaletteOf(theme, sky);
  const version = ongoingRoot.name;

  // The terminal's mock shell reads the ribbon's current directory fresh each time it answers.
  const latest = useRef({ here, path });
  latest.current = { here, path };
  const env = useRef<ShellEnv>({
    cwd: () => `/ongoing/${version}${latest.current.path.map((name) => `/${name}`).join("")}`,
    list: () => ({ dirs: latest.current.here.children.map((child) => child.name), files: latest.current.here.files.map((file) => file.name) }),
    exit: () => setWorkspace((state) => closeTerminal(state)),
  }).current;

  const file = workspace.doc === null ? undefined : fileById(workspace.doc.fileId);
  const doc = file === undefined ? null : { id: file.id, name: file.name, text: drafts[file.id] ?? sampleText[file.sample], edited: drafts[file.id] !== undefined && drafts[file.id] !== sampleText[file.sample] };

  const pill: CSSProperties = {
    position: "absolute", zIndex: 5, display: "flex", alignItems: "center", gap: 7, height: 28, padding: "0 13px", borderRadius: 14, cursor: "pointer",
    border: `1px solid ${chrome.chipBorder}`, boxShadow: chrome.shadow, background: chrome.chipBackground, color: chrome.chipText, font: `600 13px/1 ${chrome.font}`,
  };

  return (
    <div style={{ position: "fixed", inset: 0, display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gridTemplateRows: `${regions.window}px minmax(0, 1fr) ${regions.ribbon}px`, overflow: "hidden", background: M.wall }}>
      <header style={{ position: "relative", minHeight: 0 }}>
        <Panorama height={regions.window} theme={theme} sky={sky} version={version} />
        <button type="button" onClick={onReturn} title="Back to Fundamental (the planet)" aria-label="Return to Fundamental" style={{ ...pill, left: 10, top: 28 }}>
          <svg width="14" height="12" viewBox="0 0 14 12" aria-hidden><path d="M6 1L1 6l5 5M1 6h12" stroke={chrome.chipText} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
          Fundamental
        </button>
        <button type="button" aria-expanded={controlsOpen} onClick={() => setControlsOpen(!controlsOpen)} title="Proportions, module size, theme and time of day" style={{ ...pill, right: 12, top: 10, height: 26, fontSize: 12 }}>
          ⚙ {controlsOpen ? "Hide controls" : "Layout controls"}
        </button>
      </header>

      <main style={{ minHeight: 0 }}>
        <Workspace
          chrome={chrome}
          theme={theme}
          sky={sky}
          state={workspace}
          doc={doc}
          env={env}
          onMode={(mode) => setWorkspace((state) => setMode(state, mode))}
          onText={(text) => { if (file !== undefined) setDrafts((all) => ({ ...all, [file.id]: text })); }}
          onCloseDoc={() => setWorkspace((state) => closeDoc(state))}
          onOpenTerminal={() => setWorkspace((state) => openTerminal(state))}
          onCloseTerminal={() => setWorkspace((state) => closeTerminal(state))}
          onRatio={(ratio) => setWorkspace((state) => setRatio(state, ratio))}
        />
      </main>

      <footer style={{ minHeight: 0 }}>
        <Ribbon
          chrome={chrome}
          theme={theme}
          sky={sky}
          layout={layout}
          height={regions.ribbon}
          version={version}
          path={path}
          modules={modulesOf(here)}
          openFileId={workspace.doc?.fileId ?? null}
          terminalOpen={workspace.terminal}
          split={isSplit(workspace)}
          onEnter={(name) => setPath([...path, name])}
          onOpenDoc={(id) => setWorkspace((state) => openDoc(state, id))}
          onCrumb={(depth) => setPath(path.slice(0, depth))}
          onToggleTerminal={() => setWorkspace((state) => toggleTerminal(state))}
          onSwap={() => setWorkspace((state) => swapSides(state))}
        />
      </footer>

      {controlsOpen ? (
        <MissionControls
          layout={layout}
          onChange={patch}
          onReset={reset}
          regions={regions}
          viewHeight={viewHeight}
          dark={theme === "dark"}
          themeChoice={themeChoice}
          onThemeChoice={onThemeChoice}
          baseTheme={baseTheme}
          hour={hour}
          onHour={onHour}
          style={{ position: "absolute", right: 12, top: regions.window + 10, zIndex: 20, maxHeight: `calc(100vh - ${regions.window + 22}px)` }}
        />
      ) : null}
    </div>
  );
}
