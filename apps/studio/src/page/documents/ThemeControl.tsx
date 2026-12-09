import { THEMES, THEME_LABELS } from "./theme.js";
import type { Theme } from "./theme.js";

// Story v2/005 (FR-036, FR-037; AC-047, NFR-6): the theme control, the only setting. A native radio group (arrow keys, visible focus), in the page header, with a note
// when the choice could not be remembered (the choice still applies for this session).

export function ThemeControl(props: { readonly theme: Theme; readonly onChange: (theme: Theme) => void; readonly remembered: boolean }) {
  return (
    <fieldset className="theme-control" role="radiogroup" aria-label="Theme">
      <legend>Theme</legend>
      {THEMES.map((value) => (
        <label key={value}>
          <input type="radio" name="theme" value={value} checked={props.theme === value} onChange={() => props.onChange(value)} /> {THEME_LABELS[value]}
        </label>
      ))}
      {props.remembered ? null : <span className="theme-note" role="note"> The choice applies now but could not be remembered for this project.</span>}
    </fieldset>
  );
}
