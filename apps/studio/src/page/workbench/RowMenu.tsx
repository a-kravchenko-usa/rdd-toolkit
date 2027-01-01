import type { RowAction } from "@rdd-toolkit/presentation/workbench";
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Icon } from "./icons.js";
import { signOf } from "./signs.js";

// THE RARER ACTIONS OF A ROW (Story v3.2/002, plan 4.1 and 4.3; FR-056), behind one round key, as in the approved case. It is drawn above the windows, so that the end of the tree does not cut it. At its
// foot stands the reason of the action that is pointed at or focused, else what is to be known before choosing. An action that is not offered stays, can be focused and starts nothing.

export interface RowMenuProps {
  readonly label: string;
  readonly items: readonly RowAction[];
  readonly note: string | undefined;
  /** Whether Tab reaches its key: only on the chosen row. */
  readonly reachable: boolean;
  /** `from` is the key, which has the focus again. */
  readonly onRun: (action: RowAction, from: HTMLElement) => void;
}

/** Its least distance from the edges of the page, and from its key (px). */
const [MARGIN, APART] = [8, 4];

export function RowMenu({ label, items, note, reachable, onRun }: RowMenuProps): ReactNode {
  const [host, setHost] = useState<HTMLElement | null>(null);
  const [place, setPlace] = useState<{ readonly left: number; readonly top: number } | undefined>(undefined);
  const [told, setTold] = useState<string | undefined>(undefined);
  const key = useRef<HTMLButtonElement | null>(null);
  const list = useRef<HTMLDivElement | null>(null);
  const close = (back: boolean): void => {
    setHost(null);
    setPlace(undefined);
    setTold(undefined);
    if (back) key.current?.focus({ preventScroll: true });
  };
  useLayoutEffect(() => {
    if (host === null || key.current === null || list.current === null) return;
    const from = key.current.getBoundingClientRect();
    const area = host.getBoundingClientRect();
    const { offsetHeight: high, offsetWidth: wide } = list.current;
    const below = from.bottom - area.top + APART;
    setPlace({ left: Math.max(MARGIN, Math.min(from.left - area.left - MARGIN, area.width - wide - MARGIN)), top: below + high > area.height - MARGIN ? Math.max(MARGIN, from.top - area.top - high - APART) : below });
  }, [host]);
  const ready = place !== undefined;
  useEffect(() => {
    if (!ready) return undefined;
    list.current?.querySelector<HTMLElement>("[role=menuitem]")?.focus({ preventScroll: true });
    const away = ({ target }: Event): void => {
      if (target instanceof Node && list.current?.contains(target) !== true && key.current?.contains(target) !== true) close(false);
    };
    const resized = (): void => close(true);
    document.addEventListener("pointerdown", away, true);
    document.addEventListener("wheel", away, true);
    window.addEventListener("resize", resized);
    return () => {
      document.removeEventListener("pointerdown", away, true);
      document.removeEventListener("wheel", away, true);
      window.removeEventListener("resize", resized);
    };
  }, [ready]);
  const keys = (event: KeyboardEvent): void => {
    // the keys of the menu are its own: neither the row's nor the window's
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
      <button
        ref={key} type="button" className="wb-round" data-row-action="" tabIndex={reachable ? 0 : -1} aria-label={label} title={label} aria-haspopup="menu" aria-expanded={host !== null}
        onClick={(event) => { event.stopPropagation(); if (host === null) setHost(event.currentTarget.closest<HTMLElement>(".wb-page")); else close(false); }}
      >
        <Icon name="more" size={14} />
      </button>
      {host === null ? null : createPortal(
        <div
          ref={list} role="menu" aria-label={label} className="wb-menu" style={{ left: place?.left ?? 0, top: place?.top ?? 0, visibility: ready ? "visible" : "hidden" }}
          onKeyDown={keys} onClick={(event) => event.stopPropagation()} onDoubleClick={(event) => event.stopPropagation()}
        >
          {items.map((item) => (
            <button
              key={item.label} type="button" role="menuitem" tabIndex={-1} aria-disabled={item.withheld} aria-label={item.name} title={item.why}
              onFocus={() => setTold(item.why)} onPointerEnter={() => setTold(item.why)}
              onClick={() => { if (item.withheld || key.current === null) return; const from = key.current; close(true); onRun(item, from); }}
            >
              <Icon name={signOf(item.request.command)} size={14} /><span>{item.label}</span>{item.suggested ? <em>Suggested</em> : null}
            </button>
          ))}
          {told === undefined && note === undefined ? null : <p>{told ?? note}</p>}
        </div>, host)}
    </>
  );
}
