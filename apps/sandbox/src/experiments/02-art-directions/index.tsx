import { useEffect, useState, type ComponentType } from "react";
import type { ExperimentMeta } from "../../shell/types.js";
import { AtomicAge } from "./samples/AtomicAge.js";
import { Architectural } from "./samples/Architectural.js";
import { Blueprint } from "./samples/Blueprint.js";
import { Constructivist } from "./samples/Constructivist.js";
import { Deco } from "./samples/Deco.js";
import { Frosted } from "./samples/Frosted.js";
import { Isometric } from "./samples/Isometric.js";
import { Obsidian } from "./samples/Obsidian.js";
import { Sumie } from "./samples/Sumie.js";
import { Steampunk } from "./samples/Steampunk.js";
import { Synthwave } from "./samples/Synthwave.js";

export const meta: ExperimentMeta = { title: "Art directions", description: "eleven unrelated visual styles, one skyscraper (or symbolic object) each; click a sample for full window" };

// A lightweight comparison only. Nothing here is a decision: not the style, the technology, the world's composition or its
// interaction. Every sample is hand-written SVG simply because it was the quickest way to show each look.

interface Direction {
  name: string;
  note: string;
  palette: readonly string[];
  /** Optional: what sets it apart from the styles before it. */
  contrast?: string;
  /** Optional: how a folder name lives on the building in this style (every new style must stay comfortable to read). */
  reading?: string;
  /** Optional: why it holds in every season (the future skin system picks a season from the date; no style may depend on one). */
  season?: string;
  Sample: ComponentType;
}

const directions: readonly Direction[] = [
  { name: "1 · Obsidian", note: "Dark and sculptural. Liquid black glass, graphite and chrome, one directional light, soft rays. Premium, quiet, mysterious.", palette: ["#000000", "#08090b", "#2a2d34", "#8a93a3", "#d6dde8"], Sample: Obsidian },
  { name: "2 · Neon night", note: "Dark and electric. Light is the only material: glow, wireframe, scanline sun. Loud and techy.", palette: ["#0a0420", "#3a0a5e", "#ff2e88", "#25f4ee", "#ffe14a"], Sample: Synthwave },
  { name: "3 · Pastel isometric", note: "A faceted diorama. Hard flat shading, no outlines, a floating island. Toy-like and precise.", palette: ["#f4d9d0", "#cfd8a9", "#e07a5f", "#c4553f", "#3d405b"], Sample: Isometric },
  { name: "4 · Blueprint", note: "The skyscraper as a technical drawing. Hairlines, dimensions, hatching, a title block. Analytical.", palette: ["#0d4a8a", "#5f9fe0", "#dbefff"], Sample: Blueprint },
  { name: "5 · Architectural realism", note: "Photographic cues: glass reflecting the sky, spandrels and slab edges, concrete grain, haze, a cast shadow. Sober and believable.", palette: ["#5f8db8", "#efe2cf", "#c5d6e0", "#4a6578", "#bdb8ae", "#7f7b74"], Sample: Architectural },
  { name: "6 · Sumi-e", note: "Matte ink wash on rice paper. One ink in many dilutions, mist and bare paper for depth, the horizon as a single brush arc, a red seal. Quiet and contemplative.", contrast: "Subtractive and organic: the only style with no light source, no outlines and no hard geometry. Everything else builds forms; this one leaves them out.", palette: ["#eee8d8", "#d8d1bd", "#8f8f88", "#2a2a28", "#b3261e"], Sample: Sumie },
  { name: "7 · Constructivist poster", note: "A 1920s-style printed poster. Three flat inks, hard diagonals, a red disc, radiating wedges, halftone and heavy type; slightly out of register. Urgent and propulsive.", contrast: "Graphic and typographic: the only style that speaks in words and lives in a rigid three-ink print limit. Its energy comes from diagonals; the others are mostly upright and calm or glowing.", palette: ["#ecdfc6", "#e0cfae", "#d6361f", "#151412"], Sample: Constructivist },
  { name: "8 · Art Deco gilt", note: "Emerald lacquer and brushed gold, strict symmetry, stepped setbacks, fan ornament over the lobby door. Ceremonial, ornate, confident.", contrast: "Ornament and precious metal. The only warm-metal, symmetric and architecturally historical style; Obsidian is also dark and premium but is cool, fluid and ornament-free.", reading: "The name sits on a gilded plaque: dark green on gold, wide-tracked geometric capitals, set on the plain base tier where nothing competes with it. The ornament is kept above and around the text, never behind it.", palette: ["#04130f", "#0f4a40", "#8a6a24", "#f3d98a", "#06201b"], Sample: Deco },
  { name: "9 · Frosted glass", note: "Light and airy: panes of frosted glass over a pastel aurora, crisp rings and orbs seen blurred through the glass. Calm, modern, soft.", contrast: "Translucency and blur. The only style where objects show what is behind them. Light, weightless and gradient-based; Architectural realism has glass too, but it is photographic and hard-edged.", reading: "Each name sits on a near-white frosted plate in dark slate rounded type: the plate hides whatever is behind it, so contrast stays high however busy the background gets. Neighbouring buildings carry their own plates.", palette: ["#f4f1fb", "#ffb7c9", "#a5cdff", "#c2b0ff", "#9be9d0", "#232a3d"], Sample: Frosted },
  { name: "10 · Steampunk (Victorian-machine inspired)", note: "A riveted brick-and-iron tower with a copper boiler, clock stage, verdigris roof, pipes and steam, in front of a giant clockwork gear and passing airships. Gas-lit, sooty, inventive.", contrast: "Mechanical and cluttered, and asymmetric on purpose: gears, rivets, pipes and gauges everywhere. Art Deco is also brass-and-dark but it is clean, symmetric and ornamental; this one is worn, functional and visibly built from parts.", reading: "The name is engraved in dark brown slab-serif capitals on a polished brass plate hung from the balcony on two chains. Bright brass against dark brick makes it the clearest shape on the building, and the clutter is kept off the plate.", season: "No weather, no foliage, no season-specific light: the world is always gas-lit under a sooty brown haze.", palette: ["#2e2118", "#7a5a3b", "#c28a35", "#f2cf7a", "#4fa593", "#6d3a2a"], Sample: Steampunk },
  { name: "11 · Atomic-age retro-future (space-age inspired)", note: "A 1950s vision of tomorrow: an hourglass pylon with a chrome saucer and glass dome, starbursts, orbit rings and a passing rocket in turquoise, cream and cherry red. Optimistic, glossy, a little kitsch.", contrast: "Chrome and optimism. It pairs soft pastel with polished metal and rounded 'future' forms. Pastel isometric is also soft, but it is matte, faceted and toy-like; this one is glossy, curved and vintage.", reading: "The name is a big oval signage cartouche: cream capitals with a turquoise offset shadow on a cherry plate with a chrome rim, clamped to the pylon. A shadow and a plate keep it readable on any background.", season: "Clean pastel air with no weather and no foliage, so nothing in it says summer or winter.", palette: ["#8ed8d0", "#fff0cf", "#e8453c", "#2ba597", "#c9d4d8"], Sample: AtomicAge },
];

