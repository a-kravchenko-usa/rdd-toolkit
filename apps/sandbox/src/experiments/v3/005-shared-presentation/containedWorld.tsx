// Reviews 3 and 4: the real foundation (navigation, scene, way back, breadcrumbs, window) composed over a fictional tree inside the candidate measured region.
import { useCallback, useMemo, useRef, useState, type CSSProperties } from "react";
import {
  BackSigns, Breadcrumbs, FloatingWindow, Scene, TitleBar, approved, clampRect, cornerLayout, pastelIsometric, skyAt, useNavigation, useOrientation,
  type BackLevel, type CityId, type Placed, type Rect, type Season, type View, type WorldEntry,
} from "../../../world.js";
import { ArrangePad, WindowArrangeKey } from "./candidate/ArrangeControl.js";
import { CarouselControls } from "./candidate/CarouselControls.js";
import { wayBackHeight, worldFit } from "./candidate/region.js";
import { WAY_BACK_HOVER, wayBackToneOf } from "./candidate/wayBack.js";

interface Node { folders: Readonly<Record<string, Node>>; files: readonly string[] }
const n = (folders: Record<string, Node>, files: string[] = []): Node => ({ folders, files });
const story = (files: string[]): Node => n({}, files);
const roots: Readonly<Record<CityId, Node>> = {
  ongoing: n({
    v1: n({ stories: n({ "001-first-launch": story(["01-spec.md", "02-plan.md"]), "002-import": story(["01-spec.md"]) }) }, ["v1.md", "ISSUES.md"]),
    v2: n({ stories: n({ "001-search": story(["01-spec.md", "02-plan.md", "03-tasks.md"]), "002-themes": story(["01-spec.md"]), "003-export": story(["01-spec.md"]) }), fixes: n({}, ["Q-4.md"]) }, ["v2.md", "ISSUES.md", "RELEASE-BLOCKERS.md"]),
    v3: n({ stories: n({ "001-accounts": story(["01-spec.md"]) }) }, ["v3.md"]),
  }, ["roadmap.md"]),
  fundamental: n({
    product: n({}, ["overview.md", "navigation.md", "onboarding.md"]),
    design: n({}, ["colours.md", "motion.md"]),
    technical: n({ storage: n({}, ["format.md"]) }, ["architecture.md", "build.md"]),
    testing: n({}, ["approach.md"]),
  }, ["README.md", "glossary.md"]),
};
function nodeAt(city: CityId, path: readonly string[]): Node | undefined {
  return path.reduce<Node | undefined>((node, name) => node?.folders[name], roots[city]);
}
function levelOf(city: CityId, path: readonly string[]): readonly WorldEntry[] | undefined {
  const node = nodeAt(city, path);
  if (node === undefined) return undefined;
  const base = [city, ...path].join("/");
  return [
    ...Object.entries(node.folders).map(([name, child]): WorldEntry => ({ kind: "folder", id: `${base}/${name}`, name, docs: 2 + child.files.length + 2 * Object.keys(child.folders).length, children: Object.keys(child.folders), files: child.files })),
    ...node.files.map((name): WorldEntry => ({ kind: "file", id: `${base}/${name}`, name })),
  ];
}

const NAMES: Readonly<Record<CityId, string>> = { ongoing: "Ongoing", fundamental: "Fundamental" };
const NARROW = 900;

export interface ContainedWorldProps {
  /** The region's size, and the element it is. */
  region: View;
  host: HTMLElement;
  hour: number;
  season: Season;
  carousel: boolean;
  /** Draw the picture scaled in a narrow region (the recommendation), or lay it out at the region's own width. */
  fitted: boolean;
}

