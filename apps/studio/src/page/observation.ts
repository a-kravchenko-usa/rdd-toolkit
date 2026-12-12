// The page's model of the observed project (Story v2/003, FR-019, FR-029, plan §4.5): a pure reducer over the messages of the
// live channel and the connection state, with no browser, no timer and no storage. It holds what the instance last said,
// applies `changes` only in order, and never presents what it cannot verify as current: a gap, an invalid message or an
// operation that does not fit marks the view not current and asks for a resynchronization (a complete `state`).

import type { ConnectionState } from "./connection";

export type EntryType = "directory" | "file" | "symbolic" | "other";

export interface Entry {
  name: string;
  type: EntryType;
  size?: number;
  unreadable?: true;
  hidden?: number;
  children?: Entry[];
}

export type Presence = "present" | "absent" | "symbolic" | "not-directory";

export interface Incomplete {
  notRead: string[];
  more: number;
}

export interface AreaView {
  presence: Presence;
  node?: Entry;
  incomplete?: Incomplete;
}

export type ObservationStatus =
  | { kind: "scanning" }
  | { kind: "current" }
  | { kind: "not-current"; reason: "watch-unavailable" | "resources" | "recovering" | "stale" }
  | { kind: "unavailable"; reason: "root-changed" | "platform" };

export interface ActivityItem {
  id: number;
  kind: string;
  label: string;
}

/** What the page holds. `received` is false until the first `state`; `broken` says that an update could not be applied. */
export interface ObservationModel {
  received: boolean;
  broken: boolean;
  seq: number;
  status: ObservationStatus;
  areas: Record<string, AreaView>;
  activity: ActivityItem[];
}

export const initialObservation = (): ObservationModel => ({ received: false, broken: false, seq: 0, status: { kind: "scanning" }, areas: {}, activity: [] });

export interface Reduction {
  model: ObservationModel;
  /** The page must close and reopen its channel to receive a complete state. */
  resync: boolean;
}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const TYPES = new Set(["directory", "file", "symbolic", "other"]);
const PRESENCES = new Set(["present", "absent", "symbolic", "not-directory"]);
const NOT_CURRENT = new Set(["watch-unavailable", "resources", "recovering", "stale"]);
const UNAVAILABLE = new Set(["root-changed", "platform"]);

function status(value: unknown): ObservationStatus | undefined {
  if (!isObject(value)) return undefined;
  if (value["kind"] === "scanning" || value["kind"] === "current") return { kind: value["kind"] };
  if (value["kind"] === "not-current" && typeof value["reason"] === "string" && NOT_CURRENT.has(value["reason"])) return { kind: "not-current", reason: value["reason"] as never };
  if (value["kind"] === "unavailable" && typeof value["reason"] === "string" && UNAVAILABLE.has(value["reason"])) return { kind: "unavailable", reason: value["reason"] as never };
  return undefined;
}

/** A node as received, checked by shape; `undefined` when it is not one. Only the fields the page shows are kept. */
function entry(value: unknown): Entry | undefined {
  if (!isObject(value) || typeof value["name"] !== "string" || typeof value["type"] !== "string" || !TYPES.has(value["type"])) return undefined;
  const node: Entry = { name: value["name"], type: value["type"] as EntryType };
  if (value["size"] !== undefined) {
    if (typeof value["size"] !== "number" || !Number.isFinite(value["size"])) return undefined;
    node.size = value["size"];
  }
  if (value["unreadable"] === true) node.unreadable = true;
  if (value["hidden"] !== undefined) {
    if (typeof value["hidden"] !== "number" || !Number.isInteger(value["hidden"]) || value["hidden"] < 1) return undefined;
    node.hidden = value["hidden"];
  }
  if (value["children"] !== undefined) {
    if (!Array.isArray(value["children"]) || node.type !== "directory") return undefined;
    const children: Entry[] = [];
    for (const child of value["children"] as unknown[]) {
      const checked = entry(child);
      if (checked === undefined) return undefined;
      children.push(checked);
    }
    node.children = children;
  }
  return node;
}

