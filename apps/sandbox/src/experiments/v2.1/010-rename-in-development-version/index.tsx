// Story v3/010 Sandbox case (mock only): Rename Version. It is the Two cities case itself (the world, the rocket on its pad, the list of versions) with the one thing this Story adds: a small pencil
// beside the rocket and the compact Rename Version form it opens. Nothing is sent or renamed: the Rename button flies the sheet off and the case says what would have been started.
// Controls (Two cities controls, "Rename Version (Story v3/010)"): the two pencil placements, one or several versions in development, the theme and season controls of the world.
import "./case.css";
import TwoCities from "../../04-two-cities/index.js";
import type { ExperimentMeta } from "../../../shell/types.js";

export const meta: ExperimentMeta = { title: "v3/010 Rename Version", description: "the Rename Version pencil beside the rocket (two placements, one or several versions) and the compact form, in Two cities (mock)" };

export default function RenameVersionCase() {
  return <TwoCities rename />;
}
