/**
 * The types of the record contract data and its one selection function.
 *
 * Selection is by exact string equality with the project's recorded methodology version. There is
 * no range, no nearest or highest version and no default: a version without a set has no contract
 * (FR-018). Nothing here reads a file or interprets a document.
 */

import { RECORD_CONTRACT_SETS } from "./contracts.js";

export interface HeadingAnchor {
  readonly level: number;
  readonly text: string;
}

/** A table of one key column and one state column under one heading. */
export interface StateTableContract {
  readonly heading: HeadingAnchor;
  readonly keyColumn: string;
  readonly stateColumn: string;
}

export interface RegistryContract {
  readonly idColumn: string;
  readonly statusColumn: string;
  readonly idPrefix: string;
  readonly terms: readonly string[];
}

/**
 * C10, the Superstory hub (Story v3.1/004). Present only in the sets of methodology versions that define Superstories; a set without it
 * reads no Superstory, so every earlier set is unchanged. A hub with the parts section and no stage section is a Superstory hub.
 */
export interface SuperstoryContract {
  /** `Not Closed`, or the closed prefix, one space and an ISO date. */
  readonly closureLabel: string;
  readonly notClosed: string;
  readonly closedPrefix: string;
  /** The parts table, read as the version Stories summary (C9) is: a key column and a state column of a closed set. */
  readonly parts: StateTableContract & { readonly terms: readonly string[] };
}

export interface RecordContractSet {
  readonly methodologyVersion: string;
  /** Folder segments, never paths. */
  readonly places: {
    readonly versions: readonly string[];
    readonly stories: string;
    readonly migrationStory: string;
  };
  /** Document names. `{member}` stands for the name of the enclosing folder. */
  readonly documents: {
    readonly versionHub: string;
    readonly issues: string;
    readonly releaseBlockers: string;
    readonly storyHub: string;
    readonly tasks: string;
  };
  /** C1. */
  readonly storyStages: StateTableContract & {
    readonly rows: readonly string[];
    readonly terms: readonly string[];
    /** Terms that one row admits in addition to `terms`. */
    readonly extraTerms: { readonly row: string; readonly terms: readonly string[] };
    readonly closedRow: string;
    readonly closedTerm: string;
  };
  /** C7. */
  readonly storyName: { readonly label: string };
  /** C2 and C6. */
  readonly version: {
    readonly statusLabel: string;
    readonly statusTerms: readonly string[];
    readonly releasedTerm: string;
    readonly baseVersionLabel: string;
    readonly createdLabel: string;
    readonly releasedLabel: string;
    readonly noneMark: string;
  };
  /** C9. */
  readonly versionStories: StateTableContract & { readonly terms: readonly string[] };
  /** C3. */
  readonly issues: RegistryContract;
  /** C4. */
  readonly releaseBlockers: RegistryContract;
  /** C5. */
  readonly tasks: { readonly heading: HeadingAnchor };
  /** C8. */
  readonly migration: {
    readonly closureLabel: string;
    readonly notClosed: string;
    readonly closedPrefix: string;
    readonly decisionPrefix: string;
    readonly stages: StateTableContract & { readonly rows: readonly string[]; readonly terms: readonly string[] };
  };
  /** C10, from the methodology version that defines Superstories; absent before it. */
  readonly superstory?: SuperstoryContract;
}

const SETS: readonly RecordContractSet[] = RECORD_CONTRACT_SETS;

/** The contract set of exactly this methodology version, or `undefined` when the version has none. */
export function selectRecordContractSet(version: string): RecordContractSet | undefined {
  return SETS.find((set) => set.methodologyVersion === version);
}
