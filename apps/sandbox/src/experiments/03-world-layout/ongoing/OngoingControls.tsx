import { easingNames, type EasingName } from "../../../world.js";
import type { OngoingParams } from "./orbit.js";

// The Ongoing sections of the control panel: lightweight sliders for the camera, the orbit, the objects and the radial transition.

type NumberKey = Exclude<keyof OngoingParams, "easing">;
interface Slider { key: NumberKey; label: string; min: number; max: number; step: number }

const groups: readonly { title: string; sliders: readonly Slider[] }[] = [
  {
    title: "Planet and launch site",
    sliders: [
      { key: "surfaceAngle", label: "Rocket direction (deg up from the right)", min: 10, max: 80, step: 1 },
      { key: "inclination", label: "Camera inclination (deg)", min: 20, max: 70, step: 1 },
      { key: "planetRadius", label: "Planet radius (px)", min: 500, max: 1800, step: 10 },
      { key: "padX", label: "Pad position, from the left (%)", min: 10, max: 60, step: 1 },
      { key: "padY", label: "Pad position, from the top (%)", min: 45, max: 90, step: 1 },
    ],
  },
  {
    title: "Railway around the rocket",
    sliders: [
      { key: "orbitRadius", label: "Oval half-width (px)", min: 120, max: 700, step: 5 },
      { key: "trackDepth", label: "Oval half-length, toward the viewer (px)", min: 80, max: 600, step: 5 },
      { key: "trackShift", label: "Oval middle toward the viewer (px)", min: -150, max: 400, step: 5 },
      { key: "trackSide", label: "Oval middle to the side (px)", min: -300, max: 300, step: 5 },
      { key: "trackRotation", label: "Oval turn (deg)", min: -60, max: 60, step: 1 },
      { key: "trackPerspective", label: "Perspective (near big, far small)", min: 0, max: 0.6, step: 0.01 },
      { key: "trackHorizon", label: "Horizon behind the rocket (px, 0 = planet edge)", min: 0, max: 500, step: 5 },
      { key: "spacing", label: "Spacing between objects (deg)", min: 14, max: 60, step: 1 },
    ],
  },
  {
    title: "Objects",
    sliders: [
      { key: "hangarWidth", label: "Hangar width (px)", min: 90, max: 240, step: 2 },
      { key: "hangarHeight", label: "Hangar height (px)", min: 44, max: 130, step: 2 },
      { key: "tankWidth", label: "Tank width (px)", min: 40, max: 120, step: 2 },
      { key: "tankHeight", label: "Tank height (px)", min: 50, max: 150, step: 2 },
      { key: "rocketHeight", label: "Rocket height (px)", min: 140, max: 340, step: 5 },
      { key: "labelSize", label: "Label size (px)", min: 9, max: 22, step: 1 },
    ],
  },
  {
    title: "Radial transition",
    sliders: [
      { key: "duration", label: "Duration (ms)", min: 300, max: 3000, step: 50 },
      { key: "travel", label: "Travel distance (x orbit)", min: 0.4, max: 2, step: 0.05 },
      { key: "perspective", label: "Perspective scaling intensity", min: 0, max: 2, step: 0.05 },
      { key: "stagger", label: "Incoming delay (share of the time)", min: 0, max: 0.5, step: 0.01 },
      { key: "fadeOut", label: "Outgoing: fully faded at (% of journey)", min: 0.2, max: 1, step: 0.05 },
      { key: "fadeIn", label: "Incoming: fully visible at (% of journey)", min: 0.2, max: 1, step: 0.05 },
    ],
  },
  {
    title: "Planet roll (Fundamental and Ongoing)",
    sliders: [
      { key: "rollRotation", label: "Rotation behind the horizon (deg)", min: 70, max: 150, step: 1 },
      { key: "rollOverlap", label: "Overlap of the two turns", min: 0, max: 0.6, step: 0.01 },
    ],
  },
];

export function OngoingControls({ params, onChange }: { params: OngoingParams; onChange: (next: OngoingParams) => void }) {
  return (
    <>
      {groups.map(({ title, sliders }) => (
        <div key={title}>
          <div style={{ fontWeight: 600, margin: "8px 0 2px" }}>{title}</div>
          {sliders.map(({ key, label, min, max, step }) => (
            <label key={key} style={{ display: "block", marginBottom: 4 }}>
              {label}: <b>{params[key]}</b>
              <input type="range" min={min} max={max} step={step} value={params[key]} onChange={(event) => onChange({ ...params, [key]: Number(event.target.value) })} style={{ width: "100%" }} />
            </label>
          ))}
          {title === "Radial transition" ? (
            <label style={{ display: "block", marginBottom: 6 }}>
              Easing{" "}
              <select value={params.easing} onChange={(event) => onChange({ ...params, easing: event.target.value as EasingName })}>
                {easingNames.map((name) => <option key={name} value={name}>{name}</option>)}
              </select>
            </label>
          ) : null}
        </div>
      ))}
    </>
  );
}
