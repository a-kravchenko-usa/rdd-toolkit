// EXPLORATION (not a Story stage, nothing approved): the Story-level command control as a SMALL lamp-lit board in the world that says only
// "Story actions", and unfolds into the Construction Board at a readable size: the six actions, their recorded states and a Run for each. It
// only SELECTS a command. Run folds the board back and then the shared Paper Flight composer (Story v2/010's own code) comes out of it.
// A press anywhere outside the unfolded board, Escape, or leaving it by keyboard folds it back.

import { useEffect, useState } from "react";
import type { ExperimentMeta } from "../../shell/types.js";
import {
  Scene, approved, paletteOf, place, planetOf, skyAt,
  type ItemRole, type Placed, type Theme, type WorldEntry, type WorldObject,
} from "../../world.js";
import { defaultSkin } from "../03-world-layout/skins/index.js";
import { StoryActionsBoard } from "../v2/010-visual-command-integration/StoryActionsBoard.js";
import { storyComposing } from "../v2/010-visual-command-integration/commandComposer.js";
import { entriesOf, type CommandId } from "../v2/010-visual-command-integration/mock.js";
import { useCommandFlight } from "../v2/010-visual-command-integration/useCommandFlight.js";
import { STATES } from "./states.js";

export const meta: ExperimentMeta = {
  title: "Story actions board (expandable)",
  description: "Exploration: a small lamp-lit board in a Story level that unfolds into the six Story actions; Run opens the shared Paper Flight composer. Mock only: nothing is run.",
};

const PLACE = "story/v2/003-export-reports";
const PATH = "knowledge/ongoing/v2/stories/003-export-reports";
const BOARD_ID = "@board";

export default function StoryActionsExploration() {
  const [view, setView] = useState({ width: globalThis.innerWidth, height: globalThis.innerHeight });
  useEffect(() => {
    const on = () => setView({ width: globalThis.innerWidth, height: globalThis.innerHeight });
    globalThis.addEventListener("resize", on);
    return () => globalThis.removeEventListener("resize", on);
  }, []);
  const [theme, setTheme] = useState<Theme>("light");
  const [size, setSize] = useState(1);
  const [hovered, setHovered] = useState<string | null>(null);
  const [scenario, setScenario] = useState("planned");
  const [said, setSaid] = useState("");

  // ---- the Story level, with a slot kept for the board among its documents ------------------------------------------------------------
  const params = approved.layout;
  const entries = entriesOf(PLACE);
  const byId = new Map(entries.map((e) => [e.id, e]));
  const worldEntries: WorldEntry[] = entries.map((e) => ({ kind: "file", id: e.id, name: e.name }));
  worldEntries.splice(1, 0, { kind: "folder", id: BOARD_ID, name: "Story actions", docs: 10, children: [1], files: [] });
  const planet = planetOf(params, view);
  const offset = ((worldEntries.length - 1) / 2) * params.spacing;
  const placed = place(worldEntries, params, view, offset);
  const slot = placed.find((b) => b.id === BOARD_ID)!;
  const sky = skyAt(theme === "light" ? 13 : 22.5, view, planet);
  const ctx = { theme, sky, surface: 1, view, planet, params, offset, spin: 0, longitudeStep: 0, buildings: placed.filter((b) => b !== slot), gaps: [], selectedId: hovered, openFileId: null };
  const objectOf = (b: Placed): WorldObject | undefined => byId.get(b.id)?.object;
  const roleOf = (): ItemRole => "file";

  const P = paletteOf(theme);
  const doc = P.chrome.document;
  const night = theme === "dark";
  const records = STATES.find((x) => x.id === scenario)!.records;
  const flow = useCommandFlight({ view, theme, variant: "paper", locate: () => undefined });

  return (
    <div style={{ position: "fixed", inset: 0, overflow: "hidden", fontFamily: "system-ui, sans-serif", color: doc.bodyText, colorScheme: theme }}>
      <svg width="100%" height="100%" style={{ display: "block" }}>
        <Scene skin={defaultSkin} ctx={ctx} interactive rocketUnit={approved.rocketUnit} objectOf={objectOf} roleOf={roleOf}
          onHover={(b) => setHovered(b.id)} onOpen={(b) => setSaid(`${b.name} would open (mock).`)} />
      </svg>

      <StoryActionsBoard slot={slot} view={view} theme={theme} sky={sky} size={size} slow={flow.slow} busy={flow.busy} story="003-export-reports" records={records}
        onActivate={() => setSaid("")} onRun={(command, from, at) => flow.openComposer(storyComposing(`rdd-${command.toLowerCase()}` as CommandId, PATH), from, at)} />
      {flow.layer}

      <div role="status" style={{ position: "fixed", bottom: 14, left: "50%", transform: "translateX(-50%)", zIndex: 4, background: doc.frameBackground, border: `1px solid ${doc.frameBorder}`, borderRadius: 999, padding: "6px 14px", fontSize: 13, visibility: said === "" && flow.sentence === "" ? "hidden" : "visible" }}>{flow.sentence === "" ? said : flow.sentence}</div>
      <div style={{ position: "fixed", right: 12, top: 12, zIndex: 0, background: doc.frameBackground, border: `1px solid ${doc.frameBorder}`, borderRadius: 10, padding: "8px 10px", font: "12px system-ui, sans-serif", width: 215 }}>
        <b>Exploration (mock)</b>
        <label style={{ display: "block", marginTop: 6 }}>Mock Story state<select value={scenario} onChange={(e) => setScenario(e.target.value)} style={{ display: "block", width: "100%" }}>{STATES.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</select></label>
        <label style={{ display: "block", marginTop: 6 }}>Compact size {Math.round(size * 100)}%<input type="range" min={0.75} max={1.5} step={0.05} value={size} onChange={(e) => setSize(Number(e.target.value))} style={{ width: "100%" }} /></label>
        <label style={{ display: "block" }}><input type="checkbox" checked={flow.slow} onChange={(e) => flow.setSlow(e.target.checked)} /> slow (4×)</label>
        <button type="button" style={{ marginTop: 6 }} onClick={() => setTheme(night ? "light" : "dark")}>{night ? "Light" : "Dark"} theme</button>
      </div>
    </div>
  );
}
