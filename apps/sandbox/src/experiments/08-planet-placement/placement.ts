// EXPLORATION: where the planet's centre stands when it walks round the screen. The centre keeps the same distance outside the screen's
// border: it runs on the screen's rectangle pushed outward by that distance, with round corners. `turn` is the direction from the centre into
// the screen (0 = the planet on the left, as today; a quarter turn = on top).

export interface Spot {
  /** The planet's centre, in screen px (outside the screen). */
  cx: number;
  cy: number;
  /** Radians, clockwise on the screen. */
  turn: number;
  where: string;
}

const QUARTER = Math.PI / 2;

/**
 * The stretches of the walk, clockwise from the middle of the left side. A side takes a share of the slider as long as the side is; a corner,
 * whose arc is very long (its radius is the distance), takes a short share so that it does not use up the slider.
 */
function stretches(width: number, height: number, distance: number) {
  const corner = Math.min(width, height) * 0.35;
  const round = (x: number, y: number, from: number, where: string) => ({
    length: corner,
    at: (t: number): Spot => { const a = from + t * QUARTER; return { cx: x - distance * Math.cos(a), cy: y - distance * Math.sin(a), turn: a, where }; },
  });
  const side = (length: number, where: string, turn: number, point: (t: number) => [number, number]) => ({
    length,
    at: (t: number): Spot => { const [cx, cy] = point(t); return { cx, cy, turn, where }; },
  });
  return [
    side(height / 2, "left side", 0, (t) => [-distance, height / 2 - (t * height) / 2]),
    round(0, 0, 0, "top-left corner"),
    side(width, "top side", QUARTER, (t) => [t * width, -distance]),
    round(width, 0, QUARTER, "top-right corner"),
    side(height, "right side", 2 * QUARTER, (t) => [width + distance, t * height]),
    round(width, height, 2 * QUARTER, "bottom-right corner"),
    side(width, "bottom side", 3 * QUARTER, (t) => [width - t * width, height + distance]),
    round(0, height, 3 * QUARTER, "bottom-left corner"),
    side(height / 2, "left side", 0, (t) => [-distance, height - (t * height) / 2]),
  ];
}

/** `walked` runs 0..1 once round the screen; 0 is today's place. */
export function spotAt(walked: number, width: number, height: number, distance: number): Spot {
  const list = stretches(width, height, distance);
  const total = list.reduce((sum, s) => sum + s.length, 0);
  let left = (((walked % 1) + 1) % 1) * total;
  for (const s of list) {
    if (left <= s.length) return s.at(left / s.length);
    left -= s.length;
  }
  return list[0]!.at(0);
}

/** The named places, as the slider's values: the middle of each side and of each corner. */
export function presets(width: number, height: number): readonly { name: string; walked: number }[] {
  const lengths = stretches(width, height, 1).map((s) => s.length);
  const total = lengths.reduce((a, b) => a + b, 0);
  const middle = (i: number): number => (lengths.slice(0, i).reduce((a, b) => a + b, 0) + lengths[i]! / 2) / total;
  return [
    { name: "↖", walked: middle(1) }, { name: "Top", walked: middle(2) }, { name: "↗", walked: middle(3) },
    { name: "Left", walked: 0 }, { name: "Right", walked: middle(4) },
    { name: "↙", walked: middle(7) }, { name: "Bottom", walked: middle(6) }, { name: "↘", walked: middle(5) },
  ];
}
