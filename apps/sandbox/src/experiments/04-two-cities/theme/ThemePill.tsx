import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ThemeIcon, type IconStyle } from "./icons.js";
import { CHOICES, INVITATION, SENTENCE, WORD, type Choice } from "./light.js";
import { BUTTON, PANEL, type PillPlace } from "./place.js";

// Story v3.1/007 Sandbox (mock only): the theme pill, folded and open. A disclosure: one button that says the current choice, and three buttons with fixed words.

export type SentenceWay = "stays" | "leaves";
const SENTENCE_MS = 8000;

export function ThemePill({ choice, choose, place, look, forgetful, way, vars }: {
  choice: Choice; choose: (next: Choice) => void; place: PillPlace; look: IconStyle;
  /** Mock of FR-020: a choice cannot be remembered. */
  forgetful: boolean;
  way: SentenceWay;
  /** The chips' colours. */
  vars: CSSProperties;
}): ReactNode {
  const [open, setOpen] = useState(false);
  const [local, setLocal] = useState(false); // the last choice was not remembered
  const [said, setSaid] = useState(0); // which failed choice the sentence is being shown for; 0 when it is not shown
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const run = useRef(0);

  // folded, the pill listens to nothing. Open, Escape is taken before anything else in the page hears it, wherever the focus is, and a press outside folds it
  useEffect(() => {
    if (!open) return;
    const key = (event: KeyboardEvent): void => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopImmediatePropagation();
      setOpen(false);
      button.current?.focus({ preventScroll: true });
    };
    const press = (event: PointerEvent): void => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    window.addEventListener("keydown", key, true);
    window.addEventListener("pointerdown", press, true);
    return () => { window.removeEventListener("keydown", key, true); window.removeEventListener("pointerdown", press, true); };
  }, [open]);

  // opening it puts the focus on the current choice: in the pill's own line the button has made room for the three
  useEffect(() => { if (open) root.current?.querySelector<HTMLButtonElement>('.tp-choice[aria-pressed="true"]')?.focus({ preventScroll: true }); }, [open]);

  useEffect(() => {
    if (said === 0 || way === "stays") return;
    const timer = setTimeout(() => setSaid(0), SENTENCE_MS);
    return () => clearTimeout(timer);
  }, [said, way]);

  const take = (next: Choice): void => {
    setOpen(false);
    button.current?.focus({ preventScroll: true });
    if (next === choice) return;
    choose(next);
    setLocal(forgetful);
    setSaid(forgetful ? ++run.current : 0);
  };

  // at the window's edge the panel passes under the launcher's hanging tile
  const under: CSSProperties = place.panelShift > 0 ? { right: -place.panelShift, top: 44 } : {};
  const row = open && place.open === "row";
  const choices = (
    <div id="theme-choices" role="group" aria-label="Theme" className="tp-choices" data-form={place.open} style={place.open === "drop" ? { width: PANEL, ...under } : undefined}>
      {CHOICES.map((item) => (
        <button key={item} type="button" className="tp-choice" aria-pressed={item === choice} onClick={() => take(item)}>
          <ThemeIcon choice={item} look={look} />
          <span>{INVITATION[item]}</span>
          {item === choice ? <svg className="tp-mark" aria-hidden="true" width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M1.8 6.6l2.8 2.8 5.6-6.6" /></svg> : null}
        </button>
      ))}
      {local && place.open === "drop" ? <p className="tp-local">{SENTENCE}</p> : null}
    </div>
  );
  return (
    <div ref={root} className="tp-root" data-front={open || said !== 0} style={{ ...vars, right: place.right, top: place.top }}
      onBlur={(event) => { if (open && event.relatedTarget !== null && !root.current?.contains(event.relatedTarget as Node)) setOpen(false); }}>
      <div className="tp-pill">
        {place.compact ? null : <span className="tp-label" id="theme-label">Theme</span>}
        <button ref={button} type="button" className="tp-key" data-behind={row} tabIndex={row ? -1 : undefined} aria-label={`Theme ${WORD[choice]}`} title="Theme" aria-expanded={open} aria-controls="theme-choices" style={{ minWidth: BUTTON }} onClick={() => setOpen(!open)}>
          <ThemeIcon choice={choice} look={look} />
          <span>{WORD[choice]}</span>
        </button>
        {/* in the pill's own line the choices take the button's place; the button stays in the page, so that the focus has a place to return to */}
        {row ? choices : null}
      </div>
      {open && !row ? choices : null}
      <p className="tp-said" role="status" data-shown={said !== 0 && !open} style={{ ...under, ...(place.compact && said !== 0 && !open ? { width: PANEL } : {}) }}>{said !== 0 ? SENTENCE : ""}</p>
    </div>
  );
}
