import { mockProject } from "../../mockData.js";
import type { ExperimentMeta } from "../../shell/types.js";

export const meta: ExperimentMeta = { title: "Mock data", description: "the fictional project as plain text, to see what is available" };

export default function MockDataInspector() {
  return <pre style={{ margin: 0, padding: "1em" }}>{JSON.stringify(mockProject, null, 2)}</pre>;
}
