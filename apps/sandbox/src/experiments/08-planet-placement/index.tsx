// EXPLORATION (not a Story stage, nothing approved): the planet placed anywhere round the screen. Today its centre lies far beyond the left
// border and only a shallow arc shows. The slider walks that centre round all four sides at the same distance outside the border; the planet's
// size stays as it is. A second slider brings the centre from today's distance right up to the border, so that more of the planet shows.
//
// The foundation lays the world out for a planet on the left. So the world is laid out that way and turned as a whole to the chosen place;
// the sky, sun and moon are drawn in screen coordinates, the loop of the sun and moon turned with the planet. Nothing of Studio changes.

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import type { ExperimentMeta } from "../../shell/types.js";
import {
  Scene, approved, celestial, maxOffset, offsetOf, paletteOf, pastelIsometric, place, placeGaps, planetOf, skyAt, still,
  type ItemRole, type Placed, type SceneContext, type SkyState, type Theme, type Viewport, type WorldObject, type WorldSkin,
} from "../../world.js";
import { levelEntries, roleOf, type CityId } from "../04-two-cities/cities.js";
import { worldObjectOf } from "../04-two-cities/symbolShapes.js";
import { classifyWorldEntry } from "../04-two-cities/symbols.js";
import { rootedSkin } from "../v2/010-visual-command-integration/rootedTrees.js";
import { presets, spotAt } from "./placement.js";

export const meta: ExperimentMeta = {
  title: "Planet placement",
  description: "Exploration: one slider walks the planet's centre round all four sides of the screen, another brings it closer to the border. Mock data only.",
};

const LEVELS: readonly { id: string; title: string; city: CityId; path: readonly string[] }[] = [
  { id: "ongoing", title: "Ongoing (where Studio opens)", city: "ongoing", path: [] },
  { id: "stories", title: "Ongoing / v2 / stories", city: "ongoing", path: ["v2", "stories"] },
  { id: "fundamental", title: "Fundamental", city: "fundamental", path: [] },
];

/** The foundation's own sky is left out of the turned world: it is drawn once, unturned, behind it. */
const worldOnly: WorldSkin = { ...rootedSkin, background: () => null };

