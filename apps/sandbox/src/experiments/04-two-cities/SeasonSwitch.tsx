import type { CSSProperties } from "react";
import { seasons, seasonTitle, type Season } from "../03-world-layout/season.js";
import type { ChromeStyle } from "../03-world-layout/skin.js";

// The season switcher: four small buttons in the Pastel chrome (the same chips as the breadcrumbs), top right. The chosen season shows its
// name; the others are just their drawing, with a tooltip. It only chooses; the page runs the crossfade.

const css = `
.sw-button { transition: background .15s ease, transform .15s ease; }
.sw-button:not([aria-pressed="true"]):hover { background: var(--sw-hover) !important; transform: translateY(-1px); }
.sw-button:focus-visible { outline: 2px solid var(--sw-focus); outline-offset: 2px; }
`;

function Icon({ season, colour }: { season: Season; colour: string }) {
  const common = { width: 16, height: 16, viewBox: "0 0 16 16", "aria-hidden": true } as const;
  switch (season) {
    case "winter":
      return (
        <svg {...common} fill="none" stroke={colour} strokeWidth="1.6" strokeLinecap="round">
          <path d="M8 1.5v13M2.4 4.7l11.2 6.6M13.6 4.7L2.4 11.3" />
          <path d="M6.4 2.6L8 4l1.6-1.4M6.4 13.4L8 12l1.6 1.4" strokeWidth="1.2" />
        </svg>
      );
    case "spring":
      return (
        <svg {...common} fill={colour}>
          {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="8" cy="4.2" rx="2.3" ry="2.9" transform={`rotate(${a} 8 8)`} />)}
          <circle cx="8" cy="8" r="1.6" fill="#fff" opacity="0.85" />
        </svg>
      );
    case "summer":
      return (
        <svg {...common} stroke={colour} strokeWidth="1.5" strokeLinecap="round">
          <circle cx="8" cy="8" r="3.2" fill={colour} stroke="none" />
          <path d="M8 1v2M8 13v2M1 8h2M13 8h2M3.1 3.1l1.4 1.4M11.5 11.5l1.4 1.4M3.1 12.9l1.4-1.4M11.5 4.5l1.4-1.4" fill="none" />
        </svg>
      );
    case "autumn":
      return (
        <svg {...common}>
          <path d="M8 1.5c3.6 1.6 5.6 5 4.4 8.4-.8 2.2-2.6 3.4-4.4 4.1-1.8-.7-3.6-1.9-4.4-4.1C2.4 6.5 4.4 3.1 8 1.5z" fill={colour} />
          <path d="M8 4.5v10" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="1.1" strokeLinecap="round" />
        </svg>
      );
  }
}

interface Props {
  chrome: ChromeStyle;
  value: Season;
  onChange: (season: Season) => void;
}

export function SeasonSwitch({ chrome, value, onChange }: Props) {
  const vars = { "--sw-hover": chrome.chipHover, "--sw-focus": chrome.currentBackground } as CSSProperties;
  return (
    <div role="group" aria-label="Season" style={{ ...vars, position: "fixed", top: 10, right: 12, zIndex: 1050, display: "flex", gap: 4, padding: 3, borderRadius: 18, border: `1px solid ${chrome.chipBorder}`, background: chrome.chipBackground, boxShadow: chrome.shadow }}>
      <style>{css}</style>
      {seasons.map((season) => {
        const active = season === value;
        return (
          <button
            key={season}
            type="button"
            className="sw-button"
            aria-pressed={active}
            title={seasonTitle[season]}
            onClick={() => onChange(season)}
            style={{
              display: "flex", alignItems: "center", gap: 6, height: 26, padding: active ? "0 11px 0 8px" : "0 8px", borderRadius: 13, border: 0, cursor: active ? "default" : "pointer",
              background: active ? chrome.currentBackground : "transparent", color: active ? chrome.currentText : chrome.chipText, font: `600 12.5px/1 ${chrome.font}`,
            }}
          >
            <Icon season={season} colour={active ? chrome.currentText : chrome.chipText} />
            {active ? seasonTitle[season] : <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>{seasonTitle[season]}</span>}
          </button>
        );
      })}
    </div>
  );
}
