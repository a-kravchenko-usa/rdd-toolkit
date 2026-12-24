import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { ExperimentMeta } from "../../../shell/types.js";
import { Scene, approved, cornerLayout, levelKey, pastelIsometric, skyAt, useNavigation, useOrientation, useViewportSize, withLabelSpot, type SceneContext, type WorldFolder, type WorldObject, type WorldSkin } from "./foundation.js";
import { KINDS } from "./banners.js";
import { nameSpot } from "./building.js";
import { BANNERS, SEVERAL, UNFITTING, type Case } from "./mock.js";
import { DONE, LATE, Named, Picture, Pictures, SITE, THEMES, count, draw, story, superstory, type Close, type Entry, type Theme } from "./picture.js";
import { Rejected } from "./rejected.js";
import { Checks, Remaining } from "./remaining.js";
import "./still.css";

// Story v3.1/005 Sandbox. "What is left": the hub object, the neutral building, the paused sign, the board and the letters, one finished proposal each. "Building and flag": the Superstory's building as
// decided. The city, and what was rejected. Mock only.

export const meta: ExperimentMeta = { title: "v3.1/005 Superstory in Studio", description: "the building with its flag, the hub object, the neutral building, the paused sign, the actions board and the letters (mock)" };

type Tab = "left" | "checks" | "building" | "city" | "rejected";
const TABS: readonly { id: Tab; name: string }[] = [{ id: "left", name: "What is left" }, { id: "building", name: "Building and flag" }, { id: "checks", name: "Checks of the banner" }, { id: "city", name: "In the city" }, { id: "rejected", name: "Rejected" }];

const ROW: readonly Entry[] = [
  story("001-first-screen", 18, DONE), superstory("002-snake-game", 20, count("2-4")), superstory("003-online-play", 22, count("7-12")), story("004-help-page", 20, SITE), superstory("005-sound", 21, count("999-999")), story("006-settings", 22, DONE),
];
const FLAG: Close = { share: 1, further: 36, across: 8, width: 150, height: 104 };
const one = (item: Case): readonly Entry[] => [superstory("004-snake-game", 20, item.story)];

const Building = () => (
  <>
    <Pictures title="In the row, at real size">{THEMES.map(({ theme }) => <Picture key={theme} entries={ROW} theme={theme} label="Stories and Superstories in a row" largest={26} />)}</Pictures>
    <h3 style={{ fontSize: 14, margin: "16px 0 0" }}>The flag with every icon and with long numbers</h3>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 684px)", gap: "4px 24px" }}>{[...BANNERS, { id: "large", title: "The longest number", story: count("999-999") }, ...UNFITTING].map((item) => (
      <div key={item.id}>
        <div style={{ margin: "8px 0 5px" }}>{item.title}</div>
        <div style={{ display: "flex", gap: 8 }}>{THEMES.map(({ theme }) => <Picture key={theme} entries={one(item)} theme={theme} label={item.title} largest={22} names={false} close={FLAG} scale={2.25} />)}</div>
      </div>
    ))}</div>
  </>
);

/** What was looked at and not chosen for the banner. */
const NOT_CHOSEN: Readonly<Record<(typeof KINDS)[number]["id"], Close>> = { A: { ...FLAG, share: 0.8, further: 0, across: 0 }, B: { ...FLAG, share: 0.7, further: 0, across: 14 }, D: { ...FLAG, share: 0.84, further: 0, across: 0 } };
const RejectedBanners = () => (
  <Pictures title="Banners not chosen on 2026-12-23">{KINDS.flatMap((kind) => THEMES.map(({ theme, name }) => (
    <Named key={`${kind.id}${theme}`} name={`${kind.id}. ${kind.name}, ${name.toLowerCase()}`}><Picture entries={[{ id: "004-snake-game", docs: 20, is: { as: "superstory", state: SEVERAL.story, banner: kind.id } }]} theme={theme} label={kind.name} largest={22} names={false} close={NOT_CHOSEN[kind.id]} scale={1.46} /></Named>
  )))}</Pictures>
);

// ---- in the city: the foundation's own scene, scroll and light ----------------------------------------------------------------------------------------------------------------------------

