import { ongoingEntries, ongoingNodeAt, ongoingRoot } from "../src/experiments/03-world-layout/ongoing/data.js";

/** The entries of the Stories folder: a long list, to exercise the carousel window. */
export const entriesOfRoot = () => ongoingEntries(ongoingNodeAt(["stories"]) ?? ongoingRoot);
