import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { ExperimentMeta } from "../../../shell/types.js";
import {
  Scene, approved, paletteOf,
  type ItemRole, type Placed, type Theme, type WorldEntry, type WorldObject,
} from "../../../world.js";
import { rootedSkin } from "./rootedTrees.js";
import {
  entriesOf, placementWords, storyPath, versionOfPlace,
  type CommandId, type MockEntry, type PlaceId,
} from "./mock.js";
import { StoryActionsBoard } from "./StoryActionsBoard.js";
import { REVIEW_RECORDS, boardRecords, withRecords } from "./storyBoardRecords.js";
import { storyComposing, type ComposerProps, type ComposerVariant } from "./commandComposer.js";
import { PAPER_SLIDERS, PAPER_TIMING, paperDuration, type PaperTiming } from "./paperTiming.js";
import { useCommandFlight } from "./useCommandFlight.js";
import { cornerWorld } from "./planetCorner.js";
import { unbuiltWorkshop, type WorkshopVariant } from "./unbuiltWorkshop.js";

export const meta: ExperimentMeta = {
  id: "v2/010-visual-command-integration",
  title: "Story v2/010 — Visual Command Integration",
  description: "PD-8 review: the Story actions board in every Story level, the shared Paper Flight composer (unfolds from its action; crumpled on Cancel; folded into an airplane on Send; the Kite and three layouts stay selectable), and the unbuilt repair workshop, on a mock Ongoing city. Mock only: nothing is run.",
};

// MOCK ONLY (Story v2/010, Sandbox for plan PD-8). The world is the foundation's, through the one bridge; the Story actions board, the composer
// and the unbuilt workshop are its prototypes. No command is run, no agent is started, no file is read.


const font = "system-ui, -apple-system, 'Segoe UI', sans-serif";
const rounded = "ui-rounded, 'SF Pro Rounded', 'Nunito', system-ui, sans-serif";
const words = (id: CommandId): string => `/${id}`;
/** The slot a Story level keeps for its actions board: not a file or folder, and drawn by the board itself. */
const BOARD_ID = "@story-actions";

type Doc = ComposerProps["doc"];

