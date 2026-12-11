import type { ExperimentMeta } from "../../shell/types.js";

export const meta: ExperimentMeta = { title: "Blank canvas", description: "an empty full-window surface; nothing is decided" };

export default function BlankCanvas() {
  return <div style={{ width: "100%", height: "100%" }} />;
}
