import type { ActionRequest } from "./ongoing.js";
import type { Facts } from "./facts.js";
import { activeVersions, latestRelease } from "./versions.js";

// THE VERSION SHORTCUTS (Story v2/011, plan §2.6): what the rocket on its pad and the satellite in the sky stand for, in their drawn and in their spoken words, derived from the adopted
// facts and the observed version folders at each render. Pure; nothing is stored. A shortcut's drawn name, its accessible name and its destination come from this one value, so they
// cannot name different versions (FR-015).

export interface VersionRef {
  /** The version's name, as observed: also the one name of its level below its city. */
  readonly name: string;
  /** Its folder, project-relative: the key of its facts. */
  readonly path: string;
}

export interface Shortcut {
  /** What its drawing says. */
  readonly drawn: string;
  /** Its accessible name. */
  readonly label: string;
  /** The versions it leads to: one is entered at once, several are listed with none preferred, none means Ongoing's root. */
  readonly versions: readonly VersionRef[];
}

export interface SatelliteShortcut extends Shortcut {
  readonly state: "latest" | "incomplete" | "unknown";
}

/** What is said of the latest release when it is not sure, or not known at all. */
export const LATEST_UNSURE = "some release dates cannot be read, so “latest” may be incomplete";
export const LATEST_UNKNOWN = "the latest release cannot be determined";

export const words = (names: readonly string[]): string => (names.length < 2 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names.at(-1) ?? ""}`);
const among = (versions: readonly VersionRef[], paths: readonly string[]): VersionRef[] => versions.filter((version) => paths.includes(version.path));

/** The rocket on its pad (FR-012), or `undefined` with no version in development: the pad's place stays empty. */
export function rocketShortcut(facts: Facts, versions: readonly VersionRef[]): Shortcut | undefined {
  const active = among(versions, activeVersions(facts, versions.map((version) => version.path)));
  const [one] = active;
  if (one === undefined) return undefined;
  return active.length === 1
    ? { drawn: one.name, label: `Go to ${one.name} (in development)`, versions: active }
    : { drawn: `${active.length} versions`, label: "Versions in development", versions: active };
}

/** The satellite (FR-013), or `undefined` with no released version. */
export function satelliteShortcut(facts: Facts, versions: readonly VersionRef[]): SatelliteShortcut | undefined {
  const latest = latestRelease(facts, versions.map((version) => version.path));
  if (latest.kind === "none") return undefined;
  if (latest.kind === "undetermined") return { state: "unknown", drawn: "latest release unknown", label: `Go to Ongoing: ${LATEST_UNKNOWN}`, versions: [] };
  const found = among(versions, latest.paths);
  const names = words(found.map((version) => version.name));
  const doubt = latest.incomplete ? `; ${LATEST_UNSURE}` : "";
  const label = found.length === 1 ? `Go to ${names}, the latest release (released on ${latest.date}, recorded)${doubt}` : `Latest releases: ${names}, released on ${latest.date}, recorded${doubt}`;
  return { state: latest.incomplete ? "incomplete" : "latest", drawn: `${names} · latest release`, label, versions: found };
}

/** Story v3/010: what the Rename Version pencil of a version asks for: the command and the version's folder. The versions a pencil stands for are those of the rocket's shortcut, all recorded `In Development`. */
export const renameRequestOf = (version: VersionRef): ActionRequest => ({ command: "rdd-rename-version", target: { kind: "version", path: version.path } });