function incomplete(value: unknown): Incomplete | undefined | "invalid" {
  if (value === undefined) return undefined;
  if (!isObject(value) || !Array.isArray(value["notRead"]) || typeof value["more"] !== "number") return "invalid";
  if (!(value["notRead"] as unknown[]).every((path) => typeof path === "string")) return "invalid";
  return { notRead: [...(value["notRead"] as string[])], more: value["more"] };
}

function area(value: unknown): AreaView | undefined {
  if (!isObject(value) || typeof value["presence"] !== "string" || !PRESENCES.has(value["presence"])) return undefined;
  const marker = incomplete(value["incomplete"]);
  if (marker === "invalid") return undefined;
  const view: AreaView = { presence: value["presence"] as Presence };
  if (value["node"] !== undefined) {
    const node = entry(value["node"]);
    if (node === undefined) return undefined;
    view.node = node;
  }
  if (marker !== undefined) view.incomplete = marker;
  return view;
}

function activityItems(value: unknown): ActivityItem[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const items: ActivityItem[] = [];
  for (const item of value as unknown[]) {
    if (!isObject(item) || typeof item["id"] !== "number" || typeof item["kind"] !== "string" || typeof item["label"] !== "string") return undefined;
    items.push({ id: item["id"], kind: item["kind"], label: item["label"] });
  }
  return items;
}

const bad = (model: ObservationModel): Reduction => ({ model: { ...model, broken: true }, resync: true });

function clone(areas: Record<string, AreaView>): Record<string, AreaView> {
  return structuredClone(areas);
}

/** The directory node at `segments` beneath an area's own node, or `undefined`. */
function walk(root: Entry | undefined, segments: readonly string[]): Entry | undefined {
  let current = root;
  for (const segment of segments) {
    if (current?.type !== "directory") return undefined;
    current = current.children?.find((child) => child.name === segment);
  }
  return current;
}

/** Applies one operation to a copy of the areas; `undefined` when it does not fit what the page holds. */
function apply(areas: Record<string, AreaView>, op: unknown): Record<string, AreaView> | undefined {
  if (!isObject(op)) return undefined;
  if (op["op"] === "clear") return {};
  if (op["op"] === "area") {
    if (typeof op["area"] !== "string") return undefined;
    const marker = incomplete(op["incomplete"]);
    if (marker === "invalid" || typeof op["presence"] !== "string" || !PRESENCES.has(op["presence"])) return undefined;
    const existing = areas[op["area"]];
    const next: AreaView = { presence: op["presence"] as Presence };
    if (next.presence === "present" && existing?.node !== undefined) next.node = existing.node;
    if (marker !== undefined) next.incomplete = marker;
    return { ...areas, [op["area"]]: next };
  }
  if ((op["op"] !== "put" && op["op"] !== "remove") || typeof op["path"] !== "string") return undefined;
  const [name, ...segments] = op["path"].split("/");
  const current = name === undefined ? undefined : areas[name];
  if (name === undefined || current === undefined) return undefined;
  if (op["op"] === "put") {
    const node = entry(op["node"]);
    if (node === undefined) return undefined;
    if (segments.length === 0) return { ...areas, [name]: { ...current, presence: "present", node } };
    const parent = walk(current.node, segments.slice(0, -1));
    const last = segments[segments.length - 1] as string;
    if (parent?.type !== "directory" || parent.children === undefined) return undefined;
    parent.children = [...parent.children.filter((child) => child.name !== last), node].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    return areas;
  }
  if (segments.length === 0) return undefined;
  const parent = walk(current.node, segments.slice(0, -1));
  const last = segments[segments.length - 1] as string;
  if (parent?.type !== "directory" || parent.children?.some((child) => child.name === last) !== true) return undefined;
  parent.children = parent.children.filter((child) => child.name !== last);
  return areas;
}

