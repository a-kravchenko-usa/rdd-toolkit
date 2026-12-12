import type { ReactNode } from "react";
import type { Placed } from "../layout/geometry.js";
import type { SceneContext } from "../look/skin.js";
import { acceptanceOf, checklistRows, type BlockerState, type StoryStages } from "./states.js";
import { envOf, halo, plaque, textOn } from "./env.js";
import { reducedMotion, type Tone, type XY } from "../primitives/kit.js";
import { docDims } from "./documents.js";

// THE RECORDS OF A STORY AND OF A VERSION, as physical objects (no billboard, no icon on a panel):
//
//   03-tasks.md               a CONSTRUCTION CHECKLIST STATION: a freestanding yellow steel frame holding a checklist board under a hard hat. Each parent
//                             slice is a row: a socket and a line. A done slice carries a physical tick, a bent green rod bolted in front of its row,
//                             the line struck through in green; an open slice has an empty socket. A checklist may show its own progress: it IS the
//                             checklist. With no slice data the rows are blank and nothing is ticked.
//   03-implementation-log.md  a CONSTRUCTION JOURNAL: an open book lying on a timber workbench, a stack of pages with visible thickness on each side of
//                             a raised spine, lines of entries written on both pages, a ribbon and a pencil.
//   04-reconcile.md           an INSPECTION CERTIFICATE: a gold frame on an architectural presentation stand (a stepped plinth and two columns, a
//                             pediment). A gold seal with a green tick appears ONLY when the mock state establishes acceptance (the Reconcile stage is
//                             completed); awaiting approval shows the seal's ring and ribbon, unstamped; anything else only an empty, dashed seal place.
//   ISSUES.md                 a CIVIC NOTICE BOARD: two posts under a little roof, a cork board with many pinned notices, an amber header, and a counter
//                             plate showing the number of open Issues. A clean registry shows 0; a registry that could not be read shows a dash, never 0.
//   RELEASE-BLOCKERS.md       an EMERGENCY WARNING BEACON: a heavy concrete base, a tapering steel lattice tower (never a bar, gate or barrier), a lamp housing and a big lamp. Open Release
//                             Blockers: the lamp glows red, pulses gently and throws two slowly turning cones. None (a valid, empty registry): a dark, inactive
//                             lens. Unknown: a pale lens ringed by a dashed outline, signalling nothing either way.

// ---- the construction checklist station -------------------------------------------------------------------------------------------

/**
 * `slices`: the parent slices of the Story's task breakdown (true = done), in order. One row per slice up to 15 (`checklistRows`: above 15 the first 14 individually and the 15th row
 * for slices 15 to N, done only when all of them are); the rows and their marks scale with the pitch so that every count stays legible, and at five rows or fewer draw exactly as before
 * (Story v2/009, D-8). With `undefined` there is no slice data: the board has NO rows at all, so that it can never be taken for a recorded list whose slices are all open.
 */
