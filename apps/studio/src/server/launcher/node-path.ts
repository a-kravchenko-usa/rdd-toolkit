import { realpathSync } from "node:fs";

// Story v2.2/005, plan PD-17 (amendment approved 2026-12-20): which path of the running Node.js a launcher records, and whether a recorded one still stands for what it did.
// Homebrew's real path is a versioned folder that an upgrade removes; its `opt` link stays. The prefix and the formula are read from the installation itself. Other installations are
// recorded by their real path, as before. Nothing is run.

export interface RecordedNode {
  readonly node: string;
  /** Present only for Homebrew's stable path: the major version the record stands for. */
  readonly nodeMajor?: number;
}

export type RealPath = (file: string) => string;

const CELLAR = /^(\/.*?)\/Cellar\/([^/]+)\/(\d+)[^/]*\/bin\/node$/;
const STABLE = /^(\/.*)\/opt\/([^/]+)\/bin\/node$/;

const resolved = (file: string, realPath: RealPath): string | undefined => {
  try {
    return realPath(file);
  } catch {
    return undefined;
  }
};

/** What to record for the Node.js at `executable` (the running one). */
export function nodeToRecord(executable: string, realPath: RealPath = realpathSync): RecordedNode {
  const real = resolved(executable, realPath) ?? executable;
  const cellar = real.match(CELLAR);
  if (cellar !== null) {
    const stable = `${cellar[1] as string}/opt/${cellar[2] as string}/bin/node`;
    // only when the stable path leads to this very executable
    if (resolved(stable, realPath) === real) return { node: stable, nodeMajor: Number(cellar[3]) };
  }
  return { node: real };
}

/**
 * Whether a recorded Node.js is still there and still the one the record stands for. For Homebrew's stable path: the same prefix and formula, and the same major version, so that an
 * upgrade within it is followed and anything else is not.
 */
export function nodeState(recorded: RecordedNode, realPath: RealPath = realpathSync): "current" | "missing" | "changed" {
  const real = resolved(recorded.node, realPath);
  if (real === undefined) return "missing";
  if (recorded.nodeMajor === undefined) return "current";
  const stable = recorded.node.match(STABLE);
  const cellar = real.match(CELLAR);
  return stable !== null && cellar !== null && cellar[1] === stable[1] && cellar[2] === stable[2] && Number(cellar[3]) === recorded.nodeMajor ? "current" : "changed";
}
