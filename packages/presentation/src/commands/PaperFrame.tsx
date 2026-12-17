// Story v2/010 (PD-10): the Paper Flight composer's frame, ported from the approved Sandbox case (`PaperFrame.tsx`). The form lies on a sheet of paper; the sheet arrives from its action folded
// small and opens out, is crumpled and thrown away when the intention is abandoned, and is folded into an airplane that flies off into the
// sky once Studio confirmed the start. It holds no form state and runs no animation of its own: it draws the moment `stage.flight` says.

import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { usePlacement, type Box } from "../foundation/index.js";
import { MARKER } from "../windows/marker.js";
import type { Flight } from "./flight.js";
import { crumpleOf, dartOf, draw, heading, quartersOf, step, type Drawn } from "./paper.js";
import { PAPER_TIMING as timing, SEND, UNFOLD_START, paperDuration, vanishingPoint } from "./paperTiming.js";

export interface Stage {
  readonly flight: Flight;
  /** Where the sheet comes from on the screen. */
  readonly origin: { x: number; y: number };
  readonly theme: "light" | "dark";
  readonly view: { width: number; height: number };
  /** The composer's horizontal middle. */
  readonly cx: number;
}

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));
const easeOut = (t: number): number => 1 - (1 - clamp01(t)) ** 3;

/** Paper's own colours: the face, the back (a shade warmer, so a fold shows which side it turned), and their shade. */
const PAPER = {
  light: { front: [255, 253, 248], back: [234, 230, 236], shade: [168, 154, 168], rim: "#a58f95", crease: "#9a848c", ink: "#8a7680" },
  dark: { front: [58, 55, 82], back: [80, 72, 104], shade: [24, 22, 40], rim: "#8d86bd", crease: "#9b95c4", ink: "#c9c4e6" },
} as const;

const mix = (a: readonly number[], b: readonly number[], t: number): string => `rgb(${a.map((v, i) => Math.round(lerp(v, b[i]!, t))).join(",")})`;

function Faces({ faces, theme, creases, rimOpacity = 1 }: { faces: readonly Drawn[]; theme: "light" | "dark"; creases: (step: number) => number; rimOpacity?: number }) {
  const tone = PAPER[theme];
  return (
    <>
      {faces.map((face) => {
        const fill = mix(tone.shade, face.front ? tone.front : tone.back, clamp01(0.1 + face.light * 1.12));
        return (
          <g key={face.key}>
            <polygon points={face.points} fill={fill} stroke={fill} strokeWidth="0.8" strokeLinejoin="round" />
            {face.edges.map((edge, i) => {
              const opacity = edge.rim ? rimOpacity : creases(edge.crease);
              return opacity <= 0 ? null : <path key={i} d={edge.d} fill="none" stroke={edge.rim ? tone.rim : tone.crease} strokeWidth={edge.rim ? 1.2 : 0.9} strokeLinecap="round" opacity={opacity} />;
            })}
          </g>
        );
      })}
    </>
  );
}

