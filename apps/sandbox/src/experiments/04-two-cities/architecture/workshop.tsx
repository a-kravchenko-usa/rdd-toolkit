import type { ReactNode } from "react";
import type { Placed } from "../../03-world-layout/geometry.js";
import type { SceneContext } from "../../03-world-layout/skin.js";
import { envOf } from "./env.js";
import { clamp, panes, type Pane, type XY } from "./kit.js";

// THE FIXES WORKSHOP and its REPAIR BAYS: a mechanical repair facility, never a tower.
//
//   workshop   a LOW wide shed in pale sheet steel with two big roller GARAGE DOORS (one shut, one open on a lift, its bay lit when selected), a
//              WORKBENCH with its tools and a tool chest on the apron in front, an engine HOIST (an A-frame with a boom and chain),
//              an industrial MONITOR ROOF (a low pitch with a glazed clerestory on top), ventilation (an exhaust stack, a turbine vent and a
//              duct) and a big GEAR standing on a post on the roof ridge (a machine part, not an icon)
//   bay        a documented Fix workspace: an open SERVICE BAY, not a closed building: a concrete service platform with a yellow edge, a half-height
//              back wall carrying a tool rack, a canopy on two posts, and under it a VEHICLE LIFT (two yellow columns, a carriage and arms) holding a
//              raised car with its wheels hanging, a work lamp, and a tool cart. Exposed repair equipment; nothing like a Story's tower.

/** A gear as a path: `teeth` teeth round a body, with a hole in its middle. */
export function gearPath(cx: number, cy: number, r: number, teeth: number): string {
  const pts: string[] = [];
  const inner = r * 0.76;
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const w = (Math.PI * 2) / teeth;
    const at = (ang: number, rad: number): string => `${(cx + rad * Math.cos(ang)).toFixed(1)} ${(cy + rad * Math.sin(ang)).toFixed(1)}`;
    pts.push(`${at(a - w * 0.28, inner)}L${at(a - w * 0.16, r)}L${at(a + w * 0.16, r)}L${at(a + w * 0.28, inner)}`);
  }
  return `M${pts.join("L")}Z M${(cx + r * 0.28).toFixed(1)} ${cy.toFixed(1)}a${(r * 0.28).toFixed(1)} ${(r * 0.28).toFixed(1)} 0 1 0 ${(-r * 0.56).toFixed(1)} 0a${(r * 0.28).toFixed(1)} ${(r * 0.28).toFixed(1)} 0 1 0 ${(r * 0.56).toFixed(1)} 0Z`;
}

const slats = (x0: number, x1: number, y0: number, y1: number, n: number): string => Array.from({ length: n }, (_, i) => `M${x0 + ((x1 - x0) * (i + 1)) / (n + 1)} ${y0}V${y1}`).join("");

export interface WorkshopDims {
  height: number;
  half: number;
  depth: number;
}

export function workshopDims(nominal: number, thickness: number): WorkshopDims {
  return { height: clamp(nominal * 0.9, 40, 52), half: clamp(thickness * 0.66, 22, 32), depth: clamp(thickness * 0.74, 24, 40) };
}