export default function VisualCommands() {
  const [view, setView] = useState({ width: globalThis.innerWidth, height: globalThis.innerHeight });
  useEffect(() => {
    const on = () => setView({ width: globalThis.innerWidth, height: globalThis.innerHeight });
    globalThis.addEventListener("resize", on);
    return () => globalThis.removeEventListener("resize", on);
  }, []);
  const [theme, setTheme] = useState<Theme>("light");
  const [placeId, setPlace] = useState<PlaceId>("v2/stories");
  const [hovered, setHovered] = useState<string | null>(null);
  const [focused, setFocused] = useState<string | null>(null);
  const [composerVariant, setComposerVariant] = useState<ComposerVariant>("paper");
  const [workshopVariant, setWorkshopVariant] = useState<WorkshopVariant>("ghost-shed");
  const [sandboxInstalled, setSandboxInstalled] = useState(true);
  const [boardShown, setBoardShown] = useState(false);
  const [review, setReview] = useState("");
  const [ground, setGround] = useState<"grass" | "studio">("grass");
  const [opened, setOpened] = useState(""); // the hub document a click on the console would open
  const P = paletteOf(theme);
  const doc = P.chrome.document;
  const entries = useMemo(() => withRecords(entriesOf(placeId), review), [placeId, review]);
  const storyFolder = storyPath(placeId)?.split("/").pop(); // only a Story's own level has one
  const worldEntries: WorldEntry[] = entries.map((e) => (e.kind === "file" ? { kind: "file", id: e.id, name: e.name } : { kind: "folder", id: e.id, name: e.name, docs: e.docs ?? 10, children: e.to === undefined ? [] : [1], files: [] }));
  // the board takes a place of its own between the hub's console and the specification, so it overlaps neither
  if (storyFolder !== undefined) worldEntries.splice(1, 0, { kind: "folder", id: BOARD_ID, name: "Story actions", docs: 10, children: [1], files: [] });
  // the planet as the Product Owner placed it: in the bottom-left corner (planetCorner.ts)
  const { planet, placed, gaps } = cornerWorld(worldEntries, view);
  const byId = new Map(entries.map((e) => [e.id, e]));
  const unbuilt = placed.find((b) => byId.get(b.id)?.action === "unbuilt-workshop");
  const slot = placed.find((b) => b.id === BOARD_ID);
  const sceneItems = placed.filter((b) => b !== unbuilt && b !== slot);
  // surface 1: grass all over, as in the placement experiment; 0: the side view with its layers, which is what Studio draws today
  const ctx = { theme, view, planet, params: approved.layout, offset: 0, spin: 0, longitudeStep: 0, surface: ground === "grass" ? 1 : 0, buildings: sceneItems, gaps, selectedId: hovered, openFileId: focused };
  const version = versionOfPlace(placeId);
  const focusedEntry = focused === null ? undefined : byId.get(focused);
  const consoleEntry = entries.find((e) => e.story !== undefined);


  // the composer, its flight and the terminal it arrives in are shared (useCommandFlight); this page only says where each command comes from
  const flow = useCommandFlight({
    view, theme, variant: composerVariant,
    locate: (c) => {
      const id = c.control === "ghost" ? `@action/new-story/${versionOfPlace(placeId)?.id ?? ""}` : c.control === "launchpad" ? "@action/new-version" : c.control === "workshop" ? (placeId === "root" ? "@action/fix" : "v2/fixes") : undefined;
      const object = placed.find((b) => b.id === id);
      return object === undefined ? undefined : { x: (object.base.x + object.tip.x) / 2, y: (object.base.y + object.tip.y) / 2 };
    },
  });
  const { openComposer, slow, setSlow, timing, setTiming, sentence, paperStyle } = flow;
  useEffect(() => { if (flow.busy) setOpened(""); }, [flow.busy]); // a command under way says its own words
  const play = (phase: "opening" | "closing" | "sending") => flow.play(phase, { command: "rdd-specify", control: "ghost", target: `knowledge/ongoing/${version?.id ?? "v2"}/stories`, prefill: "" });

  const activate = (e: MockEntry, from?: HTMLElement | null) => {
    setFocused(e.id);
    if (e.action === "new-story") openComposer({ command: "rdd-specify", control: "ghost", target: `knowledge/ongoing/${version?.id ?? ""}/stories`, prefill: "" }, from);
    else if (e.action === "new-version") openComposer({ command: "rdd-register-version", control: "launchpad", target: undefined, prefill: "" }, from);
    else if (e.action === "unbuilt-workshop") openComposer({ command: "rdd-fix", control: "workshop", target: undefined, prefill: "" }, from);
    else if (e.to !== undefined) { setPlace(e.to); setFocused(null); }
    setOpened(e.story !== undefined ? `${e.name} would open in the document window (mock)` : "");
  };
  const records = consoleEntry?.story === undefined ? undefined : boardRecords(consoleEntry.story.stages, version, sandboxInstalled ? [] : ["Sandbox"]);
  const objectOf = (b: Placed): WorldObject | undefined => byId.get(b.id)?.object;
  const roleOf = (b: Placed): ItemRole => (byId.get(b.id)?.action !== undefined ? "action" : b.kind === "file" ? "file" : "folder");

  // ---- the focused-entry chip (Studio's existing surface) ---------------------------------------------------------------------------
  // the hub has no panel: the board has the actions, and the console opens its document. Other entries keep theirs (a real workshop's defect command lives there)
  const chipEntry = focusedEntry?.story === undefined ? focusedEntry : undefined;
  const chip = chipEntry === undefined ? null : (
    <div style={{ position: "fixed", left: "50%", bottom: 16, transform: "translateX(-50%)", maxWidth: "min(760px, 92vw)", background: doc.frameBackground, border: `1px solid ${doc.frameBorder}`, borderRadius: 16, boxShadow: doc.frameShadow, padding: "10px 14px", color: doc.bodyText, font: `13px/1.4 ${font}`, zIndex: 20 }}>
      <div style={{ font: `700 14px/1.2 ${rounded}` }}>{chipEntry.name} <span style={{ fontWeight: 500, color: doc.muted }}>· {chipEntry.action !== undefined ? `action, starts ${words(chipEntry.action === "new-story" ? "rdd-specify" : chipEntry.action === "new-version" ? "rdd-register-version" : "rdd-fix")}` : chipEntry.workshop === true ? "fix workspaces" : chipEntry.kind}</span></div>
      {chipEntry.workshop === true ? <div style={{ marginTop: 8 }}><button type="button" onClick={(ev) => openComposer({ command: "rdd-fix", control: "workshop", target: undefined, prefill: "" }, ev.currentTarget)} style={{ font: `600 12.5px ${rounded}`, padding: "7px 11px", borderRadius: 999, border: `1.5px solid ${doc.frameBorder}`, background: doc.controlBackground, color: doc.controlText, cursor: "pointer" }}>Report a defect: starts /rdd-fix</button></div> : null}
    </div>
  );

  return (
    <div style={{ position: "fixed", inset: 0, background: theme === "dark" ? "#1d1f2e" : "#f3f3f3", overflow: "hidden", fontFamily: font }}>
      <svg width="100%" height="100%" style={{ display: "block" }}>
        <Scene
          skin={rootedSkin}
          ctx={ctx}
          interactive
          rocketUnit={approved.rocketUnit}
          objectOf={objectOf}
          roleOf={roleOf}
          onHover={(b) => setHovered(b.id)}
          onOpen={(b) => { const e = byId.get(b.id); if (e !== undefined) activate(e); }}
        />
        {unbuilt === undefined ? null : (
          <g style={{ cursor: "pointer" }} onPointerEnter={() => setHovered(unbuilt.id)} onClick={() => { const e = byId.get(unbuilt.id); if (e !== undefined) activate(e); }}>
            {unbuiltWorkshop(unbuilt, ctx, workshopVariant, hovered === unbuilt.id)}
            <title>Report a defect: action, starts /rdd-fix</title>
          </g>
        )}
      </svg>

      <Places placeId={placeId} onGo={(p) => { setPlace(p); setFocused(null); setOpened(""); }} doc={doc} caption={placementWords(placeId)} />
      <EntriesList entries={entries} focused={focused} doc={doc} onFocus={setFocused} onActivate={activate} />
      {slot === undefined || records === undefined || storyFolder === undefined ? null : (
        <StoryActionsBoard key={placeId} slot={slot} view={view} theme={theme} slow={slow} busy={flow.busy} story={storyFolder} records={records} onShown={setBoardShown}
          onRun={(command, from, at) => openComposer(storyComposing(`rdd-${command.toLowerCase()}` as CommandId, storyPath(placeId) ?? ""), from, at)} />
      )}
      {chip}
      {flow.layer}
      <div role="status" aria-live="polite" style={{ position: "fixed", top: 14, left: "50%", transform: "translateX(-50%)", font: `13px ${font}`, color: doc.bodyText, background: (opened || sentence) === "" ? "transparent" : doc.frameBackground, border: (opened || sentence) === "" ? "none" : `1px solid ${doc.frameBorder}`, borderRadius: 999, padding: (opened || sentence) === "" ? 0 : "6px 14px", zIndex: 30 }}>{opened || sentence}</div>

      <Panel raised={paperStyle} under={boardShown}>
        <b>Story v2/010 Sandbox (mock)</b>
        <div role="group" aria-label="Composer concept" style={{ display: "flex", gap: 4, marginTop: 8 }}>
          {([["paper", "Paper Flight"], ["kite", "Kite"]] as const).map(([id, name]) => (
            <button key={id} type="button" aria-pressed={composerVariant === id} onClick={() => setComposerVariant(id)} style={{ flex: 1, padding: "5px 6px", cursor: "pointer", font: `700 12px ${rounded}`, borderRadius: 8, border: "1px solid #777", background: composerVariant === id ? "#3d405b" : "#fff", color: composerVariant === id ? "#fff" : "#2b2b2b" }}>{name}</button>
          ))}
        </div>
        {storyFolder === undefined ? null : <Choice label="This Story's records (review)" value={review} onChange={setReview} options={[["", "as the mock project records"], ...REVIEW_RECORDS.map((r) => [r.id, r.title] as const)]} />}
        <Choice label="Composer" value={composerVariant} onChange={setComposerVariant} options={[["paper", "Paper Flight · default"], ["kite", "Kite"], ["column", "A · one column"], ["two-step", "B · text, then where"], ["side", "C · side by side"]]} />
        <Choice label="Unbuilt workshop" value={workshopVariant} onChange={setWorkshopVariant} options={[["ghost-shed", "A · ghost shed"], ["outline-plot", "B · outlined plot"]]} />
        <Choice label="Ground" value={ground} onChange={setGround} options={[["grass", "grass all over (the experiment)"], ["studio", "as Studio draws it today"]]} />
        <Choice label="Theme" value={theme} onChange={setTheme} options={[["light", "light"], ["dark", "dark"]]} />
        <label style={{ display: "block", marginTop: 6 }}><input type="checkbox" checked={sandboxInstalled} onChange={(e) => setSandboxInstalled(e.target.checked)} /> /rdd-sandbox installed (mock availability)</label>
        <label style={{ display: "block", marginTop: 4 }}><input type="checkbox" checked={slow} onChange={(e) => setSlow(e.target.checked)} /> slow transitions (4×, to study them)</label>
        {composerVariant === "paper" ? <PaperControls timing={timing} onChange={setTiming} onPlay={play} /> : null}
      </Panel>
    </div>
  );
}

