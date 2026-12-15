// Story v2/011 Sandbox (mock): the control panel. It is not part of any design: it switches the mock records and the variants under review.

import { useState, type ReactNode } from "react";
import type { MockState, MockVersion, Status, TreeState } from "./mock.js";

export interface Look {
  path: "far" | "limb";
  fruit: "each" | "sizes";
  review: "split" | "stacked";
  letter: "notice" | "postscript";
  slow: boolean;
  reduced: boolean;
  broken: boolean;
  clock: "now" | "summer" | "winter" | "autumn" | "spring";
}

export const FIRST_LOOK: Look = { path: "far", fruit: "each", review: "split", letter: "notice", slow: false, reduced: false, broken: false, clock: "now" };

export type Recording = "today" | "two" | "late" | "undated" | "tie";

interface Props {
  look: Look;
  onLook: (look: Look) => void;
  state: MockState;
  onState: (state: MockState) => void;
  tree: TreeState;
  onTree: (tree: TreeState) => void;
  onRecord: (how: Recording) => void;
  onAddVersion: () => void;
  onHeld: (held: "unsaved" | "partly" | "unknown" | "saved") => void;
  onReset: () => void;
}

const small = { font: "12px system-ui, sans-serif", cursor: "pointer" } as const;

function Choice<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (v: T) => void }) {
  return (
    <label style={{ display: "block", marginTop: 6 }}>
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value as T)} style={{ display: "block", width: "100%" }}>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );
}
const Check = ({ label, on, onChange }: { label: string; on: boolean; onChange: (on: boolean) => void }) => <label style={{ display: "block", marginTop: 5 }}><input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} /> {label}</label>;
const Section = ({ title, open, children }: { title: string; open?: boolean; children: ReactNode }) => (
  <details open={open} style={{ marginTop: 8, borderTop: "1px solid #ccc", paddingTop: 6 }}>
    <summary style={{ fontWeight: 700, cursor: "pointer" }}>{title}</summary>
    {children}
  </details>
);

export function Panel({ look, onLook, state, onState, tree, onTree, onRecord, onAddVersion, onHeld, onReset }: Props) {
  const [open, setOpen] = useState(true);
  const set = <K extends keyof Look>(key: K) => (value: Look[K]) => onLook({ ...look, [key]: value });
  const patch = (name: string, more: Partial<MockVersion>) => onState({ ...state, versions: state.versions.map((v) => (v.name === name ? { ...v, ...more } : v)) });
  const toggle = (list: "removed" | "locked", name: string, on: boolean) => onState({ ...state, [list]: on ? [...state[list], name] : state[list].filter((n) => n !== name) });
  return (
    <div style={{ position: "fixed", right: 10, top: 10, zIndex: 1055, width: open ? 268 : "auto", maxHeight: "calc(100vh - 210px)", overflow: "auto", boxSizing: "border-box", background: "#fff", border: "1px solid #9a9a9a", borderRadius: 8, padding: "6px 10px 10px", font: "12px/1.35 system-ui, sans-serif", color: "#2b2b2b" }}>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} style={{ ...small, float: "right" }}>{open ? "hide" : "Sandbox controls"}</button>
      {!open ? null : (
        <>
          <b>Story v2/011 Sandbox (mock)</b>
          <Section title="1 · Confirm a release" open>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginTop: 6 }}>
              <button type="button" style={{ ...small, fontWeight: 700 }} onClick={() => onRecord("today")}>▶ Record a release</button>
              <button type="button" style={small} onClick={() => onRecord("two")}>Two together</button>
              <button type="button" style={small} onClick={() => onRecord("late")}>Recorded late</button>
              <button type="button" style={small} onClick={() => onRecord("undated")}>No date</button>
              <button type="button" style={small} onClick={() => onRecord("tie")}>Tied date</button>
              <button type="button" style={small} onClick={onReset}>Reset scene</button>
            </div>
          </Section>
          <Section title="2 · Sequence, letter, archive">
            <Choice label="Rocket's way to the horizon" value={look.path} onChange={set("path")} options={[["far", "A · into the far sky"], ["limb", "B · over the planet's edge"]]} />
            <Check label="slow (4×)" on={look.slow} onChange={set("slow")} />
            <Check label="the sequence drawing fails" on={look.broken} onChange={set("broken")} />
            <Choice label="Release letter's two sentences" value={look.letter} onChange={set("letter")} options={[["notice", "A · notice at the head"], ["postscript", "B · postscript beside Send"]]} />
            <div style={{ marginTop: 8 }}>Held text in a released document:</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginTop: 4 }}>
              {(["unsaved", "partly", "unknown", "saved"] as const).map((h) => <button key={h} type="button" style={small} onClick={() => onHeld(h)}>{h}</button>)}
            </div>
          </Section>
          <Section title="3 · Fruit tree and search">
            <Choice label="Working tree" value={tree} onChange={onTree} options={[["clean", "clean"], ["few", "7 changes"], ["many", "34 changes"], ["hundreds", "312 changes"], ["unknown", "unknown"]]} />
            <Choice label="How fruit count changes" value={look.fruit} onChange={set("fruit")} options={[["each", "A · one fruit each, then a basket"], ["sizes", "B · three crops: little, some, much"]]} />
            <Choice label="Review window" value={look.review} onChange={set("review")} options={[["split", "A · list beside the difference"], ["stacked", "B · difference under its file"]]} />
          </Section>
          <Section title="Records, version by version">
            {state.versions.map((v) => (
              <fieldset key={v.name} style={{ border: "1px solid #ddd", borderRadius: 6, margin: "6px 0 0", padding: "3px 6px 6px" }}>
                <legend style={{ fontWeight: 700 }}>{v.name}</legend>
                <select aria-label={`${v.name} status`} value={v.status} onChange={(e) => patch(v.name, { status: e.target.value as Status })}>
                  {["In Development", "Released", "unreadable"].map((s) => <option key={s}>{s}</option>)}
                </select>{" "}
                <select aria-label={`${v.name} release date`} value={v.released ?? ""} onChange={(e) => patch(v.name, { released: e.target.value === "" ? null : e.target.value })}>
                  <option value="">no date</option>
                  {["2026-10-01", "2026-11-02", "2026-12-13", "2026-12-20"].map((d) => <option key={d}>{d}</option>)}
                </select>
                <label style={{ marginRight: 8 }}><input type="checkbox" checked={state.removed.includes(v.name)} onChange={(e) => toggle("removed", v.name, e.target.checked)} /> folder gone</label>
                <label><input type="checkbox" checked={state.locked.includes(v.name)} onChange={(e) => toggle("locked", v.name, e.target.checked)} /> unreadable</label>
              </fieldset>
            ))}
            <button type="button" style={{ ...small, marginTop: 6 }} onClick={onAddVersion}>+ a version in development</button>
            <Check label="no record contract (today's real projects)" on={!state.contract} onChange={(on) => onState({ ...state, contract: !on })} />
          </Section>
          <Section title="Scene">
            <Choice label="Clock (light, sky, season)" value={look.clock} onChange={set("clock")} options={[["now", "your clock"], ["summer", "summer noon"], ["winter", "winter night"], ["autumn", "autumn evening"], ["spring", "spring morning"]]} />
            <Check label="reduced motion" on={look.reduced} onChange={set("reduced")} />
          </Section>
        </>
      )}
    </div>
  );
}
