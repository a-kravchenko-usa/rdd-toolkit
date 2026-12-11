import { longitudes } from "../geometry.js";
import { fitLabel, MIN_LABEL_ROOM } from "../labelFit.js";
import type { ChromeStyle, DocumentStyle, Theme, WorldSkin } from "../skin.js";
import { makePaletteOf } from "./shared/mix.js";

// The neutral structural baseline: grey fills, 1px lines, monospace. Kept as a second implementation of the contract so a real
// skin can be compared against the bare structure. Selection = a heavier outline (the baseline has no windows). The dark theme is the
// same drawing on charcoal.
const mono = "ui-monospace, Menlo, Consolas, monospace";

interface Tokens {
  sky: string; planet: string; line: string; faint: string; fill: string; ink: string; selected: string; lit: string;
  chrome: ChromeStyle;
}

const lightDoc: DocumentStyle = {
  frameBackground: "#ffffff", frameBorder: "#9a9a9a", frameShadow: "0 2px 10px rgba(0,0,0,0.18)", frameRadius: 4,
  titleBackground: "#ececec", titleText: "#2b2b2b", titleFont: "system-ui, sans-serif",
  controlBackground: "#ffffff", controlHover: "#ececec", controlText: "#2b2b2b", activeControlBackground: "#2b2b2b", activeControlText: "#ffffff",
  bodyBackground: "#ffffff", bodyText: "#1b1b1f", bodyFont: "system-ui, -apple-system, 'Segoe UI', sans-serif",
  muted: "#55555c", accent: "#1a56c4", codeBackground: "#f4f4f7",
  token: { keyword: "#7a2f9e", string: "#0b6b2c", number: "#9a4a00", comment: "#55555c", meta: "#1a56c4", heading: "#1a56c4", link: "#1a56c4", inserted: "#0b6b2c", deleted: "#a11a1a" },
};
const darkDoc: DocumentStyle = {
  frameBackground: "#1f1f23", frameBorder: "#66666e", frameShadow: "0 2px 12px rgba(0,0,0,0.6)", frameRadius: 4,
  titleBackground: "#2c2c32", titleText: "#e6e6ea", titleFont: "system-ui, sans-serif",
  controlBackground: "#1f1f23", controlHover: "#34343b", controlText: "#e6e6ea", activeControlBackground: "#e6e6ea", activeControlText: "#1f1f23",
  bodyBackground: "#17171a", bodyText: "#e4e4e8", bodyFont: "system-ui, -apple-system, 'Segoe UI', sans-serif",
  muted: "#a0a0aa", accent: "#7fb0ff", codeBackground: "#232328",
  token: { keyword: "#d7a4ff", string: "#7ee6a0", number: "#f2c96b", comment: "#b0b0b8", meta: "#95b9ff", heading: "#95b9ff", link: "#95b9ff", inserted: "#7ee6a0", deleted: "#ffa5a5" },
};

const tokens: Readonly<Record<Theme, Tokens>> = {
  light: {
    sky: "#f3f3f3", planet: "#dcdcdc", line: "#2b2b2b", faint: "#9a9a9a", fill: "#ffffff", ink: "#2b2b2b", selected: "#000000", lit: "#fff7cf",
    chrome: { document: lightDoc, chipBackground: "#ffffff", chipHover: "#ececec", chipText: "#2b2b2b", chipBorder: "#9a9a9a", currentBackground: "#2b2b2b", currentText: "#ffffff", separator: "#888", shadow: "none", font: "system-ui, sans-serif" },
  },
  dark: {
    sky: "#141416", planet: "#2a2a2e", line: "#d4d4da", faint: "#6c6c74", fill: "#1d1d21", ink: "#e6e6ea", selected: "#ffffff", lit: "#4a4528",
    chrome: { document: darkDoc, chipBackground: "#232328", chipHover: "#34343b", chipText: "#e6e6ea", chipBorder: "#66666e", currentBackground: "#e6e6ea", currentText: "#1d1d21", separator: "#8a8a94", shadow: "none", font: "system-ui, sans-serif" },
  },
};