export function tasksStation(b: Placed, ctx: SceneContext, slices: readonly boolean[] | undefined): ReactNode {
  const env = envOf(b, ctx);
  const { k, M } = env;
  const { half: hw } = docDims(b.thickness);
  const list = slices === undefined ? [] : checklistRows(slices);
  const rows = list.length;
  const x0 = 24;
  const x1 = 108;
  const top = x1 - 12;
  const pitch = rows === 0 ? 0 : (top - x0 - 8) / rows;
  // the marks are those of five rows (a pitch of 12.8) or smaller, in proportion to the pitch (never larger than at five rows)
  const sc = Math.min(1, pitch / 12.8);
  const boardY = hw - 4;
  const bz = 8; // the board stands this deep
  const decor = (
    <g>
      {Array.from({ length: rows }, (_, i) => {
        const done = list[i] === true;
        const xc = x0 + 8 + pitch * (i + 0.5);
        return (
          <g key={i} data-row={i} data-done={done ? "1" : "0"}>
            <rect x={xc - 4 * sc} y={-boardY + 5} width={8 * sc} height="8" rx={1.4 * sc} fill={done ? M.mint.side : M.white.side} />
            <rect x={xc - 3 * sc} y={-boardY + 6} width={6 * sc} height="6" rx={1 * sc} fill={done ? M.mint.top : M.white.top} />
            <rect x={xc - 1.4 * sc} y={-boardY + 16} width={2.8 * sc} height={2 * boardY - 24} rx={1.2 * sc} fill={done ? M.mint.front : M.steelGrey.top} opacity={done ? 0.9 : 0.8} />
          </g>
        );
      })}
    </g>
  );
  const ticks = Array.from({ length: rows }, (_, i): ReactNode => {
    if (list[i] !== true) return null;
    const xc = x0 + 8 + pitch * (i + 0.5);
    const cy = -boardY + 9;
    const tick: Array<readonly [XY, XY]> = [[[xc + 2.2 * sc, cy - 3.2], [xc - 2 * sc, cy - 0.4]], [[xc - 2 * sc, cy - 0.4], [xc + 3.8 * sc, cy + 4]]];
    return <g key={i}>{k.rods(tick, 2.8 * sc, M.mint.side, bz - 3.6)}{k.rods(tick, 1.6 * sc, M.mint.top, bz - 4.4)}</g>;
  });
  return (
    <g data-tasks="1">
      <g transform={k.tf}>
        {halo(env, 0, x1 + 12, -hw, hw)}
        {k.box({ x0: 0, x1: 3, y0: -hw - 4, y1: hw + 4, z0: -4, z1: 24, tone: M.concrete })}
        {/* the frame: two steel uprights with foot plates, a cross-bar at each end of the board, and a brace to the ground */}
        {[-1, 1].map((s) => k.box({ x0: 3, x1: x1, y0: s * (hw + 1) - 2.2, y1: s * (hw + 1) + 2.2, z0: 3, z1: 15, tone: M.yellow }))}
        {k.rods([[[3, -hw + 2], [x0 + 6, -hw + 8]], [[3, hw - 2], [x0 + 6, hw - 8]]], 2.4, M.yellow.side, 17)}
        {k.box({ x0: x1 - 4, x1: x1, y0: -hw - 1, y1: hw + 1, z0: 3, z1: 15, tone: M.yellow })}
        {k.box({ x0: x0 - 4, x1: x0, y0: -hw - 1, y1: hw + 1, z0: 3, z1: 15, tone: M.yellow })}
        {/* the checklist board, its rows, and the physical ticks bolted in front of the done ones */}
        {k.box({ x0, x1: top, y0: -boardY, y1: boardY, z0: 6, z1: 6 + bz, tone: M.white, decor })}
        {ticks}
        {/* the hard hat on top of the frame, with its brim */}
        {k.deep(8, (
          <g>
            <rect x={x1} y="-11" width="2.6" height="22" rx="1" fill={M.yellow.side} />
            <path d={`M${x1 + 2.6} -10A10 10 0 0 1 ${x1 + 2.6} 10Z`} fill={M.yellow.front} />
            <path d={`M${x1 + 2.6} -10A10 10 0 0 1 ${x1 + 2.6} -2`} fill="none" stroke={M.yellow.top} strokeWidth="2" strokeLinecap="round" />
          </g>
        ))}
        {k.hit(0, x1 + 16, -hw - 6, hw + 6, 20)}
      </g>
      {plaque(env, b, x1 + 22, Math.max(200, env.nominal - x1 - 30))}
    </g>
  );
}

// ---- the construction journal -----------------------------------------------------------------------------------------------------

