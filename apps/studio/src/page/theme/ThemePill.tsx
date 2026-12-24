// Story v3.1/007 (plan, section 3): the theme pill, folded and open, as approved in the Sandbox. A disclosure: one button that says the current choice, and three buttons with fixed
// words that open under it.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { CHOICES, type Choice } from "../../shared/theme.js";
import { ThemeIcon } from "./icons.js";
import { PANEL, buttonWidth, type PillPlace } from "./place.js";
import { INVITATION, NAME, SENTENCE, WORD } from "./words.js";

/** How long the sentence of FR-020 stands beside the folded pill. */
export const SENTENCE_MS = 8000;
const PANEL_ID = "theme-choices";

export interface ThemePillProps {
  readonly choice: Choice;
  readonly onChoose: (next: Choice) => void;
  /** Which choice could not be remembered, counted from 1; 0 when the current one is remembered. */
  readonly unremembered: number;
  readonly place: PillPlace;
  /** The chips' colours. */
  readonly vars: CSSProperties;
}

export function ThemePill({ choice, onChoose, unremembered, place, vars }: ThemePillProps): ReactNode {
  const [open, setOpen] = useState(false);
  const [said, setSaid] = useState(0); // the failed choice whose sentence stands beside the folded pill; 0 for none
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const foldToButton = (): void => {
    setOpen(false);
    button.current?.focus({ preventScroll: true });
  };

  // folded, the pill listens to nothing. Open, Escape is taken before anything else in the page hears it, wherever the focus is, and a press outside folds it
  useEffect(() => {
    if (!open) return;
    const key = (event: KeyboardEvent): void => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopImmediatePropagation();
      foldToButton();
    };
    const press = (event: PointerEvent): void => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    window.addEventListener("keydown", key, true);
    window.addEventListener("pointerdown", press, true);
    return () => {
      window.removeEventListener("keydown", key, true);
      window.removeEventListener("pointerdown", press, true);
    };
  }, [open]);

  // opening it puts the focus on the current choice
  useEffect(() => {
    if (open) root.current?.querySelector<HTMLButtonElement>('.theme-choice[aria-pressed="true"]')?.focus({ preventScroll: true });
  }, [open]);

  useEffect(() => {
    setSaid(unremembered);
    if (unremembered === 0) return;
    const timer = setTimeout(() => setSaid(0), SENTENCE_MS);
    return () => clearTimeout(timer);
  }, [unremembered]);

  const take = (next: Choice): void => {
    foldToButton();
    if (next !== choice) onChoose(next);
  };

  // at the window's edge the panel passes under the launcher's hanging tile
  const under: CSSProperties = place.panelShift > 0 ? { right: -place.panelShift, top: 44 } : {};
  const shown = said !== 0 && !open;
  return (
    <div
      ref={root}
      className="theme-root"
      data-front={open || said !== 0}
      style={{ ...vars, right: place.right, top: place.top }}
      onBlur={(event) => {
        if (open && event.relatedTarget !== null && !root.current?.contains(event.relatedTarget as Node)) setOpen(false);
      }}
    >
      <div className="theme-pill">
        {place.compact ? null : <span className="theme-label">{NAME}</span>}
        <button ref={button} type="button" className="theme-key" aria-label={`${NAME} ${WORD[choice]}`} title={NAME} aria-expanded={open} aria-controls={PANEL_ID} style={{ minWidth: buttonWidth() }} onClick={() => setOpen(!open)}>
          <ThemeIcon choice={choice} />
          <span>{WORD[choice]}</span>
        </button>
      </div>
      {/* in the page whether open or not, so that the button's `aria-controls` names something that is there */}
      <div id={PANEL_ID} role="group" aria-label={NAME} className="theme-choices" hidden={!open} style={{ width: PANEL, ...under }}>
        {CHOICES.map((item) => (
          <button key={item} type="button" className="theme-choice" aria-pressed={item === choice} onClick={() => take(item)}>
            <ThemeIcon choice={item} />
            <span>{INVITATION[item]}</span>
            {item === choice ? <svg className="theme-mark" aria-hidden="true" width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M1.8 6.6l2.8 2.8 5.6-6.6" /></svg> : null}
          </button>
        ))}
        {unremembered !== 0 ? <p className="theme-unremembered">{SENTENCE}</p> : null}
      </div>
      <p className="theme-said" role="status" data-shown={shown} style={{ ...under, ...(place.compact && shown ? { width: PANEL } : {}) }}>{said !== 0 ? SENTENCE : ""}</p>
    </div>
  );
}