// ---- small chrome ---------------------------------------------------------------------------------------------------------------------

function Places({ placeId, onGo, doc, caption }: { placeId: PlaceId; onGo: (p: PlaceId) => void; doc: Doc; caption: string | undefined }) {
  const places: readonly [PlaceId, string][] = [["root", "Ongoing"], ["v2", "v2"], ["v2/stories", "v2 / stories"], ["story/v2/003-export-reports", "Story 003"], ["story/v2/002-team-invites", "Story 002"], ["v1/stories", "v1 / stories (Released)"], ["v3/stories", "v3 / stories (unreadable)"]];
  return (
    <div style={{ position: "fixed", top: 12, left: 12, zIndex: 20, display: "flex", flexDirection: "column", gap: 6 }}>
      <nav aria-label="Mock places" style={{ display: "flex", gap: 6, flexWrap: "wrap", maxWidth: 560 }}>
        {places.map(([id, label]) => (
          <button key={id} type="button" aria-current={id === placeId} onClick={() => onGo(id)} style={{ font: `600 12px ${rounded}`, padding: "5px 10px", borderRadius: 999, border: `1px solid ${doc.frameBorder}`, background: id === placeId ? doc.activeControlBackground : doc.controlBackground, color: id === placeId ? doc.activeControlText : doc.controlText, cursor: "pointer" }}>{label}</button>
        ))}
      </nav>
      {caption === undefined ? null : <div role="note" style={{ font: `12.5px ${font}`, background: doc.frameBackground, border: `1px solid ${doc.frameBorder}`, borderRadius: 999, padding: "5px 12px", color: doc.bodyText, alignSelf: "flex-start" }}>{caption}</div>}
    </div>
  );
}

