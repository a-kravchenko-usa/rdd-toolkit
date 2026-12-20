import type { Theme } from "../look/skin.js";
import { onSpot, type Grounded } from "./ground.js";
import { onPlate } from "../primitives/text.js";
import { sans } from "./paper.js";

// THE FRUIT TREE (Story v2/011, FR-022): the uncommitted changes of the project, seen on the ground. A tended tree in its own stone bed, which no scenery tree has: one fruit per changed
// file up to eighteen and a basket for the rest, a cloud with "?" where the state is not known. Its label says the same in words. A drawing only: the consumer lays its own button over it.

/** Fruit places in the crown, fixed, so that a tree with more changes keeps the fruit it had. */
const FRUIT: readonly (readonly [number, number])[] = [
  [-20, -70], [14, -88], [26, -66], [-6, -96], [-30, -84], [4, -62], [34, -82], [-16, -56], [-2, -80],
  [22, -102], [-22, -98], [38, -64], [-38, -68], [12, -74], [-12, -108], [8, -110], [30, -94], [-34, -56],
];

export const FRUIT_MAX = FRUIT.length;

const EDGE: Record<Theme, string> = { light: "#6f6488", dark: "#d8d2ea" };
const INK: Record<Theme, string> = { light: "#3a3254", dark: "#f1eefb" };
const PLATE: Record<Theme, string> = { light: "#fbf8ff", dark: "#322d4c" };

export interface FruitTreeProps {
  at: Grounded;
  theme: Theme;
  /** How many files are changed, or `undefined` when that is not known. */
  count: number | undefined;
  /** What the label says. */
  words: string;
  lit?: boolean | undefined;
}

export function FruitTree({ at, theme, count, words, lit }: FruitTreeProps) {
  const { spot, squash, opacity } = at;
  const crown = theme === "light" ? ["#7fae6a", "#95c17c", "#6d9a5c"] : ["#3f6a52", "#4c7a5e", "#345a47"];
  const fruit = Math.min(count ?? 0, FRUIT_MAX);
  const shortened = `translate(${String(spot.x)} ${String(spot.y)}) rotate(${String(spot.turn)}) scale(1 ${squash.toFixed(3)}) rotate(${String(-spot.turn)}) translate(${String(-spot.x)} ${String(-spot.y)})`;
  const width = words.length * 7 + 22;
  return (
    <g data-fruit-tree={count === undefined ? "unknown" : count === 0 ? "clean" : "changes"} aria-hidden="true" style={{ pointerEvents: "none" }} opacity={opacity}>
      <g transform={shortened}>
        <g transform={onSpot(spot)}>
          {lit === true ? <ellipse data-lit="1" cx="0" cy="-70" rx="62" ry="66" fill="#ffe29a" opacity="0.4" /> : null}
          <ellipse cx="0" cy="2" rx="38" ry="8" fill={theme === "light" ? "#c9b8a2" : "#6b6173"} />
          <ellipse cx="0" cy="-1" rx="31" ry="5.5" fill={theme === "light" ? "#9a7b5c" : "#574538"} />
          <path d="M-7 -1C-4 -16 -5 -30 -10 -48L-22 -62M-10 -48L-2 -62M4 -1C3 -20 5 -36 12 -48L26 -60M2 -30L2 -62" stroke={theme === "light" ? "#8f6646" : "#77594a"} strokeWidth="7" fill="none" strokeLinecap="round" />
          {count === undefined ? (
            <g data-cloud="?">
              <path d="M-40 -60C-56 -70 -44 -96 -26 -94C-28 -116 8 -126 16 -108C38 -116 52 -92 38 -80C56 -68 40 -44 20 -54C10 -40 -16 -40 -20 -52C-30 -46 -44 -50 -40 -60Z" fill={theme === "light" ? "#e8e4ee" : "#4b4766"} opacity="0.85" stroke={EDGE[theme]} strokeWidth="2" strokeDasharray="6 5" />
              <text x="0" y="-78" textAnchor="middle" dominantBaseline="central" fontFamily={sans} fontWeight="800" fontSize="28" fill={INK[theme]} style={onPlate(theme === "light" ? "#e8e4ee" : "#4b4766", INK[theme])}>?</text>
            </g>
          ) : (
            <>
              <circle cx="-22" cy="-72" r="25" fill={crown[2]} />
              <circle cx="22" cy="-74" r="26" fill={crown[0]} />
              <circle cx="0" cy="-92" r="29" fill={crown[1]} />
              <circle cx="0" cy="-66" r="22" fill={crown[0]} />
              {FRUIT.slice(0, fruit).map(([x, y], i) => (
                <g key={i} data-fruit={i + 1}>
                  <circle cx={x} cy={y} r="5.6" fill="#e2503c" />
                  <circle cx={x - 1.8} cy={y - 1.8} r="1.6" fill="#ffd1c4" />
                  <path d={`M${String(x)} ${String(y - 5)}q2 -4 5 -3`} stroke="#5c7a3f" strokeWidth="1.3" fill="none" />
                </g>
              ))}
            </>
          )}
          {(count ?? 0) > FRUIT_MAX ? (
            <g data-basket="1" transform="translate(34 -4)">
              {[[-7, -13], [3, -15], [10, -11]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="5.4" fill="#e2503c" />)}
              <path d="M-15 -12H17L13 4H-11Z" fill="#b98a62" />
              <path d="M-13 -6H15M-12 -1H14" stroke="#8f6646" strokeWidth="1.2" />
            </g>
          ) : null}
          {/* the label lies in the ground's own plane, turned and shortened with the planet like the names of the other objects */}
          <g transform="translate(0 26)">
            <rect x={-width / 2} y="-10" width={width} height="20" rx="10" fill={PLATE[theme]} stroke={EDGE[theme]} />
            <text y="0.5" textAnchor="middle" dominantBaseline="central" fontFamily={sans} fontWeight="800" fontSize="12" fill={INK[theme]} style={onPlate(PLATE[theme], INK[theme])}>{words}</text>
          </g>
        </g>
      </g>
    </g>
  );
}
