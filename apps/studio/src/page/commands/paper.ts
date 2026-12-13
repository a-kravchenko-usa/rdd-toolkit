// Story v2/010 (PD-10): the Paper Flight composer's geometry, as pure functions, ported unchanged from the approved Sandbox case (`paper.ts`). The paper is a real sheet in three dimensions:
//  - the DART: the sheet is cut along the creases of a classic paper airplane, and each piece is turned about its crease in order (the top
//    corners to the middle, the new edges to the middle again, the halving into a keel, the wings folded back out);
//  - the QUARTERS: the same sheet folded twice, for unfolding as it arrives;
//  - the CRUMPLE: the sheet as a mesh of small triangles drawn together into a ball.
// Coordinates: x to the right, y toward the nose (up the screen), z toward the viewer.

export type V3 = readonly [number, number, number];
export interface Face {
  points: V3[];
  /** The edge starting at each point: the sheet's own rim, or a crease (its step number). */
  edges: (number | "rim")[];
}

interface Vertex { fx: number; fy: number; x: number; y: number; edge: number | "rim" }
interface Piece { poly: Vertex[]; axes: ({ ax: number; ay: number; dx: number; dy: number } | undefined)[]; layers: number[] }
interface Line { ax: number; ay: number; dx: number; dy: number }

const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));
/** 0 before `a`, 1 after `b`, smooth between. */
export const step = (p: number, a: number, b: number): number => { const t = clamp01((p - a) / (b - a)); return t * t * (3 - 2 * t); };

const side = (l: Line, x: number, y: number): number => l.dx * (y - l.ay) - l.dy * (x - l.ax);

/** Cuts a polygon by a line of the folded sheet: the part where `side` is positive, and the rest. */
function cut(poly: readonly Vertex[], line: Line, crease: number): [Vertex[], Vertex[]] {
  const parts: [Vertex[], Vertex[]] = [[], []];
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length]!;
    const sa = side(line, a.x, a.y);
    const sb = side(line, b.x, b.y);
    if (sa > 1e-6) parts[0].push(a);
    else if (sa < -1e-6) parts[1].push(a);
    else { parts[0].push({ ...a, edge: sb > 0 ? a.edge : crease }); parts[1].push({ ...a, edge: sb < 0 ? a.edge : crease }); }
    if ((sa > 1e-6 && sb < -1e-6) || (sa < -1e-6 && sb > 1e-6)) {
      const t = sa / (sa - sb);
      const at = { fx: a.fx + (b.fx - a.fx) * t, fy: a.fy + (b.fy - a.fy) * t, x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
      parts[sa > 0 ? 0 : 1].push({ ...at, edge: crease });
      parts[sa > 0 ? 1 : 0].push({ ...at, edge: a.edge });
    }
  });
  return parts;
}

const mirrored = (l: Line, x: number, y: number): [number, number] => {
  const along = (x - l.ax) * l.dx + (y - l.ay) * l.dy;
  return [2 * (l.ax + along * l.dx) - x, 2 * (l.ay + along * l.dy) - y];
};

/** Folds the pieces over `line`: whatever lies on the side of `toward` moves, and lands on top of the stack. */
function fold(pieces: readonly Piece[], line: Line, crease: number, toward: readonly [number, number]): Piece[] {
  const sign = Math.sign(side(line, toward[0], toward[1]));
  const top = Math.max(...pieces.map((p) => p.layers[p.layers.length - 1]!));
  return pieces.flatMap((piece) => {
    const [plus, minus] = cut(piece.poly, line, crease);
    const [moving, staying] = sign > 0 ? [plus, minus] : [minus, plus];
    const layer = piece.layers[piece.layers.length - 1]!;
    const out: Piece[] = [];
    if (staying.length > 2) out.push({ poly: staying, axes: [...piece.axes], layers: [...piece.layers] });
    if (moving.length > 2) {
      // the normal of the axis points to the side that moves, so a positive turn lifts the paper toward the viewer
      const d = sign > 0 ? { ax: line.ax, ay: line.ay, dx: line.dx, dy: line.dy } : { ax: line.ax, ay: line.ay, dx: -line.dx, dy: -line.dy };
      const axes = [...piece.axes];
      axes[crease] = d;
      out.push({ poly: moving.map((v) => { const [x, y] = mirrored(line, v.x, v.y); return { ...v, x, y }; }), axes, layers: [...piece.layers] });
      out[out.length - 1]!.layers[crease + 1] = 2 * top + 1 - layer;
    }
    return out;
  });
}

