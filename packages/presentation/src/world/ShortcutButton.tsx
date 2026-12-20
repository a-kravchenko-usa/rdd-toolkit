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
  /** Story v3/010: with several versions, a Rename Version pencil on each entry of the list. Pressing one closes the list and says which version. `unavailable`: why it cannot be used now. */
  rename?: { readonly onRename: (version: VersionRef) => void; readonly unavailable?: string | undefined } | undefined;
}

export function ShortcutButton({ shortcut, style, unavailable, closeOn, onGo, onLit, onWheel, buttonRef, rename }: ShortcutButtonProps) {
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
        <ShortcutList shortcut={shortcut} style={style} rename={rename} onGo={(version) => { setOpen(false); onGo(version); }} onRenamed={() => setOpen(false)} />
      )}
    </div>
  );
}

/** The short list of the versions a shortcut leads to: "Go to <v>" on each, and, for Story v3/010, a Rename Version pencil beside each when the consumer supplies one. A pencil that cannot be used says why. */
export function ShortcutList({ shortcut, style, rename, onGo, onRenamed }: { shortcut: Shortcut; style: CSSProperties; rename?: ShortcutButtonProps["rename"]; onGo: (version: VersionRef) => void; onRenamed: () => void }) {
  return (
    <div className="world-shortcut-list" aria-label={shortcut.label} role="group" style={{ left: style.left, top: `calc(${String(style.top)}px + ${String(style.height)}px)` }}>
      {shortcut.versions.map((version) => rename === undefined ? (
        <button key={version.path} type="button" onClick={() => onGo(version)}>Go to {version.name}</button>
      ) : (
        <div key={version.path} className="world-shortcut-line">
          <button type="button" onClick={() => onGo(version)}>Go to {version.name}</button>
          <button
            type="button" className="world-rename world-rename-row" aria-label="Rename Version" title="Rename Version"
            aria-description={rename.unavailable === undefined ? `${version.name}, in development` : `${version.name}, in development; unavailable: ${rename.unavailable}`}
            aria-disabled={rename.unavailable !== undefined}
            onClick={() => { if (rename.unavailable !== undefined) return; onRenamed(); rename.onRename(version); }}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 20l1-4.5L16.5 4a2 2 0 0 1 2.8 0l.7.7a2 2 0 0 1 0 2.8L8.5 19 4 20z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><path d="M14.5 6l3.5 3.5" stroke="currentColor" strokeWidth="1.8" /></svg>
          </button>
        </div>
      ))}
    </div>
  );
}
