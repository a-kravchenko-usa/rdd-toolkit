import { useEffect, useRef, useState, type CSSProperties } from "react";
import { CLOSING_MS, OPENING_MS, SearchKite, SquareSail, TALL, formOpacity, sailInk, useAnimator, type Theme } from "@rdd-toolkit/presentation/foundation";
import { firstControl, keepFocusInside } from "@rdd-toolkit/presentation/world";
import type { SearchController, SearchModel } from "./controller.js";
import { SearchForm, type SearchActions } from "./SearchForm.js";

// THE KITE AND ITS SAIL (Story v2/011, FR-024, AC-023, AC-026): the small kite flies high in the top-left corner, in every city and level. Pressing it makes that very kite grow, where
// it flies, into the square sail with the search on it; Escape or the close button folds it back and gives the kite the focus again. The sail is neither moved nor resized by the user;
// it is bounded by the viewport.

type View = { readonly width: number; readonly height: number };

/** Where the small kite stands: down the left side, above the tree and the rocket. */
export const kiteSpot = (view: View): { x: number; y: number } => ({ x: 84, y: Math.max(130, Math.min(view.height * 0.25, view.height - 600)) });

/** The kite's button, which takes its press, and how far the drawn tail hangs below its middle. */
const BUTTON = { w: 68, h: 88 } as const;
const TAIL = 76;
/** What the kite covers in the window: from the top of its button to the end of its tail. The folders' trail keeps clear of it (Issue Q-090). */
export const kiteBox = (view: View): { left: number; right: number; top: number; bottom: number } => {
  const { x, y } = kiteSpot(view);
  return { left: x - BUTTON.w / 2, right: x + BUTTON.w / 2, top: y - BUTTON.h / 2, bottom: y + TAIL };
};

/** The sail has one size whatever is searched; a lower window gives it less height, a narrow one less width. */
export function sailBox(view: View): { x: number; y: number; w: number; h: number } {
  const w = Math.round(Math.min(440, Math.max(Math.min(320, view.width - 16), view.width * 0.3)));
  const h = Math.round(Math.min(w * TALL, Math.max(300, view.height - 130)));
  const spot = kiteSpot(view);
  const within = (at: number, size: number, room: number): number => Math.round(Math.max(8, Math.min(at, room - size - 8)));
  return { x: within(spot.x - 60, w, view.width), y: within(spot.y - 70, h, view.height), w, h };
}

export interface SearchPart {
  readonly model: SearchModel;
  readonly controller: SearchActions & Pick<SearchController, "open" | "close" | "say">;
}

/** The sail at `p` of the way open with its form: what the movement draws at each frame. */
/** The sail's place among the world's floating windows: pressing it brings it to the front. */
export interface Layering {
  readonly z: number;
  readonly onRaise: () => void;
}

export function Sail({ p, view, theme, model, actions, onClose, layering }: { p: number; view: View; theme: Theme; model: SearchModel; actions: SearchActions; onClose: () => void; layering?: Layering | undefined }) {
  const box = sailBox(view);
  const look = sailInk(theme);
  const form = useRef<HTMLDivElement | null>(null);
  const open = p === 1;
  // the field has the focus as soon as the form is there
  useEffect(() => {
    if (open) (form.current?.querySelector<HTMLElement>("input.search-field") ?? firstControl(form.current))?.focus({ preventScroll: true });
  }, [open]);
  const vars = { left: box.x, top: box.y, width: box.w, height: box.h, opacity: formOpacity(p), "--sail-ink": look.ink, "--sail-muted": look.muted, "--sail-line": look.line, "--sail-field": look.field, "--sail-paper": look.paper, colorScheme: theme, ...(layering === undefined ? {} : { zIndex: layering.z }) } as CSSProperties;
  return (
    <>
      <svg className="search-sail-drawing" width={view.width} height={view.height} aria-hidden="true" style={layering === undefined ? undefined : { zIndex: layering.z }}>
        <SquareSail p={p} home={kiteSpot(view)} box={box} theme={theme} sway={open} />
      </svg>
      <div
        ref={form}
        role="dialog"
        aria-label="Search knowledge"
        className="search-sail"
        data-open={open ? "true" : "false"}
        style={vars}
        onPointerDownCapture={layering?.onRaise}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.stopPropagation();
            onClose();
          }
          keepFocusInside(event);
        }}
      >
        <button type="button" className="search-close" aria-label="Close search" title="Close" onClick={onClose}>×</button>
        <SearchForm model={model} actions={actions} />
      </div>
    </>
  );
}

export function KiteSearch({ view, theme, part, layering }: { view: View; theme: Theme; part: SearchPart; layering?: Layering | undefined }) {
  const { model, controller } = part;
  const animator = useAnimator();
  // drawn again while it is open (the user changed the presentation), it stands open at once
  const [p, setP] = useState(model.open ? 1 : 0);
  const at = useRef(p);
  const [lit, setLit] = useState(false);
  const kite = useRef<HTMLButtonElement | null>(null);
  const closing = useRef(false);
  const fly = (to: number, ms: number, done?: () => void): void => {
    const from = at.current;
    animator.tween("kite-search", ms * Math.abs(to - from), (raw) => {
      at.current = from + (to - from) * raw;
      setP(at.current);
      if (raw >= 1) done?.();
    });
  };
  const open = model.open;
  useEffect(() => {
    if (!open) return;
    closing.current = false;
    fly(1, OPENING_MS);
  }, [open]);
  const close = (): void => {
    if (closing.current) return;
    closing.current = true;
    fly(0, CLOSING_MS, () => {
      controller.close();
      kite.current?.focus({ preventScroll: true });
    });
  };
  const spot = kiteSpot(view);
  return (
    <>
      {open ? null : (
        <svg className="search-kite-drawing" width={view.width} height={view.height} aria-hidden="true">
          <SearchKite x={spot.x} y={spot.y} theme={theme} lit={lit} />
        </svg>
      )}
      <button
        type="button"
        ref={kite}
        className="search-kite"
        aria-label="Search knowledge"
        title="Search knowledge"
        aria-expanded={open}
        style={{ left: spot.x - BUTTON.w / 2, top: spot.y - BUTTON.h / 2, width: BUTTON.w, height: BUTTON.h }}
        onPointerEnter={() => setLit(true)}
        onPointerLeave={() => setLit(false)}
        onFocus={() => setLit(true)}
        onBlur={() => setLit(false)}
        onClick={() => (open ? close() : controller.open())}
      />
      {open ? <Sail p={p} view={view} theme={theme} model={model} actions={controller} onClose={close} layering={layering} /> : null}
    </>
  );
}
