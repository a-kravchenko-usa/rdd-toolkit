// Copy this file to `src/experiments/<some-name>/index.tsx` and it appears on the index at once (no registration).
// It is an example of the module shape only; it expresses no visual direction.
import { mockProject } from "../mockData.js";
import type { ExperimentMeta } from "../shell/types.js";

export const meta: ExperimentMeta = {
  title: "My experiment",
  description: "one line for the index",
  // id: "custom-address",   // optional; the folder name is the default
};

export default function MyExperiment() {
  return <div>{mockProject.name}</div>;
}
