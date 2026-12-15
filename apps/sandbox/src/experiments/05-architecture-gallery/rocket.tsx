// THE ROCKET OF THE CURRENT VERSION and its launch, in one place: what the architecture gallery polishes is what the Story v2/011 case shows.
// The rocket on its pad is the shortcut to a version in development; the launch is the sequence a confirmed release plays, ending in a
// satellite. Drawings only: a page lays its own button over the pad.

import { useId, type CSSProperties, type ReactNode } from "react";
import type { Theme } from "../../world.js";
import "./rocket.css";

export interface Spot { x: number; y: number; /** Which way is up, in degrees of rotation from the screen's up. */ turn: number }
type View = { width: number; height: number };

/** The launch in three stages (ms): the pad goes quiet, the rocket flies and becomes a satellite, and only then the next rocket rises. */
export const QUIET_MS = 900;
export const FLIGHT_MS = 3600;
export const RISE_MS = 1200;
export const SEQUENCE_MS = QUIET_MS + FLIGHT_MS + RISE_MS;

/** What stands on the pad: the working rocket, one that has gone still before leaving, nothing, or the next one coming up. */
export type Pad = { kind: "alive" } | { kind: "calm"; retract: number } | { kind: "empty" } | { kind: "rising"; up: number };

export const font = "ui-rounded, 'SF Pro Rounded', 'Nunito', system-ui, sans-serif";
export const INK = { light: "#3d405b", dark: "#f3e6dc" } as const;
export const PLATE = { light: "#fffaf5", dark: "#2d2a45" } as const;
export const EDGE = { light: "#c99f92", dark: "#6a6590" } as const;

/** A small name plate, upright whatever it names. */
export function Plate({ x, y, text, theme, dim }: { x: number; y: number; text: string; theme: Theme; dim?: boolean }) {
  const w = Math.max(30, text.length * 6.3 + 18);
  const left = Math.max(4, x - w / 2);
  return (
    <g pointerEvents="none" opacity={dim === true ? 0.75 : 1}>
      <rect x={left} y={y - 10} width={w} height="20" rx="10" fill={PLATE[theme]} stroke={EDGE[theme]} strokeWidth="1.2" />
      <text x={left + w / 2} y={y + 0.5} textAnchor="middle" dominantBaseline="central" fontFamily={font} fontWeight="700" fontSize="11" fill={INK[theme]}>{text}</text>
    </g>
  );
}

/** The navigation rocket: short and round with a red nose and a gantry, so that it is not taken for a version's hub rocket. */
export function RocketShape({ flame }: { flame: number }) {
  return (
    <g>
      {flame > 0 ? <path d={`M-9 -8Q0 ${String(14 + 30 * flame)} 9 -8Z`} fill="#ffb347" opacity={0.9} /> : null}
      {flame > 0 ? <path d={`M-5 -8Q0 ${String(6 + 18 * flame)} 5 -8Z`} fill="#fff1a8" /> : null}
      <path d="M-13 -34L-27 -6L-13 -14Z" fill="#c94f3f" />
      <path d="M13 -34L27 -6L13 -14Z" fill="#a83b2f" />
      <path d="M-14 -12C-18 -44 -14 -66 0 -88C14 -66 18 -44 14 -12Z" fill="#f4f1ea" />
      <path d="M0 -88C14 -66 18 -44 14 -12L0 -12Z" fill="#d5cfc4" />
      <path d="M-9.6 -70C-6 -78 -3 -84 0 -88C3 -84 6 -78 9.6 -70Z" fill="#d9604c" />
      <circle cx="0" cy="-48" r="8.5" fill="#3d405b" />
      <circle cx="0" cy="-48" r="6" fill="#8fd0e0" />
      <rect x="-10" y="-13" width="20" height="6" rx="2" fill="#6f6a86" />
    </g>
  );
}

export const onSpot = (spot: Spot): string => `translate(${spot.x.toFixed(1)} ${spot.y.toFixed(1)}) rotate(${spot.turn.toFixed(2)})`;

/** What shows that the version on the pad is being worked on. Each can be left out. */
export interface Life { arm: boolean; steam: boolean; beacon: boolean; porthole: boolean }
export const ALIVE: Life = { arm: true, steam: true, beacon: true, porthole: true };