export function implementationJournal(b: Placed, ctx: SceneContext): ReactNode {
  const env = envOf(b, ctx);
  const { k, M } = env;
  const hw = docDims(b.thickness).half * 1.2;
  const D = 40;
  const bench = 26;
  const page: Tone = { front: M.white.side, top: M.white.top, side: "#ffffff" };
  const cover = M.brickDeep;
  const pageTop = bench + 6.4 + 9; // the pages are 9 thick
  const lines = (y0: number, y1: number): ReactNode[] =>
    [8, 13, 18, 23, 28, 33].map((z, i) => k.rod([pageTop + 0.2, y0 + (i % 3 === 2 ? 3 : 0), z], [pageTop + 0.2, y1 - (i % 2 === 0 ? 0 : 4), z], 1.3, M.ink, 0.85));
  const edge = (y0: number, y1: number): ReactNode => (
    <path d={[1.5, 3, 4.5, 6, 7.5].map((d) => `M${bench + 6.4 + d} ${y0}V${y1}`).join("")} stroke={M.steelGrey.top} strokeWidth="0.9" opacity="0.9" vectorEffect="non-scaling-stroke" />
  );
  return (
    <g data-journal="1">
      <g transform={k.tf}>
        {halo(env, 0, 70, -hw, hw)}
        {k.box({ x0: 0, x1: 3, y0: -hw - 4, y1: hw + 4, z0: -6, z1: D + 8, tone: M.concrete })}
        {/* the workbench: four legs, a stretcher, a timber top */}
        {[[-1, 3], [1, 3], [-1, D - 3], [1, D - 3]].map(([s, z]) => k.box({ x0: 3, x1: bench, y0: s! * (hw - 3) - 2.4, y1: s! * (hw - 3) + 2.4, z0: z! - 2.4, z1: z! + 2.4, tone: M.wood }))}
        {k.box({ x0: 10, x1: 13.5, y0: -hw + 3, y1: hw - 3, z0: D - 5, z1: D - 1, tone: M.wood })}
        {k.box({ x0: bench, x1: bench + 4, y0: -hw - 3, y1: hw + 3, z0: -3, z1: D + 3, tone: M.wood })}
        {/* the open book: the cover, a page stack either side of the spine (its thickness shows as layered edges), entries written on both pages */}
        {k.box({ x0: bench + 4, x1: bench + 6.4, y0: -hw + 1, y1: hw - 1, z0: 1, z1: D - 1, tone: cover })}
        {k.box({ x0: bench + 6.4, x1: pageTop, y0: 1.6, y1: hw - 3, z0: 3, z1: D - 3, tone: page, decor: edge(1.6, hw - 3) })}
        {k.box({ x0: bench + 6.4, x1: pageTop, y0: -hw + 3, y1: -1.6, z0: 3, z1: D - 3, tone: page, decor: edge(-hw + 3, -1.6) })}
        {k.box({ x0: bench + 4, x1: pageTop + 1.4, y0: -1.8, y1: 1.8, z0: 1, z1: D - 1, tone: cover })}
        {lines(-hw + 5, -3.4)}
        {lines(3.4, hw - 5)}
        {/* the ribbon marker hanging from the spine, and a pencil laid across the right page */}
        {k.rod([pageTop + 1.2, 0, D - 3], [pageTop + 1.2, 0, D + 7], 2, M.red.front)}
        {k.rod([pageTop + 0.9, 6, 8], [pageTop + 0.9, hw - 7, 24], 2.4, M.mustard.front)}
        {k.rod([pageTop + 0.9, hw - 7, 24], [pageTop + 0.9, hw - 4.4, 26.6], 2.4, M.ink)}
        {k.hit(0, pageTop + 6, -hw - 6, hw + 6, D + 8)}
      </g>
      {plaque(env, b, pageTop + 44, 200)}
    </g>
  );
}

// ---- the inspection certificate ---------------------------------------------------------------------------------------------------

