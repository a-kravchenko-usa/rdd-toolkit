import type { ReactNode } from "react";
import type { Placed } from "../layout/geometry.js";
import type { SceneContext } from "../look/skin.js";
import { fitLabel, measureText, onPlate } from "../primitives/text.js";
import { W, WORD, X0, paperOf, sans, serif, stamp } from "./paper.js";
import type { VersionState } from "./states.js";

// A VERSION'S HUB DOCUMENT (Story v2/011, FR-001, FR-002): a stamped permit, the paper in a frame that stands by a building site, with the version's recorded state stamped on it:
// in development, released, or not recorded. Unknown is never drawn as either state.
const STAMPS: Record<VersionState | "unknown", { words: string; colours: readonly [light: string, dark: string] }> = {
  "in-development": { words: "IN DEVELOPMENT", colours: WORD.development },
  released: { words: "RELEASED", colours: WORD.released },
  unknown: { words: "NOT RECORDED", colours: WORD.unrecorded },
};

/** The hub document of a version: `state` is what is recorded, `undefined` when there is no information. */
export function hubPermit(b: Placed, ctx: SceneContext, state: VersionState | undefined): ReactNode {
  const shown = state ?? "unknown";
  const { k, ink, line, tone, sheet, plate } = paperOf(b, ctx);
  const { words, colours } = STAMPS[shown];
  const name = fitLabel(b.name.replace(/\.md$/i, ""), 12, W - 24, (t) => measureText(t, 17, 700, serif));
  const ruleStart = X0 + 11 + measureText(name, 17, 700, serif) + 8;
  const ruleEnd = X0 + W - 11;

  return (
    <g transform={k.tf} data-permit={shown}>
      {sheet}
      <text x={X0 + 11} y={-20} dominantBaseline="central" fontFamily={sans} fontSize="6.5" fontWeight="800" letterSpacing="1.8" style={{ fill: ink, ...onPlate(plate, ink) }}>VERSION</text>
      <text x={X0 + 11} y={-8} dominantBaseline="central" fontFamily={serif} fontSize="17" fontWeight="700" style={{ fill: ink, ...onPlate(plate, ink) }}>{name}</text>
      {ruleStart < ruleEnd - 16 ? <path d={`M${ruleStart} -15H${ruleEnd}M${ruleStart} -6H${ruleEnd - 10}`} stroke={line} strokeWidth="1" /> : null}
      {stamp(shown, X0 + W / 2, 12, words, tone(...colours), plate, { dashed: shown === "unknown" })}
    </g>
  );
}
