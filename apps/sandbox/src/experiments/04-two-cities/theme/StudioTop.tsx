import type { CSSProperties, ReactNode, Ref } from "react";
import type { Theme } from "../../../world.js";
import { DEFAULT_FACE } from "../../05-architecture-gallery/launcher/faces.js";
import { candidateOf, nameOf, type Drawn, type LauncherState, type Look } from "../../05-architecture-gallery/launcher/candidates.js";
import { EDGE } from "./place.js";

// Story v3.1/007 Sandbox (mock only): stand-ins for what stands along the top of Studio, so that the theme pill can be judged in its real company: the approved launcher object (the
// Launcher section's own drawing) and the identity and connection pills with their Studio measures. Nothing behind them works.

export type LauncherShown = LauncherState | "absent";
export const LAUNCHERS: readonly LauncherShown[] = ["present", "none", "attention", "working", "unavailable", "absent"];
export const PROJECTS = { short: "ox", usual: "rdd-toolkit", long: "international-customer-relationship-platform" } as const;
export type ProjectName = keyof typeof PROJECTS;

export function launcherDrawn(state: LauncherShown, theme: Theme, project: ProjectName): (Drawn & { label: string }) | undefined {
  if (state === "absent") return undefined;
  const look: Look = { theme, state, face: DEFAULT_FACE, name: PROJECTS[project], reason: "unreadable" };
  return { ...candidateOf("tile").draw(look, false), label: nameOf(look, "platform") };
}

export function MockLauncher({ drawn, onPress }: { drawn: Drawn & { label: string }; onPress: () => void }): ReactNode {
  return (
    <button type="button" className="tp-launcher" aria-label={`${drawn.label} (mock)`} style={{ right: EDGE, width: drawn.width, height: drawn.height }} onClick={onPress}>
      <svg width={drawn.width} height={drawn.height} aria-hidden="true" style={{ overflow: "visible", display: "block" }}>{drawn.node}</svg>
    </button>
  );
}

/** Studio's pills at the top left, and the way through the folders under them. */
export function StudioChips({ project, top, maxWidth, vars, measure, onStop, children }: { project: ProjectName; top: number; maxWidth: number; vars: CSSProperties; measure: Ref<HTMLDivElement>; onStop: () => void; children: ReactNode }): ReactNode {
  return (
    <div className="tp-top" style={{ ...vars, top, left: EDGE, maxWidth }}>
      <div ref={measure} className="tp-chips">
        <div className="tp-chip"><b>{PROJECTS[project]}</b><code>/Users/me/{PROJECTS[project]}</code></div>
        <div className="tp-chip"><span className="tp-connected">Connected</span>
          <button type="button" className="tp-key tp-stop" title="Stop Studio (mock)" onClick={onStop}>
            <svg aria-hidden="true" width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M8 1.8v5.4" /><path d="M4.6 3.9a5.4 5.4 0 1 0 6.8 0" /></svg>
            <span>Stop Studio</span>
          </button>
        </div>
      </div>
      {children}
    </div>
  );
}
