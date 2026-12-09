import type { AreaPresence, IncompleteMarker, ObservedNode } from "@rdd-toolkit/core";
import type { IncompleteWire, Operation, WireArea, WireNode } from "./types.js";

// The in-memory state of the observed areas and the operations that change it (Story v2/003, plan §4.3, PD-3).
// The state is a function of the examinations only: an examination that did not complete changes nothing (BR-4),
// a rename is the removal of a path and the appearance of another (FR-016), and nothing is ever synthesized (BR-2).
// Nodes are immutable, so a snapshot of the model is only a copy of the area map.

export interface AreaState {
  readonly presence: AreaPresence;
  readonly node?: ObservedNode;
  readonly incomplete?: IncompleteMarker;
}

const byName = (a: ObservedNode, b: ObservedNode): number => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0);

/** A node as a page receives it. */
export function toWire(node: ObservedNode): WireNode {
  return {
    name: node.name,
    type: node.type,
    ...(node.size === undefined ? {} : { size: node.size }),
    ...(node.indicator === undefined ? {} : { indicator: node.indicator }),
    ...(node.unreadable === undefined ? {} : { unreadable: true as const }),
    ...(node.hidden === undefined ? {} : { hidden: node.hidden }),
    ...(node.children === undefined ? {} : { children: node.children.map(toWire) }),
  };
}

export function areaToWire(state: AreaState): WireArea {
  return {
    presence: state.presence,
    ...(state.node === undefined ? {} : { node: toWire(state.node) }),
    ...(state.incomplete === undefined ? {} : { incomplete: { notRead: [...state.incomplete.notRead], more: state.incomplete.more } }),
  };
}

const markerWire = (marker: IncompleteMarker | undefined): IncompleteWire | undefined => (marker === undefined ? undefined : { notRead: [...marker.notRead], more: marker.more });
const sameMarker = (a: IncompleteMarker | undefined, b: IncompleteMarker | undefined): boolean => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/** The operations that turn `old` into `next` at `path`. */
function diff(path: string, old: ObservedNode | undefined, next: ObservedNode, ops: Operation[]): void {
  if (old === undefined || old.type !== next.type) {
    ops.push({ op: "put", path, node: toWire(next) });
    return;
  }
  if (next.type === "file") {
    if (old.size !== next.size || old.indicator !== next.indicator) ops.push({ op: "put", path, node: toWire(next) });
    return;
  }
  if (next.type !== "directory") return;
  if (old.unreadable !== next.unreadable || old.hidden !== next.hidden || (old.children === undefined) !== (next.children === undefined)) {
    ops.push({ op: "put", path, node: toWire(next) });
    return;
  }
  if (old.children === undefined || next.children === undefined) return;
  const before = new Map(old.children.map((child) => [child.name, child]));
  const after = new Set(next.children.map((child) => child.name));
  for (const name of before.keys()) if (!after.has(name)) ops.push({ op: "remove", path: `${path}/${name}` });
  for (const child of next.children) diff(`${path}/${child.name}`, before.get(child.name), child, ops);
}

function lookup(node: ObservedNode | undefined, segments: readonly string[]): ObservedNode | undefined {
  let current = node;
  for (const segment of segments) {
    if (current?.type !== "directory") return undefined;
    current = current.children?.find((child) => child.name === segment);
  }
  return current;
}

/** The tree with the node at `segments` replaced (or removed when `replacement` is undefined). Never mutates. */
function replaceAt(node: ObservedNode, segments: readonly string[], replacement: ObservedNode): ObservedNode {
  const [head, ...rest] = segments;
  if (head === undefined) return replacement;
  const children = node.children ?? [];
  const index = children.findIndex((child) => child.name === head);
  const existing = index === -1 ? undefined : children[index];
  if (existing === undefined) return node;
  const next = replaceAt(existing, rest, replacement);
  const copy = [...children];
  copy[index] = next;
  return { ...node, children: copy.sort(byName) };
}

/** Replaces the `kept` placeholders of a re-examined subtree by what the state already holds for them. Returns `undefined` when one cannot be resolved. */
function resolveKept(next: ObservedNode, old: ObservedNode | undefined): ObservedNode | undefined {
  if (next.children === undefined) return next;
  const children: ObservedNode[] = [];
  for (const child of next.children) {
    const before = old?.children?.find((candidate) => candidate.name === child.name);
    if (child.kept === true) {
      if (before === undefined || before.type !== "directory" || before.identity !== child.identity) return undefined;
      children.push(before);
      continue;
    }
    const resolved = resolveKept(child, before);
    if (resolved === undefined) return undefined;
    children.push(resolved);
  }
  const { kept: _kept, ...rest } = next;
  void _kept;
  return { ...rest, children };
}