export function PaperFrame({ stage, label, style, onKeyDown, children }: { stage: Stage; label: string; style: CSSProperties; onKeyDown: (e: KeyboardEvent) => void; children: ReactNode }) {
  const { flight, origin, theme, view, cx } = stage;
  const placement = usePlacement();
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

  const width = Math.max(300, Math.min(496, view.width - 56));
  const maxHeight = Math.max(260, view.height - 56);
  const centred = Math.round(Math.max(24, (view.height - height) / 2));
  // The sheet is put in the middle once and stays there: what is typed lengthens it downward, so that the text under the cursor does not move. It moves up only to stay on the screen.
  const anchor = useRef<{ top: number; view: number } | undefined>(undefined);
  if (height > 0 && anchor.current?.view !== view.height) anchor.current = { top: centred, view: view.height };
  const y = anchor.current === undefined ? centred : Math.max(24, Math.min(anchor.current.top, view.height - height - 24));
  const measured: Box = { x: Math.round(cx - width / 2), y, w: width, h: height };
  const held = useRef(measured);
  if (flight.phase === "open" || flight.phase === "opening") held.current = measured;
  const box = held.current;
  // the sheet is a margin larger than the form on it
  const sheet = { w: box.w + 24, h: Math.max(120, box.h + 22) };
  const centre = { x: box.x + box.w / 2, y: box.y + box.h / 2 };

  const quarters = useMemo(() => quartersOf(sheet.w, sheet.h), [sheet.w, sheet.h]);
  const crumple = useMemo(() => crumpleOf(sheet.w, sheet.h, 56), [sheet.w, sheet.h]);
  const dart = useMemo(() => dartOf(sheet.w, sheet.h), [sheet.w, sheet.h]);

  const { phase, p } = flight;
  const tone = PAPER[theme];
  let content = 1;
  let dressing = 1; // the letter's own marks (the turned corner, the old creases), seen only while it lies flat
  let paper: ReactNode = null;
  let shadow = 1;

  // the moment within the movement, in ms: each part of it has its own length (paperTiming.ts)
  const ms = phase === "open" ? 0 : p * paperDuration(phase);

  if (phase === "opening") {
    const travel = easeOut(ms / timing.flyIn);
    const total = paperDuration("opening");
    const from = UNFOLD_START;
    const part = (a: number, b: number): number => step(ms, from + timing.unfold * a, from + timing.unfold * b);
    const crest = { x: lerp(origin.x, centre.x, 0.3), y: Math.min(origin.y, centre.y) - view.height * 0.08 };
    const at = {
      x: lerp(lerp(origin.x, crest.x, travel), lerp(crest.x, centre.x, travel), travel),
      y: lerp(lerp(origin.y, crest.y, travel), lerp(crest.y, centre.y, travel), travel),
    };
    const faces = draw(quarters(Math.PI * (1 - part(0.36, 1)), Math.PI * (1 - part(0, 0.62))), { at, scale: lerp(0.09, 1, easeOut(ms / (timing.flyIn * 1.15))), spin: -0.3 * (1 - travel) });
    paper = <Faces faces={faces} theme={theme} creases={() => 0.35 * (1 - part(0.7, 1))} />;
    content = clamp01((ms - (total - timing.formIn)) / Math.max(1, timing.formIn));
    dressing = content;
  } else if (phase === "closing") {
    // crumpled, then tossed: a short hop and a fall out of the scene
    const c = step(ms, 15, timing.crumple);
    const t = clamp01((ms - timing.crumple - timing.ballPause) / timing.throwAway);
    const drop = view.height + 90 - centre.y;
    const at = { x: centre.x + 300 * t, y: centre.y - 200 * t + (drop + 200) * t * t };
    const faces = draw(crumple(c), { at, scale: 1 - 0.18 * t, spin: 2.6 * t + 0.25 * c });
    paper = <Faces faces={faces} theme={theme} creases={() => 0.75 * c} rimOpacity={1 - 0.3 * c} />;
    content = 1 - clamp01(ms / 55);
    dressing = 1 - clamp01(ms / 40);
    shadow = 1 - 0.5 * c;
  } else if (phase === "sending") {
    const at_ = SEND;
    const corners = Math.PI * step(ms, at_.first, at_.first + timing.fold1);
    const edges = Math.PI * step(ms, at_.second, at_.second + timing.fold2);
    const keel = 1.45 * step(ms, at_.third, at_.third + timing.fold3);
    const wings = 1.34 * step(ms, at_.fourth, at_.fourth + timing.fold4);
    const turning = step(ms, at_.third + timing.fold3 * 0.3, at_.leave + timing.flight * 0.12);
    const flown = clamp01((ms - at_.leave) / timing.flight);
    // away into the depth of the sky: it shrinks as it recedes, and nears its vanishing point as fast as it shrinks
    const depth = 1 + 34 * flown ** 1.8;
    const gone = (1 - 1 / depth) / (1 - 1 / 35);
    const vanishing = vanishingPoint(view, cx);
    const at = { x: lerp(centre.x, vanishing.x, gone), y: lerp(centre.y, vanishing.y, gone) - 70 * Math.sin(Math.PI * gone) };
    const scale = lerp(1, 0.66, step(ms, at_.first, at_.leave)) / depth;
    const faces = draw(dart({ corners, edges, keel, wings }), { at, scale, basis: heading(0.34 * step(ms, 0, at_.first + timing.fold1), turning), solid: turning });
    paper = (
      <g opacity={1 - clamp01((flown - 0.88) / 0.12)}>
        {flown > 0 ? <path d={`M${centre.x} ${centre.y}Q${lerp(centre.x, at.x, 0.55)} ${lerp(centre.y, at.y, 0.3)} ${at.x} ${at.y}`} fill="none" stroke={tone.ink} strokeWidth="1" strokeDasharray="1 7" strokeLinecap="round" opacity={0.45 * Math.sin(Math.PI * flown)} /> : null}
        <Faces faces={faces} theme={theme} creases={(n) => { const from = [at_.first, at_.second, at_.third, at_.fourth][n] ?? 0; return step(ms, from - 10, from + 30) * 0.85; }} />
      </g>
    );
    content = 1 - clamp01(ms / Math.max(1, timing.formOut));
    dressing = 1 - clamp01(ms / Math.max(1, timing.formOut * 0.8));
    shadow = 1 - flown;
  }

  const left = centre.x - sheet.w / 2;
  const top = centre.y - sheet.h / 2;
  const right = left + sheet.w;
  const bottom = top + sheet.h;
  const flat = `M${left} ${top}H${right}V${bottom - 28}L${right - 28} ${bottom}H${left}Z`;

  return (
    <div className="paper-stage" data-rdd-presentation={MARKER}>
      <svg width={view.width} height={view.height} aria-hidden style={{ position: placement, left: 0, top: 0, zIndex: 5100, pointerEvents: "none", opacity: height === 0 ? 0 : 1 }}>
        <filter id="paper-grain" x="0" y="0">
          <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="7" />
          <feColorMatrix type="matrix" values="0 0 0 0 0.45  0 0 0 0 0.37  0 0 0 0 0.36  0 0 0 0.22 -0.06" />
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
        <filter id="paper-soft" x="-60%" y="-200%" width="220%" height="500%"><feGaussianBlur stdDeviation="9" /></filter>
        {phase === "open" ? (
          <>
            {/* the two lower corners lift a little from the air: their shadows show it */}
            <g fill={theme === "light" ? "rgba(120,80,80,0.3)" : "rgba(0,0,0,0.55)"} filter="url(#paper-soft)">
              <rect x={left + 14} y={bottom - 16} width={sheet.w * 0.36} height="22" transform={`rotate(3 ${left + 14} ${bottom})`} />
              <rect x={right - 14 - sheet.w * 0.36} y={bottom - 16} width={sheet.w * 0.36} height="22" transform={`rotate(-3 ${right - 14} ${bottom})`} />
            </g>
            <path d={flat} fill={`rgb(${tone.front.join(",")})`} stroke={tone.rim} strokeWidth="1" style={{ filter: theme === "light" ? "drop-shadow(0 10px 16px rgba(120,80,70,0.16))" : "drop-shadow(0 10px 16px rgba(0,0,0,0.45))" }} />
          </>
        ) : (
          <g style={{ filter: theme === "light" ? `drop-shadow(0 9px 12px rgba(120,80,70,${0.22 * shadow}))` : `drop-shadow(0 9px 12px rgba(0,0,0,${0.5 * shadow}))` }}>{paper}</g>
        )}
        <g opacity={dressing}>
          <linearGradient id="paper-sheen" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity={theme === "light" ? 0.5 : 0.07} />
            <stop offset="0.45" stopColor="#fff" stopOpacity="0" />
            <stop offset="1" stopColor={theme === "light" ? "#a8878a" : "#000"} stopOpacity="0.1" />
          </linearGradient>
          <path d={flat} fill="url(#paper-sheen)" />
          <path d={flat} fill="#000" filter="url(#paper-grain)" opacity={theme === "light" ? 0.7 : 0.5} />
          {/* faint creases: this sheet has a fold in mind already */}
          <path d={`M${centre.x} ${top}V${bottom}M${centre.x} ${top}L${left} ${top + sheet.w / 2}M${centre.x} ${top}L${right} ${top + sheet.w / 2}`} fill="none" stroke={tone.crease} strokeWidth="0.8" opacity="0.16" />
          <path d={`M${right} ${bottom - 28}L${right - 28} ${bottom}Q${right - 25} ${bottom - 21} ${right - 29} ${bottom - 27}Q${right - 16} ${bottom - 23} ${right} ${bottom - 28}Z`} fill={mix(tone.back, tone.shade, 0.18)} stroke={tone.rim} strokeWidth="0.8" />
        </g>
      </svg>
      <div
        ref={form}
        role="dialog"
        aria-label={label}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        className="paper-form"
        style={{ ...style, left: box.x, top: box.y, width, maxHeight, opacity: height === 0 ? 0 : content, pointerEvents: phase === "open" ? "auto" : "none" }}
      >
        {children}
      </div>
    </div>
  );
}