export function ContainedWorld({ region, host, hour, season, carousel, fitted }: ContainedWorldProps) {
  const fit = useMemo(() => (fitted ? worldFit(region) : { scale: 1, view: region }), [fitted, region]);
  const nav = useNavigation({
    levelOf,
    params: approved.layout,
    turnParams: approved.turn,
    view: fit.view,
    snap: true,
    travelMs: approved.travelMs,
    threshold: approved.threshold,
    feel: approved.feel,
    layout: cornerLayout,
    ignoreKeysIn: ".fw, .rdd-arrange, .s1-controls, input, select, textarea",
  });
  const { city, path, turn, turning } = nav;
  const { buildings, gaps, spin, parallax, planet } = nav.frame;
  const sky = useMemo(() => skyAt(hour, fit.view, planet), [hour, fit.view, planet.cx, planet.cy, planet.r]);
  const theme = sky.daylight >= 0.5 ? "light" : "dark";
  const chrome = pastelIsometric.chrome[theme];
  const look = chrome.document;
  const surface = useOrientation(spin, parallax, planet.r, turn !== null ? "flip" : path.length === 0 ? "root" : `${city}/${path.join("/")}`);

  const [open, setOpen] = useState<string | null>(null);
  const [moved, setMoved] = useState<Rect | null>(null);
  const [arranging, setArranging] = useState(false);
  const stopArranging = useCallback(() => setArranging(false), []);
  const arrangeKey = useRef<HTMLButtonElement | null>(null);
  const limits = approved.windows.documentLimits;
  const narrow = region.width < NARROW;
  const home: Rect = narrow
    ? { x: 8, y: 52, w: region.width - 16, h: Math.max(180, region.height - 52 - 56) }
    : { x: region.width - 16 - 378, y: 52, w: 378, h: region.height - 68 };
  const rect = clampRect(moved ?? home, region, limits);

  const act = (item: Placed): void => {
    if (!nav.canActivate()) return;
    if (item.kind === "file") setOpen(item.name);
    else if (!item.empty) nav.go([...path, item.name]);
  };

  const parentOf = (p: readonly string[]): string => (p.length >= 2 ? p[p.length - 2]! : NAMES[city]);
  const backs: BackLevel[] = [];
  if (turn === null) {
    if (path.length > 0) backs.push({ key: path.join("/"), az: 0, name: parentOf(path), active: true });
  } else {
    const u = turn.p * turn.phi;
    if (turn.from.length > 0) backs.push({ key: turn.from.join("/"), az: turn.dir * u, name: parentOf(turn.from), active: false });
    if (turn.to.length > 0) backs.push({ key: turn.to.join("/"), az: turn.dir * (u - turn.phi), name: parentOf(turn.to), active: false });
  }
  const tone = wayBackToneOf(theme, sky);
  const signVars = { "--wb-face": tone.face, "--wb-rim": tone.rim, "--wb-drop": tone.drop, "--wb-ink": tone.ink, "--wb-hover": WAY_BACK_HOVER } as CSSProperties;

  const count = levelOf(city, path)?.length ?? 0;
  const absolute: CSSProperties = { position: "absolute", inset: 0, display: "block" };
  return (
    <>
      <svg
        width={region.width}
        height={region.height}
        viewBox={`0 0 ${fit.view.width} ${fit.view.height}`}
        style={{ ...absolute, cursor: "grab", touchAction: "none", userSelect: "none", WebkitUserSelect: "none" }}
        onWheel={nav.handlers.onWheel}
        onPointerDown={nav.handlers.onPointerDown}
        onPointerMoveCapture={nav.handlers.onPointerMoveCapture}
        onPointerMove={nav.handlers.onPointerMove}
        onPointerUp={nav.handlers.onPointerUp}
        onPointerCancel={nav.handlers.onPointerUp}
      >
        <Scene
          skin={pastelIsometric}
          ctx={{ theme, season, sky, surface: 1, view: fit.view, planet, params: approved.layout, offset: parallax * 2.2, spin, longitudeStep: (approved.turn.longitudeStep * Math.PI) / 180, buildings, gaps, selectedId: nav.selectedId, openFileId: null }}
          interactive={!turning}
          surface={surface}
          objectOf={() => undefined}
          roleOf={(item) => item.kind}
          onHover={(item) => nav.hover(item.id)}
          onOpen={act}
        />
      </svg>
      {/* the way back is chrome: it keeps its own size whatever the picture is scaled by */}
      <svg className="s1-signs s1-corrected" width={region.width} height={region.height} style={{ ...absolute, ...signVars, pointerEvents: "none" }}>
        <BackSigns ctx={{ theme, sky, season }} levels={backs} flip={turn?.phi ?? (approved.turn.rotation * Math.PI) / 180} viewHeight={wayBackHeight(region, carousel && narrow)} disabled={turning} onBack={() => { if (!nav.busy()) nav.go(path.slice(0, -1)); }} />
      </svg>
      <div style={{ position: "absolute", top: 10, left: 10, right: 10, zIndex: 1050, pointerEvents: "none" }}>
        <Breadcrumbs chrome={chrome} names={[NAMES[city], ...(turn === null ? path : turn.to)]} disabled={turning} onNavigate={(depth) => nav.go(path.slice(0, depth))} inline />
      </div>
      {carousel ? <CarouselControls nav={nav} count={count} spacing={approved.layout.spacing} chrome={chrome} names={NAMES} compact={region.width < 480} /> : null}
      {open === null ? null : (
        <FloatingWindow rect={rect} onRect={setMoved} view={region} limits={limits} z={1100} onRaise={() => undefined} frame={look} scheme={theme} label="Document">
          <TitleBar style={look} title={open} closeLabel="Close document" onClose={() => { setOpen(null); setArranging(false); }} controls={<WindowArrangeKey look={look} name="document window" open={arranging} onToggle={() => setArranging((now) => !now)} keyRef={arrangeKey} />} />
          <div style={{ flex: 1, minHeight: 0, overflow: "auto", padding: "0.75rem 1rem 1rem", background: look.bodyBackground, color: look.bodyText, font: `0.9375rem/1.55 ${look.bodyFont}`, overflowWrap: "anywhere" }}>
            <h2 style={{ marginTop: 0 }}>{open}</h2>
            <p>A fictional document, opened inside the region. The window is clamped to the region and, below 900 px of region width, opens full width.</p>
          </div>
        </FloatingWindow>
      )}
      {arranging && open !== null ? <ArrangePad name="document window" rect={rect} onRect={setMoved} view={region} limits={limits} look={look} host={host} z={1200} opener={arrangeKey} onClose={stopArranging} /> : null}
    </>
  );
}
