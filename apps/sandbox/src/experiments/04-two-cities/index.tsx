import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import type { ExperimentMeta } from "../../shell/types.js";
import {
  Breadcrumbs, BackRoads, BackSigns, Cloud, Scene, SeasonSwitch, WorldBoundary, approved, clampRect, cloudStyleOf, defaultTransition, easingNames,
  mixValue, phaseOf, planetOf, skyAt, terminalStyleOf, useCloud, useNavigation, useResolvedTheme, useSeason, useWindowStack,
  type BackLevel, type Box, type CloudStyle, type EasingName, type ItemRole, type LayoutParams, type Limits, type Placed, type Rect, type Theme, type TransitionParams, type WorldObject,
} from "../../world.js";
import { capitalise } from "../03-world-layout/capitalise.js";
import { DocumentWindow, type DocumentMode } from "../03-world-layout/DocumentWindow.js";
import { sampleText } from "../03-world-layout/documents/samples.js";
import { fileById } from "../03-world-layout/folders.js";
import { defaultSkin } from "../03-world-layout/skins/index.js";
import { MockTerminal } from "../03-world-layout/terminal/MockTerminal.js";
import type { ShellEnv } from "../03-world-layout/terminal/mockShell.js";
import { FOCUS_ESCAPE_HELP, applyTheme, browserThemeHost } from "../03-world-layout/terminal/studioTerminal.js";
import { actionNotice, cities, levelEntries, levelKey, nodeIn, pathWithin, roleOf } from "./cities.js";
import { worldObjectOf } from "./symbolShapes.js";
import { classifyWorldEntry } from "./symbols.js";

export const meta: ExperimentMeta = {
  title: "Two cities, one planet",
  description: "Fundamental and Ongoing as two cities on ONE planet (each begins with an entrance sign; Studio opens in Ongoing); scrolling past the end of a city travels a long way along the surface to the other, never showing both; versions are headquarters whose hub document is a rocket or a satellite; Stories are skyscrapers built floor by floor as their stages complete; the terminal is a cloud you type inside",
};

// The Sandbox's COMPOSITION of the two-cities concept (Story v2/007): it feeds the visual foundation (`apps/studio/src/page/world/`, through `../../world.ts`) with the mock tree
// (cities.ts), the mock classification (symbols.ts, symbolShapes.ts) and the mock lifecycle data (stages.ts), and keeps everything that is experiment tooling: the tuning panel,
// the time-of-day slider, the mock action notices, the mock document and the mock shell. The state and the input of the world (the carousel, the planetary flip, the
// journey between the cities and its gesture guard) are the foundation's `useNavigation`; the season, the cloud's timing and every scripted motion are the foundation's too.

const ink = "#2b2b2b";
const faint = "#9a9a9a";
const mono = "ui-monospace, Menlo, Consolas, monospace";

interface Slider<K extends string> { key: K; label: string; min: number; max: number; step: number }
const layoutSliders: readonly Slider<keyof LayoutParams>[] = [
  { key: "edge", label: "Planet edge depth (px)", min: 30, max: 520, step: 5 },
  { key: "radius", label: "Planet radius (px)", min: 500, max: 5000, step: 50 },
  { key: "thickness", label: "Building thickness (px)", min: 20, max: 110, step: 1 },
  { key: "spacing", label: "Spacing along arc (px)", min: 30, max: 220, step: 1 },
  { key: "labelSize", label: "Label size (px)", min: 9, max: 24, step: 1 },
  { key: "poleLength", label: "Billboard pole length (px)", min: 10, max: 120, step: 1 },
  { key: "panelLength", label: "Billboard panel length (px)", min: 90, max: 420, step: 2 },
  { key: "panelThickness", label: "Billboard panel thickness (px)", min: 18, max: 70, step: 1 },
  { key: "fileMaxChars", label: "Billboard filename max characters", min: 8, max: 60, step: 1 },
];
const turnSliders: readonly Slider<Exclude<keyof TransitionParams, "easing">>[] = [
  { key: "rotation", label: "Planet rotation (deg)", min: 20, max: 130, step: 1 },
  { key: "perspective", label: "Depth cue (thickness by depth)", min: 0, max: 0.5, step: 0.01 },
  { key: "labelFade", label: "Label fade (deg from the limb)", min: 4, max: 45, step: 1 },
  { key: "longitudeStep", label: "Longitude lines every (deg, 0 off)", min: 0, max: 45, step: 1 },
];