const tokensOf = makePaletteOf(tokens);

export const wireframe: WorldSkin = {
  id: "wireframe",
  title: "Wireframe (structure only)",
  description: "neutral grey baseline",
  chrome: { light: tokens.light.chrome, dark: tokens.dark.chrome },
  background: ({ view, theme, sky }) => <rect width={view.width} height={view.height} fill={tokensOf(theme, sky).sky} />,
  terrain: ({ planet, params, view, spin, longitudeStep, theme, sky }) => {
    const t = tokensOf(theme, sky);
    return (
      <>
        <circle cx={planet.cx} cy={planet.cy} r={planet.r} fill={t.planet} stroke={t.line} strokeWidth="1.5" />
        {longitudes(params, view, spin, longitudeStep).map(({ alpha, points }) => (
          <path key={alpha.toFixed(4)} d={`M${points.map((pt) => `${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`).join("L")}`} fill="none" stroke={t.faint} strokeWidth="1" />
        ))}
      </>
    );
  },
  building: (b, { selectedId, theme, sky }) => {
    const t = tokensOf(theme, sky);
    const selected = selectedId === b.id;
    return (
      <g transform={`translate(${b.base.x} ${b.base.y}) rotate(${(b.angle * 180) / Math.PI})`}>
        <rect x="0" y={-b.thickness / 2} width={b.length} height={b.thickness} fill={t.fill} stroke={selected ? t.selected : t.line} strokeWidth={selected ? 2.4 : 1.2} />
        {!b.empty ? <rect x="3" y={-b.thickness * 0.22} width={b.thickness * 0.2} height={b.thickness * 0.44} fill={selected ? t.selected : t.faint} /> : null}
      </g>
    );
  },
  billboard: (b, { params, selectedId, openFileId, theme, sky }) => {
    const t = tokensOf(theme, sky);
    const lit = selectedId === b.id || openFileId === b.id;
    const parts = b.parts ?? { pole: 0, panel: b.length };
    const T = b.thickness;
    const charW = params.labelSize * 0.6;
    const text = fitLabel(b.name, params.fileMaxChars, parts.panel - 12, (s) => s.length * charW);
    return (
      <g transform={`translate(${b.base.x} ${b.base.y}) rotate(${(b.angle * 180) / Math.PI})`}>
        <line x1="0" y1="0" x2={parts.pole} y2="0" stroke={t.line} strokeWidth="2" />
        <rect x={parts.pole} y={-T / 2} width={parts.panel} height={T} fill={lit ? t.lit : t.fill} stroke={lit ? t.selected : t.line} strokeWidth={lit ? 2.2 : 1.2} />
        <text x={parts.pole + parts.panel / 2} y="0" textAnchor="middle" dominantBaseline="central" opacity={b.opacity} fontFamily={mono} fontSize={params.labelSize} fill={t.ink}>{text}</text>
      </g>
    );
  },
  label: (b, { params, selectedId, theme, sky }, name) => {
    const t = tokensOf(theme, sky);
    const h = params.labelSize + 8;
    const charW = params.labelSize * 0.6;
    // along the building, from its base (past the door marker, if any) outward, using its whole length
    const start = b.empty ? 6 : 3 + b.thickness * 0.2 + 6;
    const room = Math.max(MIN_LABEL_ROOM, b.length - start - 6);
    const text = fitLabel(name, Number.POSITIVE_INFINITY, room - 12, (s) => s.length * charW);
    const w = text.length * charW + 12;
    const selected = selectedId === b.id;
    return (
      <g opacity={b.opacity} transform={`translate(${b.base.x} ${b.base.y}) rotate(${(b.angle * 180) / Math.PI})`}>
        <rect x={start} y={-h / 2} width={w} height={h} fill={t.fill} stroke={selected ? t.selected : t.faint} strokeWidth={selected ? 1.4 : 0.8} />
        <text x={start + 6} y="0" dominantBaseline="central" fontFamily={mono} fontSize={params.labelSize} fontWeight={selected ? 700 : 400} fill={t.ink}>{text}</text>
      </g>
    );
  },
};
