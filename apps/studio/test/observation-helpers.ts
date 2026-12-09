import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { openProjectObservation } from "@rdd-toolkit/core";
import type { ProjectObservation, RootWatchHandlers } from "@rdd-toolkit/core";
import { areaToWire } from "../src/server/observation/model.js";
import { OBSERVED_AREAS } from "../src/server/observation/areas.js";
import type { ObservationStatus, Operation, Scheduler, WatchStart, WireArea } from "../src/server/observation/types.js";

// Helpers of the observation suites (Story v2/003). Synthetic names only; nothing here is part of the product.

const created: string[] = [];

export function cleanupObservationRoots(): void {
  for (const directory of created.splice(0)) rmSync(directory, { recursive: true, force: true });
}

/** A new canonical temporary project root with a `.rdd` directory. */
export function temporaryProject(prefix = "rdd-studio-obs-"): string {
  const root = realpathSync(mkdtempSync(path.join(os.tmpdir(), prefix)));
  created.push(root);
  mkdirSync(path.join(root, ".rdd"));
  return root;
}

export function put(root: string, relative: string, content = "x"): void {
  const target = path.join(root, ...relative.split("/"));
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, content);
}

/** The views a page holds, by area: what applying the messages produces. */
export interface View {
  seq: number;
  status: ObservationStatus;
  areas: Record<string, WireArea>;
}

interface Mutable {
  name: string;
  type: string;
  size?: number;
  indicator?: string;
  unreadable?: true;
  hidden?: number;
  children?: Mutable[];
}

function clone<T>(value: T): T {
  return structuredClone(value);
}

function walkTo(root: Mutable | undefined, segments: string[]): Mutable | undefined {
  let current = root;
  for (const segment of segments) current = current?.children?.find((child) => child.name === segment);
  return current;
}

/** A reference implementation of the page's rule, for tests: applies a `state` or `changes` message, in order. */
export function applyMessage(view: View | undefined, message: { type: string; [key: string]: unknown }): View {
  if (message.type === "state") {
    return { seq: message.seq as number, status: message.status as ObservationStatus, areas: clone(message.areas as Record<string, WireArea>) };
  }
  if (message.type !== "changes" || view === undefined) throw new Error("cannot apply");
  if (message.base !== view.seq) throw new Error(`gap: base ${String(message.base)} after ${view.seq}`);
  const next: View = { seq: message.seq as number, status: message.status as ObservationStatus, areas: clone(view.areas) };
  for (const op of message.ops as Operation[]) {
    if (op.op === "clear") next.areas = {};
    else if (op.op === "area") {
      const existing = next.areas[op.area];
      next.areas[op.area] = {
        presence: op.presence,
        ...(op.presence === "present" && existing?.node !== undefined ? { node: existing.node } : {}),
        ...(op.incomplete === undefined ? {} : { incomplete: op.incomplete }),
      };
    } else {
      const area = OBSERVED_AREAS.find((name) => op.path === name || op.path.startsWith(`${name}/`));
      if (area === undefined) throw new Error(`path outside the areas: ${op.path}`);
      const segments = op.path === area ? [] : op.path.slice(area.length + 1).split("/");
      const state = next.areas[area] ?? { presence: "present" as const };
      if (op.op === "put") {
        if (segments.length === 0) next.areas[area] = { ...state, presence: "present", node: clone(op.node) };
        else {
          const parent = walkTo(state.node as unknown as Mutable | undefined, segments.slice(0, -1));
          if (parent === undefined) throw new Error(`no parent for ${op.path}`);
          const name = segments[segments.length - 1] as string;
          const kept = (parent.children ?? []).filter((child) => child.name !== name);
          kept.push(clone(op.node) as unknown as Mutable);
          kept.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
          parent.children = kept;
        }
      } else {
        const parent = walkTo(state.node as unknown as Mutable | undefined, segments.slice(0, -1));
        const name = segments[segments.length - 1] as string;
        if (parent?.children === undefined) throw new Error(`no parent for ${op.path}`);
        parent.children = parent.children.filter((child) => child.name !== name);
      }
    }
  }
  return next;
}

/** The state an independent fresh scan of the disk gives (Core's walker, no runtime), in the wire form. */
export async function freshScan(root: string): Promise<Record<string, WireArea>> {
  const source = openProjectObservation(root);
  const identity = await source.rootIdentity();
  if (identity.status !== "present") throw new Error("no root");
  const areas: Record<string, WireArea> = {};
  for (const area of OBSERVED_AREAS) {
    const result = await source.examineArea(area, { expectedRoot: identity.identity });
    if (result.status === "examined") areas[area] = areaToWire({ presence: result.presence, ...(result.node === undefined ? {} : { node: result.node }), ...(result.incomplete === undefined ? {} : { incomplete: result.incomplete }) });
  }
  return areas;
}

/** A scheduler that runs only when the test advances time. */
export class FakeScheduler implements Scheduler {
  now = 0;
  #next = 1;
  readonly timers = new Map<number, { at: number; callback: () => void }>();
  set(callback: () => void, ms: number): unknown {
    const id = this.#next++;
    this.timers.set(id, { at: this.now + ms, callback });
    return id;
  }
  clear(handle: unknown): void {
    this.timers.delete(handle as number);
  }
  get pending(): number {
    return this.timers.size;
  }
  /** Runs, in order, every timer due within `ms`, advancing the clock; `between` runs after each (to let async work settle). */
  async advance(ms: number, between: () => Promise<void> = async () => undefined): Promise<void> {
    const end = this.now + ms;
    for (;;) {
      const due = [...this.timers.entries()].filter(([, timer]) => timer.at <= end).sort((a, b) => a[1].at - b[1].at || a[0] - b[0])[0];
      if (due === undefined) break;
      this.timers.delete(due[0]);
      this.now = Math.max(this.now, due[1].at);
      due[1].callback();
      await between();
    }
    this.now = end;
  }
}

/** A notification mechanism the test drives by hand. */
export class ManualWatch {
  handlers: RootWatchHandlers | undefined;
  closed = false;
  starts = 0;
  start = async (handlers: RootWatchHandlers): Promise<WatchStart> => {
    this.starts++;
    this.handlers = handlers;
    return { status: "started", close: () => (this.closed = true) };
  };
  notify(...paths: Array<string | undefined>): void {
    for (const path of paths) this.handlers?.onNotification(path);
  }
}

/** Core's source with every call recorded. */
export function recordingSource(root: string): { source: ProjectObservation; areaCalls: string[]; directoryCalls: string[] } {
  const real = openProjectObservation(root);
  const areaCalls: string[] = [];
  const directoryCalls: string[] = [];
  const source: ProjectObservation = {
    ...real,
    examineArea: (area, options) => {
      areaCalls.push(area);
      return real.examineArea(area, options);
    },
    reexamineDirectory: (directory, options) => {
      directoryCalls.push(directory);
      return real.reexamineDirectory(directory, options);
    },
  };
  return { source, areaCalls, directoryCalls };
}
