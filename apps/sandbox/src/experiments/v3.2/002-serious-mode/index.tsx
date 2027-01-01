// Story v3.2/002, Serious Mode: the Sandbox case (route `#/v3.2/002-serious-mode`). A second, professional presentation of Studio, put together from the elements of Studio's own document window
// and terminal, as the Product Owner asked on 2026-12-30, over one fictional project.
// Mock data only. Look and arrangement were approved by the Product Owner on 2026-12-30 and are the reference of the Story's plan (4.4). The states on the screen are read by the presentation package's own
// `deriveSnapshot` from the project's files (`data/project.ts`); Preview, Source and the terminal emulator are Studio's own.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ExperimentMeta } from "../../../shell/types.js";
import { Bench, SCREENS, type Screen, type State } from "./bench.js";
import { setEmulatorTheme } from "./emulators.js";
import { BenchProvider, useBench } from "./ui/bits.js";
import { Desk } from "./ui/Desk.js";
import { WorldStill } from "./ui/WorldStill.js";
import "./case.css";

export const meta: ExperimentMeta = { title: "v3.2/002 Serious Mode", description: "a professional Studio put together from Studio's own document window and terminal (mock)" };

const SCREEN_NAMES: Readonly<Record<Screen, string>> = { work: "Work", command: "Composer", states: "Conflict", changes: "Changes", search: "Search", sessions: "Agent sessions", launcher: "Launcher", stop: "Stop Studio", small: "Small window 800 × 600" };
const SMALL = { width: 800, height: 600 };

/** The case can be opened at a place by its address: `?s=command&t=light&p=full&w=left#/v3.2/002-serious-mode`; `&bar=0` hides the case's own bar. */
function fromAddress(): { state: Partial<State>; bar: boolean } {
  const query = new URLSearchParams(window.location.search);
  const screen = SCREENS.find((one) => one === query.get("s")) ?? "work";
  const theme = query.get("t") === "light" ? "light" : "dark";
  return {
    state: {
      screen, theme, choice: theme,
      size: query.get("p") === "full" ? "full" : "normal", place: query.get("w") === "left" ? "left" : "right",
    },
    bar: query.get("bar") !== "0",
  };
}

function CaseBar({ onHide }: { onHide: () => void }) {
  const { bench, state } = useBench();
  // what the case can switch
  const pick = <T extends string>(label: string, value: T, options: readonly (readonly [T, string])[], change: (value: T) => void) => (
    <label>{label}<select value={value} onChange={(event) => change(event.target.value as T)}>{options.map(([id, words]) => <option key={id} value={id}>{words}</option>)}</select></label>
  );
  return (
    <div className="sm-case" role="toolbar" aria-label="Sandbox controls, not part of the design">
      <b>Sandbox</b>
      {pick("Screen", state.screen, SCREENS.map((one) => [one, SCREEN_NAMES[one]] as const), (screen) => bench.open(screen))}
      {pick("Theme", state.theme, [["light", "Light"], ["dark", "Dark"]], (theme) => bench.choose(theme))}
      {pick("Project", state.size, [["normal", "Normal"], ["full", "Full"]], (size) => bench.resize(size))}
      {pick("Switch", state.place, [["right", "At the right"], ["left", "At the left"]], (place) => bench.set({ place }))}
      <label><input type="checkbox" checked={state.offline} disabled={state.stopped} onChange={(event) => bench.offline(event.target.checked)} />Offline</label>
      {state.stopped ? <button type="button" onClick={() => bench.open("work")}>Start Studio again</button> : null}
      <button type="button" className="sm-case-hide" onClick={onHide}>Hide</button>
    </div>
  );
}

function Stage({ bar, onBar }: { bar: boolean; onBar: (bar: boolean) => void }) {
  const { state } = useBench();
  const area = useRef<HTMLDivElement | null>(null);
  const [room, setRoom] = useState({ width: 1440, height: 860 });
  useLayoutEffect(() => {
    const element = area.current;
    if (element === null) return undefined;
    const read = (): void => setRoom({ width: element.clientWidth, height: element.clientHeight });
    read();
    const observer = new ResizeObserver(read);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  useLayoutEffect(() => setEmulatorTheme(state.theme), [state.theme]);
  const boxed = state.screen === "small" && (room.width > SMALL.width || room.height > SMALL.height);
  const size = boxed ? { width: Math.min(room.width, SMALL.width), height: Math.min(room.height, SMALL.height) } : room;
  return (
    <div className="sm-root" data-bar={bar ? "" : undefined}>
      {bar ? <CaseBar onHide={() => onBar(false)} /> : <button type="button" className="sm-case-show" aria-label="Show the Sandbox controls" title="Show the Sandbox controls" onClick={() => onBar(true)}>Sandbox</button>}
      <div className="sm-area" ref={area} data-boxed={boxed ? "" : undefined}>
        <div className="d-place" style={boxed ? size : undefined}>{state.presentation === "world" ? <WorldStill size={size} /> : <Desk size={size} />}</div>
      </div>
    </div>
  );
}

export default function SeriousModeCase() {
  const [{ state, bar: first }] = useState(fromAddress);
  const [bar, setBar] = useState(first);
  const [bench, setBench] = useState<Bench | undefined>(undefined);
  useEffect(() => {
    const made = new Bench(state);
    made.begin();
    setBench(made);
    return () => made.dispose();
  }, [state]);
  return bench === undefined ? null : <BenchProvider value={bench}><Stage bar={bar} onBar={setBar} /></BenchProvider>;
}
