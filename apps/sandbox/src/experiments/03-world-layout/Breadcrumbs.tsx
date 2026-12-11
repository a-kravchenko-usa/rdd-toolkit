import { Fragment, type CSSProperties } from "react";
import type { ChromeStyle } from "./skin.js";

// Breadcrumb chips for the current folder path: "Knowledge / Fundamental / Architecture". Structure owns the behaviour (which chip
// goes where, what a click does); the look comes from the skin's ChromeStyle tokens. The last chip is the current folder and is
// not clickable; every ancestor chip navigates straight back to that directory.

const css = `
.wl-chip { transition: background .15s ease, transform .15s ease; }
.wl-chip[data-link="true"]:hover { background: var(--chip-hover) !important; transform: translateY(-1px); }
.wl-chip[data-link="true"]:active { transform: translateY(0); }
`;

// "fundamental" -> "Fundamental"; a version name such as "v1" is left as it is
const capitalise = (name: string): string => (/^v\d/i.test(name) ? name : name.charAt(0).toUpperCase() + name.slice(1));

export function Breadcrumbs({ chrome, names, onNavigate, disabled }: { chrome: ChromeStyle; names: readonly string[]; onNavigate: (depth: number) => void; disabled: boolean }) {
  const vars = { "--chip-hover": chrome.chipHover } as CSSProperties;
  return (
    <nav aria-label="Folder path" style={{ ...vars, position: "fixed", top: 10, left: 78, right: 274, zIndex: 1050, display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6, pointerEvents: "none", font: `600 13px/1 ${chrome.font}` }}>
      <style>{css}</style>
      {names.map((name, depth) => {
        const current = depth === names.length - 1;
        const label = capitalise(name);
        return (
          <Fragment key={depth}>
            {depth > 0 ? <span aria-hidden style={{ color: chrome.separator, fontWeight: 400 }}>/</span> : null}
            <button
              type="button"
              className="wl-chip"
              data-link={!current && !disabled}
              disabled={current || disabled}
              aria-current={current ? "location" : undefined}
              title={label}
              onClick={() => onNavigate(depth)}
              style={{
                pointerEvents: "auto", maxWidth: 220, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", font: "inherit", height: 26, padding: "0 12px",
                borderRadius: 13, border: `1px solid ${current ? chrome.currentBackground : chrome.chipBorder}`, boxShadow: chrome.shadow,
                background: current ? chrome.currentBackground : chrome.chipBackground, color: current ? chrome.currentText : chrome.chipText,
                cursor: current || disabled ? "default" : "pointer",
              }}
            >
              {label}
            </button>
          </Fragment>
        );
      })}
    </nav>
  );
}