/** A puff of vented steam at the rocket's foot, drifting `drift` px to the side. */
const puff = (x: number, delay: number, drift: number) => (
  <circle key={`${String(x)}-${String(delay)}`} className="rocket-steam" cx={x} cy={-7} r="5.5" fill="#fff" stroke="#c9c5d8" strokeWidth="0.6" style={{ animationDelay: `${String(delay)}s`, "--drift": `${String(drift)}px` } as CSSProperties} />
);

/** The rocket shortcut: upright on its pad on the meadow, alive while its version is in development. */
export function RocketShortcut({ spot, names, theme, lit, life = ALIVE, pad = { kind: "alive" }, label }: { spot: Spot; names: readonly string[]; theme: Theme; lit: boolean; life?: Life; pad?: Pad; /** How the name is drawn; left out, a level plate under the pad. */ label?: ((text: string) => ReactNode) | undefined }) {
  const text = names.length === 1 ? `${names[0]!} ▸` : `${String(names.length)} in development ▾`;
  const clip = useId().replace(/[^a-zA-Z0-9]/g, "");
  const alive = pad.kind === "alive";
  // the service arm draws back to the gantry before the launch and reaches out again once the next rocket stands
  const retract = pad.kind === "calm" ? pad.retract : alive ? 0 : 1;
  const rockets = (
    <g transform="translate(2 -2)">
      {names.length > 1 ? <g transform="translate(20 6) scale(0.68)"><RocketShape flame={0} /></g> : null}
      <RocketShape flame={0} />
    </g>
  );
  return (
    <g>
      <g transform={onSpot(spot)}>
        {lit ? <ellipse cx="0" cy="-42" rx="44" ry="62" fill="#ffe29a" opacity="0.45" /> : null}
        <ellipse cx="0" cy="0" rx="36" ry="7" fill="#8f8aa6" />
        <ellipse cx="0" cy="-3" rx="36" ry="7" fill="#b9b4cc" />
        <path d="M-28 -3V-84M-19 -3V-84M-28 -18l9 -16l-9 -16l9 -16l-9 -18" stroke="#d9604c" strokeWidth="2.2" fill="none" />
        {pad.kind === "empty" ? null : pad.kind === "rising" ? (
          // the next rocket comes up out of the pad: nothing of it shows below the pad's surface
          <>
            <clipPath id={clip}><rect x="-60" y="-200" width="120" height="196" /></clipPath>
            <g clipPath={`url(#${clip})`}>
              <g data-rising={pad.up.toFixed(2)} transform={`translate(0 ${((1 - pad.up) * 96).toFixed(1)})`}>{rockets}</g>
            </g>
          </>
        ) : rockets}
        <g className="rocket-life">
          {/* someone is at work inside */}
          {alive && life.porthole ? <circle className="rocket-porthole" data-life="porthole" cx="2" cy="-50" r="6" fill="#ffd66b" /> : null}
          {/* the service arm on the gantry, welding the hull */}
          {life.arm && alive ? (
            <g className="rocket-arm" data-life="arm">
              <rect x="-21" y="-28" width="11" height="3.6" rx="1" fill="#6f6a86" />
              <rect x="-13" y="-31" width="6" height="9" rx="2" fill="#e0ae4c" />
              <g transform="translate(-6 -26.5)">
                <path className="rocket-spark" d="M0 -6L1.4 -1.4L6 0L1.4 1.4L0 6L-1.4 1.4L-6 0L-1.4 -1.4Z" fill="#fff3a8" stroke="#f08a24" strokeWidth="0.8" />
                <path className="rocket-spark" d="M3 3l4 4M2 -4l5 -3M-3 4l-3 5" stroke="#ffb347" strokeWidth="1.2" strokeLinecap="round" fill="none" style={{ animationDelay: "0.12s" }} />
              </g>
            </g>
          ) : life.arm ? (
            <g data-arm="still" transform={`translate(-19 0) scale(${(1 - 0.8 * retract).toFixed(3)} 1) translate(19 0)`}>
              <rect x="-21" y="-28" width="11" height="3.6" rx="1" fill="#6f6a86" />
              <rect x="-13" y="-31" width="6" height="9" rx="2" fill="#e0ae4c" />
            </g>
          ) : (
            <path d="M-19 -62H-9" stroke="#d9604c" strokeWidth="2.2" fill="none" />
          )}
          {/* fuel venting at the foot */}
          {alive && life.steam ? <g data-life="steam">{[puff(-10, 0, -20), puff(14, 0.9, 18), puff(-12, 1.8, -16), puff(12, 2.7, 22)]}</g> : null}
          {/* the warning light on the gantry */}
          {life.beacon ? (
            // lit but no longer blinking while nothing is at work
            <g className={alive ? "rocket-beacon" : undefined} data-life={alive ? "beacon" : undefined}>
              <circle cx="-23.5" cy="-88" r="6.5" fill="#ff6b4a" opacity="0.35" />
              <circle cx="-23.5" cy="-88" r="3" fill="#e2503c" />
            </g>
          ) : null}
        </g>
      </g>
      {pad.kind === "empty" ? null : label === undefined ? <Plate x={spot.x + 8} y={spot.y + 22} text={text} theme={theme} /> : label(text)}
    </g>
  );
}