const panelStyle: CSSProperties = {
  position: "fixed", bottom: 8, left: 8, zIndex: 1100, width: 250, boxSizing: "border-box", padding: "6px 10px 10px", background: "#fff",
  border: `1px solid ${faint}`, font: "12px/1.35 system-ui, sans-serif", color: ink, maxHeight: "calc(100vh - 60px)", overflow: "auto",
};

type ThemeChoice = Theme | "system" | "time";

/** What a level holds in the mock tree, or `undefined` when there is no such folder. */
const levelOf = (city: Parameters<typeof levelEntries>[0], path: readonly string[]) => (nodeIn(city, path) === undefined ? undefined : levelEntries(city, path));

/** The simulated scene failure (a Sandbox-only control, plan PI-2 (c)): drawing it throws, inside the same boundary Studio uses. */
function SimulatedSceneFailure(): never {
  throw new Error("Simulated scene failure (Sandbox-only control)");
}

export default function TwoCities() {
  const [params, setParams] = useState<LayoutParams>(approved.layout);
  const [turnParams, setTurnParams] = useState<TransitionParams>(defaultTransition);
  const [snap, setSnap] = useState(true);
  const [guides, setGuides] = useState(false);
  const [showRoad, setShowRoad] = useState(false);
  const [themeChoice, setThemeChoice] = useState<ThemeChoice>("light");
  const baseTheme = useResolvedTheme(themeChoice === "time" ? "light" : themeChoice);
  const [view, setView] = useState({ width: globalThis.innerWidth, height: globalThis.innerHeight });
  const [travelMs, setTravelMs] = useState<number>(approved.travelMs);
  const [threshold, setThreshold] = useState<number>(approved.threshold);
  const [rocketUnit, setRocketUnit] = useState<number>(approved.rocketUnit);
  const [simulateFailure, setSimulateFailure] = useState(false);
  const { season, choose: chooseSeason } = useSeason();

  // Time of day: the slider, and the hour shown, which eases toward it (Sandbox tuning: the production page has no such control).
  const [hour, setHour] = useState(12);
  const [hourShown, setHourShown] = useState(12);
  const hourShownRef = useRef(12);
  const hourRaf = useRef(0);
  useEffect(() => {
    cancelAnimationFrame(hourRaf.current);
    let last = performance.now();
    const tick = (now: number): void => {
      const dt = Math.min(100, now - last);
      last = now;
      const delta = hour - hourShownRef.current;
      hourShownRef.current = Math.abs(delta) < 0.004 ? hour : hourShownRef.current + delta * (1 - Math.exp(-dt / 170));
      setHourShown(hourShownRef.current);
      if (hourShownRef.current !== hour) hourRaf.current = requestAnimationFrame(tick);
    };
    hourRaf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(hourRaf.current);
  }, [hour]);
  const planet = planetOf(params, view);
  const sky = themeChoice === "time" ? skyAt(hourShown, view, planet) : undefined;
  const theme: Theme = sky === undefined ? baseTheme : sky.daylight >= 0.5 ? "light" : "dark";
  useEffect(() => applyTheme(browserThemeHost(), theme), [theme]);

  const nav = useNavigation({ levelOf, params, turnParams, view, snap, travelMs, threshold });
  const { city, path, turn, selectedId, turning, travelling } = nav;
  const navRef = useRef(nav);
  navRef.current = nav;

  // a mocked action only ever shows this notice for a few seconds
  const [notice, setNotice] = useState<string | null>(null);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const showNotice = useCallback((text: string) => {
    setNotice(text);
    clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(null), 4200);
  }, []);
  useEffect(() => () => clearTimeout(noticeTimer.current), []);

  const [openFileId, setOpenFileId] = useState<string | null>(null);
  const [docMode, setDocMode] = useState<DocumentMode>("preview");
  const [docWidth, setDocWidth] = useState<number>(approved.windows.documentWidthPercent);
  const [docRect, setDocRect] = useState<Rect | null>(null);
  const [termRect, setTermRect] = useState<Rect | null>(null);
  const stack = useWindowStack(["document", "terminal"]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  // The terminal cloud.
  const [cloudX, setCloudX] = useState<number>(approved.cloud.x);
  const [cloudY, setCloudY] = useState<number>(approved.cloud.y);
  const [cloudWidth, setCloudWidth] = useState<number>(approved.cloud.width);
  const [cloudDuration, setCloudDuration] = useState<number>(approved.cloud.durationMs);
  const [fadeTop, setFadeTop] = useState<number>(approved.cloud.fadeTop);
  const [fadeBottom, setFadeBottom] = useState<number>(approved.cloud.fadeBottom);
  const cloudMotion = useCloud(cloudDuration);
  const cloudState = cloudMotion.state;
  const cloudButton = useRef<HTMLButtonElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = box.current;
    if (element === null) return;
    const observer = new ResizeObserver(([entry]) => { if (entry) setView({ width: entry.contentRect.width, height: entry.contentRect.height }); });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const update = (field: keyof LayoutParams, value: number | string | boolean): void => {
    const next = { ...params, [field]: value } as LayoutParams;
    if (field === "spacing") nav.rescale(next);
    setParams(next);
  };

  const openTerminal = (): void => {
    if (cloudMotion.phase() !== "idle") return;
    stack.raise("terminal");
    cloudMotion.open();
  };
  const closeTerminal = (): void => { cloudMotion.close(); };
  const closeTerminalRef = useRef(closeTerminal);
  closeTerminalRef.current = closeTerminal;
  const shellEnv = useRef<ShellEnv>({
    cwd: () => `/knowledge/${navRef.current.city}${navRef.current.path.map((name) => `/${name}`).join("")}`,
    list: () => {
      const folder = nodeIn(navRef.current.city, navRef.current.path);
      return { dirs: folder?.children.map((child) => child.name) ?? [], files: folder?.files.map((file) => file.name) ?? [] };
    },
    exit: () => closeTerminalRef.current(),
  }).current;
  const previousPhase = useRef(cloudState.phase);
  useEffect(() => {
    if (previousPhase.current === "closing" && cloudState.phase === "idle") cloudButton.current?.focus();
    previousPhase.current = cloudState.phase;
  }, [cloudState.phase]);

  // ---- what to draw -------------------------------------------------------------------------------------------------------------
  const skin = defaultSkin; // Pastel Isometric only, for now
  const chrome = skin.chrome[theme];
  const { buildings, spin, parallax } = nav.frame;
  const gaps = nav.frame.gaps;
  const cloud: CloudStyle = sky === undefined ? cloudStyleOf(chrome) : (mixValue(cloudStyleOf(skin.chrome.dark), cloudStyleOf(skin.chrome.light), sky.daylight) as CloudStyle);
  const term = sky === undefined ? terminalStyleOf(chrome) : (mixValue(terminalStyleOf(skin.chrome.dark), terminalStyleOf(skin.chrome.light), sky.daylight) as ReturnType<typeof terminalStyleOf>);
  const openFile = openFileId === null ? undefined : fileById(openFileId);

  const limits: Limits = approved.windows.documentLimits;
  const docDefault: Rect = { w: Math.min(900, Math.max(limits.minW, (view.width * docWidth) / 100)), h: view.height - 52 - 16, x: 0, y: 52 };
  docDefault.x = view.width - 16 - docDefault.w;
  const docRectNow = clampRect(docRect ?? docDefault, view, limits);
  const cloudBox: Box = { w: cloudWidth, h: cloudWidth * 0.5, x: 0, y: 0 };
  cloudBox.x = Math.min(Math.max(8, (view.width * cloudX) / 100 - cloudBox.w / 2), Math.max(8, view.width - 8 - cloudBox.w));
  cloudBox.y = Math.min(Math.max(44, (view.height * cloudY) / 100 - cloudBox.h / 2), Math.max(44, view.height - 8 - cloudBox.h));
  const cloudLimits: Limits = approved.windows.cloudLimits;
  const cw = Math.min(660, view.width - 16);
  const ch = Math.min(420, view.height - 24);
  const termDefault: Rect = { w: cw, h: ch, x: cloudBox.x + cloudBox.w / 2 - cw / 2, y: cloudBox.y - 8 };
  const termRectNow = clampRect(termRect ?? termDefault, view, cloudLimits);
  const docText = openFile === undefined ? "" : (drafts[openFile.id] ?? sampleText[openFile.sample]);
  const selected = buildings.find((b) => b.id === selectedId);
  const deg = (rad: number): number => (rad * 180) / Math.PI;
  const here = nodeIn(city, path);
  const names = [cities[city].name, ...(turn === null ? path : turn.to)].map(capitalise);
  // The way back: each level with a parent level has a road and a sign on the planet, placed by the same azimuth as its buildings, so
  // that during a flip they come over the limb (or sink behind it) with them.
  const parentOf = (levelPath: readonly string[]): string => (levelPath.length >= 2 ? levelPath[levelPath.length - 2]! : cities[city].name);
  const backLevels: BackLevel[] = [];
  if (turn === null) {
    if (path.length > 0) backLevels.push({ key: levelKey(city, path), az: 0, name: parentOf(path), active: true });
  } else {
    const u = turn.p * turn.phi;
    if (turn.from.length > 0) backLevels.push({ key: levelKey(city, turn.from), az: turn.dir * u, name: parentOf(turn.from), active: false });
    if (turn.to.length > 0) backLevels.push({ key: levelKey(city, turn.to), az: turn.dir * (u - turn.phi), name: parentOf(turn.to), active: false });
  }
  const backCtx = { theme, ...(sky === undefined ? {} : { sky }), season };
  const objectOf = (item: Placed): WorldObject | undefined => {
    try {
      return worldObjectOf(classifyWorldEntry(item), item);
    } catch {
      return undefined;
    }
  };
  const roleOfItem = (item: Placed): ItemRole => roleOf(item);
  return (
    <div ref={box} style={{ position: "fixed", inset: 0, background: "#f3f3f3", overflow: "hidden" }}>
      <svg
        width="100%" height="100%" style={{ display: "block", cursor: "grab", touchAction: "none", userSelect: "none" }}
        onWheel={nav.handlers.onWheel}
        onPointerDown={nav.handlers.onPointerDown}
        onPointerMoveCapture={nav.handlers.onPointerMoveCapture}
        onPointerMove={nav.handlers.onPointerMove}
        onPointerUp={nav.handlers.onPointerUp}
        onPointerCancel={nav.handlers.onPointerUp}
      >
        <WorldBoundary key={simulateFailure ? "failed" : "ok"}>
          {simulateFailure ? <SimulatedSceneFailure /> : null}
          <Scene
            skin={skin}
            ctx={{ theme, ...(sky === undefined ? {} : { sky }), season, view, planet, params, offset: parallax * 2.2, spin, longitudeStep: (turnParams.longitudeStep * Math.PI) / 180, buildings, gaps, selectedId, openFileId }}
            interactive={!turning && !travelling}
            rocketUnit={rocketUnit}
            objectOf={objectOf}
            roleOf={roleOfItem}
            ground={<BackRoads ctx={backCtx} planet={planet} levels={showRoad ? backLevels : []} />}
            onHover={(b) => nav.hover(b.id)}
            onOpen={(b) => {
              if (!nav.canActivate()) return;
              const role = roleOf(b);
              if (role === "sign") return;
              if (role === "action") { showNotice(actionNotice(b.id)); return; } // a mocked action: a notice, never a command
              if (classifyWorldEntry(b).kind === "file") return; // a file that is not Markdown has no document to show
              if (b.kind === "file") { setOpenFileId(b.id); stack.raise("document"); }
              else if (!b.empty) nav.go(pathWithin(city, b.id));
            }}
          />
          <BackSigns
            ctx={backCtx}
            planet={planet}
            levels={backLevels}
            disabled={turning || travelling}
            onBack={() => { if (!nav.busy()) nav.go(path.slice(0, -1)); }}
          />
        </WorldBoundary>
        {guides ? (
          <g style={{ pointerEvents: "none" }} stroke="#555" fill="#222" opacity="0.8">
            <line x1="0" y1={planet.cy} x2={view.width} y2={planet.cy} strokeDasharray="4 4" />
            {buildings.map((b) => (
              <g key={b.id}>
                <line x1={planet.cx} y1={planet.cy} x2={b.tip.x} y2={b.tip.y} strokeDasharray="2 4" />
                <text x={b.base.x - 28} y={b.base.y + 4} textAnchor="end" fontFamily={mono} fontSize="10" stroke="none">{String(b.index + 1).padStart(2, "0")} {Math.round(deg(b.angle))}°</text>
              </g>
            ))}
          </g>
        ) : null}
      </svg>

      {notice === null ? null : (
        <div role="status" style={{ position: "fixed", left: "50%", bottom: 22, transform: "translateX(-50%)", zIndex: 1200, maxWidth: "min(560px, 90vw)", padding: "10px 16px", borderRadius: 14, background: chrome.chipBackground, color: chrome.chipText, border: `1px solid ${chrome.chipBorder}`, boxShadow: chrome.shadow, font: `600 13px/1.35 ${chrome.font}` }}>{notice}</div>
      )}

      <SeasonSwitch chrome={chrome} value={typeof season === "string" ? season : season.to} onChange={chooseSeason} />
      <Breadcrumbs chrome={chrome} names={names} disabled={turning || travelling} onNavigate={(depth) => nav.go(path.slice(0, depth))} />

      <Cloud
        cloud={cloud}
        term={term}
        box={cloudBox}
        rect={termRectNow}
        onRect={setTermRect}
        phase={cloudState.phase}
        p={cloudState.p}
        view={view}
        limits={cloudLimits}
        scheme={theme}
        z={stack.z("terminal")}
        fadeTop={fadeTop}
        fadeBottom={fadeBottom}
        label="Terminal (mock)"
        bodyTitle={FOCUS_ESCAPE_HELP}
        watermark="MOCK"
        closeRef={closeRef}
        onOpen={openTerminal}
        onClose={closeTerminal}
        onRaise={() => stack.raise("terminal")}
        buttonRef={cloudButton}
      >
        <MockTerminal env={shellEnv} onFocusEscape={() => closeRef.current?.focus()} />
      </Cloud>

      {openFile === undefined ? null : (
        <DocumentWindow
          style={chrome.document}
          fileId={openFile.id}
          name={openFile.name}
          text={docText}
          edited={drafts[openFile.id] !== undefined && drafts[openFile.id] !== sampleText[openFile.sample]}
          mode={docMode}
          rect={docRectNow}
          onRect={setDocRect}
          view={view}
          limits={limits}
          scheme={theme}
          z={stack.z("document")}
          onRaise={() => stack.raise("document")}
          onMode={setDocMode}
          onText={(text) => setDrafts((all) => ({ ...all, [openFile.id]: text }))}
          onClose={() => setOpenFileId(null)}
        />
      )}

      <details open style={{ ...panelStyle, ...(theme === "dark" ? { background: "#1d1d22", color: "#e6e6ea", border: "1px solid #55555c", colorScheme: "dark" } : {}) }}>
        <summary style={{ cursor: "pointer", fontWeight: 600 }}>Two cities controls</summary>
        <div style={{ margin: "6px 0", fontFamily: mono, fontSize: 11 }}>
          <div>/knowledge/{city}{path.map((name) => `/${name}`).join("")} · {here?.children.length ?? 0} folders · {here?.files.length ?? 0} files</div>
          <div>{travelling ? "travelling between the cities…" : `selected: ${selected === undefined ? "none (hover an object)" : selected.name}`}</div>
        </div>
        <div style={{ fontWeight: 600, margin: "6px 0 2px" }}>Between the cities</div>
        <label style={{ display: "block", marginBottom: 4 }}>
          Journey length (ms): <b>{travelMs}</b>
          <input type="range" min={200} max={4000} step={50} value={travelMs} onChange={(event) => setTravelMs(Number(event.target.value))} style={{ width: "100%" }} />
        </label>
        <label style={{ display: "block", marginBottom: 4 }}>
          Push needed to cross (px of wheel or drag): <b>{threshold}</b>
          <input type="range" min={50} max={800} step={10} value={threshold} onChange={(event) => setThreshold(Number(event.target.value))} style={{ width: "100%" }} />
        </label>
        <label style={{ display: "block", marginBottom: 4 }}><input type="checkbox" checked={showRoad} onChange={(event) => setShowRoad(event.target.checked)} /> show the road (off: only the back sign)</label>
        <div style={{ color: "#777", marginBottom: 4 }}>Rocket size: <b>{rocketUnit.toFixed(2)}</b></div>
        <input type="range" min={0.4} max={1.3} step={0.05} value={rocketUnit} onChange={(event) => setRocketUnit(Number(event.target.value))} style={{ width: "100%" }} />
        <div style={{ fontWeight: 600, margin: "6px 0 2px" }}>Planetary turn (entering a folder)</div>
        {turnSliders.map(({ key: field, label, min, max, step }) => (
          <label key={field} style={{ display: "block", marginBottom: 4 }}>
            {label}: <b>{turnParams[field]}</b>
            <input type="range" min={min} max={max} step={step} value={turnParams[field]} onChange={(event) => setTurnParams({ ...turnParams, [field]: Number(event.target.value) })} style={{ width: "100%" }} />
          </label>
        ))}
        <label style={{ display: "block", marginBottom: 6 }}>
          Easing{" "}
          <select value={turnParams.easing} onChange={(event) => setTurnParams({ ...turnParams, easing: event.target.value as EasingName })}>
            {easingNames.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
        </label>
        <div style={{ fontWeight: 600, margin: "8px 0 2px" }}>Document window</div>
        <label style={{ display: "block", marginBottom: 4 }}>
          Width (% of the viewport): <b>{docWidth}</b>
          <input type="range" min={25} max={70} step={1} value={docWidth} onChange={(event) => { setDocWidth(Number(event.target.value)); setDocRect(null); }} style={{ width: "100%" }} />
        </label>
        <button type="button" onClick={() => { setDocRect(null); setTermRect(null); }} style={{ marginBottom: 4 }}>reset window and cloud sizes</button>
        <div style={{ fontWeight: 600, margin: "8px 0 2px" }}>Terminal cloud</div>
        {([
          ["Transformation duration (ms)", cloudDuration, setCloudDuration, 150, 2500, 25],
          ["Placeholder position, from the left (%)", cloudX, setCloudX, 10, 90, 1],
          ["Placeholder position, from the top (%)", cloudY, setCloudY, 4, 40, 1],
          ["Placeholder width (px)", cloudWidth, setCloudWidth, 80, 260, 2],
          ["Text fade at the top (px)", fadeTop, setFadeTop, 0, 80, 1],
          ["Text fade at the bottom (px)", fadeBottom, setFadeBottom, 0, 40, 1],
        ] as const).map(([label, value, set, min, max, stepSize]) => (
          <label key={label} style={{ display: "block", marginBottom: 4 }}>
            {label}: <b>{value}</b>
            <input type="range" min={min} max={max} step={stepSize} value={value} onChange={(event) => set(Number(event.target.value))} style={{ width: "100%" }} />
          </label>
        ))}
        <div style={{ fontWeight: 600, margin: "8px 0 2px" }}>Layout</div>
        {layoutSliders.map(({ key: field, label, min, max, step: stepSize }) => (
          <label key={field} style={{ display: "block", marginBottom: 4 }}>
            {label}: <b>{params[field] as number}</b>
            <input type="range" min={min} max={max} step={stepSize} value={params[field] as number} onChange={(event) => update(field, Number(event.target.value))} style={{ width: "100%" }} />
          </label>
        ))}
        <label style={{ display: "block", marginBottom: 6 }}>
          Theme{" "}
          <select value={themeChoice} onChange={(event) => setThemeChoice(event.target.value as ThemeChoice)}>
            <option value="light">light</option>
            <option value="dark">dark</option>
            <option value="system">system ({baseTheme})</option>
            <option value="time">time of day (slider)</option>
          </select>
        </label>
        <label style={{ display: "block", marginBottom: 6 }}>
          Time of day: <b>{String(hour % 24).padStart(2, "0")}:00</b> · {phaseOf(hour)}
          <input type="range" min={0} max={24} step={1} value={hour} onChange={(event) => { setHour(Number(event.target.value)); setThemeChoice("time"); }} style={{ width: "100%" }} />
          <span style={{ color: "#888" }}>moving it switches the theme to "time of day"</span>
        </label>
        <label style={{ display: "block" }}><input type="checkbox" checked={snap} onChange={(event) => setSnap(event.target.checked)} /> snap the nearest item to the middle</label>
        <label style={{ display: "block" }}><input type="checkbox" checked={simulateFailure} onChange={(event) => setSimulateFailure(event.target.checked)} /> simulate a scene failure (the world disappears, the windows stay)</label>
        <label style={{ display: "block" }}><input type="checkbox" checked={guides} onChange={(event) => setGuides(event.target.checked)} /> show guides (axis, radials, angles)</label>
        <button type="button" onClick={() => { setParams(approved.layout); setTurnParams(defaultTransition); setTravelMs(approved.travelMs); setThreshold(approved.threshold); setRocketUnit(approved.rocketUnit); }} style={{ marginTop: 6 }}>reset parameters</button>
        <div style={{ marginTop: 6, color: "#666" }}>
          Studio opens in <b>Ongoing</b>: its entrance sign, then the versions as buildings. Scroll (wheel, drag, ↑ ↓ Home End). At the end of a city, rest, then keep pushing (a second ↓ for the keys): the planet carries you a long way to the other city. A building with a door is entered by clicking it (the planet flips); a rocket (a version's hub document) or a billboard opens its document. The cloud in the sky is the terminal.
        </div>
      </details>
    </div>
  );
}
