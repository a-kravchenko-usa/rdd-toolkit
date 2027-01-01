import { environmentAt } from "@rdd-toolkit/presentation/appearance";
import { WindowRegion } from "@rdd-toolkit/presentation/windows";
import { World } from "@rdd-toolkit/presentation/world";
import { useMemo, type ReactNode } from "react";
import { PROJECT } from "../data/project.js";
import { useBench } from "./bits.js";
import { Icon } from "./icons.js";

// THE CURRENT PRESENTATION, as a still picture of the same project: only to judge where its switch could stand. The drawing is the package's own `World`; nothing in it can be used here.

export function WorldStill({ size }: { size: { width: number; height: number } }): ReactNode {
  const { bench, state } = useBench();
  const environment = useMemo(() => environmentAt(new Date("2026-06-21T12:00:00"), { rise: 4.300, set: 19.700, hour: state.theme === "light" ? 12 : 0 }), [state.theme]);
  return (
    <div className="sm-world" data-theme={state.theme}>
      <div className="sm-world-picture" inert>
        <WindowRegion layout="contained" size={size} scheme={state.theme}>
          <World layout="contained" snapshot={state.snapshot} time={{ environment }} motion={{ reduced: true }} userNavigation={false} keyboard="off" size={size} />
        </WindowRegion>
      </div>
      <div className="sm-world-chips"><span><b>{PROJECT.name}</b> <small>{PROJECT.root}</small></span><span>Connected</span><button type="button" onClick={() => bench.set({ presentation: "workbench" })}><Icon name="swap" size={14} />View: World</button></div>
      <p className="sm-world-note">Still picture of the present Studio, to show the switch only. Press “View: World” to go back: everything is as you left it.</p>
    </div>
  );
}
