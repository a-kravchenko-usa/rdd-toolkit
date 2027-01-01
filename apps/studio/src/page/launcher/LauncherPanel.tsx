import { firstControl, keepFocusInside } from "@rdd-toolkit/presentation/world";
import { FloatingWindow, clampRect, documentLimits, type DocumentStyle, type Rect, type View } from "@rdd-toolkit/presentation/windows";
import { useEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from "react";
import { useKeptFocus } from "../keptFocus.js";
import type { Theme } from "../theme/root.js";
import { LauncherPanelBody, TITLES, type LauncherPart } from "./LauncherWindows.js";

// THE LAUNCHER'S WINDOW (Story v2.2/005), out of `WorldLayout.tsx` since Story v3.2/002, for both presentations: a floating window at the right, which takes the focus when it opens, keeps Tab inside, is
// put away by Escape and gives the focus back to what opened it.

export interface LauncherPanelProps {
  readonly launcher: LauncherPart & { readonly project: string };
  readonly view: View;
  readonly style: DocumentStyle;
  readonly vars: CSSProperties;
  readonly scheme: Theme;
  readonly z: number;
  readonly onRaise: () => void;
  /** Where the user put it; `null` until then. */
  readonly rect: Rect | null;
  readonly onRect: (rect: Rect) => void;
  readonly opener: RefObject<HTMLElement | null>;
  /** It was open here before, and keeps its place among the windows when it is drawn again (Story v3.2/002). */
  readonly settled?: boolean | undefined;
}

export function LauncherPanel({ launcher, view, style, vars, scheme, z, onRaise, rect, onRect, opener, settled = false }: LauncherPanelProps): ReactNode {
  const { panel } = launcher.model;
  const keys = useRef<HTMLDivElement | null>(null);
  const focus = useKeptFocus(keys);
  const was = useRef(panel);
  const raise = useRef(onRaise);
  raise.current = onRaise;
  useEffect(() => {
    const before = was.current;
    was.current = panel;
    if (panel === "closed") {
      // the focus goes back to the object when its window is put away
      if (before !== "closed") opener.current?.focus({ preventScroll: true });
      return;
    }
    if (!settled || before !== panel) raise.current();
    firstControl(keys.current)?.focus({ preventScroll: true });
  }, [panel, opener]);
  if (panel === "closed") return null;
  return (
    <FloatingWindow
      rect={clampRect(rect ?? { w: Math.min(400, view.width - 16), h: Math.min(620, view.height - 68), x: Math.max(8, view.width - Math.min(400, view.width - 16) - 12), y: 56 }, view, documentLimits)}
      onRectChange={onRect}
      view={view}
      z={z}
      onRaise={onRaise}
      frame={style}
      scheme={scheme}
      className="world-window world-launcher"
      label={TITLES[panel]}
    >
      <div
        className="world-review-keys"
        ref={keys}
        {...focus}
        onKeyDown={(event) => {
          if (event.key === "Escape") launcher.controller.close();
          keepFocusInside(event);
        }}
      >
        <LauncherPanelBody part={launcher} project={launcher.project} style={style} vars={vars} />
      </div>
    </FloatingWindow>
  );
}
