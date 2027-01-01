import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { Action } from "./Actions.js";
import { Icon } from "./icons.js";

// THE RARER ACTIONS OF A ROW, behind one round key. DERIVED: the frame and shadow are the document window's, the rows those of Studio's theme choices (`studio.css`, `.theme-choice`). It is drawn
// above the windows, so that the end of the tree does not cut it, and says at its foot what the user should know before choosing.

const WIDTH = 236;

export function Menu({ label, items, note, reachable, onRun }: { label: string; items: readonly Action[]; note: string; reachable: boolean; onRun: (action: Action) => void }): ReactNode {
  const [host, setHost] = useState<HTMLElement | null>(null);
  const [place, setPlace] = useState<{ readonly left: number; readonly top: number } | undefined>(undefined);
  const key = useRef<HTMLButtonElement | null>(null);
  const list = useRef<HTMLDivElement | null>(null);
  const close = (back: boolean): void => {
    setHost(null);
    setPlace(undefined);
    if (back) key.current?.focus({ preventScroll: true });
  };
  useLayoutEffect(() => {
    if (host === null || key.current === null || list.current === null) return;
    const from = key.current.getBoundingClientRect();
    const area = host.getBoundingClientRect();
    const high = list.current.offsetHeight;
    const below = from.bottom - area.top + 4;
    setPlace({ left: Math.max(8, Math.min(from.left - area.left - 8, area.width - WIDTH - 8)), top: below + high > area.height - 8 ? Math.max(8, from.top - area.top - high - 4) : below });
  }, [host]);
  const ready = place !== undefined;
  useEffect(() => {
    if (!ready) return undefined;
    list.current?.querySelector<HTMLElement>("[role=menuitem]")?.focus({ preventScroll: true });
    const away = (event: Event): void => {
      const { target } = event;
      if (target instanceof globalThis.Node && !(list.current?.contains(target) ?? false) && !(key.current?.contains(target) ?? false)) close(false);
    };
    document.addEventListener("pointerdown", away, true);
    document.addEventListener("wheel", away, true);
    return () => {
      document.removeEventListener("pointerdown", away, true);
      document.removeEventListener("wheel", away, true);
    };
  }, [ready]);
  const keys = (event: KeyboardEvent): void => {
    event.stopPropagation();
    if (event.key === "Escape" || event.key === "Tab") {
      event.preventDefault();
      return close(true);
    }
    const all = [...(list.current?.querySelectorAll<HTMLElement>("[role=menuitem]") ?? [])];
    const now = all.indexOf(document.activeElement as HTMLElement);
    const next = event.key === "ArrowDown" ? now + 1 : event.key === "ArrowUp" ? now - 1 + all.length : event.key === "Home" ? 0 : event.key === "End" ? all.length - 1 : undefined;
    if (next === undefined) return;
    event.preventDefault();
    all[next % all.length]?.focus();
  };
  return (
    <>
      <button ref={key} type="button" className="d-more" data-row-action="" tabIndex={reachable ? 0 : -1} aria-label={label} title={label} aria-haspopup="menu" aria-expanded={host !== null} onClick={(event) => { event.stopPropagation(); if (host !== null) close(false); else setHost(event.currentTarget.closest<HTMLElement>(".d")); }}><Icon name="more" size={14} /></button>
      {host === null ? null : createPortal(
        <div ref={list} role="menu" aria-label={label} className="d-menu" style={{ width: WIDTH, left: place?.left ?? 0, top: place?.top ?? 0, visibility: ready ? "visible" : "hidden" }} onKeyDown={keys} onClick={(event) => event.stopPropagation()} onDoubleClick={(event) => event.stopPropagation()}>
          {items.map((item) => (
            <button key={item.label} type="button" role="menuitem" tabIndex={-1} aria-disabled={item.blocked} title={item.why} aria-label={item.name} onClick={() => { if (item.blocked) return; close(true); onRun(item); }}>
              {item.icon === undefined ? null : <Icon name={item.icon} size={14} />}<span>{item.label}</span>{item.suggested ? <em>Suggested</em> : null}
            </button>
          ))}
          <p>{note}</p>
        </div>, host)}
    </>
  );
}
