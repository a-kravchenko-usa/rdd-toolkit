import type { ReactNode } from "react";
import { RocketShape, type Pad } from "./padRocket.js";
import { SatelliteShape } from "./skySatellite.js";
import type { Spot } from "./ground.js";

// THE RELEASE SEQUENCE (Story v2/011, FR-009): in three stages the pad goes quiet, the rocket flies into the far sky, vanishes with a flash and a satellite comes out of that point, and
// only then the next rocket rises. Drawings and pure timing only: they take phases and positions and name no version.

export const QUIET_MS = 900;
export const FLIGHT_MS = 3600;
export const RISE_MS = 1200;
export const SEQUENCE_MS = QUIET_MS + FLIGHT_MS + RISE_MS;

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));
const part = (p: number, a: number, b: number): number => clamp01((p - a) / (b - a));
const smooth = (t: number): number => t * t * (3 - 2 * t);
type Pt = { x: number; y: number };
const bezier = (a: Pt, c: Pt, b: Pt, t: number): Pt => ({ x: lerp(lerp(a.x, c.x, t), lerp(c.x, b.x, t), t), y: lerp(lerp(a.y, c.y, t), lerp(c.y, b.y, t), t) });

/**
 * Where the launch stands at `t` of the way through: what is on the pad, how far the flight is (`ReleaseSequence`'s own measure, or `null` when nothing flies), how much of the satellite
 * that was there is still to be seen (it stays until the new one closes in) and whether the new one has arrived. The next rocket only starts to rise when the flight is over.
 */
export function sequenceAt(t: number): { pad: Pad; flight: number | null; previous: number; arrived: boolean } {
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

/** The distant horizon the rocket leaves for. */
export const farSky = (view: { width: number; height: number }): Pt => ({ x: view.width * 0.9, y: view.height * 0.6 });

/**
 * Ignition and launch, flight to the horizon, a small flash, and a satellite coming out of it. With `join` the satellite flies to where the persistent satellite stands; without, it drifts
 * a little way and fades, so it never looks like the persistent one.
 */
export function ReleaseSequence({ p, from, dest, horizon, join }: { p: number; from: Spot; dest: Spot; horizon: Pt; join: boolean }): ReactNode {
  const flight = smooth(part(p, 0.1, 0.52));
  const control = { x: from.x + Math.sin((from.turn * Math.PI) / 180) * 260, y: from.y - Math.cos((from.turn * Math.PI) / 180) * 260 - 60 };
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
    <g data-release-sequence={join ? "join" : "fade"} aria-hidden="true" style={{ pointerEvents: "none" }}>
      {p < 0.53 ? (
        <>
          {/* the trail is the part of the flight already flown, no more: the same curve cut at the rocket, so its control point is cut there too */}
          {p > 0.1 ? <path data-trail="1" d={`M${String(from.x)} ${String(from.y)}Q${lerp(from.x, control.x, flight).toFixed(1)} ${lerp(from.y, control.y, flight).toFixed(1)} ${at.x.toFixed(1)} ${at.y.toFixed(1)}`} fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity={0.35 * (1 - part(p, 0.4, 0.53))} /> : null}
          <g data-flying="1" transform={`translate(${(at.x + shake).toFixed(1)} ${at.y.toFixed(1)}) rotate(${turn.toFixed(1)}) scale(${lerp(1, 0.12, flight).toFixed(3)})`}>
            <RocketShape flame={part(p, 0, 0.14)} />
          </g>
        </>
      ) : null}
      {flash > 0 && flash < 1 ? (
        <g data-flash="1" transform={`translate(${String(horizon.x)} ${String(horizon.y)})`} opacity={1 - flash}>
          <circle r={6 + 30 * flash} fill="#fff6c9" />
          <path d={`M${String(-18 - 40 * flash)} 0H${String(18 + 40 * flash)}M0 ${String(-18 - 40 * flash)}V${String(18 + 40 * flash)}`} stroke="#fff6c9" strokeWidth="3" strokeLinecap="round" />
        </g>
      ) : null}
      {p > 0.6 ? (
        <g data-arriving="1" transform={`translate(${sat.x.toFixed(1)} ${sat.y.toFixed(1)}) scale(${lerp(0.12, join ? 1 : 0.55, out).toFixed(3)})`} opacity={join ? 1 : 1 - part(p, 0.82, 1)}>
          <SatelliteShape dim={false} />
        </g>
      ) : null}
    </g>
  );
}
