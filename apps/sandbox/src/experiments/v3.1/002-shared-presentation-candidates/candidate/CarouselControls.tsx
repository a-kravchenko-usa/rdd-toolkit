// CANDIDATE for `@rdd-toolkit/presentation` (Story v3/005, Sandbox S1; FR-064, AC-064). Written to move into the package unchanged at M10.
//
// The optional single-pointer control of the carousel: two chips, previous and next, one entry each. At a city's root, the chip that points past the city's edge becomes the journey to the
// other city, in words. It is drawn with the world's existing chip tokens. It is an option of the world component, OFF by default: Studio does not render it.
// It only calls what `useNavigation` already offers (`center`, `travelTo`); it adds no movement, no timing and no rule of its own.
import { useRef, type CSSProperties } from "react";
import type { ChromeStyle, CityId, Navigation } from "../../../../world.js";
import "./carousel.css";

export type CarouselStep =
  | { kind: "entry"; index: number }
  | { kind: "journey"; to: CityId }
  | { kind: "none" };

/** What a press in one direction does, from where the carousel is. Pure. */
export function stepFrom(at: { city: CityId; depth: number; index: number; count: number }, dir: 1 | -1): CarouselStep {
  const index = at.index + dir;
  if (index >= 0 && index < at.count) return { kind: "entry", index };
  if (at.depth === 0 && dir > 0 && at.city === "ongoing") return { kind: "journey", to: "fundamental" };
  if (at.depth === 0 && dir < 0 && at.city === "fundamental") return { kind: "journey", to: "ongoing" };
  return { kind: "none" };
}

export interface CarouselControlsProps {
  nav: Navigation;
  /** How many entries the level in view holds, and the distance between two of them. */
  count: number;
  spacing: number;
  chrome: ChromeStyle;
  /** The cities' names, as they are said. */
  names: Readonly<Record<CityId, string>>;
  /** A narrow container: the journey's words are shortened to the city's name. */
  compact?: boolean;
}

export function CarouselControls({ nav, count, spacing, chrome, names, compact = false }: CarouselControlsProps) {
  // presses that come faster than the carousel settles count from where the last press is going, so three quick presses are three entries
  const aim = useRef<{ key: string; index: number } | null>(null);
  const key = `${nav.city}:${nav.path.join("/")}`;
  if (nav.atRest || aim.current?.key !== key) aim.current = null;
  const settled = Math.min(Math.max(0, count - 1), Math.max(0, Math.round(nav.offset / spacing)));
  const index = Math.min(Math.max(0, count - 1), aim.current?.index ?? settled);
  const at = { city: nav.city, depth: nav.path.length, index, count };

  const press = (dir: 1 | -1): void => {
    if (nav.busy()) return;
    const step = stepFrom(at, dir);
    if (step.kind === "entry") {
      aim.current = { key, index: step.index };
      nav.setSelectedId(null);
      nav.center(step.index);
    } else if (step.kind === "journey") {
      aim.current = null;
      nav.travelTo(step.to);
    }
  };

  const chip = (dir: 1 | -1) => {
    const step = stepFrom(at, dir);
    const journey = step.kind === "journey" ? names[step.to] : undefined;
    const label = journey !== undefined ? `Go to ${journey}, the other city` : dir > 0 ? "Next entry" : "Previous entry";
    const arrow = dir > 0 ? "›" : "‹";
    const words = journey === undefined ? null : <span className="rdd-carousel-words">{compact ? journey : `Go to ${journey}`}</span>;
    return (
      <button type="button" className="rdd-carousel-chip" data-journey={journey !== undefined || undefined} aria-label={label} title={label} aria-disabled={step.kind === "none" || nav.turning || nav.travelling} onClick={() => press(dir)}>
        {dir < 0 ? <span aria-hidden className="rdd-carousel-arrow">{arrow}</span> : null}
        {words}
        {dir > 0 ? <span aria-hidden className="rdd-carousel-arrow">{arrow}</span> : null}
      </button>
    );
  };

  const vars = { "--car-bg": chrome.chipBackground, "--car-hover": chrome.chipHover, "--car-text": chrome.chipText, "--car-border": chrome.chipBorder, "--car-shadow": chrome.shadow, "--car-focus": chrome.currentBackground, "--car-font": chrome.font } as CSSProperties;
  return (
    <div className="rdd-carousel" role="group" aria-label="Move through this place" style={vars} onPointerDown={(event) => event.stopPropagation()}>
      {chip(-1)}
      {chip(1)}
    </div>
  );
}
