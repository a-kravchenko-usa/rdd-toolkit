// A version's hub document as the Product Owner chose it (2026-12-13): a stamped permit, the paper in a frame that stands by a building
// site, with the version's recorded state stamped on it. Flat on purpose, unlike the buildings and billboards around it. Drawn in the
// Sandbox only: Studio's foundation still draws the rocket and the satellite.

import type { ReactNode } from "react";
import { fitLabel, measureText, type Placed, type SceneContext } from "../../world.js";
import { W, X0, paperOf, sans, serif, stamp } from "./paper.js";

export type HubState = "development" | "released" | "unknown";

const STAMPS: Record<HubState, { words: string; light: string; dark: string }> = {
  development: { words: "IN DEVELOPMENT", light: "#b7791f", dark: "#efbc55" },
  released: { words: "RELEASED", light: "#3f8a60", dark: "#7fc59a" },
  unknown: { words: "NOT RECORDED", light: "#8a7f8e", dark: "#aaa2c0" },
};

export function versionHubBoard(b: Placed, ctx: SceneContext, hub: { name: string; state: HubState }): ReactNode {
  const { k, ink, line, tone, sheet } = paperOf(b, ctx);
  const { words, light, dark } = STAMPS[hub.state];
  const name = fitLabel(hub.name, 12, W - 24, (t) => measureText(t, 17, 700, serif));
  const ruleStart = X0 + 11 + measureText(name, 17, 700, serif) + 8;
  const ruleEnd = X0 + W - 11;

  return (
    <g transform={k.tf}>
      {sheet}
      <text x={X0 + 11} y={-20} dominantBaseline="central" fontFamily={sans} fontSize="6.5" fontWeight="800" letterSpacing="1.8" style={{ fill: ink }}>VERSION</text>
      <text x={X0 + 11} y={-8} dominantBaseline="central" fontFamily={serif} fontSize="17" fontWeight="700" style={{ fill: ink }}>{name}</text>
      {ruleStart < ruleEnd - 16 ? <path d={`M${ruleStart} -15H${ruleEnd}M${ruleStart} -6H${ruleEnd - 10}`} stroke={line} strokeWidth="1" /> : null}
      {stamp(hub.state, X0 + W / 2, 12, words, tone(light, dark), { dashed: hub.state === "unknown" })}
    </g>
  );
}
