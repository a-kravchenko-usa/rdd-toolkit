import { defaultIdOf } from "./experimentId.js";
import type { Experiment, ExperimentModule } from "./types.js";

// Every `src/experiments/<folder>/index.tsx` is an experiment: no registration step. The folder name is the default id.
// A folder starting with `_` is skipped (a place for drafts). A Story's RDD Sandbox case lives version-scoped, in
// `src/experiments/<version>/<NNN>-<story-name>/index.tsx`; its default id is `<version>/<NNN>-<story-name>`.
const modules = import.meta.glob<ExperimentModule>(["../experiments/*/index.tsx", "../experiments/v*/*/index.tsx", "!../experiments/_*/index.tsx"], { eager: true });

export const experiments: readonly Experiment[] = Object.entries(modules)
  .map(([file, module]): Experiment => {
    return { id: module.meta.id ?? defaultIdOf(file), meta: module.meta, Component: module.default };
  })
  .sort((a, b) => (a.id < b.id ? -1 : 1));
