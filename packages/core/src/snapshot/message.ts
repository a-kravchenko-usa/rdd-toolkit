import type { AreaPresence, IncompleteMarker, ObservedNode } from "../observation/types.js";
import type { ProjectRecords, StoryRecords, VersionRecords } from "../records/read.js";

// The records message and the observation's wire form (v3/005, plan-contracts §4 and §7.2): moved unchanged out of Studio's server
// (`server/records.ts`, `server/observation/model.ts` and `server/observation/types.ts`), so that Studio's server and the browser-safe
// snapshot derivation produce them with one implementation. Pure: no `node:` import, no file access, no clock.
//
// From `server/records.ts` (Story v2/009, plan section 2.3): the derived facts the world draws, as one message type, `records`: state
// terms, counts, booleans and the four reason classes, by project-relative path. It sends no document text, `Name`, annotation,
// methodology version, absolute path or error message (NFR-4).

/** A reason a contracted value has no value (Core's `NonValueKind`). */
export type ReasonClass = "missing" | "unreadable" | "invalid" | "ambiguous";
export type Term = string | { readonly no: ReasonClass };
/** A recorded date (`YYYY-MM-DD`), `null` for the contract's none mark, or why there is neither (Story v2/011, FR-013). */
export type DateFact = string | null | { readonly no: ReasonClass };
export type RegistryFact =
  | { readonly open: number; readonly unknownRows?: ReasonClass }
  | { readonly no: ReasonClass };

export interface VersionFact {
  readonly path: string;
  readonly status: Term;
  /** The date the version records as its release; never its annotation. */
  readonly released: DateFact;
  readonly issues: RegistryFact;
  readonly blockers: RegistryFact;
}

export interface StoryFact {
  readonly path: string;
  /** The six rows of the Story Control Hub in contract order. */
  readonly stages: readonly Term[];
  readonly slices: readonly boolean[] | { readonly no: ReasonClass };
}

export type RecordsMessage =
  | { readonly type: "records"; readonly status: "unsupported" }
  | { readonly type: "records"; readonly status: "failed" }
  | { readonly type: "records"; readonly status: "read"; readonly development: boolean; readonly versions: readonly VersionFact[]; readonly stories: readonly StoryFact[] };

const REASONS: readonly string[] = ["missing", "unreadable", "invalid", "ambiguous"];
const reasonOf = (kind: string): ReasonClass => (REASONS.includes(kind) ? (kind as ReasonClass) : "invalid");

type AnyValue = { readonly kind: string; readonly value?: unknown };

function termOf(value: AnyValue): Term {
  return value.kind === "value" && typeof value.value === "string" ? value.value : { no: reasonOf(value.kind === "value" ? "invalid" : value.kind) };
}

function dateOf(value: AnyValue): DateFact {
  return value.kind === "value" && value.value === null ? null : termOf(value);
}

function registryOf(reading: VersionRecords["issueRegistry"]): RegistryFact {
  const counts = reading.counts;
  if (counts.kind === "undetermined") return { no: reasonOf(counts.result) };
  const open = counts.byStatus["Open"] ?? 0;
  if (counts.undetermined === 0) return { open };
  // The reason class of the first row, in table order, whose identity or status is not a value.
  let reason: ReasonClass = "invalid";
  if (reading.rows.kind === "value") {
    for (const row of reading.rows.value) {
      if (row.id.kind !== "value") {
        reason = reasonOf(row.id.kind);
        break;
      }
      if (row.status.kind !== "value") {
        reason = reasonOf(row.status.kind);
        break;
      }
    }
  }
  return { open, unknownRows: reason };
}

function storyOf(story: Extract<StoryRecords, { kind: "story" }>): StoryFact {
  const slices = story.tasks.slices;
  return {
    path: story.path,
    stages: story.hub.stages.map((stage) => termOf(stage.state)),
    slices: slices.kind === "value" ? slices.value.map((slice) => slice.checked) : { no: reasonOf(slices.kind) },
  };
}

/** `a.b.c` against `a.b.c`, numerically; `undefined` when either is not a plain version. */
function newerThan(declared: string, bundled: string): boolean | undefined {
  const parse = (text: string): number[] | undefined => {
    const parts = text.split(".");
    if (parts.length !== 3 || !parts.every((part) => /^\d+$/.test(part))) return undefined;
    return parts.map(Number);
  };
  const a = parse(declared);
  const b = parse(bundled);
  if (a === undefined || b === undefined) return undefined;
  for (let i = 0; i < 3; i++) {
    if (a[i]! !== b[i]!) return a[i]! > b[i]!;
  }
  return false;
}