export function acceptanceCertificate(b: Placed, ctx: SceneContext, stages: StoryStages | undefined): ReactNode {
  const env = envOf(b, ctx);
  const { k, M } = env;
  const { half: hw } = docDims(b.thickness);
  const acceptance = acceptanceOf(stages);
  const D = 24;
  const f0 = 34;
  const f1 = 104;
  const fh = hw - 1;
  const seal = { x: 88, r: 8.6 };
  const paper = (
    <g>
      <rect x={f0 + 3} y={-fh + 3} width={f1 - f0 - 6} height={2 * fh - 6} fill={M.cream} />
      {/* the heading and the written lines: all run along the certificate, like every text in this world */}
      <rect x={f0 + 8} y={-fh * 0.6} width="40" height="3.4" fill={M.ink} opacity="0.85" />
      {[-0.36, -0.12, 0.12, 0.36].map((t, i) => <rect key={t} x={f0 + 8} y={fh * t - 0.8} width={i === 3 ? 26 : 38} height="1.7" fill={M.steelGrey.front} opacity="0.7" />)}
      {acceptance === "accepted" ? (
        <g data-seal="accepted">
          <polygon points={`${seal.x - 3},${-seal.r * 0.6} ${seal.x - 17},${-seal.r * 1.9} ${seal.x - 16},${-seal.r * 0.3}`} fill={M.red.front} />
          <polygon points={`${seal.x - 3},${seal.r * 0.6} ${seal.x - 17},${seal.r * 1.9} ${seal.x - 16},${seal.r * 0.3}`} fill={M.red.side} />
          <circle cx={seal.x} cy="0" r={seal.r} fill={M.gold.front} />
          <circle cx={seal.x} cy="0" r={seal.r * 0.78} fill="none" stroke={M.gold.top} strokeWidth="1.2" strokeDasharray="2.2 1.6" />
          <polyline points={`${seal.x + 3.6},-4.4 ${seal.x - 1},0.2 ${seal.x + 5},5`} fill="none" stroke={M.mint.side} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      ) : acceptance === "pending" ? (
        <g data-seal="pending">
          <polygon points={`${seal.x - 3},${-seal.r * 0.6} ${seal.x - 17},${-seal.r * 1.9} ${seal.x - 16},${-seal.r * 0.3}`} fill={M.steelGrey.top} />
          <polygon points={`${seal.x - 3},${seal.r * 0.6} ${seal.x - 17},${seal.r * 1.9} ${seal.x - 16},${seal.r * 0.3}`} fill={M.steelGrey.front} />
          <circle cx={seal.x} cy="0" r={seal.r} fill="none" stroke={M.mustard.front} strokeWidth="2" />
        </g>
      ) : (
        <circle data-seal="none" cx={seal.x} cy="0" r={seal.r} fill="none" stroke={M.steelGrey.top} strokeWidth="1.3" strokeDasharray="2.4 2.4" />
      )}
    </g>
  );
  const pediment: XY[] = [[f1, -fh - 2], [f1 + 9, 0], [f1, fh + 2]];
  return (
    <g data-certificate={acceptance}>
      <g transform={k.tf}>
        {halo(env, 0, f1 + 10, -hw, hw)}
        {/* the presentation stand: a stepped plinth, two stone columns carrying the frame, and a pediment crowning it */}
        {k.box({ x0: 0, x1: 4, y0: -hw - 3, y1: hw + 3, z0: -4, z1: D + 4, tone: M.stoneDeep })}
        {k.box({ x0: 4, x1: 8, y0: -hw + 3, y1: hw - 3, z0: -1, z1: D + 1, tone: M.stone })}
        {[-1, 1].map((s) => k.box({ x0: 8, x1: f0, y0: s * (hw - 14) - 3.4, y1: s * (hw - 14) + 3.4, z0: 4, z1: 11, tone: M.stone }))}
        {k.box({ x0: f0 - 3, x1: f0, y0: -hw + 3, y1: hw - 3, z0: 2, z1: 13, tone: M.stoneDeep })}
        {/* the frame, with the certificate in it */}
        {k.box({ x0: f0, x1: f1, y0: -fh, y1: fh, z0: 4, z1: 8, tone: M.gold, decor: paper })}
        {k.prism(pediment, { z0: 3.6, z1: 8.4, tone: M.stoneDeep })}
        {k.hit(0, f1 + 12, -hw - 4, hw + 4, D)}
      </g>
      {plaque(env, b, f1 + 18, Math.max(200, env.nominal - f1 - 26))}
    </g>
  );
}

// ---- the civic notice board -------------------------------------------------------------------------------------------------------

