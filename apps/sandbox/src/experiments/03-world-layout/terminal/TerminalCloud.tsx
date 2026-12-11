import { useEffect, useState, type RefObject } from "react";
import type { CloudStyle } from "../../../world.js";
import { morphPath, stages, type Box } from "./cloudShape.js";

// The terminal cloud: how a terminal is reached. With no terminal open it is an outlined, dashed placeholder cloud with a subtle plus,
// in a fixed place in the sky (a button, so it is reachable by keyboard and named for screen readers). Clicked, it fills, grows and
// reshapes into the floating terminal window (`p` runs 0 to 1); closed, the window collapses back into the cloud and the placeholder
// returns (`p` runs 1 to 0). This component only draws; the page runs the timing and owns the phase.
//
// It is an overlay above the world (so it never changes the world's geometry) and below the floating windows, except while it is
// transforming, when it is above them so the whole change is seen.

export type CloudPhase = "idle" | "opening" | "open" | "closing";

interface Props {
  cloud: CloudStyle;
  /** The cloud's box, and the window's rectangle it grows into (and shrinks from). */
  box: Box;
  target: Box;
  phase: CloudPhase;
  /** 0 = placeholder cloud, 1 = window. */
  p: number;
  view: { width: number; height: number };
  onOpen: () => void;
  buttonRef: RefObject<HTMLButtonElement | null>;
}

export function TerminalCloud({ cloud, box, target, phase, p, view, onOpen, buttonRef }: Props) {
  const [hover, setHover] = useState(false);
  const [faded, setFaded] = useState(false);

  // When the transformation ends (the real window is now there), the drawn shape fades out over the window instead of vanishing.
  useEffect(() => {
    if (phase !== "open") {
      setFaded(false);
      return undefined;
    }
    const id = window.setTimeout(() => setFaded(true), 30);
    return () => window.clearTimeout(id);
  }, [phase]);

  const { fill, e } = stages(phase === "idle" ? 0 : p);
  const d = morphPath(box, target, e);
  const moving = phase === "opening" || phase === "closing" || phase === "open";
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  const mark = Math.min(box.w, box.h) * 0.2;
  const idleFill = phase === "idle" && hover ? cloud.hoverFill : "none";

  return (
    <>
      <svg
        width={view.width}
        height={view.height}
        aria-hidden
        style={{ position: "fixed", left: 0, top: 0, pointerEvents: "none", zIndex: moving ? 1080 : 1040, opacity: phase === "open" && faded ? 0 : 1, transition: phase === "open" ? "opacity 220ms ease-out" : undefined }}
      >
        <path d={d} transform="translate(0 3.5)" fill={cloud.shadow} opacity={phase === "idle" ? 0 : 0.55 * Math.max(fill, 0.4)} />
        {/* the dashed placeholder outline gives way to a solid one as the fill comes in */}
        <path d={d} fill={phase === "idle" ? idleFill : cloud.fill} fillOpacity={phase === "idle" ? 1 : fill} stroke={cloud.stroke} strokeWidth={cloud.strokeWidth} strokeDasharray={cloud.dash} strokeOpacity={Math.max(0, 1 - fill * 3)} strokeLinejoin="round" style={{ transition: phase === "idle" ? "fill 200ms ease-out" : undefined }} />
        <path d={d} fill="none" stroke={cloud.stroke} strokeWidth={cloud.strokeWidth} strokeOpacity={Math.min(1, fill * 1.4)} strokeLinejoin="round" />
        {/* the plus: subtle at rest, a little stronger on hover, gone once the cloud has filled */}
        <g stroke={cloud.plus} strokeWidth="2.4" strokeLinecap="round" opacity={(phase === "idle" ? (hover ? 0.95 : 0.65) : 0.65) * Math.max(0, 1 - fill * 2.4)}>
          <line x1={cx - mark} y1={cy} x2={cx + mark} y2={cy} />
          <line x1={cx} y1={cy - mark} x2={cx} y2={cy + mark} />
        </g>
      </svg>
      {phase === "idle" ? (
        <>
          <style>{`.tc-button:focus-visible { outline: 3px solid ${cloud.plus}; outline-offset: 3px; }`}</style>
          <button
            ref={buttonRef}
            type="button"
            className="tc-button"
            aria-label="Open terminal"
            title="Open terminal"
            onClick={onOpen}
            onPointerEnter={() => setHover(true)}
            onPointerLeave={() => setHover(false)}
            onFocus={() => setHover(true)}
            onBlur={() => setHover(false)}
            style={{ position: "fixed", left: box.x, top: box.y, width: box.w, height: box.h, zIndex: 1041, padding: 0, border: 0, background: "transparent", borderRadius: box.h, cursor: "pointer" }}
          />
        </>
      ) : null}
    </>
  );
}