function EntriesList({ entries, focused, doc, onFocus, onActivate }: { entries: readonly MockEntry[]; focused: string | null; doc: Doc; onFocus: (id: string) => void; onActivate: (e: MockEntry, from?: HTMLElement | null) => void }) {
  return (
    <ul aria-label="Entries" style={{ position: "fixed", right: 12, bottom: 12, zIndex: 18, listStyle: "none", margin: 0, padding: 8, background: doc.frameBackground, border: `1px solid ${doc.frameBorder}`, borderRadius: 12, font: `12px ${font}`, maxWidth: 260 }}>
      {entries.map((e) => (
        <li key={e.id}>
          <button type="button" onFocus={() => onFocus(e.id)} onClick={(ev) => { onFocus(e.id); onActivate(e, ev.currentTarget); }}
            aria-label={e.action === undefined ? e.name : `${e.name}: action, starts ${e.action === "new-story" ? "/rdd-specify" : e.action === "new-version" ? "/rdd-register-version" : "/rdd-fix"}`}
            style={{ display: "block", width: "100%", textAlign: "left", border: "none", background: focused === e.id ? doc.titleBackground : "transparent", color: doc.bodyText, padding: "3px 6px", borderRadius: 6, cursor: "pointer", fontStyle: e.action === undefined ? "normal" : "italic" }}>
            {e.action === undefined ? e.name : `＋ ${e.name} (action)`}
          </button>
        </li>
      ))}
    </ul>
  );
}