/** `open`: the number of open Issues, or `undefined` when the registry is unavailable (a dash, never a made-up zero). */
export function noticeBoard(b: Placed, ctx: SceneContext, open: number | undefined): ReactNode {
  const env = envOf(b, ctx);
  const { k, M } = env;
  const { half: hw } = docDims(b.thickness);
  const count = open === undefined ? "–" : String(open);
  const x0 = 24;
  const x1 = 86;
  const D = 22;
  const notices: Array<{ x: number; y: number; w: number; h: number; tone: Tone; tilt: number }> = [
    { x: 30, y: -hw + 6, w: 15, h: 13, tone: M.white, tilt: -4 }, { x: 31, y: -hw + 22, w: 13, h: 14, tone: M.mustard, tilt: 3 },
    { x: 33, y: 4, w: 15, h: 12, tone: M.sky, tilt: -2 }, { x: 53, y: -hw + 8, w: 14, h: 15, tone: M.coral, tilt: 5 },
    { x: 54, y: -hw + 26, w: 15, h: 12, tone: M.white, tilt: -3 }, { x: 56, y: 6, w: 14, h: 14, tone: M.mint, tilt: 2 },
  ];
  const board = (
    <g>
      <rect x={x1 - 9} y={-hw + 3} width="9" height={2 * hw - 6} fill={M.yellow.front} />
      {notices.map((n, i) => {
        const cx = n.x + n.w / 2;
        const cy = n.y + n.h / 2;
        return (
          <g key={i} data-notice={i} transform={`rotate(${n.tilt} ${cx} ${cy})`}>
            <rect x={n.x} y={n.y} width={n.w} height={n.h} fill={n.tone.front} />
            {[0.3, 0.55, 0.8].map((t) => <rect key={t} x={n.x + n.w * t - 0.7} y={n.y + 2} width="1.4" height={n.h - 4} fill={M.ink} opacity="0.35" />)}
            <circle cx={n.x + 1.6} cy={cy} r="1.5" fill={M.red.front} />
          </g>
        );
      })}
    </g>
  );
  const attention = open === undefined ? M.steelGrey.top : open > 0 ? M.yellow.front : M.mint.front;
  return (
    <g data-notice-board={open === undefined ? "unknown" : String(open)}>
      <g transform={k.tf}>
        {halo(env, 0, x1 + 26, -hw, hw)}
        {k.box({ x0: 0, x1: 3, y0: -hw - 4, y1: hw + 4, z0: -3, z1: D + 4, tone: M.concrete })}
        {/* two timber posts, a cork board between them with its pinned notices, and a little roof over the top */}
        {[-1, 1].map((s) => k.box({ x0: 3, x1: x1 + 4, y0: s * (hw + 1) - 2.2, y1: s * (hw + 1) + 2.2, z0: 4, z1: 11, tone: M.wood }))}
        {k.box({ x0, x1, y0: -hw + 1, y1: hw - 1, z0: 5, z1: 9, tone: M.wood, decor: <g><rect x={x0 + 2} y={-hw + 3} width={x1 - x0 - 4} height={2 * hw - 6} fill={M.stoneDeep.front} />{board}</g> })}
        {k.box({ x0: x1, x1: x1 + 3, y0: -hw - 2, y1: hw + 2, z0: 2, z1: 14, tone: M.violet })}
        {/* the counter plate above the roof: a dark plate carrying the number of open Issues in lit digits, and an amber lamp */}
        {k.box({ x0: x1 + 3, x1: x1 + 21, y0: -hw * 0.55, y1: hw * 0.55, z0: 5, z1: 10, tone: M.steelGrey, decor: <rect x={x1 + 5} y={-hw * 0.55 + 2} width="14" height={hw * 1.1 - 4} rx="1.4" fill={M.ink} /> })}
        <circle cx={x1 + 26} cy={k.dy * 7} r="3.4" fill={attention} />
      </g>
      {textOn(env, x1 + 12, 0, 5, count, 12, open === undefined ? M.steelGrey.top : open > 0 ? M.yellow.top : M.mint.top)}
      {plaque(env, b, x1 + 32, Math.max(200, env.nominal - x1 - 40))}
      <g transform={k.tf}>{k.hit(0, x1 + 32, -hw - 6, hw + 6, D)}</g>
    </g>
  );
}

// ---- the emergency warning beacon -------------------------------------------------------------------------------------------------