export function SatelliteShape({ dim }: { dim: boolean }) {
  const panel = dim ? "#9d9aae" : "#4f7fb5";
  const body = dim ? "#bcb9c6" : "#e0ae4c";
  return (
    <g>
      {[-1, 1].map((side) => (
        <g key={side} transform={`scale(${String(side)} 1)`}>
          <rect x="11" y="-2" width="9" height="4" fill="#8e9aa8" />
          <rect x="20" y="-11" width="26" height="22" rx="2" fill={panel} stroke="#d9a441" strokeWidth="1.4" />
          <path d="M28.6 -11V11M37.3 -11V11M20 0H46" stroke="#cfe2f4" strokeWidth="0.8" opacity="0.8" />
        </g>
      ))}
      <rect x="-12" y="-13" width="24" height="26" rx="4" fill={body} />
      <circle cx="0" cy="0" r="6" fill="#3d405b" />
      <circle cx="0" cy="0" r="3.4" fill={dim ? "#c9c7d3" : "#ffe29a"} />
      <path d="M0 -13V-24" stroke="#8e9aa8" strokeWidth="1.6" />
      <path d="M-7 -28A8 8 0 0 0 7 -28Z" fill="#f4f1ea" />
    </g>
  );
}

// ---- the release sequence ----------------------------------------------------------------------------------------------------------------

export type Path = "far" | "limb";
type Pt = { x: number; y: number };
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));
const part = (p: number, a: number, b: number): number => clamp01((p - a) / (b - a));
const bezier = (a: Pt, c: Pt, b: Pt, t: number): Pt => ({ x: lerp(lerp(a.x, c.x, t), lerp(c.x, b.x, t), t), y: lerp(lerp(a.y, c.y, t), lerp(c.y, b.y, t), t) });
const smooth = (t: number): number => t * t * (3 - 2 * t);

export const horizonOf = (path: Path, view: View): Pt => (path === "far" ? { x: view.width * 0.9, y: view.height * 0.6 } : { x: 46, y: 74 });

/**
 * Ignition and launch, flight to the distant horizon, a small flash, and a satellite coming out of it. With `join` the satellite flies to
 * where the persistent satellite stands; with `fade` it drifts a little way and fades, so it never looks like the persistent one.
 */