/** Records, for every piece, its layer after each step (a piece a step did not move keeps its layer). */
const settle = (pieces: Piece[], crease: number): Piece[] => pieces.map((p) => { const layers = [...p.layers]; layers[crease + 1] ??= layers[crease]!; return { ...p, layers }; });

const sheet = (w: number, h: number): Piece => ({
  poly: ([[-w / 2, h / 2], [w / 2, h / 2], [w / 2, -h / 2], [-w / 2, -h / 2]] as const).map(([x, y]) => ({ fx: x, fy: y, x, y, edge: "rim" })),
  axes: [], layers: [0],
});

/** Turns a point about a line lying in the sheet's plane; positive turns lift the side its normal points to toward the viewer. */
function turn([x, y, z]: V3, l: Line, angle: number): V3 {
  const nx = -l.dy;
  const ny = l.dx;
  const along = (x - l.ax) * l.dx + (y - l.ay) * l.dy;
  const out = (x - l.ax) * nx + (y - l.ay) * ny;
  const out2 = out * Math.cos(angle) - z * Math.sin(angle);
  return [l.ax + along * l.dx + out2 * nx, l.ay + along * l.dy + out2 * ny, out * Math.sin(angle) + z * Math.cos(angle)];
}

// ---- the dart ------------------------------------------------------------------------------------------------------------------------

export interface DartFolds { corners: number; edges: number; keel: number; wings: number }

export function dartOf(w: number, h: number): (f: DartFolds) => Face[] {
  const nose: readonly [number, number] = [0, h / 2];
  const unit = (dx: number, dy: number): { dx: number; dy: number } => { const n = Math.hypot(dx, dy); return { dx: dx / n, dy: dy / n }; };
  const line = (dx: number, dy: number): Line => ({ ax: nose[0], ay: nose[1], ...unit(dx, dy) });
  const reach = Math.min(w / 2, h * 0.92); // how far down the first fold's crease goes
  const eighth = Math.PI / 8;
  let pieces: Piece[] = [sheet(w, h)];
  // 1: the two top corners to the middle
  pieces = fold(pieces, line(-reach, -reach), 0, [-w / 2, h / 2]);
  pieces = settle(fold(pieces, line(reach, -reach), 0, [w / 2, h / 2]), 0);
  // 2: the new slanting edges to the middle again
  pieces = fold(pieces, line(-Math.sin(eighth), -Math.cos(eighth)), 1, [-w, 0]);
  pieces = settle(fold(pieces, line(Math.sin(eighth), -Math.cos(eighth)), 1, [w, 0]), 1);
  // 3 and 4: the creases of the keel and of the two wings (they are turned in space, not mirrored)
  const keel = w * 0.13;
  const wingLine = (s: number): Line => line(s * keel, -h);
  const halves = (p: Piece, l: Line, crease: number): Piece[] => cut(p.poly, l, crease).filter((poly) => poly.length > 2).map((poly) => ({ ...p, poly }));
  pieces = pieces.flatMap((p) => halves(p, { ax: 0, ay: 0, dx: 0, dy: 1 }, 2));
  pieces = pieces.flatMap((p) => halves(p, wingLine(-1), 3)).flatMap((p) => halves(p, wingLine(1), 3));

  const parts = pieces.map((p) => {
    const cx = p.poly.reduce((t, v) => t + v.x, 0) / p.poly.length;
    const cy = p.poly.reduce((t, v) => t + v.y, 0) / p.poly.length;
    const s = cx < 0 ? -1 : 1;
    const wing = Math.abs(cx) > (keel * (h / 2 - cy)) / h;
    return { ...p, s, wing };
  });

  return ({ corners, edges, keel: k, wings }) => parts.map(({ poly, axes, layers, s, wing }) => {
    const layer = layers[0]! + (layers[1]! - layers[0]!) * (corners / Math.PI) + (layers[2]! - layers[1]!) * (edges / Math.PI);
    // the wing's crease, with its normal pointing outward
    const c = wingLine(s);
    const out: Line = s > 0 ? c : { ...c, dx: -c.dx, dy: -c.dy };
    return {
      edges: poly.map((v) => v.edge),
      points: poly.map((v): V3 => {
        let q: V3 = [v.fx, v.fy, 0];
        if (axes[0] !== undefined) q = turn(q, axes[0], corners);
        if (axes[1] !== undefined) q = turn(q, axes[1], edges);
        q = [q[0], q[1], q[2] + layer * 0.9];
        if (wing && wings > 0) q = turn(q, out, wings);
        // the halving: both halves go back from the middle line
        const [x, y, z] = q;
        return [x * Math.cos(k) + s * z * Math.sin(k), y, -s * x * Math.sin(k) + z * Math.cos(k)];
      }),
    };
  });
}