const CITY: readonly Entry[] = [
  story("001-first-screen", 9, DONE), superstory("002-sound", 16, count("7-12")), story("003-settings", 24, DONE), superstory("004-snake-game", 24, count("2-4")), { id: "005-old-game", docs: 18, is: { as: "neutral" } },
  story("006-help-page", 20, SITE), { id: "notes", docs: 9, is: { as: "folder" } }, superstory("007-online-play", 30, count("128-999")), story("008-late-story", 12, LATE), superstory("009-new-levels", 14, count("0-999")),
];
const ENTRIES: readonly WorldFolder[] = CITY.map(({ id, docs }) => ({ kind: "folder", id, name: id, docs, children: [], files: [{ kind: "file", id: `${id}/a.md`, name: "a.md" }] }));
const cityIs = (id: string): Entry["is"] | undefined => CITY.find((entry) => entry.id === id)?.is;
const objectOf = (id: string): WorldObject | undefined => { const is = cityIs(id); return is?.as === "story" ? { kind: "construction-site", stages: is.stages } : undefined; };

function City({ theme }: { theme: Theme }) {
  const view = useViewportSize();
  const nav = useNavigation({ levelOf: (_, path) => (path.length === 0 ? ENTRIES : undefined), params: approved.layout, turnParams: approved.turn, view, snap: true, travelMs: approved.travelMs, threshold: approved.threshold, feel: approved.feel, start: "ongoing", layout: cornerLayout });
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current) return;
    opened.current = true;
    nav.center(3, false);
  });
  const { buildings, gaps, spin, parallax, planet } = nav.frame;
  const surface = useOrientation(spin, parallax, planet.r, "root");
  const skin = useMemo((): WorldSkin => ({
    ...pastelIsometric,
    building: (b, ctx) => draw(cityIs(b.id) ?? { as: "folder" }, b, ctx),
    label: (b, ctx, text) => { const is = cityIs(b.id); return pastelIsometric.label(is?.as === "superstory" ? withLabelSpot(b, nameSpot(b, ctx)) : is?.as === "neutral" ? withLabelSpot(b, { across: -34, along: 0 }) : b, ctx, text); },
  }), []);
  const sky = skyAt(theme === "light" ? 13 : 23, view, planet);
  const ctx: SceneContext = { theme, season: "summer", sky, surface: 1, view, planet, params: approved.layout, offset: parallax * 2.2, spin, longitudeStep: (approved.turn.longitudeStep * Math.PI) / 180, buildings, gaps, selectedId: nav.selectedId, openFileId: null };
  return (
    <div style={{ position: "fixed", inset: 0 }} data-key={levelKey("ongoing", [])}>
      <svg width="100%" height="100%" style={{ display: "block", cursor: "grab", touchAction: "none", userSelect: "none" }} {...nav.handlers}>
        <Scene skin={skin} ctx={ctx} interactive={!nav.turning} surface={surface} objectOf={(item) => objectOf(item.id)} roleOf={() => "folder"} onHover={(item) => nav.hover(item.id)} onOpen={() => undefined} />
      </svg>
    </div>
  );
}

const button = (on: boolean): CSSProperties => ({ font: "inherit", padding: "4px 11px", borderRadius: 7, border: "1px solid #b9b0a8", background: on ? "#3d405b" : "#fff", color: on ? "#fff" : "#3d405b", cursor: "pointer" });

export default function SuperstoryCase() {
  // `?tab=…&theme=…` after the case's address opens a view directly
  const asked = new URLSearchParams(globalThis.location.search);
  const [tab, setTab] = useState<Tab>(TABS.find((it) => it.id === asked.get("tab"))?.id ?? "left");
  const [theme, setTheme] = useState<Theme>(asked.get("theme") === "dark" ? "dark" : "light");
  return (
    <div style={{ minHeight: "100vh", background: "#fffdf9", color: "#3d405b", font: "14px system-ui, sans-serif", padding: "0 24px 40px" }}>
      {tab === "city" ? <City theme={theme} /> : null}
      <header style={{ position: "sticky", top: 0, zIndex: 5, display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", padding: "10px 0 10px 80px", ...(tab === "city" ? {} : { background: "#fffdf9" }) }}>
        {TABS.map((it) => <button key={it.id} type="button" aria-pressed={tab === it.id} style={button(tab === it.id)} onClick={() => setTab(it.id)}>{it.name}</button>)}
        {tab === "city" ? <button type="button" style={button(false)} onClick={() => setTheme(theme === "light" ? "dark" : "light")}>{theme === "light" ? "Show night" : "Show day"}</button> : null}
      </header>
      {tab === "left" ? <Remaining /> : null}
      {tab === "checks" ? <Checks /> : null}
      {tab === "building" ? <Building /> : null}
      {tab === "rejected" ? <><RejectedBanners /><Rejected /></> : null}
    </div>
  );
}