export class ObservationModel {
  readonly #areas = new Map<string, AreaState>();

  constructor(readonly areaNames: readonly string[]) {}

  /** The area a project-relative path belongs to, and the path's segments beneath it. */
  split(path: string): { area: string; segments: string[] } | undefined {
    for (const area of this.areaNames) {
      if (path === area) return { area, segments: [] };
      if (path.startsWith(`${area}/`)) return { area, segments: path.slice(area.length + 1).split("/") };
    }
    return undefined;
  }

  /** A copy of the area map: nodes are immutable, so this is a snapshot. */
  snapshot(): ReadonlyMap<string, AreaState> {
    return new Map(this.#areas);
  }

  nodeAt(path: string): ObservedNode | undefined {
    const place = this.split(path);
    if (place === undefined) return undefined;
    return lookup(this.#areas.get(place.area)?.node, place.segments);
  }

  /**
   * The deepest directory of the state on the path of a notification (FR-010): the path is only compared, name by name, with
   * names that listings returned. `undefined` when the path is outside the areas or its area has no directory in the state.
   */
  deepestDirectory(path: string): string | undefined {
    const place = this.split(path);
    const root = place === undefined ? undefined : this.#areas.get(place.area)?.node;
    if (place === undefined || root === undefined) return undefined;
    let current = root;
    let found = place.area;
    for (const segment of place.segments) {
      const next = current.children?.find((child) => child.name === segment);
      if (next?.type !== "directory") break;
      current = next;
      found = `${found}/${segment}`;
    }
    return found;
  }

  /** The directories directly inside a known directory, with their identity tokens (for deciding which are unchanged). */
  knownChildren(path: string): Map<string, string> {
    const known = new Map<string, string>();
    for (const child of this.nodeAt(path)?.children ?? []) if (child.type === "directory" && child.identity !== undefined) known.set(`${path}/${child.name}`, child.identity);
    return known;
  }

  /** Takes a complete examination of an area into the state. */
  applyArea(area: string, presence: AreaPresence, node: ObservedNode | undefined, incomplete: IncompleteMarker | undefined): Operation[] {
    const old = this.#areas.get(area);
    const next: AreaState = { presence, ...(node === undefined ? {} : { node }), ...(incomplete === undefined ? {} : { incomplete }) };
    this.#areas.set(area, next);
    const ops: Operation[] = [];
    if (old === undefined || old.presence !== presence || !sameMarker(old.incomplete, incomplete)) {
      const marker = markerWire(incomplete);
      ops.push({ op: "area", area, presence, ...(marker === undefined ? {} : { incomplete: marker }) });
    }
    if (node !== undefined) diff(area, old?.presence === "present" ? old.node : undefined, node, ops);
    return ops;
  }

  /**
   * Takes the re-examination of one known directory into the state. `needsFull` says that the state could not take it
   * (the directory is not in the state, a kept subtree is not what was known, or the examination was cut by a bound)
   * and a complete re-examination of the area should follow; nothing is changed then.
   */
  applyDirectory(path: string, node: ObservedNode, incoming: IncompleteMarker | undefined): { ops: Operation[]; needsFull: boolean } {
    const place = this.split(path);
    const area = place === undefined ? undefined : this.#areas.get(place.area);
    if (place === undefined || area?.node === undefined) return { ops: [], needsFull: true };
    const old = lookup(area.node, place.segments);
    if (old?.type !== "directory") return { ops: [], needsFull: true };
    const merged = resolveKept(node, old);
    if (merged === undefined || (incoming !== undefined && incoming.more > 0)) return { ops: [], needsFull: true };
    const root = replaceAt(area.node, place.segments, merged);
    const remaining = (area.incomplete?.notRead ?? []).filter((entry) => entry !== path && !entry.startsWith(`${path}/`));
    const notRead = [...remaining, ...(incoming?.notRead ?? [])];
    const marker: IncompleteMarker | undefined = notRead.length === 0 && (area.incomplete?.more ?? 0) === 0 ? undefined : { notRead, more: area.incomplete?.more ?? 0 };
    this.#areas.set(place.area, { presence: area.presence, node: root, ...(marker === undefined ? {} : { incomplete: marker }) });
    const ops: Operation[] = [];
    if (!sameMarker(area.incomplete, marker)) {
      const wire = markerWire(marker);
      ops.push({ op: "area", area: place.area, presence: area.presence, ...(wire === undefined ? {} : { incomplete: wire }) });
    }
    diff(path, old, merged, ops);
    return { ops, needsFull: false };
  }

  /** The state loses every area. */
  clear(): Operation[] {
    if (this.#areas.size === 0) return [];
    this.#areas.clear();
    return [{ op: "clear" }];
  }
}