/** Builds the message of one reading. Pure; `bundled` is the bundled methodology version, or `undefined` when it cannot be read. */
export function messageOf(records: ProjectRecords, bundled: string | undefined): RecordsMessage {
  if (records.status === "unsupported") return { type: "records", status: "unsupported" };
  // A declared version newer than the bundled one is not yet frozen and shipped: development. Unknown either way: development, never silent.
  const development = bundled === undefined ? true : (newerThan(records.methodologyVersion, bundled) ?? true);
  const versions: VersionFact[] = [];
  const stories: StoryFact[] = [];
  for (const version of records.versions) {
    versions.push({ path: version.path, status: termOf(version.hub.status), released: dateOf(version.hub.releasedOn), issues: registryOf(version.issueRegistry), blockers: registryOf(version.releaseBlockerRegistry) });
    // Story 000 (the migration) draws no state (SD-9): its record is dropped.
    for (const story of version.stories) if (story.kind === "story") stories.push(storyOf(story));
  }
  return { type: "records", status: "read", development, versions, stories };
}

// From `server/observation/types.ts` and `server/observation/model.ts` (Story v2/003, plan §4.3, PD-3): the observed state as a
// page receives it. `Presence` is named `WirePresence` here; Studio's server keeps its own name for it.

/** The type of an entry on the wire: Core's vocabulary, `symbolic` meaning a link (never followed). */
export type WireType = "directory" | "file" | "symbolic" | "other";

/** One entry as a page receives it: facts only (FR-002). No identity token, no content, no target, no absolute path. */
export interface WireNode {
  readonly name: string;
  readonly type: WireType;
  readonly size?: number;
  readonly indicator?: string;
  readonly unreadable?: true;
  readonly hidden?: number;
  readonly children?: readonly WireNode[];
}

export type WirePresence = "present" | "absent" | "symbolic" | "not-directory";

export interface IncompleteWire {
  readonly notRead: readonly string[];
  readonly more: number;
}

export interface WireArea {
  readonly presence: WirePresence;
  readonly node?: WireNode;
  readonly incomplete?: IncompleteWire;
}

export interface AreaState {
  readonly presence: AreaPresence;
  readonly node?: ObservedNode;
  readonly incomplete?: IncompleteMarker;
}

/** A node in the wire form, with or without the modification indicator: the one conversion behind {@link toWire} and {@link areaToView}. */
function nodeOf(node: ObservedNode, indicator: boolean): WireNode {
  return {
    name: node.name,
    type: node.type,
    ...(node.size === undefined ? {} : { size: node.size }),
    ...(!indicator || node.indicator === undefined ? {} : { indicator: node.indicator }),
    ...(node.unreadable === undefined ? {} : { unreadable: true as const }),
    ...(node.hidden === undefined ? {} : { hidden: node.hidden }),
    ...(node.children === undefined ? {} : { children: node.children.map((child) => nodeOf(child, indicator)) }),
  };
}

function areaOf(state: AreaState, indicator: boolean): WireArea {
  return {
    presence: state.presence,
    ...(state.node === undefined ? {} : { node: nodeOf(state.node, indicator) }),
    ...(state.incomplete === undefined ? {} : { incomplete: { notRead: [...state.incomplete.notRead], more: state.incomplete.more } }),
  };
}

/** A node as a page receives it. */
export function toWire(node: ObservedNode): WireNode {
  return nodeOf(node, true);
}

export function areaToWire(state: AreaState): WireArea {
  return areaOf(state, true);
}

/** An entry of the snapshot's tree (plan-contracts §4): the wire node without the modification indicator. */
export type AreaViewNode = Omit<WireNode, "indicator" | "children"> & { readonly children?: readonly AreaViewNode[] };

/** The observed area as the snapshot carries it (plan-contracts §4: Studio's page `AreaView`, the indicator dropped). */
export interface AreaView {
  readonly presence: WirePresence;
  readonly node?: AreaViewNode;
  readonly incomplete?: IncompleteWire;
}

/**
 * The area in the snapshot's form. The indicator is an equality token between two examinations of one filesystem and means
 * nothing outside it, so it is the one thing the wire form has and the snapshot does not.
 */
export function areaToView(state: AreaState): AreaView {
  return areaOf(state, false);
}
