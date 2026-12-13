// Story v2/010 Sandbox (mock): the Kite composer's frame. It draws the kite in the state the flight says (kite.ts) and lays the form, which
// the composer gives it, on the sail. It holds no form state and runs no animation of its own.

import { useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { mixValue, outlinePath, type Box, type CloudStyle, type Pt, type Theme } from "../../../world.js";
import { BLEED, poseOf, tailOf, type Flight } from "./kite.js";
import "./kite.css";

export interface KiteStage {
  flight: Flight;
  /** Where the action it came from stands. */
  origin: Pt;
  theme: Theme;
  view: { width: number; height: number };
  /** The composer's horizontal middle. */
  cx: number;
  /** Where the terminal cloud will open. */
  target: Box;
  cloud: CloudStyle;
}

const TERRACOTTA = "#e07a5f";
const SAGE = "#6f9d7e";
const SAND = "#e8c4a0";

export function KiteFrame({ stage, label, style, onKeyDown, children }: { stage: KiteStage; label: string; style: CSSProperties; onKeyDown: (e: KeyboardEvent) => void; children: ReactNode }) {
  const { flight, origin, theme, view, cx, target, cloud } = stage;
  const form = useRef<HTMLDivElement | null>(null);
  const [height, setHeight] = useState(0);
  useLayoutEffect(() => {
    const element = form.current;
    if (element === null) return undefined;
    const measure = () => setHeight(element.offsetHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // In a short window the tail may run off the bottom, so that Send stays in reach without scrolling.
  const below = view.height < 820 ? 40 : BLEED.bottom;
  const width = Math.max(300, Math.min(500, view.width - 2 * BLEED.side - 16));
  const maxHeight = Math.max(260, view.height - BLEED.top - below - 20);
  const measured: Box = { x: Math.round(cx - width / 2), y: Math.round(BLEED.top + 10 + Math.max(0, (view.height - 20 - BLEED.top - below - height) / 2)), w: width, h: height };
  // while it leaves, the sail keeps the size it had: what the form does underneath no longer shapes it
  const held = useRef(measured);
  if (flight.phase === "open" || flight.phase === "opening") held.current = measured;
  const box = held.current;

  const pose = poseOf(flight, box, origin, target, view);
  const light = theme === "light";
  const k = pose.kiteness;
  const fill = pose.tint === 0 ? (light ? "#fdf7ec" : "#2e2f48") : (mixValue(light ? "#fdf7ec" : "#2e2f48", cloud.fill, pose.tint) as string);
  const stroke = pose.tint === 0 ? (light ? "#58856a" : "#76a58a") : (mixValue(light ? "#58856a" : "#76a58a", cloud.stroke, pose.tint) as string);
  const line = light ? "#3d405b" : "#b0b4de";
  const d = outlinePath(pose.shape);
  const { apex, right, bottom, left } = pose.frame;
  const cross = { x: apex.x + (bottom.x - apex.x) * ((left.y + right.y) / 2 - apex.y) / Math.max(1, bottom.y - apex.y), y: (left.y + right.y) / 2 };
  const panel = (a: Pt, b: Pt): string => {
    const u = { x: (a.x - cross.x) * 1.5, y: (a.y - cross.y) * 1.5 };
    const v = { x: (b.x - cross.x) * 1.5, y: (b.y - cross.y) * 1.5 };
    return `M${cross.x} ${cross.y}l${u.x} ${u.y}l${v.x} ${v.y}l${-u.x} ${-u.y}Z`;
  };
  const upper = (light ? 0.09 : 0.12) + ((light ? 0.92 : 0.85) - (light ? 0.09 : 0.12)) * k;
  const tail = tailOf(pose.tail);
  const bow = 1 - 0.35 * k;
  const bridle = Math.max(0, 1 - k * 4) * pose.rig;

  return (
    <div className="kite-stage">
      <svg width={view.width} height={view.height} aria-hidden style={{ position: "fixed", left: 0, top: 0, zIndex: 40, pointerEvents: "none", opacity: height === 0 ? 0 : pose.opacity }}>
        {pose.string === undefined || pose.string.opacity === 0 ? null : (
          <path d={`M${pose.string.from.x} ${pose.string.from.y}Q${(pose.string.from.x + pose.string.to.x) / 2} ${Math.max(pose.string.from.y, pose.string.to.y) + 24} ${pose.string.to.x} ${pose.string.to.y}`} fill="none" stroke={line} strokeWidth="1" opacity={0.55 * pose.string.opacity} />
        )}
        <g opacity={pose.tail.opacity}>
          <g className={flight.phase === "open" ? "kite-sway" : undefined} style={{ transformOrigin: `${pose.tail.from.x}px ${pose.tail.from.y}px` }}>
            <path d={tail.d} fill="none" stroke={line} strokeWidth="1.2" />
            {tail.bows.map((b, i) => <path key={i} d="M0 0L-11 -7L-11 7ZM0 0L11 -7L11 7Z" transform={`translate(${b.x} ${b.y}) rotate(${b.turn}) scale(${bow})`} fill={[TERRACOTTA, SAND, SAGE][i]} />)}
          </g>
        </g>
        <g transform={pose.transform}>
          {bridle === 0 ? null : (
            <path d={`M${box.x - 8} ${box.y + box.h + 6}L${pose.tail.from.x} ${pose.tail.from.y}L${box.x + box.w + 8} ${box.y + box.h + 6}M${bottom.x} ${bottom.y}L${pose.tail.from.x} ${pose.tail.from.y}`} fill="none" stroke={line} strokeWidth="0.9" opacity={0.6 * bridle} />
          )}
          <path d={d} fill={fill} stroke={stroke} strokeWidth={1.6 - 0.4 * pose.tint} strokeLinejoin="round" style={{ filter: light ? "drop-shadow(0 4px 0 rgba(217,184,173,0.75)) drop-shadow(0 14px 18px rgba(120,80,70,0.2))" : "drop-shadow(0 4px 0 #1f1c33) drop-shadow(0 14px 18px rgba(0,0,0,0.5))" }} />
          <clipPath id="v2010-sail"><path d={d} /></clipPath>
          <g clipPath="url(#v2010-sail)" opacity={pose.rig}>
            <path d={panel(apex, right)} fill={TERRACOTTA} opacity={upper} />
            <path d={panel(apex, left)} fill={SAGE} opacity={upper} />
            <path d={panel(bottom, left)} fill={TERRACOTTA} opacity={0.8 * k} />
            <path d={panel(bottom, right)} fill={SAND} opacity={0.9 * k} />
            <path d={`M${apex.x} ${apex.y}L${bottom.x} ${bottom.y}M${left.x} ${left.y}L${right.x} ${right.y}`} stroke={light ? "#a57f59" : "#cfa781"} strokeWidth={2} opacity={0.18 + 0.68 * k} />
          </g>
          <g fill={light ? SAGE : "#85b392"} opacity={pose.rig}>
            {[apex, right, bottom, left].map((q, i) => <circle key={i} cx={q.x} cy={q.y} r={3.4 - k} />)}
          </g>
        </g>
      </svg>
      <div
        ref={form}
        role="dialog"
        aria-label={label}
        onKeyDown={onKeyDown}
        className="kite-form"
        style={{ ...style, left: box.x, top: box.y, width, maxHeight, opacity: height === 0 ? 0 : pose.content, pointerEvents: flight.phase === "open" ? "auto" : "none" }}
      >
        {children}
      </div>
    </div>
  );
}
