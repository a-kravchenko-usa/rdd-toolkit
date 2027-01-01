import { useEffect, useMemo, useState } from "react";
import { browserScheduler } from "../foundation/index.js";
import type { Facts } from "./facts.js";
import { DifferenceDelay } from "./superstory-hint.js";
import { differenceKeys, withOutOfDate } from "./superstory.js";
const NOTHING_SHOWN: ReadonlySet<string> = new Set();
/** The facts with what has lasted long enough to be said of a Superstory's table (Story v3.1/005, plan 3.4). The time is counted while the world is mounted, and a page without a Superstory schedules nothing. */
export function useOutOfDate(facts: Facts): Facts {
  const [shown, setShown] = useState(NOTHING_SHOWN);
  const [delay] = useState(() => new DifferenceDelay(browserScheduler, setShown));
  useEffect(() => delay.adopt(differenceKeys(facts)), [delay, facts]);
  useEffect(() => () => delay.dispose(), [delay]);
  return useMemo(() => withOutOfDate(facts, shown), [facts, shown]);
}
