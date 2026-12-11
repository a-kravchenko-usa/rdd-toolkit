import type { CSSProperties } from "react";
import type { ChromeStyle } from "../../world.js";

// The switch between the two areas of the planet: a small pill on the planet's visible surface, in the same place in both areas. In
// Fundamental it reads "Ongoing" (with a little rocket), in Ongoing it reads "Fundamental" (with a little building). Structure owns
// the behaviour; the look comes from the skin's chrome tokens, like the breadcrumb chips.

const css = `
.wl-portal { transition: background .15s ease, transform .15s ease; }
.wl-portal:not(:disabled):hover { background: var(--portal-hover) !important; transform: translateY(-2px); }
.wl-portal:not(:disabled):active { transform: translateY(0); }
`;

export type Area = "fundamental" | "ongoing";

function Icon({ area, color, accent }: { area: Area; color: string; accent: string }) {
  return area === "ongoing" ? (
    <svg width="16" height="18" viewBox="0 0 16 18" aria-hidden>
      <path d="M8 1C11 4 11.5 8 10.5 13H5.5C4.5 8 5 4 8 1Z" fill={color} />
      <path d="M5.5 10L2.5 14.5L5.8 13ZM10.5 10L13.5 14.5L10.2 13Z" fill={accent} />
      <circle cx="8" cy="7" r="1.6" fill={accent} />
      <path d="M6.5 14.5H9.5L8 17.5Z" fill={accent} />
    </svg>
  ) : (
    <svg width="18" height="16" viewBox="0 0 18 16" aria-hidden>
      <rect x="1" y="6" width="7" height="9" fill={color} />
      <rect x="9" y="2" width="8" height="13" fill={color} />
      <rect x="3" y="8" width="2" height="2" fill={accent} />
      <rect x="12" y="5" width="2" height="2" fill={accent} />
      <rect x="12" y="9" width="2" height="2" fill={accent} />
    </svg>
  );
}

export function AreaPortal({ chrome, target, disabled, onClick }: { chrome: ChromeStyle; target: Area; disabled: boolean; onClick: () => void }) {
  const vars = { "--portal-hover": chrome.chipHover } as CSSProperties;
  const label = target === "ongoing" ? "Ongoing 1 — Launch Site" : "Fundamental";
  return (
    <button
      type="button"
      className="wl-portal"
      disabled={disabled}
      onClick={onClick}
      title={target === "ongoing" ? "Roll the planet to Ongoing 1 — Launch Site: the rocket, the orbital carousel" : "Roll the planet back to Fundamental"}
      aria-label={`Go to ${label}`}
      style={{
        ...vars, position: "fixed", left: 12, top: 44, zIndex: 1050, display: "flex", alignItems: "center", gap: 7, height: 30, padding: "0 13px 0 10px", borderRadius: 15,
        border: `1px solid ${chrome.chipBorder}`, boxShadow: chrome.shadow, background: chrome.chipBackground, color: chrome.chipText, font: `600 13px/1 ${chrome.font}`,
        cursor: disabled ? "default" : "pointer", opacity: disabled ? 0.7 : 1,
      }}
    >
      <style>{css}</style>
      <Icon area={target} color={chrome.chipText} accent={chrome.document.accent} />
      {label}
    </button>
  );
}
