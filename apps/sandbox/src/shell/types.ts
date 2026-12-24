import type { ComponentType } from "react";

/** What an experiment module exports. `default` is the component; `meta` is how the index lists it. */
export interface ExperimentMeta {
  /** Becomes the address: `#/<id>`. Defaults to the folder name. */
  id?: string;
  title: string;
  /** One line, shown on the index only. */
  description?: string;
  /** The case draws in the top left corner itself: the link back to the index stands at the bottom left. */
  topTaken?: boolean;
}

export interface ExperimentModule {
  meta: ExperimentMeta;
  default: ComponentType;
}

export interface Experiment {
  id: string;
  meta: ExperimentMeta;
  Component: ComponentType;
}
