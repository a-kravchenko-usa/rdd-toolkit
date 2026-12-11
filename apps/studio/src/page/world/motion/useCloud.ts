import { useCallback, useEffect, useRef, useState } from "react";
import type { CloudPhase } from "../chrome/cloud/Cloud.js";
import { useAnimator, type Animator } from "./animator.js";

export interface CloudState { phase: CloudPhase; p: number }

/**
 * The terminal cloud's timing: idle (the placeholder), opening, open, closing. `p` runs 0 (placeholder) to 1 (open terminal). `open` only starts from idle and `close` only
 * from open. Under reduced motion each ends at once. `durationMs` is read when a run starts, so a change applies to the next run.
 */
export function useCloud(durationMs: number, animator?: Animator, initial: "idle" | "open" | "opening" = "idle"): { state: CloudState; phase: () => CloudPhase; open: () => boolean; close: () => boolean; jump: (to: "idle" | "open") => void } {
  const own = useAnimator();
  const motion = animator ?? own;
  const [state, setState] = useState<CloudState>({ phase: initial, p: initial === "open" ? 1 : 0 });
  const phaseRef = useRef<CloudPhase>(initial);
  const born = useRef(initial);
  const durationRef = useRef(durationMs);
  durationRef.current = durationMs;

  const run = useCallback((direction: 1 | -1) => {
    const phase: CloudPhase = direction === 1 ? "opening" : "closing";
    phaseRef.current = phase;
    setState({ phase, p: direction === 1 ? 0 : 1 });
    motion.tween("cloud", durationRef.current, (raw) => {
      const p = direction === 1 ? raw : 1 - raw;
      if (raw < 1) {
        setState({ phase, p });
        return;
      }
      const end: CloudPhase = direction === 1 ? "open" : "idle";
      phaseRef.current = end;
      setState({ phase: end, p });
    });
  }, [motion]);

  // A cloud born "opening" (a terminal that has just been spawned) starts growing at once, from the placeholder.
  // (Run again, not guarded: under React's development double-mount the animator is cancelled between the two mounts, and the second must start the growth again.)
  useEffect(() => {
    if (born.current === "opening") run(1);
  }, [run]);
  const open = useCallback((): boolean => {
    if (phaseRef.current !== "idle") return false;
    run(1);
    return true;
  }, [run]);
  const close = useCallback((): boolean => {
    if (phaseRef.current !== "open") return false;
    run(-1);
    return true;
  }, [run]);
  /** Show the cloud open or closed at once, without the transformation (a page that finds terminals already running, after a reload). */
  const jump = useCallback((to: "idle" | "open"): void => {
    motion.cancel("cloud");
    phaseRef.current = to;
    setState({ phase: to, p: to === "open" ? 1 : 0 });
  }, [motion]);
  return { state, phase: () => phaseRef.current, open, close, jump };
}
