import { useMemo } from "react";
import type { Snapshot } from "../snapshot/index.js";
import { worldOfArea, type WorldState } from "../world/city.js";
import { factsOf, initialFacts } from "../world/facts.js";
import { useOutOfDate } from "../world/useOutOfDate.js";
import type { AreaView } from "../world/view.js";
import { problemOf } from "./versions.js";
import { invalidWords } from "./words.js";

const NONE = initialFacts();

export interface ProjectWorld {
  readonly world: WorldState;
  readonly area: AreaView | undefined;
  /** Why nothing can be shown of a snapshot that breaks its contract. */
  readonly invalid?: string | undefined;
}

/** What the world would be drawn from now: both areas and the recorded facts, held to the same rules, a table that has been out of date for long enough among them. */
export function useWorld(showTree: boolean, snapshot: Snapshot | undefined): ProjectWorld {
  const problem = problemOf(snapshot);
  const valid = problem === undefined ? snapshot : undefined;
  const area = valid?.knowledge as AreaView | undefined;
  const facts = useOutOfDate(valid === undefined ? NONE : factsOf(valid.records));
  return useMemo(() => ({ world: worldOfArea(showTree, area, facts, false), area, ...(problem === undefined ? {} : { invalid: invalidWords(problem) }) }), [showTree, area, facts, problem]);
}