// ---- quarters, for the unfolding as it arrives --------------------------------------------------------------------------------------

export function quartersOf(w: number, h: number): (first: number, second: number) => Face[] {
  let pieces: Piece[] = [sheet(w, h)];
  pieces = settle(fold(pieces, { ax: 0, ay: 0, dx: 1, dy: 0 }, 0, [0, h]), 0);
  pieces = settle(fold(pieces, { ax: 0, ay: 0, dx: 0, dy: 1 }, 1, [-w, 0]), 1);
  return (first, second) => pieces.map(({ poly, axes, layers }) => {
    const layer = layers[0]! + (layers[1]! - layers[0]!) * (first / Math.PI) + (layers[2]! - layers[1]!) * (second / Math.PI);
    return {
      edges: poly.map((v) => v.edge),
      points: poly.map((v): V3 => {
        let q: V3 = [v.fx, v.fy, 0];
        if (axes[0] !== undefined) q = turn(q, axes[0], first);
        if (axes[1] !== undefined) q = turn(q, axes[1], second);
        return [q[0], q[1], q[2] + layer * 2];
      }),
    };
  });
}

// ---- the crumple ---------------------------------------------------------------------------------------------------------------------

function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** `c` runs 0 (flat) to 1 (a ball of radius `radius`). */
export function crumpleOf(w: number, h: number, radius: number): (c: number) => Face[] {
  const nx = 6;
  const ny = 7;
  const rand = random(41);
  const mesh = Array.from({ length: ny + 1 }, (_, j) => Array.from({ length: nx + 1 }, (_, i) => {
    const inner = i > 0 && i < nx;
    const middle = j > 0 && j < ny;
    const x = -w / 2 + (w / nx) * (i + (inner ? (rand() - 0.5) * 0.6 : 0));
    const y = h / 2 - (h / ny) * (j + (middle ? (rand() - 0.5) * 0.6 : 0));
    const u = x / (w / 2);
    const v = y / (h / 2);
    const r = Math.max(Math.abs(u), Math.abs(v));
    const angle = Math.atan2(v, u) + (rand() - 0.5) * 1.5;
    const rho = radius * (0.3 + 0.7 * r) * (0.7 + rand() * 0.55);
    const ball: V3 = [rho * Math.cos(angle), rho * Math.sin(angle), radius * (1 - r * r) + (rand() - 0.5) * radius * 1.1];
    return { flat: [x, y, 0] as V3, ball, buckle: (rand() - 0.5) * Math.min(w, h) * 0.2 };
  }));
  return (c) => {
    const at = (i: number, j: number): V3 => {
      const m = mesh[j]![i]!;
      // it buckles first, then it is drawn together
      const k = c * c * (3 - 2 * c);
      const b = m.buckle * Math.sin(Math.PI * Math.min(1, c * 1.15));
      return [m.flat[0] + (m.ball[0] - m.flat[0]) * k, m.flat[1] + (m.ball[1] - m.flat[1]) * k, m.ball[2] * k + b];
    };
    const faces: Face[] = [];
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        const [a, b, d, e] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
        const rims = [j === 0, i === nx - 1, j === ny - 1, i === 0].map((r): number | "rim" => (r ? "rim" : 0));
        if ((i + j) % 2 === 0) faces.push({ points: [a, b, d], edges: [rims[0]!, rims[1]!, 0] }, { points: [a, d, e], edges: [0, rims[2]!, rims[3]!] });
        else faces.push({ points: [a, b, e], edges: [rims[0]!, 0, rims[3]!] }, { points: [b, d, e], edges: [rims[1]!, rims[2]!, 0] });
      }
    }
    return faces;
  };
}