export default function ArtDirections() {
  const [open, setOpen] = useState<number | null>(null);
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => { if (event.key === "Escape") setOpen(null); };
    globalThis.addEventListener("keydown", onKey);
    return () => globalThis.removeEventListener("keydown", onKey);
  }, []);

  if (open !== null) {
    const { Sample, name } = directions[open]!;
    return (
      <div style={{ position: "fixed", inset: 0, background: "#000" }}>
        <Sample />
        <button type="button" onClick={() => setOpen(null)} style={{ position: "fixed", top: 8, right: 8, zIndex: 1001, font: "12px system-ui, sans-serif", padding: "4px 10px", cursor: "pointer" }}>
          {name} · close (Esc)
        </button>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100%", boxSizing: "border-box", padding: "40px 24px 24px", background: "#17181c", color: "#d8d9de", font: "14px/1.45 system-ui, sans-serif" }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(360px, 1fr))", gap: 24, maxWidth: 1400, margin: "0 auto" }}>
        {directions.map(({ name, note, palette, contrast, reading, season, Sample }, i) => (
          <figure key={name} style={{ margin: 0 }}>
            <button type="button" onClick={() => setOpen(i)} aria-label={`${name}: open full window`} style={{ display: "block", width: "100%", aspectRatio: "4 / 3", padding: 0, border: "1px solid #333", borderRadius: 6, overflow: "hidden", cursor: "zoom-in", background: "none" }}>
              <Sample />
            </button>
            <figcaption style={{ marginTop: 10 }}>
              <strong style={{ color: "#fff" }}>{name}</strong>
              <div style={{ display: "flex", gap: 4, margin: "6px 0" }}>
                {palette.map((color) => <span key={color} title={color} style={{ width: 22, height: 12, background: color, border: "1px solid #444" }} />)}
              </div>
              <span style={{ color: "#a3a5ae" }}>{note}</span>
              {contrast === undefined ? null : <div style={{ marginTop: 6, color: "#c9cbd3" }}><em>Unlike the rest:</em> {contrast}</div>}
              {reading === undefined ? null : <div style={{ marginTop: 6, color: "#c9cbd3" }}><em>Reading the name:</em> {reading}</div>}
              {season === undefined ? null : <div style={{ marginTop: 6, color: "#c9cbd3" }}><em>Season-neutral:</em> {season}</div>}
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
