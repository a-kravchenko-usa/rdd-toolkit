import { useEffect, useRef, useState, type CSSProperties, type RefObject, type WheelEvent } from "react";
import type { Shortcut, VersionRef } from "./shortcuts.js";

// THE BUTTON OVER A SHORTCUT'S DRAWING (Story v2/011, FR-015 to FR-017): a native button named as navigation. With one version, or none to name, it goes at once; with several it opens a
// short list with nothing preselected. While the release sequence changes what the drawing shows, it cannot be pressed and its name says why.

export const SHOWING = "(release being shown)";

export interface ShortcutButtonProps {
  shortcut: Shortcut;
  /** Where its drawing stands on the screen. */
  style: CSSProperties;
  /** True while its drawing is being changed. */
  unavailable?: boolean;
  /** A list already open closes when this changes (a sequence starts). */
  closeOn?: number | undefined;
  /** A version was chosen, or `undefined`: the shortcut names none. */
  onGo: (version: VersionRef | undefined) => void;
  onLit: (lit: boolean) => void;
  onWheel?: ((event: WheelEvent) => void) | undefined;
  buttonRef?: RefObject<HTMLButtonElement | null> | undefined;
}

export function ShortcutButton({ shortcut, style, unavailable, closeOn, onGo, onLit, onWheel, buttonRef }: ShortcutButtonProps) {
  const [open, setOpen] = useState(false);
  const own = useRef<HTMLButtonElement | null>(null);
  const button = buttonRef ?? own;
  const several = shortcut.versions.length > 1;
  // a list already open closes when the drawing starts to change, and reopens nothing
  useEffect(() => setOpen(false), [unavailable, closeOn]);
  const label = unavailable === true ? `${shortcut.label} ${SHOWING}` : shortcut.label;
  return (
    <div
      className="world-shortcut-host"
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false); }}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !open) return;
        event.stopPropagation();
        setOpen(false);
        button.current?.focus({ preventScroll: true });
      }}
    >
      <button
        type="button"
        className="world-shortcut"
        ref={button}
        aria-label={label}
        title={label}
        aria-disabled={unavailable === true}
        aria-expanded={several ? open : undefined}
        style={{ ...style, ...(unavailable === true ? { pointerEvents: "none" } : {}) }}
        onPointerEnter={() => onLit(true)}
        onPointerLeave={() => onLit(false)}
        onFocus={() => onLit(true)}
        onBlur={() => onLit(false)}
        onWheel={onWheel}
        onClick={() => {
          if (unavailable === true) return;
          if (several) setOpen((was) => !was);
          else onGo(shortcut.versions[0]);
        }}
      />
      {!open || !several ? null : (
        <div className="world-shortcut-list" aria-label={shortcut.label} role="group" style={{ left: style.left, top: `calc(${String(style.top)}px + ${String(style.height)}px)` }}>
          {shortcut.versions.map((version) => (
            <button key={version.path} type="button" onClick={() => { setOpen(false); onGo(version); }}>Go to {version.name}</button>
          ))}
        </div>
      )}
    </div>
  );
}