// ---- placing the paper on the screen ----------------------------------------------------------------------------------------------

export interface Basis { x: V3; y: V3; z: V3 }

const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit3 = (a: V3): V3 => { const n = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / n, a[1] / n, a[2] / n]; };
const mix3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** How the paper is held: from leaning back a little (folding) to flying away, up and into the sky. */
export function heading(tilt: number, flying: number): Basis {
  const lean: V3 = [0, Math.cos(tilt), -Math.sin(tilt)];
  const face: V3 = [0, Math.sin(tilt), Math.cos(tilt)];
  const nose: V3 = unit3([0.62, 0.46, -0.64]);
  const belly: V3 = [0.16, -0.82, -0.55];
  const y = unit3(mix3(lean, nose, flying));
  const rough = mix3(face, belly, flying);
  const k = dot(rough, y);
  const z = unit3([rough[0] - y[0] * k, rough[1] - y[1] * k, rough[2] - y[2] * k]);
  return { x: cross(y, z), y, z };
}

export interface Placement {
  at: { x: number; y: number };
  scale: number;
  basis?: Basis;
  /** A turn in the plane of the screen (rad). */
  spin?: number;
  /**
   * 0: order the pieces by how high they lie on the sheet (the layers of a fold, however the sheet is leaning); 1: by their depth in the
   * scene (the airplane seen from aside). In between while it turns.
   */
  solid?: number;
}

export interface Drawn {
  key: number;
  points: string;
  /** 0 (in shadow) to 1 (lit). */
  light: number;
  front: boolean;
  depth: number;
  edges: { d: string; rim: boolean; crease: number }[];
}

const CAMERA = 1500;
const LIGHT = unit3([-0.35, 0.55, 0.76]);

/** Projects the faces and sorts them far to near (the painter's order). */
export function draw(faces: readonly Face[], { at, scale, basis, spin = 0, solid = 1 }: Placement): Drawn[] {
  const s = Math.sin(spin);
  const c = Math.cos(spin);
  return faces.map((face, key) => {
    const world = face.points.map((p): V3 => {
      const q: V3 = basis === undefined ? p : [
        basis.x[0] * p[0] + basis.y[0] * p[1] + basis.z[0] * p[2],
        basis.x[1] * p[0] + basis.y[1] * p[1] + basis.z[1] * p[2],
        basis.x[2] * p[0] + basis.y[2] * p[1] + basis.z[2] * p[2],
      ];
      return [q[0] * c - q[1] * s, q[0] * s + q[1] * c, q[2]];
    });
    const screen = world.map((p) => {
      const f = (CAMERA / (CAMERA - Math.min(p[2], CAMERA * 0.6))) * scale;
      return `${(at.x + p[0] * f).toFixed(1)} ${(at.y - p[1] * f).toFixed(1)}`;
    });
    // the face's normal, from the first corner and the two that span the most of it
    let normal: V3 = [0, 0, 0];
    const o = world[0]!;
    for (let i = 1; i + 1 < world.length; i++) {
      const a = world[i]!;
      const b = world[i + 1]!;
      const n = cross([a[0] - o[0], a[1] - o[1], a[2] - o[2]], [b[0] - o[0], b[1] - o[1], b[2] - o[2]]);
      normal = [normal[0] + n[0], normal[1] + n[1], normal[2] + n[2]];
    }
    const n = unit3(normal);
    // the flat sheet's corners run clockwise on the screen, so its front has a normal pointing away (-z) by this rule
    const front = n[2] <= 0;
    return {
      key,
      points: screen.join(" "),
      light: Math.abs(dot(n, LIGHT)),
      front,
      depth: (world.reduce((t, p) => t + p[2], 0) * solid + face.points.reduce((t, p) => t + p[2], 0) * (1 - solid)) / world.length,
      edges: face.edges.flatMap((edge, i) => (edge === "rim" || edge >= 0 ? [{ d: `M${screen[i]!}L${screen[(i + 1) % screen.length]!}`, rim: edge === "rim", crease: edge === "rim" ? -1 : edge }] : [])),
    };
  }).sort((a, b) => a.depth - b.depth);
}