export function repairWorkshop(b: Placed, ctx: SceneContext): ReactNode {
  const env = envOf(b, ctx);
  const { k, M, glow } = env;
  const { height: Hw, half: hw, depth: D } = workshopDims(env.nominal, b.thickness);
  const doorH = Hw * 0.72;
  const doorW = hw * 0.8;
  const centres = [-hw * 0.5, hw * 0.5] as const;
  const roofRise = 5;
  const lantern = Hw + roofRise;
  const glass: Pane[] = [[lantern + 1.5, -hw * 0.3, 5, hw * 0.18], [lantern + 1.5, -hw * 0.06, 5, hw * 0.18], [lantern + 1.5, hw * 0.18, 5, hw * 0.18]];
  const roof: XY[] = [[Hw, -hw - 1.6], [Hw + roofRise, -hw * 0.66], [Hw + roofRise, hw * 0.66], [Hw, hw + 1.6]];
  const bays = (
    <g>
      {centres.map((c, i) => {
        const lo = c - doorW / 2;
        const open = i === 1;
        return (
          <g key={i}>
            {/* the door frame: a yellow-and-ink hazard border round the opening */}
            <rect x="2" y={lo - 1.8} width={doorH + 2.4} height={doorW + 3.6} fill={M.yellow.front} />
            {open ? (
              <>
                <rect x="2" y={lo} width={doorH} height={doorW} fill={glow.alive ? glow.lit : M.glass.deep} style={{ transition: "fill 420ms ease-out" }} />
                {/* the shutter, rolled up into its housing at the top, and a vehicle lift: two yellow posts with a platform */}
                <rect x={doorH * 0.78} y={lo} width={doorH * 0.22} height={doorW} fill={M.orange.front} />
                <rect x="4" y={lo + 3} width={doorH * 0.5} height="2.6" fill={M.steelGrey.front} />
                <rect x="4" y={lo + doorW - 5.6} width={doorH * 0.5} height="2.6" fill={M.steelGrey.front} />
                <rect x={doorH * 0.24} y={lo + 3} width="3" height={doorW - 6} fill={M.steelGrey.side} />
              </>
            ) : (
              <>
                <rect x="2" y={lo} width={doorH} height={doorW} fill={M.orange.front} />
                <path d={slats(2, doorH + 2, lo, lo + doorW, 7)} stroke={M.orange.side} strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
                <rect x={doorH - 2} y={lo + doorW * 0.4} width="3" height={doorW * 0.2} rx="1" fill={M.steelGrey.side} />
              </>
            )}
          </g>
        );
      })}
    </g>
  );
  const cogX = lantern + 20;
  return (
    <g transform={k.tf} data-workshop="1">
      {k.box({ x0: 0, x1: 3, y0: -hw - 4, y1: hw + 4, z0: -6, z1: D + 4, tone: M.concrete })}
      {/* the apron in front of the doors */}
      {k.box({ x0: 3, x1: 5, y0: -hw - 2, y1: hw + 2, z0: -6, z1: 0, tone: M.concrete })}
      {/* roof equipment behind the ridge first: the duct across the back, the exhaust stack */}
      {k.tubeY({ a0: -hw * 0.9, a1: hw * 0.2, c: lantern + 1, zc: D * 0.82, r: 2.4, tone: M.steelGrey })}
      {k.tubeX({ a0: Hw + 2, a1: Hw + roofRise + 24, c: -hw * 0.68, zc: D * 0.7, r: 2.8, tone: M.steelGrey })}
      {/* the shed */}
      {k.box({ x0: 3, x1: Hw, y0: -hw, y1: hw, z1: D, tone: M.sky, decor: bays })}
      {k.prism(roof, { z1: D + 1.6, z0: -1.4, tone: M.steelGrey })}
      {/* the clerestory lantern along the ridge, its windows lit with the rest */}
      {k.box({ x0: Hw + roofRise, x1: lantern + 7, y0: -hw * 0.4, y1: hw * 0.4, z0: D * 0.22, z1: D * 0.78, tone: M.sky })}
      {panes(k, glass.map(([x, y, w, h]): Pane => [x + 5.5, y, w, h]), glow, D * 0.22)}
      {/* a turbine vent on the pitch, with its fins */}
      {k.tubeX({ a0: Hw + 3, a1: Hw + roofRise + 11, c: hw * 0.62, zc: D * 0.5, r: 4.6, tone: M.steel })}
      {k.rods([[[Hw + roofRise + 3, hw * 0.62 - 4], [Hw + roofRise + 11, hw * 0.62 + 4]], [[Hw + roofRise + 3, hw * 0.62 + 4], [Hw + roofRise + 11, hw * 0.62 - 4]]], 1, M.steel.side, D * 0.5 - 4.6)}
      {/* equipment on the apron in front of the doors: a workbench with a vice and tools, a red tool chest, and an engine hoist lifting an engine block */}
      {[[-hw + 3, -9], [-hw + 3, -3], [-5, -9], [-5, -3]].map(([y, z], i) => <g key={i}>{k.box({ x0: 3, x1: 10, y0: y! - 1.2, y1: y! + 1.2, z0: z! - 1.2, z1: z! + 1.2, tone: M.wood })}</g>)}
      {k.box({ x0: 10, x1: 13, y0: -hw + 1, y1: -3, z0: -12, z1: -1, tone: M.wood })}
      {k.box({ x0: 13, x1: 18, y0: -hw + 4, y1: -hw + 9, z0: -9, z1: -4, tone: M.steelGrey })}
      {k.rod([13.4, -hw + 13, -4], [13.4, -9, -9], 2, M.steelGrey.front)}
      {k.rod([13.4, -hw + 14, -9], [20, -hw + 14, -9], 1.6, M.red.front)}
      {k.box({ x0: 3, x1: 14, y0: 4, y1: 13, z0: -12, z1: -4, tone: M.red })}
      {k.rods([[[3, hw + 4], [26, hw - 2]], [[3, hw + 12], [26, hw + 6]]], 2.6, M.yellow.side, -6)}
      {k.rod([26, hw + 2, -6], [38, hw - 8, -6], 2.8, M.yellow.front)}
      {k.rod([38, hw - 8, -6], [30, hw - 8, -6], 0.9, M.ink)}
      {k.box({ x0: 22, x1: 30, y0: hw - 12, y1: hw - 4, z0: -9, z1: -3, tone: M.steelGrey })}
      {/* the gear on its post on the ridge: the workshop's emblem, as a machine part */}
      {k.rod([lantern + 7, 0, D * 0.5], [cogX - 9, 0, D * 0.5], 2.4, M.steelGrey.side)}
      {k.deep(D * 0.5, <path d={gearPath(cogX, 0, 11, 9)} fill={M.steelGrey.front} fillRule="evenodd" />)}
      {k.hit(0, cogX + 14, -hw - 6, hw + 6, D)}
    </g>
  );
}

