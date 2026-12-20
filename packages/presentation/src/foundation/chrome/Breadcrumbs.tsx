import { usePlacement } from "../region/placement.js";
import { Fragment, type CSSProperties } from "react";
import type { ChromeStyle } from "../look/skin.js";
import { opaque } from "./tokens.js";

// Breadcrumb chips for the current folder path: "Knowledge / Fundamental / Architecture". Structure owns the behaviour (which chip
// goes where, what a click does); the look comes from the skin's ChromeStyle tokens. The last chip is the current folder and is
// not clickable; every ancestor chip navigates straight back to that directory.

export function Breadcrumbs({ chrome, names, onNavigate, disabled, inline }: { chrome: ChromeStyle; /** The chips, as they are shown, first to last (the consumer decides how a name reads). */ names: readonly string[]; onNavigate: (depth: number) => void; disabled: boolean; /** The container places the chips (as `SeasonSwitch` has it); left out, they sit where the baseline puts them. */ inline?: boolean }) {
  const placement = usePlacement();
  const vars = { "--chip-hover": chrome.chipHover } as CSSProperties;
  return (
    <nav aria-label="Folder path" style={{ ...vars, ...(inline === true ? {} : { position: placement, top: 10, left: 78, right: 274, zIndex: 1050 }), display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6, pointerEvents: "none", font: `600 0.8125rem/1 ${chrome.font}` }}>
      {names.map((name, depth) => {
        const current = depth === names.length - 1;
        const label = name;
        return (
          <Fragment key={depth}>
            {depth > 0 ? <span aria-hidden className="wl-sep" style={{ color: chrome.separator, fontWeight: 400 }} /> : null}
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
                background: current ? chrome.currentBackground : opaque(chrome.chipBackground), color: current ? chrome.currentText : chrome.chipText,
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