function Panel({ children, raised, under }: { children: ReactNode; raised: boolean; under: boolean }) {
  const [open, setOpen] = useState(true);
  return (
    <div style={{ position: "fixed", right: 12, top: 12, zIndex: under ? 30 : raised ? 45 : 35, width: open ? 250 : "auto", maxHeight: "calc(100vh - 24px)", overflow: "auto", boxSizing: "border-box", background: "#fff", border: "1px solid #9a9a9a", padding: "6px 10px 10px", font: `12px/1.35 ${font}`, color: "#2b2b2b" }}>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} style={{ float: "right", font: `11px ${font}` }}>{open ? "hide" : "variants"}</button>
      {open ? children : null}
    </div>
  );
}

function PaperControls({ timing, onChange, onPlay }: { timing: PaperTiming; onChange: (t: PaperTiming) => void; onPlay: (phase: "opening" | "closing" | "sending") => void }) {
  const total = (phase: "opening" | "closing" | "sending") => `${String(Math.round(paperDuration(timing, phase)))} ms`;
  const totals: Record<string, string> = { Open: total("opening"), Cancel: total("closing"), Send: total("sending") };
  return (
    <div style={{ marginTop: 10, borderTop: "1px solid #ccc", paddingTop: 6 }}>
      <b>Paper animation (ms)</b>
      <div style={{ display: "flex", gap: 4, padding: "6px 0", position: "sticky", top: -6, background: "#fff", zIndex: 1 }}>
        {([["opening", "▶ Open"], ["closing", "▶ Cancel"], ["sending", "▶ Send"]] as const).map(([phase, name]) => <button key={phase} type="button" onClick={() => onPlay(phase)} style={{ flex: 1, font: `12px ${font}`, cursor: "pointer" }}>{name}</button>)}
      </div>
      {PAPER_SLIDERS.map(({ group, items }) => (
        <fieldset key={group} style={{ border: "none", padding: 0, margin: "6px 0 0" }}>
          <legend style={{ fontWeight: 700, padding: 0 }}>{group} · {totals[group]}</legend>
          {items.map(([key, name, min, max]) => (
            <label key={key} style={{ display: "block", marginTop: 3 }}>
              <span style={{ display: "flex", justifyContent: "space-between" }}><span>{name}</span><b>{timing[key]}</b></span>
              <input type="range" min={min} max={max} step={10} value={timing[key]} onChange={(e) => onChange({ ...timing, [key]: Number(e.target.value) })} style={{ width: "100%" }} />
            </label>
          ))}
        </fieldset>
      ))}
      <button type="button" onClick={() => onChange(PAPER_TIMING)} style={{ font: `12px ${font}`, cursor: "pointer", marginTop: 6 }}>Reset to defaults</button>
      <label style={{ display: "block", marginTop: 6 }}>
        Your values (copy them to me)
        <textarea readOnly rows={4} value={Object.entries(timing).map(([k, v]) => `${k} ${String(v)}`).join(", ")} onFocus={(e) => e.target.select()} style={{ width: "100%", boxSizing: "border-box", font: "11px ui-monospace, Menlo, monospace" }} />
      </label>
    </div>
  );
}

function Choice<T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (v: T) => void; options: readonly (readonly [T, string])[] }) {
  return (
    <label style={{ display: "block", marginTop: 6 }}>
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value as T)} style={{ display: "block", width: "100%" }}>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );
}