export interface BayDims {
  height: number;
  half: number;
  depth: number;
}

export function bayDims(nominal: number, thickness: number): BayDims {
  return { height: clamp(nominal * 0.9, 38, 48), half: clamp(thickness * 0.5, 18, 26), depth: clamp(thickness * 0.54, 18, 30) };
}

export function repairBay(b: Placed, ctx: SceneContext): ReactNode {
  const env = envOf(b, ctx);
  const { k, M, glow, night } = env;
  const { height: H, half: hw, depth: D } = bayDims(env.nominal, b.thickness);
  const lampOn = glow.alive || night > 0.5;
  const lift = hw - 4; // the lift's columns stand at the sides of the bay
  const carH = H * 0.2;
  const carX = H * 0.42; // where the raised car's floor is
  return (
    <g transform={k.tf} data-bay="1">
      {/* the service platform, with a yellow edge strip along the front */}
      {k.box({ x0: 0, x1: 3, y0: -hw - 5, y1: hw + 5, z0: -8, z1: D + 3, tone: M.concrete })}
      {k.box({ x0: 3, x1: 4.6, y0: -hw - 5, y1: hw + 5, z0: -8, z1: -5.4, tone: M.yellow })}
      {/* the half-height back wall, with its tool rack: a pegboard carrying a spanner, a hammer and a saw */}
      {k.box({ x0: 3, x1: H * 0.82, y0: -hw, y1: hw, z0: D - 4, z1: D, tone: M.sky, decor: (
        <g>
          <rect x={H * 0.4} y={-hw + 3} width={H * 0.34} height={2 * hw - 6} fill={M.sky.side} opacity="0.8" />
          <path d={`M${H * 0.46} ${-hw + 6}H${H * 0.7}M${H * 0.5} ${-2}H${H * 0.7}M${H * 0.46} ${hw - 10}H${H * 0.68}`} stroke={M.steelGrey.front} strokeWidth="1.8" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </g>
      ) })}
      {/* the vehicle lift: two yellow columns with a carriage on each, and a car riding on the arms, its wheels hanging */}
      {[-1, 1].map((s) => k.box({ x0: 3, x1: H * 0.72, y0: s * lift - 1.8, y1: s * lift + 1.8, z0: D * 0.3, z1: D * 0.3 + 5, tone: M.yellow }))}
      {[-1, 1].map((s) => k.box({ x0: carX - 4, x1: carX - 1, y0: s * (lift - 1) - 4, y1: s * (lift - 1) + 4, z0: D * 0.3 - 1, z1: D * 0.3 + 6, tone: M.steelGrey }))}
      {k.box({ x0: carX, x1: carX + carH, y0: -hw + 6, y1: hw - 6, z0: D * 0.2, z1: D * 0.8, tone: M.coral, decor: (
        <g>
          <rect x={carX + carH * 0.25} y={-hw + 8} width={carH * 0.5} height={5} fill={M.red.side} opacity="0.5" />
          <circle cx={carX + carH * 0.5} cy={hw - 9.4} r="1.5" fill={glow.alive ? glow.lit : M.cream} />
        </g>
      ) })}
      {k.box({ x0: carX + carH, x1: carX + carH * 1.75, y0: -hw * 0.42, y1: hw * 0.42, z0: D * 0.3, z1: D * 0.7, tone: M.coral, decor: <rect x={carX + carH * 1.1} y={-hw * 0.36} width={carH * 0.5} height={hw * 0.72} fill={M.glass.tint} /> })}
      {[-1, 1].map((s) => k.disc({ x: carX - 1.6, y: s * (hw - 11), r: 3.6, z0: D * 0.2 - 1.2, z1: D * 0.2 + 1.8, tone: { front: M.ink, top: M.ink, side: M.ink }, rings: [{ r: 3.6, fill: M.ink }, { r: 1.5, fill: M.steelGrey.top }] }))}
      {/* the canopy on two posts: a slab with an orange fascia, and a work lamp hanging from it that lights with the bay */}
      {[-1, 1].map((s) => k.box({ x0: 3, x1: H, y0: s * (hw + 1.5) - 1.6, y1: s * (hw + 1.5) + 1.6, z0: -4, z1: -0.6, tone: M.steelGrey }))}
      {k.box({ x0: H, x1: H + 2.4, y0: -hw - 3, y1: hw + 3, z0: -5, z1: D * 0.5, tone: M.orange })}
      {k.rod([H, 0, 3], [H - 8, 0, 3], 0.9, M.ink)}
      <g transform={`translate(${k.dx * 3} ${k.dy * 3})`}>
        <circle cx={H - 10} cy="0" r="8" fill="#ffd98a" opacity={lampOn ? 0.35 : 0} style={{ transition: "opacity 420ms ease-out" }} />
        <circle cx={H - 10} cy="0" r="2.8" fill={lampOn ? "#fff3c8" : M.steelGrey.front} style={{ transition: "fill 420ms ease-out" }} />
      </g>
      {/* a tool cart with drawers, beside the platform */}
      {k.box({ x0: 3, x1: 14, y0: hw + 7, y1: hw + 15, z0: 0, z1: 9, tone: M.red, decor: <path d={`M5 ${hw + 8.6}H12M5 ${hw + 11}H12M5 ${hw + 13.4}H12`} stroke={M.red.side} strokeWidth="0.9" vectorEffect="non-scaling-stroke" /> })}
      {k.hit(0, H + 6, -hw - 6, hw + 18, D)}
    </g>
  );
}