export function warningBeacon(b: Placed, ctx: SceneContext, state: BlockerState): ReactNode {
  const env = envOf(b, ctx);
  const { k, M } = env;
  const { half: hw } = docDims(b.thickness);
  const calm = reducedMotion();
  const D = 26;
  const zc = D / 2;
  const mast = 100;
  const lampX = mast + 14;
  const glowOn = state === "open";
  const lens = glowOn ? "#ff7a59" : state === "clear" ? M.steelGrey.side : M.glass.tint;
  const R = 9;
  return (
    <g data-beacon={state}>
      <g transform={k.tf}>
        {halo(env, 0, lampX + 12, -hw, hw)}
        {/* the substantial base: a wide slab, a stepped concrete plinth and a plant room with a door */}
        {k.box({ x0: 0, x1: 3, y0: -hw - 3, y1: hw + 3, z0: -4, z1: D + 4, tone: M.concrete })}
        {k.box({ x0: 3, x1: 16, y0: -hw + 3, y1: hw - 3, z0: 0, z1: D, tone: M.stoneDeep })}
        {k.box({ x0: 16, x1: 19, y0: -hw + 8, y1: hw - 8, z0: 3, z1: D - 3, tone: M.concrete })}
        <rect x="3" y={-hw * 0.2} width="9" height={hw * 0.4} fill={M.ink} />
        {/* the tower: a tapering steel lattice, wide at the foot and narrow under the lamp, two faces of it with ring beams between, so it reads as a tower and never as a bar */}
        {[zc - 8, zc + 8].map((z) => (
          <g key={z}>
            {k.rods([[[19, -15], [mast, -4.5]], [[19, 15], [mast, 4.5]]], 2.8, z < zc ? M.steelGrey.front : M.steelGrey.side, z)}
            {k.rods(Array.from({ length: 8 }, (_, i): readonly [XY, XY] => {
              const x0 = 19 + ((mast - 19) * i) / 8;
              const x1 = 19 + ((mast - 19) * (i + 1)) / 8;
              const w0 = 15 - (10.5 * i) / 8;
              const w1 = 15 - (10.5 * (i + 1)) / 8;
              return i % 2 === 0 ? [[x0, -w0], [x1, w1]] : [[x0, w0], [x1, -w1]];
            }), 1.2, z < zc ? M.yellow.front : M.yellow.side, z)}
          </g>
        ))}
        {[0, 1, 2, 3, 4].map((i) => {
          const x = 19 + ((mast - 19) * i) / 4.4;
          const w = 15 - (10.5 * (x - 19)) / (mast - 19);
          return <g key={i}>{k.rod([x, -w, zc - 8], [x, -w, zc + 8], 1.8, M.steelGrey.top)}{k.rod([x, w, zc - 8], [x, w, zc + 8], 1.8, M.steelGrey.side)}</g>;
        })}
        {/* the lamp deck and housing */}
        {k.box({ x0: mast, x1: mast + 4, y0: -14, y1: 14, z0: zc - 13, z1: zc + 13, tone: M.steelGrey })}
        {k.tubeX({ a0: mast + 4, a1: lampX, c: 0, zc, r: 8, tone: M.steelGrey, cap: false })}
        {/* light: two cones turning slowly round the lamp, and a soft pulsing glow, only while open Release Blockers are known */}
        <g transform={`translate(${k.dx * zc} ${k.dy * zc})`} pointerEvents="none">
          {glowOn ? (
            <>
              <g opacity="0.3">
                {calm ? null : <animateTransform attributeName="transform" type="rotate" from={`0 ${lampX + 3} 0`} to={`360 ${lampX + 3} 0`} dur="18s" repeatCount="indefinite" />}
                {[-1, 1].map((s) => <polygon key={s} points={`${lampX + 3},${s * 3} ${lampX + 10},${s * 34} ${lampX - 12},${s * 30}`} fill="#ff7a59" />)}
                {calm ? null : <animate attributeName="opacity" values="0.18;0.34;0.18" dur="3.4s" repeatCount="indefinite" />}
              </g>
              <circle cx={lampX + 3} cy="0" r="17" fill="#ff7a59" opacity="0.16">
                {calm ? null : <animate attributeName="opacity" values="0.08;0.24;0.08" dur="3.4s" repeatCount="indefinite" />}
              </circle>
            </>
          ) : null}
          <circle cx={lampX + 3} cy="0" r={R} fill={lens}>
            {glowOn && !calm ? <animate attributeName="opacity" values="0.82;1;0.82" dur="3.4s" repeatCount="indefinite" /> : null}
          </circle>
          {state === "unknown" ? <circle cx={lampX + 3} cy="0" r={R + 3.4} fill="none" stroke={M.steelGrey.top} strokeWidth="1.3" strokeDasharray="2.6 2.4" /> : null}
          <circle cx={lampX + 5} cy="-2.6" r="2.4" fill="#ffffff" opacity={glowOn ? 0.55 : 0.28} />
        </g>
        {k.hit(0, lampX + 20, -hw - 4, hw + 4, D)}
      </g>
      {plaque(env, b, lampX + 34, Math.max(200, env.nominal - lampX - 40))}
    </g>
  );
}
