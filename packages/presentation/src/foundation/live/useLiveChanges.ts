import { useLayoutEffect, useMemo, useRef, useState } from "react";
import type { PlanetLayout } from "../layout/corner.js";
import type { Anchor, LayoutParams, Placed, Viewport, WorldEntry } from "../layout/geometry.js";
import type { CityId } from "../layout/track.js";
import type { TransitionParams } from "../layout/transition.js";
import { useAnimator, type Animator } from "../motion/animator.js";
import { diffEntries, durationOf, gapsOf, goingOf, isShowable, placePoses, posesAt, stableGaps, type LevelChange } from "./pose.js";

// LIVE CHANGES (the hook). It watches what stands at the level in view and, when that list changes, plays the change (live/pose.ts) instead of letting the world jump. It is
// declarative: the consumer says what the level holds NOW, whoever changed it (a project that changed on disk, a mock that a button changed) and the hook finds the difference itself.
// It never moves the scroll position: that is the consumer's, which may keep the user's place (`shiftOf` says by how many slots it does, so that the picture starts where the old one was).
// All motion is the one scheduler's (the animator: under reduced motion the change is simply the new picture), and at rest nothing is scheduled.

export interface LiveOptions {
  /** Told when a change starts to play, and how it ended: at its end, or cut short (Story v3/005, FR-017). Under reduced motion both are told at once. */
  onPhase?: (phase: "start" | "end" | "cancelled") => void;
  /** The key of the level in view (`levelKey`): a different key is navigation, which is not a live change and plays nothing. */
  level: string;
  /** What stands at the level in view now, in order; `undefined` when there is no such level (a place that is gone): nothing is compared then. */
  entries: readonly WorldEntry[] | undefined;
  /** What stands at a level, as the navigation reads it: the trees between buildings are named for the entry before them, which needs the entries of the levels they stand in. */
  levelOf: (city: CityId, path: readonly string[]) => readonly WorldEntry[] | undefined;
  params: LayoutParams;
  turnParams: TransitionParams;
  view: Viewport;
  /** False while the planet turns or the journey runs: nothing is shown then, and what plays stops. */
  enabled: boolean;
  /**
   * The slots the consumer moves the scroll position by for this change, in the same commit (it applies them itself). Called once for every change, shown or not; 0 when left out. A rule
   * that keeps the entry the user looks at where it was, or `balancedShift`.
   */
  shiftOf?: (change: LevelChange) => number;
  /** Share the navigation's animator, so that everything that is scheduled is counted together. */
  animator?: Animator;
  /** Where the planet stands: the navigation's own (`NavigationOptions.layout`). */
  layout?: PlanetLayout;
}

export interface Live {
  /** A change is being shown. The world is not at rest, and nothing should react to the pointer. */
  playing: boolean;
  /** Ends a change that is playing, at once (Story v3/005: a reset). */
  cancel: () => void;
  /** The ids of the entries that are only still there while they sink: the consumer draws them as they were, from what it knew before the change. */
  going: ReadonlySet<string>;
  /** What to draw: the navigation's own frame, with the trees named steadily, or the poses of the change in its place. `offset` is the scroll position in px, stretch included. */
  frame: (source: { buildings: Placed[]; gaps: Anchor[]; offset: number }) => { buildings: Placed[]; gaps: Anchor[] };
}

interface Playing { change: LevelChange; shift: number; ms: number }

const NONE: ReadonlySet<string> = new Set();
const CITIES: readonly string[] = ["ongoing", "fundamental"];

/** The level a key names (`city:path`), as the layout writes it. */
function levelByKey(key: string, levelOf: LiveOptions["levelOf"]): readonly WorldEntry[] | undefined {
  const cut = key.indexOf(":");
  const city = key.slice(0, cut);
  if (cut < 0 || !CITIES.includes(city)) return undefined;
  const rest = key.slice(cut + 1);
  return levelOf(city as CityId, rest === "" ? [] : rest.split("/"));
}

export function useLiveChanges(options: LiveOptions): Live {
  const { level, entries, levelOf, params, turnParams, view, enabled } = options;
  const own = useAnimator();
  const motion = options.animator ?? own;
  const [playing, setPlaying] = useState<Playing | null>(null);
  const before = useRef<{ level: string; entries: readonly WorldEntry[] } | null>(null);
  const latest = useRef(options);
  latest.current = options;
  const signature = useMemo(() => (entries === undefined ? null : entries.map((entry) => entry.id).join("\u0000")), [entries]);

  const running = useRef(false);
  const stop = (): void => {
    motion.cancel("live");
    setPlaying(null);
    if (!running.current) return;
    running.current = false;
    latest.current.onPhase?.("cancelled");
  };

  // before the picture is drawn: the list that stands now against the one that stood, at the same level
  useLayoutEffect(() => {
    const previous = before.current;
    before.current = entries === undefined ? null : { level, entries };
    if (entries === undefined || previous === null || previous.level !== level) {
      stop();
      return;
    }
    const change = diffEntries(previous.entries, entries);
    if (change === undefined) return;
    const shift = latest.current.shiftOf?.(change) ?? 0;
    if (!latest.current.enabled || !isShowable(change)) {
      stop();
      return;
    }
    const duration = durationOf(change);
    setPlaying({ change, shift, ms: 0 });
    if (!running.current) {
      running.current = true;
      latest.current.onPhase?.("start");
    }
    motion.tween("live", duration, (raw) => {
      if (raw >= 1) {
        setPlaying(null);
        running.current = false;
        latest.current.onPhase?.("end");
      }
      else setPlaying((now) => (now === null ? now : { ...now, ms: raw * duration }));
    });
  }, [signature, level]);

  useLayoutEffect(() => {
    if (!enabled) stop();
  }, [enabled]);

  const rotation = { alpha: 0, perspective: turnParams.perspective, labelFade: (turnParams.labelFade * Math.PI) / 180 };
  const entriesOf = (key: string): readonly WorldEntry[] | undefined => levelByKey(key, levelOf);
  return {
    playing: playing !== null,
    cancel: stop,
    going: playing === null ? NONE : goingOf(playing.change),
    frame: (source) => {
      if (playing === null) return { buildings: source.buildings, gaps: stableGaps(source.gaps, entriesOf) };
      const poses = posesAt(playing.change, playing.shift, playing.ms);
      // the open country between the cities keeps the layout's own spots; the level's are the poses'
      return { buildings: placePoses(poses, params, view, source.offset, rotation, options.layout), gaps: [...gapsOf(poses, params, view, source.offset, rotation, level, options.layout), ...source.gaps.filter((gap) => gap.id.startsWith("wild#"))] };
    },
  };
}