export function ReleaseSequence({ p, from, dest, horizon, path, join, broken }: { p: number; from: Spot; dest: Spot; horizon: Pt; path: Path; join: boolean; broken: boolean }): ReactNode {
  if (broken) throw new Error("the sequence drawing failed (mock)");
  const flight = smooth(part(p, 0.1, 0.52));
  const up = (from.turn * Math.PI) / 180;
  const lift = { x: from.x + Math.sin(up) * 260, y: from.y - Math.cos(up) * 260 };
  const control = path === "far" ? { x: lift.x, y: lift.y - 60 } : { x: from.x + 150, y: from.y - 320 };
  const at = bezier(from, control, horizon, flight);
  const next = bezier(from, control, horizon, Math.min(1, flight + 0.02));
  const heading = flight >= 0.99 ? from.turn : (Math.atan2(next.x - at.x, -(next.y - at.y)) * 180) / Math.PI;
  const turn = lerp(from.turn, heading, part(p, 0.1, 0.2));
  const shake = p < 0.1 ? Math.sin(p * 600) * 1.6 : 0;
  const flash = part(p, 0.52, 0.64);
  const out = smooth(part(p, 0.6, 1));
  const away = join ? dest : { x: lerp(horizon.x, dest.x, 0.34), y: lerp(horizon.y, dest.y, 0.34) - 30 };
  const sat = bezier(horizon, { x: lerp(horizon.x, away.x, 0.4), y: Math.min(horizon.y, away.y) - 90 }, away, out);
  return (
    <g pointerEvents="none" aria-hidden>
      {p < 0.53 ? (
        <>
          {/* the trail is the part of the flight already flown, no more: the same curve cut at the rocket, so its control point is cut there too.
              Drawn with the whole curve's control point it rose far above a rocket that had hardly left the pad. */}
          {p > 0.1 ? <path data-trail="1" d={`M${String(from.x)} ${String(from.y)}Q${lerp(from.x, control.x, flight).toFixed(1)} ${lerp(from.y, control.y, flight).toFixed(1)} ${at.x.toFixed(1)} ${at.y.toFixed(1)}`} fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity={0.35 * (1 - part(p, 0.4, 0.53))} /> : null}
          <g transform={`translate(${(at.x + shake).toFixed(1)} ${at.y.toFixed(1)}) rotate(${turn.toFixed(1)}) scale(${lerp(1, 0.12, flight).toFixed(3)})`}>
            <RocketShape flame={part(p, 0, 0.14)} />
          </g>
        </>
      ) : null}
      {flash > 0 && flash < 1 ? (
        <g transform={`translate(${String(horizon.x)} ${String(horizon.y)})`} opacity={1 - flash}>
          <circle r={6 + 30 * flash} fill="#fff6c9" />
          <path d={`M${String(-18 - 40 * flash)} 0H${String(18 + 40 * flash)}M0 ${String(-18 - 40 * flash)}V${String(18 + 40 * flash)}`} stroke="#fff6c9" strokeWidth="3" strokeLinecap="round" />
        </g>
      ) : null}
      {p > 0.6 ? (
        <g transform={`translate(${sat.x.toFixed(1)} ${sat.y.toFixed(1)}) scale(${lerp(0.12, join ? 1 : 0.55, out).toFixed(3)})`} opacity={join ? 1 : 1 - part(p, 0.82, 1)}>
          <SatelliteShape dim={false} />
        </g>
      ) : null}
    </g>
  );
}

/**
 * Where the launch stands at `t` of the way through: what is on the pad, how far the flight is (`ReleaseSequence`'s own measure, or null when
 * nothing flies), how much of the satellite that was there is still to be seen (it stays until the new one closes in) and whether the new one has
 * arrived. The next rocket only starts to rise when the flight is over.
 */
export function launchAt(t: number): { pad: Pad; flight: number | null; previous: number; arrived: boolean } {
  const ms = t * SEQUENCE_MS;
  if (t >= 1) return { pad: { kind: "alive" }, flight: null, previous: 0, arrived: true };
  if (ms < QUIET_MS) return { pad: { kind: "calm", retract: smooth(clamp01(ms / (QUIET_MS * 0.7))) }, flight: null, previous: 1, arrived: false };
  if (ms < QUIET_MS + FLIGHT_MS) {
    const flight = (ms - QUIET_MS) / FLIGHT_MS;
    return { pad: { kind: "empty" }, flight, previous: 1 - part(flight, 0.75, 0.95), arrived: false };
  }
  return { pad: { kind: "rising", up: smooth(clamp01((ms - QUIET_MS - FLIGHT_MS) / RISE_MS)) }, flight: null, previous: 0, arrived: true };
}

/** The flying rocket starts exactly where the one on the pad stood, which is a little off the pad's middle. */
export const liftOff = (pad: Spot): Spot => ({ ...pad, x: pad.x + 2, y: pad.y - 2 });
