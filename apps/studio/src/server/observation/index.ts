import { openProjectObservation } from "@rdd-toolkit/core";
import type { ProjectObservation, RootCheck } from "@rdd-toolkit/core";
import { OBSERVED_AREAS } from "./areas.js";
import { ObservationRuntime } from "./runtime.js";
import type { ObservationHooks } from "./types.js";

export { OBSERVED_AREAS } from "./areas.js";
export type { ObservationHooks, ObservationStatus, StateMessage, ChangesMessage } from "./types.js";
export { ObservationRuntime } from "./runtime.js";
export { ActivityRegistry } from "./activity.js";

/** What `run.ts` takes at the start of Phase B: the source and the launch-time identity of the root (PD-7). */
export interface LaunchObservation {
  readonly source: ProjectObservation;
  readonly launchRoot: RootCheck;
}

export async function prepareObservation(root: string, hooks: ObservationHooks | undefined): Promise<LaunchObservation> {
  const source = hooks?.source ?? openProjectObservation(root);
  let launchRoot: RootCheck;
  try {
    launchRoot = await source.rootIdentity();
  } catch (error) {
    launchRoot = { status: "unreadable", code: typeof (error as { code?: unknown } | null)?.code === "string" ? (error as { code: string }).code : "UNKNOWN" };
  }
  return { source, launchRoot };
}

export function createObservation(launch: LaunchObservation, broadcast: (text: string) => void, hooks: ObservationHooks | undefined): ObservationRuntime {
  return new ObservationRuntime({ areas: OBSERVED_AREAS, source: launch.source, launchRoot: launch.launchRoot, broadcast, ...(hooks === undefined ? {} : { hooks }) });
}
