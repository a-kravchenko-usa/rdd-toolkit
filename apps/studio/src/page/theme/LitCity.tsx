// Story v3.1/007 (plan, 2.2): the one part of the page that is drawn again for each frame of a change of light.
import type { WorldTime } from "@rdd-toolkit/presentation/world";
import { useMemo, useSyncExternalStore, type ReactNode } from "react";
import { environmentOf } from "./light.js";
import type { Light } from "./useLight.js";

/** Draws `children` with the world's time: the clock's in Auto at rest, as it has always been, or the light of the hour that is shown. */
export function LitCity({ light, now, children }: { light: Light | undefined; now: Date; children: (time: WorldTime, hour: number | null) => ReactNode }): ReactNode {
  const hour = useSyncExternalStore(light?.subscribe ?? never, light?.hour ?? clocks, light?.hour ?? clocks);
  const time = useMemo((): WorldTime => (hour === null ? { now } : { environment: environmentOf(hour, now) }), [hour, now]);
  return children(time, hour);
}

const never = (): (() => void) => () => undefined;
const clocks = (): null => null;
