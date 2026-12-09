import { lstatSync, readdirSync } from "node:fs";
import path from "node:path";
import { openChannel, openLaunch } from "./studio-helpers.js";
import type { Channel } from "./studio-helpers.js";

// Helpers of the observation scenarios (Story v2/003): a page-less client over the raw channel, a reference rule for applying
// its messages, and an independent scan of the disk that uses no product code.

export interface WireNode {
  name: string;
  type: "directory" | "file" | "symbolic" | "other";
  size?: number;
  indicator?: string;
  unreadable?: true;
  hidden?: number;
  children?: WireNode[];
}

export interface WireArea {
  presence: "present" | "absent" | "symbolic" | "not-directory";
  node?: WireNode;
  incomplete?: { notRead: string[]; more: number };
}

export interface Status {
  kind: string;
  reason?: string;
}

export interface Message {
  type: string;
  [key: string]: unknown;
}

export interface Page {
  channel: Channel;
  frames: () => string[];
  messages: () => Message[];
  /** The view a page would hold: `state` first, then every `changes` applied in order. */
  view: () => { seq: number; status: Status; areas: Record<string, WireArea> } | undefined;
  until: (predicate: () => boolean, ms?: number) => Promise<number>;
  close: () => void;
}

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

function walkTo(root: WireNode | undefined, segments: string[]): WireNode | undefined {
  let current = root;
  for (const segment of segments) current = current?.children?.find((child) => child.name === segment);
  return current;
}

export function applyAll(messages: Message[]): ReturnType<Page["view"]> {
  let view: ReturnType<Page["view"]>;
  for (const message of messages) {
    if (message.type === "state") view = { seq: message["seq"] as number, status: message["status"] as Status, areas: clone(message["areas"] as Record<string, WireArea>) };
    else if (message.type === "changes") {
      if (view === undefined) throw new Error("changes before state");
      if (message["base"] !== view.seq) throw new Error(`gap: base ${String(message["base"])} after ${view.seq}`);
      view = { seq: message["seq"] as number, status: message["status"] as Status, areas: view.areas };
      for (const op of message["ops"] as Array<Record<string, unknown>>) {
        if (op["op"] === "clear") view.areas = {};
        else if (op["op"] === "area") {
          const area = op["area"] as string;
          const existing = view.areas[area];
          view.areas[area] = { presence: op["presence"] as WireArea["presence"], ...(op["presence"] === "present" && existing?.node !== undefined ? { node: existing.node } : {}), ...(op["incomplete"] === undefined ? {} : { incomplete: op["incomplete"] as WireArea["incomplete"] & object }) };
        } else {
          const full = op["path"] as string;
          const [area = "", ...segments] = full.split("/");
          const state = view.areas[area] ?? { presence: "present" as const };
          if (op["op"] === "put") {
            if (segments.length === 0) view.areas[area] = { ...state, presence: "present", node: clone(op["node"] as WireNode) };
            else {
              const parent = walkTo(state.node, segments.slice(0, -1));
              if (parent === undefined) throw new Error(`no parent for ${full}`);
              const name = segments[segments.length - 1] as string;
              parent.children = (parent.children ?? []).filter((child) => child.name !== name).concat(clone(op["node"] as WireNode));
              parent.children.sort((a, b) => (a.name < b.name ? -1 : 1));
            }
          } else {
            const parent = walkTo(state.node, segments.slice(0, -1));
            const name = segments[segments.length - 1] as string;
            if (parent?.children === undefined) throw new Error(`no parent for ${full}`);
            parent.children = parent.children.filter((child) => child.name !== name);
          }
        }
      }
    }
  }
  return view;
}

/** Opens the channel of a running instance with a session, and keeps what it sends. */
export async function connect(port: number, cookie: string): Promise<Page> {
  const channel = await openChannel(port, [`Origin: http://127.0.0.1:${port}`, `Cookie: ${cookie}`]);
  if (channel.status !== 101) throw new Error(`the channel did not open: ${channel.status}`);
  const messages = (): Message[] => channel.frames.map((text) => JSON.parse(text) as Message);
  return {
    channel,
    frames: () => channel.frames,
    messages,
    view: () => applyAll(messages().filter((message) => message.type === "state" || message.type === "changes")),
    async until(predicate, ms = 8_000) {
      const started = Date.now();
      while (!predicate()) {
        if (Date.now() - started > ms) throw new Error(`the condition did not hold within ${ms} ms; view: ${JSON.stringify(applyAll(messages().filter((m) => m.type === "state" || m.type === "changes"))).slice(0, 800)}`);
        await new Promise((resolve) => setTimeout(resolve, 10));
      }
      return Date.now() - started;
    },
    close: () => channel.socket.destroy(),
  };
}

export async function session(launchAddress: string): Promise<string> {
  return openLaunch(launchAddress);
}

/** An independent scan of `knowledge/` by plain filesystem calls in this process (no product code), in the wire form without indicators. */
export function diskArea(root: string, area = "knowledge"): WireArea {
  const base = path.join(root, area);
  let stat;
  try {
    stat = lstatSync(base);
  } catch {
    return { presence: "absent" };
  }
  if (stat.isSymbolicLink()) return { presence: "symbolic" };
  if (!stat.isDirectory()) return { presence: "not-directory" };
  const read = (directory: string, name: string): WireNode => {
    const children: WireNode[] = [];
    let unreadable = false;
    try {
      for (const entry of readdirSync(directory)) {
        const full = path.join(directory, entry);
        const info = lstatSync(full);
        if (info.isSymbolicLink()) children.push({ name: entry, type: "symbolic" });
        else if (info.isDirectory()) children.push(read(full, entry));
        else if (info.isFile()) children.push({ name: entry, type: "file", size: info.size });
        else children.push({ name: entry, type: "other" });
      }
    } catch {
      unreadable = true;
    }
    children.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    return unreadable ? { name, type: "directory", unreadable: true } : { name, type: "directory", children };
  };
  return { presence: "present", node: read(base, area) };
}

/** The view's area without the indicators (an opaque token an independent scan cannot compute). */
export function withoutIndicators(area: WireArea | undefined): unknown {
  return JSON.parse(JSON.stringify(area ?? null, (key, value: unknown) => (key === "indicator" ? undefined : value)));
}

export function indicatorsOf(area: WireArea | undefined): Record<string, string> {
  const found: Record<string, string> = {};
  const walk = (node: WireNode, prefix: string): void => {
    const here = prefix === "" ? node.name : `${prefix}/${node.name}`;
    if (node.indicator !== undefined) found[here] = node.indicator;
    for (const child of node.children ?? []) walk(child, here);
  };
  if (area?.node !== undefined) walk(area.node, "");
  return found;
}

/** A masked text frame, as a browser would send one. */
export function textFrame(text: string): Buffer {
  const payload = Buffer.from(text, "utf8");
  const mask = Buffer.from([1, 2, 3, 4]);
  const masked = Buffer.from(payload.map((byte, index) => byte ^ (mask[index % 4] as number)));
  return Buffer.concat([Buffer.from([0x81, 0x80 | payload.length]), mask, masked]);
}
