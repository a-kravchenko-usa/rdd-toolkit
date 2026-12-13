// Story v2/010 Sandbox case: the UNBUILT REPAIR WORKSHOP (FR-007), a prototype drawing for PD-8. It is an action, never a `fixes/` folder, so it
// borrows the GHOST BUILDING's idiom (translucent volume, dashed edges, an unbuilt foundation, a plus) and the real workshop's silhouette
// (a low wide shed, a monitor roof, two door openings, the gear on the ridge). Drawn with the foundation's kit only; nothing in production.

import type { ReactNode } from "react";
import { clamp, foreshortening, kitOf, paletteOf, type Placed, type SceneContext } from "../../../world.js";

export type WorkshopVariant = "ghost-shed" | "outline-plot";

type Seg = readonly [readonly [number, number, number], readonly [number, number, number]];

function gear(cx: number, cy: number, r: number, teeth: number): string {
  const pts: string[] = [];
  const inner = r * 0.76;
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const w = (Math.PI * 2) / teeth;
    const at = (ang: number, rad: number): string => `${(cx + rad * Math.cos(ang)).toFixed(1)} ${(cy + rad * Math.sin(ang)).toFixed(1)}`;
    pts.push(`${at(a - w * 0.28, inner)}L${at(a - w * 0.16, r)}L${at(a + w * 0.16, r)}L${at(a + w * 0.28, inner)}`);
  }
  return `M${pts.join("L")}Z`;
}

export function unbuiltWorkshop(b: Placed, ctx: SceneContext, variant: WorkshopVariant, lit: boolean): ReactNode {
  const P = paletteOf(ctx.theme, ctx.sky, ctx.season);
  const sx = foreshortening(b, ctx);
  const k = kitOf(b, sx);
  const tone = P.tones[0]!;
  const ink = lit ? P.screen.lit : P.label.text;
  const hw = clamp(b.thickness * 0.66, 22, 32);
  const D = clamp(b.thickness * 0.74, 24, 40);
  const H = 48;
  const rise = 5;
  const dashed = (segments: readonly Seg[], w: number, opacity: number): ReactNode => (
    <path
      d={segments.map(([a, c]) => { const [ax, ay] = k.at(...a); const [cx, cy] = k.at(...c); return `M${ax.toFixed(1)} ${ay.toFixed(1)}L${cx.toFixed(1)} ${cy.toFixed(1)}`; }).join("")}
      fill="none" stroke={ink} strokeWidth={w} strokeDasharray="4 3.2" strokeLinecap="round" vectorEffect="non-scaling-stroke" opacity={opacity}
    />
  );
  const plot: Seg[] = [
    [[0, -hw - 4, -6], [0, hw + 4, -6]], [[0, hw + 4, -6], [0, hw + 4, D + 4]], [[0, hw + 4, D + 4], [0, -hw - 4, D + 4]], [[0, -hw - 4, D + 4], [0, -hw - 4, -6]],
  ];
  const doors: Seg[] = [-hw * 0.5, hw * 0.5].flatMap((c): Seg[] => {
    const lo = c - hw * 0.4;
    const hi = c + hw * 0.4;
    const top = H * 0.72;
    return [[[0, lo, 0], [top, lo, 0]], [[top, lo, 0], [top, hi, 0]], [[top, hi, 0], [0, hi, 0]]];
  });
  const shed: Seg[] = [
    [[0, -hw, 0], [H, -hw, 0]], [[0, hw, 0], [H, hw, 0]], [[H, -hw, 0], [H + rise, -hw * 0.66, 0]], [[H + rise, -hw * 0.66, 0], [H + rise, hw * 0.66, 0]], [[H + rise, hw * 0.66, 0], [H, hw, 0]],
    [[H, -hw, 0], [H, -hw, D]], [[H, hw, 0], [H, hw, D]], [[H + rise, -hw * 0.66, 0], [H + rise, -hw * 0.66, D]], [[H + rise, hw * 0.66, 0], [H + rise, hw * 0.66, D]],
    [[H + rise, -hw * 0.66, D], [H + rise, hw * 0.66, D]],
  ];
  const plus = (cx: number, cy: number, arm: number, t: number): readonly (readonly [number, number])[] => [
    [cx - t, cy - arm], [cx + t, cy - arm], [cx + t, cy - t], [cx + arm, cy - t], [cx + arm, cy + t], [cx + t, cy + t],
    [cx + t, cy + arm], [cx - t, cy + arm], [cx - t, cy + t], [cx - arm, cy + t], [cx - arm, cy - t], [cx - t, cy - t],
  ];
  const cog = H + rise + 18;
  return (
    <g transform={k.tf} data-unbuilt-workshop={variant}>
      {dashed(plot, 1.4, 0.9)}
      {variant === "ghost-shed" ? (
        <>
          {k.box({ x0: 0, x1: H, y0: -hw, y1: hw, z1: D, tone, opacity: lit ? 0.3 : 0.16 })}
          {dashed([...shed, ...doors], 1.3, lit ? 1 : 0.8)}
          {k.rod([H + rise, 0, D * 0.5], [cog - 9, 0, D * 0.5], 1.6, ink, 0.7)}
          {k.deep(D * 0.5, <path d={gear(cog, 0, 10, 9)} fill="none" stroke={ink} strokeWidth={1.3} strokeDasharray="3 2.4" vectorEffect="non-scaling-stroke" opacity={0.85} />)}
          {k.flat(plus(H * 0.36, 0, hw * 0.55, 4.6), lit ? P.screen.lit : "#ffffff", 0, lit ? 0.95 : 0.8)}
        </>
      ) : (
        <>
          {/* only the plot: a poured slab, the outline of the shed's footprint and its two door openings, a crate of parts and the gear lying ready */}
          {k.box({ x0: 0, x1: 3, y0: -hw - 2, y1: hw + 2, z0: -4, z1: D + 2, tone })}
          {dashed([[[3, -hw, 0], [3, hw, 0]], [[3, hw, 0], [3, hw, D]], [[3, hw, D], [3, -hw, D]], [[3, -hw, D], [3, -hw, 0]]], 1.3, 0.9)}
          {dashed([[[3, -hw, 0], [26, -hw, 0]], [[3, hw, 0], [26, hw, 0]]], 1.1, 0.6)}
          {k.box({ x0: 3, x1: 12, y0: -hw + 4, y1: -hw + 14, z0: 4, z1: 12, tone: P.tones[2] ?? tone })}
          {k.deep(4, <path d={gear(20, hw * 0.4, 9, 9)} fill={P.tones[1]?.side ?? ink} opacity={0.85} />)}
          {k.flat(plus(18, -hw * 0.2, hw * 0.42, 3.8), lit ? P.screen.lit : "#ffffff", 0, 0.9)}
        </>
      )}
      {k.hit(0, cog + 14, -hw - 6, hw + 6, D)}
      {/* the name plate, as the ghost building's and the launchpad's plaques lie along their objects */}
      <g transform={k.plain} pointerEvents="none">
        <rect x={(cog + 18) * sx} y={-10.5} width={112} height={21} rx={10.5} fill={lit ? P.screen.lit : P.label.plate} />
        <text x={(cog + 18) * sx + 56} y={0.5} textAnchor="middle" dominantBaseline="central" fontFamily="ui-rounded, 'SF Pro Rounded', 'Nunito', system-ui, sans-serif" fontWeight={600} fontSize={12} fill={P.label.text}>Report a defect</text>
      </g>
    </g>
  );
}
