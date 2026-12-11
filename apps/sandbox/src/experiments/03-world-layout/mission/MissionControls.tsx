import type { CSSProperties } from "react";
import { phaseOf } from "../../../world.js";
import { defaultLayout, moduleRoom, type MissionLayout, type Regions } from "./layout.js";

// The experimentation controls: the proportions of the three regions and the size and spacing of the ribbon's modules, plus the theme and
// the time of day (shared with the rest of the world, so the window's sun and moon can be judged). The central display takes whatever the
// other two leave, so it has no slider: it is the remainder, shown as a readout.

const ink = "#2b2b2b";
const faint = "#9a9a9a";

interface Row { key: keyof MissionLayout; label: string; min: number; max: number; step: number }

export interface MissionControlsProps {
  layout: MissionLayout;
  onChange: (change: Partial<MissionLayout>) => void;
  onReset: () => void;
  regions: Regions;
  viewHeight: number;
  dark: boolean;
  themeChoice: string;
  onThemeChoice: (choice: string) => void;
  baseTheme: string;
  hour: number;
  onHour: (hour: number) => void;
  style?: CSSProperties;
}

export function MissionControls({ layout, onChange, onReset, regions, viewHeight, dark, themeChoice, onThemeChoice, baseTheme, hour, onHour, style }: MissionControlsProps) {
  const rows: Row[] = [
    { key: "windowPct", label: "Panoramic window height (% of the viewport)", min: 8, max: 35, step: 1 },
    { key: "ribbonPct", label: "Navigation ribbon height (% of the viewport)", min: 10, max: 35, step: 1 },
    { key: "moduleW", label: "Module width (px)", min: 96, max: 280, step: 2 },
    { key: "moduleH", label: "Module height (px)", min: 56, max: Math.max(60, moduleRoom(regions.ribbon)), step: 2 },
    { key: "moduleGap", label: "Module spacing (px)", min: 0, max: 36, step: 1 },
  ];
  const pct = (px: number): string => `${Math.round((px / Math.max(1, viewHeight)) * 100)}%`;
  return (
    <div
      role="region"
      aria-label="Mission Control layout controls"
      style={{
        width: 262, boxSizing: "border-box", padding: "8px 12px 12px", background: dark ? "#1d1d22" : "#fff", color: dark ? "#e6e6ea" : ink, border: `1px solid ${dark ? "#55555c" : faint}`,
        font: "12px/1.35 system-ui, sans-serif", colorScheme: dark ? "dark" : "light", overflow: "auto", boxShadow: "0 8px 24px rgba(0,0,0,0.3)", ...style,
      }}
    >
      <div style={{ fontWeight: 600, marginBottom: 4 }}>Ongoing 2 — Mission Control</div>
      <div style={{ fontFamily: "ui-monospace, Menlo, Consolas, monospace", fontSize: 11, marginBottom: 6 }}>
        <div>window {regions.window}px ({pct(regions.window)})</div>
        <div><b>display {regions.center}px ({pct(regions.center)})</b> · the remainder</div>
        <div>ribbon {regions.ribbon}px ({pct(regions.ribbon)})</div>
      </div>
      {rows.map(({ key, label, min, max, step }) => (
        <label key={key} style={{ display: "block", marginBottom: 4 }}>
          {label}: <b>{Math.min(max, layout[key])}</b>
          <input type="range" min={min} max={max} step={step} value={Math.min(max, layout[key])} onChange={(event) => onChange({ [key]: Number(event.target.value) })} style={{ width: "100%" }} />
        </label>
      ))}
      <label style={{ display: "block", margin: "6px 0" }}>
        Theme{" "}
        <select value={themeChoice} onChange={(event) => onThemeChoice(event.target.value)}>
          <option value="light">light</option>
          <option value="dark">dark</option>
          <option value="system">system ({baseTheme})</option>
          <option value="time">time of day (slider)</option>
        </select>
      </label>
      <label style={{ display: "block", marginBottom: 6 }}>
        Time of day: <b>{String(hour % 24).padStart(2, "0")}:00</b> · {phaseOf(hour)}
        <input type="range" min={0} max={24} step={1} value={hour} onChange={(event) => onHour(Number(event.target.value))} style={{ width: "100%" }} />
        <span style={{ color: "#888" }}>moving it switches the theme to "time of day"</span>
      </label>
      <button type="button" onClick={onReset} disabled={JSON.stringify(layout) === JSON.stringify(defaultLayout)}>reset proportions</button>
    </div>
  );
}
