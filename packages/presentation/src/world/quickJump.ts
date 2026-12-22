import { useEffect, useRef, useState } from "react";
import type { CityId } from "../foundation/index.js";

// ONE FLIP FOR EVERY QUICK TRANSITION (Story v2/011, plan §2.6; search results use it too): the target opens in one flip, the levels between are never shown. From the other city the
// planet is first set on that city's root at once, so that the flip is the only movement. A request waits for the planet to come to rest; a newer one replaces it. It is judged against the
// state drawn when it runs, so a target that went meanwhile is not entered. It opens no document.

export interface JumpTarget {
  readonly city: CityId;
  /** The names below the city's directory of the level to open. */
  readonly path: readonly string[];
  /** What the user asked for, for the words when it is not there. */
  readonly name: string;
  /** An entry of that level to bring to the middle and select. */
  readonly select?: string | undefined;
  /** Said on arrival. */
  readonly words?: string | undefined;
}

/** What the jump needs of the drawn world: the entries of a level by id, `undefined` where there is no such enterable level. */
export type EntriesAt = (city: CityId, path: readonly string[]) => readonly { readonly id: string }[] | undefined;

export interface JumpNav {
  readonly city: CityId;
  readonly path: readonly string[];
  reset(city: CityId): void;
  go(path: string[]): void;
  center(index: number, animate?: boolean): void;
  setSelectedId(id: string | null): void;
}

export interface Resolved {
  readonly city: CityId;
  readonly path: readonly string[];
  readonly select?: string | undefined;
  readonly words?: string | undefined;
}

/** The target as it can be reached now: itself, or the nearest existing place with words (EC-7). `entryId` names a level's folder in its parent level. */
export function resolveJump(target: JumpTarget, entriesAt: EntriesAt, entryId: (city: CityId, path: readonly string[]) => string): Resolved {
  if (entriesAt(target.city, target.path) !== undefined) return target;
  const folder = entryId(target.city, target.path);
  const above = target.path.slice(0, -1);
  // there, but its contents are not known: the level it stands in, with it in the middle
  if (entriesAt(target.city, above)?.some((entry) => entry.id === folder) === true) return { city: target.city, path: above, select: folder, words: `${target.name} cannot be entered: contents not readable.` };
  return { city: target.city, path: [], words: `${target.name} is no longer there.` };
}

/** One step toward the target from a planet at rest: `true` once there, when the entry is selected and the words are said. */
export function stepJump(to: Resolved, nav: JumpNav, entriesAt: EntriesAt, opening: (city: CityId) => number | undefined, say: (words: string, path: readonly string[]) => void): boolean {
  if (nav.city !== to.city) {
    nav.reset(to.city);
    const place = opening(to.city);
    if (place !== undefined) nav.center(place, false);
    if (to.path.length > 0) {
      nav.go([...to.path]);
      return false;
    }
  } else if (nav.path.join("/") !== to.path.join("/")) {
    nav.go([...to.path]);
    return false;
  }
  if (to.words !== undefined) say(to.words, to.path);
  if (to.select !== undefined) {
    const index = entriesAt(to.city, to.path)?.findIndex((entry) => entry.id === to.select) ?? -1;
    if (index >= 0) {
      nav.center(index);
      nav.setSelectedId(to.select);
    }
  }
  return true;
}

/**
 * What a confirmed release does next on its way to the launch pad, once the one flip to Ongoing's root has been asked for: wait, bring the pad's place into view, or launch.
 * A user who leaves the root after arriving is not held: the launch then plays where they are.
 */
export function approachStep(at: { city: CityId; depth: number; atRest: boolean; index: number; place: number; arrived: boolean; centred: boolean }): "wait" | "center" | "launch" {
  if (at.city !== "ongoing" || at.depth > 0) return at.arrived ? "launch" : "wait";
  if (!at.atRest) return "wait";
  return at.index === at.place || at.centred ? "launch" : "center";
}

/** The page's one quick-jump: ask for a target; it is taken there as soon as the planet is at rest. */
export function useQuickJump(options: {
  nav: JumpNav;
  atRest: boolean;
  entriesAt: EntriesAt;
  entryId: (city: CityId, path: readonly string[]) => string;
  /** The place of a city's root that stands in the middle when nothing is remembered. */
  opening: (city: CityId) => number | undefined;
  say: (words: string, path: readonly string[]) => void;
}): (target: JumpTarget) => void {
  const [target, setTarget] = useState<JumpTarget | null>(null);
  // resolved once, when the planet first rests after the request: the flip then has one destination
  const resolved = useRef<{ of: JumpTarget; to: Resolved } | null>(null);
  const latest = useRef(options);
  latest.current = options;
  const { city, path } = options.nav;
  const at = `${city}:${path.join("/")}`;
  useEffect(() => {
    const now = latest.current;
    if (target === null || !now.atRest) return;
    if (resolved.current?.of !== target) resolved.current = { of: target, to: resolveJump(target, now.entriesAt, now.entryId) };
    if (stepJump(resolved.current.to, now.nav, now.entriesAt, now.opening, now.say)) setTarget(null);
  }, [target, options.atRest, at]);
  return setTarget;
}
