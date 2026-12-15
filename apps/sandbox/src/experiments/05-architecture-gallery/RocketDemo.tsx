// The current version's rocket and its launch, at the top of the gallery to be polished: a screen's worth of sky and meadow with the rocket
// on its pad and the latest release's satellite, where the Story v2/011 case has them. "Launch" plays the release as the case does; the
// slider stops it at any moment.

import { useState, type CSSProperties } from "react";
import { approved, cornerLayout, pastelIsometric, useAnimator, type SceneContext, type Theme } from "../../world.js";
import { SatelliteShortcut, spotsOf } from "../v2/011-version-release-and-archive/sky.js";
import { ALIVE, ReleaseSequence, RocketShortcut, SEQUENCE_MS, horizonOf, launchAt, liftOff, type Life, type Path } from "./rocket.js";

/** The screen the demo stands for. */
const VIEW = { width: 1200, height: 700 };

export function RocketDemo({ theme, lit }: { theme: Theme; lit: boolean }) {
  const animator = useAnimator();
  // 0 before the launch, 1 after it
  const [p, setP] = useState(0);
  const [slow, setSlow] = useState(false);
  const [path, setPath] = useState<Path>("far");
  const [life, setLife] = useState<Life>(ALIVE);
  const launch = () => {
    setP(0);
    animator.tween("rocket-launch", SEQUENCE_MS * (slow ? 4 : 1), setP);
  };
  const hold = (value: number) => {
    animator.cancel("rocket-launch");
    setP(value);
  };

  const spots = spotsOf(VIEW);
  const planet = cornerLayout.planetOf(approved.layout, VIEW);
  const ctx: SceneContext = { theme, surface: 1, view: VIEW, planet, params: approved.layout, offset: 0, spin: 0, longitudeStep: 0, buildings: [], gaps: [], selectedId: null, openFileId: null };
  // at rest before the launch the pad's rocket is at work; once launched, the stages follow one another as in the case
  const now = p === 0 ? undefined : launchAt(p);
  const pad = now?.pad ?? { kind: "alive" as const };
  // the released version stands on the pad until it leaves; the next one is the one that rises
  const names = now === undefined || pad.kind === "calm" ? ["v2"] : ["v3"];
  const flight = now?.flight ?? null;
  const stage = now === undefined ? "at work" : pad.kind === "calm" ? "going quiet" : flight !== null ? "flying" : pad.kind === "rising" ? "next rocket rising" : "at work";
  const button: CSSProperties = { font: "600 12.5px system-ui, sans-serif", padding: "6px 14px", borderRadius: 999, border: "1.5px solid #a57f59", background: "#fdf7ec", color: "#3d405b", cursor: "pointer" };

  return (
    <section aria-label="Current-version rocket and its launch" style={{ padding: "0 16px 16px" }}>
      <h2 style={{ font: "700 16px system-ui, sans-serif", margin: "8px 8px 8px" }}>Current-version rocket and its launch</h2>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", margin: "0 8px 10px" }}>
        <button type="button" style={button} onClick={launch}>▶ Launch</button>
        <button type="button" style={button} onClick={() => hold(0)}>Back to the pad</button>
        <button type="button" style={button} aria-pressed={slow} onClick={() => setSlow(!slow)}>Slow (4×): {slow ? "on" : "off"}</button>
        <button type="button" style={button} onClick={() => setPath(path === "far" ? "limb" : "far")}>Way: {path === "far" ? "into the far sky" : "over the planet's edge"}</button>
        <label style={{ display: "flex", gap: 6, alignItems: "center", flex: "1 1 220px" }}>
          Moment <input type="range" min={0} max={1} step={0.005} value={p} onChange={(e) => hold(Number(e.target.value))} style={{ flex: 1 }} /> <span style={{ width: 40, textAlign: "right" }}>{Math.round(p * 100)}%</span> <span style={{ width: 130 }}>{stage}</span>
        </label>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 14, alignItems: "center", margin: "0 8px 10px" }}>
        <b>Signs of life</b>
        {([["arm", "Service arm and sparks"], ["steam", "Venting steam"], ["beacon", "Beacon light"], ["porthole", "Lit porthole"]] as const).map(([key, label]) => (
          <label key={key} style={{ cursor: "pointer" }}><input type="checkbox" checked={life[key]} onChange={(e) => setLife({ ...life, [key]: e.target.checked })} /> {label}</label>
        ))}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "flex-start" }}>
      <svg data-launch={p.toFixed(2)} width="100%" viewBox={`0 0 ${VIEW.width} ${VIEW.height}`} style={{ display: "block", flex: "3 1 480px", minWidth: 0, maxWidth: VIEW.width, borderRadius: 14, overflow: "hidden" }}>
        {pastelIsometric.background(ctx)}
        {pastelIsometric.terrain(ctx)}
        <RocketShortcut spot={spots.rocket} names={names} theme={theme} lit={lit} life={life} pad={pad} />
        {/* the satellite that was there stays until the new one closes in */}
        <g opacity={now === undefined ? 1 : now.previous}>
          <SatelliteShortcut spot={spots.satellite} text="v1 · latest release" theme={theme} unknown={false} incomplete={false} lit={false} hidden={now !== undefined && now.previous === 0} />
        </g>
        <SatelliteShortcut spot={spots.satellite} text="v2 · latest release" theme={theme} unknown={false} incomplete={false} lit={false} hidden={now?.arrived !== true} />
        {flight === null ? null : <ReleaseSequence p={flight} from={liftOff(spots.rocket)} dest={spots.satellite} horizon={horizonOf(path, VIEW)} path={path} join broken={false} />}
      </svg>
      {/* the same object, close up */}
      <svg data-closeup="1" viewBox={`${String(spots.rocket.x - 62)} ${String(spots.rocket.y - 108)} 130 146`} style={{ display: "block", flex: "1 1 220px", maxWidth: 360, borderRadius: 14, background: theme === "dark" ? "#2a2d44" : "#dde3b9" }} aria-label="The rocket, close up">
        <RocketShortcut spot={spots.rocket} names={names} theme={theme} lit={lit} life={life} pad={pad} />
      </svg>
      </div>
    </section>
  );
}
