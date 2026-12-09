import type { WebSocket } from "ws";
import { applyMessage } from "./observation-helpers.js";
import type { View } from "./observation-helpers.js";
import { freshScan } from "./observation-helpers.js";
import { watch } from "./clients.js";
import type { TestInstance } from "./clients.js";

/** A page-less client: an authenticated channel that keeps every message and the view they produce, as a page would. */
export interface PageClient {
  socket: WebSocket;
  raw: string[];
  messages: Array<{ type: string; [key: string]: unknown }>;
  view(): View | undefined;
  closed: Promise<{ code: number; reason: string }>;
  /** Resolves with the next message after the call. */
  next(timeoutMs?: number): Promise<{ type: string; [key: string]: unknown }>;
  /** Resolves when the view satisfies `predicate` (checked now and after every message); rejects after the limit. */
  until(predicate: (view: View) => boolean | Promise<boolean>, timeoutMs?: number): Promise<View>;
  /** Resolves when the view equals an independent fresh scan of `root` and the status is `current`. */
  converged(root: string, timeoutMs?: number): Promise<View>;
  close(): void;
}

/** The launch credential is single use, so the session it establishes is kept for the instance's later pages. */
const sessions = new WeakMap<TestInstance, string>();

export async function sessionOf(instance: TestInstance): Promise<string> {
  let cookie = sessions.get(instance);
  if (cookie === undefined) {
    cookie = await instance.login();
    sessions.set(instance, cookie);
  }
  return cookie;
}

export async function connectPage(instance: TestInstance): Promise<PageClient> {
  const cookie = await sessionOf(instance);
  const socket = instance.connect(cookie);
  const watched = watch(socket);
  await watched.opened;
  const messages: PageClient["messages"] = [];
  let view: View | undefined;
  const listeners = new Set<() => void>();
  socket.on("message", (data) => {
    const text = data.toString();
    const message = JSON.parse(text) as { type: string; [key: string]: unknown };
    messages.push(message);
    if (message.type === "state" || message.type === "changes") view = applyMessage(view, message);
    for (const listener of [...listeners]) listener();
  });
  // Messages that arrived before this listener was attached.
  for (const text of watched.messages) {
    const message = JSON.parse(text) as { type: string; [key: string]: unknown };
    messages.push(message);
    if (message.type === "state" || message.type === "changes") view = applyMessage(view, message);
  }
  const waitMessage = (timeoutMs: number): Promise<void> =>
    new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        listeners.delete(listener);
        reject(new Error("no message in time"));
      }, timeoutMs);
      const listener = (): void => {
        clearTimeout(timer);
        listeners.delete(listener);
        resolve();
      };
      listeners.add(listener);
    });
  const until: PageClient["until"] = async (predicate, timeoutMs = 8_000) => {
    const end = Date.now() + timeoutMs;
    for (;;) {
      if (view !== undefined && (await predicate(view))) return view;
      const left = end - Date.now();
      if (left <= 0) throw new Error(`the view never satisfied the condition: ${JSON.stringify(view)?.slice(0, 600)}`);
      await waitMessage(left).catch(() => undefined);
    }
  };
  return {
    socket,
    raw: watched.messages,
    messages,
    view: () => view,
    closed: watched.closed,
    async next(timeoutMs = 8_000) {
      const before = messages.length;
      await waitMessage(timeoutMs);
      return messages[before] as PageClient["messages"][number];
    },
    until,
    async converged(root, timeoutMs = 8_000) {
      return until(async (current) => current.status.kind === "current" && JSON.stringify(current.areas) === JSON.stringify(JSON.parse(JSON.stringify(await freshScan(root)))), timeoutMs);
    },
    close: () => socket.close(),
  };
}