/** Takes one message of the channel. Messages of other kinds (`hello`, `heartbeat`) are not for this model. */
export function reduce(model: ObservationModel, message: unknown): Reduction {
  if (!isObject(message)) return { model, resync: false };
  if (message["type"] === "state") {
    const next = status(message["status"]);
    if (typeof message["seq"] !== "number" || next === undefined || !isObject(message["areas"])) return bad(model);
    const areas: Record<string, AreaView> = {};
    for (const [name, value] of Object.entries(message["areas"])) {
      const checked = area(value);
      if (checked === undefined) return bad(model);
      areas[name] = checked;
    }
    return { model: { ...model, received: true, broken: false, seq: message["seq"], status: next, areas }, resync: false };
  }
  if (message["type"] === "changes") {
    const next = status(message["status"]);
    if (!model.received || model.broken || message["base"] !== model.seq || typeof message["seq"] !== "number" || next === undefined || !Array.isArray(message["ops"])) return bad(model);
    let areas = clone(model.areas);
    for (const op of message["ops"] as unknown[]) {
      const applied = apply(areas, op);
      if (applied === undefined) return bad(model);
      areas = applied;
    }
    return { model: { ...model, seq: message["seq"], status: next, areas }, resync: false };
  }
  if (message["type"] === "activity") {
    const items = activityItems(message["items"]);
    if (items === undefined) return bad(model);
    return { model: { ...model, activity: items }, resync: false };
  }
  return { model, resync: false };
}

// ---- what the page says (words, never colour alone; NFR-6) ----

export const STATUS_WORDS: Readonly<Record<string, string>> = {
  scanning: "Reading the project's knowledge folder…",
  current: "Up to date",
  "not-current:watch-unavailable": "Not current: Studio cannot watch the project for changes and re-reads it every few seconds",
  "not-current:resources": "Not current: the system's file-watching resources are exhausted; Studio re-reads the project every few seconds",
  "not-current:recovering": "Not current: Studio is re-reading the project after a failure",
  "not-current:stale": "Not current: Studio could not confirm the state recently",
  "unavailable:root-changed": "Project unavailable: the project folder is no longer the one Studio was started for",
  "unavailable:platform": "Project unavailable: Studio cannot observe projects on this platform",
};

export function statusWords(status: ObservationStatus): string {
  return STATUS_WORDS[status.kind === "scanning" || status.kind === "current" ? status.kind : `${status.kind}:${status.reason}`] ?? "";
}

export interface ObservationView {
  /** The words of the status line (about the project's observation, not the connection). */
  status: string;
  /** Why what is shown may be out of date, or `undefined` when nothing says so. */
  possiblyOutOfDate: string | undefined;
  /** Whether the page presents a tree at all: not while scanning, unavailable, or before any state. */
  showTree: boolean;
  areas: Array<{ name: string; view: AreaView }>;
  activity: ActivityItem[];
}

export function viewOf(model: ObservationModel, connection: ConnectionState): ObservationView {
  let outOfDate: string | undefined;
  if (connection === "stopped") outOfDate = "Studio has stopped. This is the last state it reported, not a live view.";
  else if (connection === "disconnected" || connection === "gave-up") outOfDate = "The connection to Studio was lost. This is the last state received and it may be out of date.";
  else if (model.broken) outOfDate = "An update could not be applied. This view may be out of date until Studio sends the state again.";
  else if (model.status.kind === "not-current") outOfDate = `${statusWords(model.status)}.`;
  const showTree = model.received && model.status.kind !== "scanning" && model.status.kind !== "unavailable";
  return {
    status: model.received ? statusWords(model.status) : "Waiting for Studio…",
    possiblyOutOfDate: outOfDate,
    showTree,
    areas: Object.entries(model.areas).map(([name, view]) => ({ name, view })),
    activity: model.activity,
  };
}

/** The words for an area that cannot be drawn from, in the observed view's own vocabulary (the world's caption says them when a city is absent, a link or not a folder). */
export const PRESENCE_WORDS: Readonly<Record<Presence, string>> = {
  present: "",
  absent: "absent",
  symbolic: "not observable: it is a link",
  "not-directory": "not observable: it is not a folder",
};