export default function PlanetPlacement() {
  const [view, setView] = useState<Viewport>({ width: globalThis.innerWidth, height: globalThis.innerHeight });
  useEffect(() => {
    const on = () => setView({ width: globalThis.innerWidth, height: globalThis.innerHeight });
    globalThis.addEventListener("resize", on);
    return () => globalThis.removeEventListener("resize", on);
  }, []);
  const [walked, setWalked] = useState(0);
  const [nearer, setNearer] = useState(0); // px the centre has come in from where it stands today
  const [levelId, setLevel] = useState("ongoing");
  const [theme, setTheme] = useState<Theme>("light");
  const [upright, setUpright] = useState(true);
  const [panel, setPanel] = useState(true);
  const [hovered, setHovered] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState<number | null>(null);
  // the panel can be dragged by its title out of the way of whatever it covers
  const [moved, setMoved] = useState({ x: 0, y: 0 });
  const grip = useRef<{ x: number; y: number } | null>(null);

  const level = LEVELS.find((l) => l.id === levelId)!;
  const today = approved.layout.radius - approved.layout.edge; // how far outside the border the centre stands today
  const distance = today - nearer;
  // the planet keeps its size: with its centre nearer, the ground simply reaches further into the screen
  const params = { ...approved.layout, edge: approved.layout.radius - distance };
  const spot = spotAt(walked, view.width, view.height, distance);
  const degrees = (spot.turn * 180) / Math.PI;

  // the world as laid out for the left side, in a frame tall enough that the whole of any side of the screen is on it
  const frame: Viewport = { width: view.width, height: Math.ceil(2 * Math.hypot(view.width, view.height)) };
  const planet = planetOf(params, frame);
  const entries = levelEntries(level.city, level.path);
  const offset = Math.min(maxOffset(entries.length, params), Math.max(0, scrolled ?? offsetOf((entries.length - 1) / 2, params)));
  const placed = place(entries, params, frame, offset, still);
  const gaps = placeGaps(entries.length, params, frame, offset, still, `${levelId}-gap`);

  // the sun and the moon ride round the planet, so their loop turns with it; the clock is fixed for the experiment
  const c = Math.cos(spot.turn);
  const s = Math.sin(spot.turn);
  const loop: Viewport = { width: Math.abs(c) * view.width + Math.abs(s) * view.height, height: Math.abs(s) * view.width + Math.abs(c) * view.height };
  const unturned = skyAt(theme === "light" ? 13 : 22.5, loop, { cx: -distance, cy: loop.height / 2, r: params.radius });
  const onScreen = <P extends { x: number; y: number }>(p: P): P => ({
    ...p, x: view.width / 2 + c * (p.x - loop.width / 2) - s * (p.y - loop.height / 2), y: view.height / 2 + s * (p.x - loop.width / 2) + c * (p.y - loop.height / 2),
  });
  const sky: SkyState = { ...unturned, sun: onScreen(unturned.sun), moon: onScreen(unturned.moon), focus: onScreen(unturned.focus) };

  const base = { theme, params, offset, spin: 0, longitudeStep: 0, selectedId: hovered, openFileId: null };
  const skyContext: SceneContext = { ...base, sky, view, planet, buildings: [], gaps: [] };
  const context: SceneContext = { ...base, surface: level.city === "ongoing" ? 1 : 0, view: frame, planet, buildings: placed, gaps };
  const objectOf = (item: Placed): WorldObject | undefined => worldObjectOf(classifyWorldEntry(item), item);
  const roleOfItem = (item: Placed): ItemRole => roleOf(item);

  // lettering that the turn would leave upside down is turned the right way up, about its own middle
  const world = useRef<SVGGElement | null>(null);
  useLayoutEffect(() => {
    for (const text of world.current?.querySelectorAll("text") ?? []) {
      const added = text.getAttribute("data-flip") ?? "";
      const own = (text.getAttribute("transform") ?? "").replace(added, "");
      if (added !== "") { if (own === "") text.removeAttribute("transform"); else text.setAttribute("transform", own); text.removeAttribute("data-flip"); }
      const matrix = text.getCTM();
      if (!upright || matrix === null || matrix.a > -0.05) continue;
      const box = text.getBBox();
      const flip = ` rotate(180 ${(box.x + box.width / 2).toFixed(2)} ${(box.y + box.height / 2).toFixed(2)})`;
      text.setAttribute("transform", own + flip);
      text.setAttribute("data-flip", flip);
    }
  });

  const night = theme === "dark";
  const chrome = paletteOf(theme).chrome.document;
  const button: CSSProperties = { font: "12px system-ui, sans-serif", cursor: "pointer", borderRadius: 8, border: `1px solid ${chrome.frameBorder}`, background: chrome.bodyBackground, color: chrome.bodyText, padding: "4px 0" };
  const places = presets(view.width, view.height);
  // the little map: the screen, the walk of the centre, and where the centre is now, all to one scale
  const scale = 190 / (view.width + 2 * distance);
  const map = (x: number, y: number): [number, number] => [(x + distance) * scale, (y + distance) * scale];

  return (
    <div style={{ position: "fixed", inset: 0, overflow: "hidden", fontFamily: "system-ui, sans-serif" }}>
      <svg width="100%" height="100%" style={{ display: "block" }} onWheel={(e) => setScrolled(offset + e.deltaY + e.deltaX)}>
        <g style={{ pointerEvents: "none" }}>
          {pastelIsometric.background(skyContext)}
          {celestial(skyContext)}
        </g>
        <g ref={world} transform={`translate(${spot.cx.toFixed(1)} ${spot.cy.toFixed(1)}) rotate(${degrees.toFixed(2)}) translate(${(-planet.cx).toFixed(1)} ${(-planet.cy).toFixed(1)})`}>
          <Scene skin={worldOnly} ctx={context} interactive rocketUnit={approved.rocketUnit} objectOf={objectOf} roleOf={roleOfItem} onHover={(b) => setHovered(b.id)} onOpen={() => undefined} />
        </g>
      </svg>

      {/* the controls start in the middle of the screen, which the ground never reaches; tall buildings from the top or bottom can pass behind them */}
      <div style={{ position: "fixed", left: "50%", top: "50%", transform: `translate(calc(-50% + ${moved.x}px), calc(-50% + ${moved.y}px))`, width: panel ? 280 : "auto", maxHeight: "calc(100vh - 24px)", overflow: "auto", background: chrome.frameBackground, border: `1px solid ${chrome.frameBorder}`, borderRadius: 14, padding: "10px 14px", color: chrome.bodyText, colorScheme: theme, font: "12px/1.4 system-ui, sans-serif", boxShadow: chrome.frameShadow }}>
        <button type="button" onClick={() => setPanel((v) => !v)} aria-expanded={panel} style={{ ...button, float: "right", padding: "2px 8px" }}>{panel ? "hide" : `planet: ${spot.where}`}</button>
        {panel ? (
          <>
            <div style={{ fontWeight: 700, cursor: "move", userSelect: "none", touchAction: "none" }}
              onPointerDown={(e) => { grip.current = { x: e.clientX - moved.x, y: e.clientY - moved.y }; e.currentTarget.setPointerCapture(e.pointerId); }}
              onPointerMove={(e) => { if (grip.current !== null) setMoved({ x: e.clientX - grip.current.x, y: e.clientY - grip.current.y }); }}
              onPointerUp={() => { grip.current = null; }} onPointerCancel={() => { grip.current = null; }}>
              ⠿ Planet placement <span style={{ fontWeight: 400, color: chrome.muted }}>(drag me)</span>
            </div>
            <label style={{ display: "block", marginTop: 8 }}>
              Round the screen: <b>{spot.where}</b>
              <input type="range" min={0} max={1000} step={1} value={Math.round(walked * 1000) % 1001} onChange={(e) => setWalked(Number(e.target.value) / 1000)} style={{ width: "100%" }} />
            </label>
            <label style={{ display: "block", marginBottom: 8 }}>
              Centre to the border: <b>{distance} px</b>
              <input type="range" min={0} max={today} step={10} value={nearer} onChange={(e) => setNearer(Number(e.target.value))} style={{ width: "100%" }} />
              <span style={{ display: "flex", justifyContent: "space-between", color: chrome.muted }}><span>far (today)</span><span>on the border</span></span>
              <span style={{ display: "block", color: chrome.muted }}>ground reaches {params.edge} px into the screen</span>
            </label>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 4 }}>
              {[0, 1, 2, 3, -1, 4, 5, 6, 7].map((i) => (i < 0 ? <span key="middle" /> : <button key={places[i]!.name} type="button" style={button} onClick={() => setWalked(places[i]!.walked)}>{places[i]!.name}</button>))}
            </div>
            <svg width="190" height={(view.height + 2 * distance) * scale} style={{ display: "block", margin: "10px auto 2px", overflow: "visible" }} aria-hidden>
              <rect x="0" y="0" width="190" height={(view.height + 2 * distance) * scale} rx={distance * scale} fill="none" stroke={chrome.muted} strokeDasharray="3 3" />
              <rect x={map(0, 0)[0]} y={map(0, 0)[1]} width={view.width * scale} height={view.height * scale} fill={chrome.bodyBackground} stroke={chrome.bodyText} />
              <clipPath id="planet-map-screen"><rect x={map(0, 0)[0]} y={map(0, 0)[1]} width={view.width * scale} height={view.height * scale} /></clipPath>
              <circle cx={map(spot.cx, spot.cy)[0]} cy={map(spot.cx, spot.cy)[1]} r={params.radius * scale} fill="#9aa87a" opacity="0.8" clipPath="url(#planet-map-screen)" />
              <circle cx={map(spot.cx, spot.cy)[0]} cy={map(spot.cx, spot.cy)[1]} r="4" fill={chrome.accent} />
            </svg>
            <div style={{ color: chrome.muted, textAlign: "center" }}>centre {Math.round(spot.cx)}, {Math.round(spot.cy)} · turned {Math.round(degrees) % 360}°</div>
            <label style={{ display: "block", marginTop: 8 }}>On the planet
              <select value={levelId} onChange={(e) => { setLevel(e.target.value); setScrolled(null); }} style={{ display: "block", width: "100%" }}>{LEVELS.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}</select>
            </label>
            <label style={{ display: "block", marginTop: 6 }}><input type="checkbox" checked={upright} onChange={(e) => setUpright(e.target.checked)} /> keep lettering upright</label>
            <label style={{ display: "block" }}><input type="checkbox" checked={night} onChange={(e) => setTheme(e.target.checked ? "dark" : "light")} /> night</label>
            <div style={{ color: chrome.muted, marginTop: 6 }}>Scroll over the world to move along the surface.</div>
          </>
        ) : null}
      </div>
    </div>
  );
}
