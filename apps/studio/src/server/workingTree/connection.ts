import type { TreeReply, TreeRequest } from "../../shared/workingTree.js";
import { TREE_LISTED_MAX } from "../../shared/workingTree.js";
import type { Snapshot, WorkingTree } from "./service.js";

// One page's working-tree messages (Story v2/011, plan section 4). Accepted only on a connection that proved the terminal capability (the connection's owner checks that before
// anything reaches this). A message is taken only with exactly the keys of its shape; anything else closes that connection. The snapshot a discard may use is this page's latest.

export const TREE_MESSAGE_PREFIX = /^\{"type":"tree-/;
/** A discard names every file it asks for. */
export const TREE_MESSAGE_BYTES = 1024 * 1024;
const WAITING_MAX = 8;

const ID = /^[0-9a-f]{32}$/;
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const exactly = (record: Record<string, unknown>, keys: readonly string[]): boolean => Object.keys(record).length === keys.length && keys.every((key) => Object.hasOwn(record, key));
const isSeq = (value: unknown): value is number => typeof value === "number" && Number.isSafeInteger(value) && value > 0;
const isPath = (value: unknown): value is string => typeof value === "string" && value.length > 0 && value.length <= 4096 && !value.includes("\u0000") && !value.startsWith("/") && !value.split("/").includes("..");

export function parseTreeRequest(text: string): TreeRequest | undefined {
  if (Buffer.byteLength(text) > TREE_MESSAGE_BYTES) return undefined;
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return undefined;
  }
  if (!isRecord(value)) return undefined;
  const { type, seq, window, snapshot, path, paths } = value;
  if (type === "tree-read") return exactly(value, ["type", "seq", "window"]) && isSeq(seq) && typeof window === "boolean" ? { type, seq, window } : undefined;
  if (typeof snapshot !== "string" || !ID.test(snapshot)) return undefined;
  if (type === "tree-diff") return exactly(value, ["type", "seq", "snapshot", "path"]) && isSeq(seq) && isPath(path) ? { type, seq, snapshot, path } : undefined;
  if (type !== "tree-discard" || !exactly(value, ["type", "snapshot", "paths"]) || !Array.isArray(paths) || paths.length > TREE_LISTED_MAX || !paths.every(isPath)) return undefined;
  return { type, snapshot, paths: paths as string[] };
}

export class TreeConnection {
  #snapshot: Snapshot | undefined;
  #waiting = 0;
  #chain: Promise<void> = Promise.resolve();

  constructor(
    private readonly tree: WorkingTree,
    private readonly transport: { send(text: string): void; refuse(): void },
    private readonly now: () => number = Date.now,
  ) {}

  receiveText(text: string): void {
    const request = parseTreeRequest(text);
    if (request === undefined || this.#waiting >= WAITING_MAX) return this.transport.refuse();
    this.#waiting++;
    // in the order they arrived, so that a discard is judged against the reading before it
    this.#chain = this.#chain
      .then(() => this.#answer(request))
      .catch(() => undefined)
      .finally(() => void this.#waiting--);
  }

  #send(reply: TreeReply): void {
    this.transport.send(JSON.stringify(reply));
  }

  async #state(seq: number, window: boolean): Promise<void> {
    const reading = await this.tree.read(window);
    if (window) this.#snapshot = reading.snapshot;
    this.#send({ type: "tree-state", seq, at: this.now(), state: reading.state });
  }

  async #answer(request: TreeRequest): Promise<void> {
    if (request.type === "tree-read") return this.#state(request.seq, request.window);
    const snapshot = this.#snapshot?.id === request.snapshot ? this.#snapshot : undefined;
    if (request.type === "tree-diff") {
      const diff = snapshot === undefined ? ({ kind: "failed" } as const) : await this.tree.difference(snapshot, request.path);
      return this.#send({ type: "tree-diff-result", seq: request.seq, path: request.path, diff });
    }
    const result = snapshot === undefined ? ({ outcome: "refused", reason: "not-latest" } as const) : await this.tree.discard(snapshot, request.paths);
    this.#send(result.outcome === "failed" ? { type: "tree-discard-result", outcome: "failed", partial: true } : { type: "tree-discard-result", ...result });
    // a snapshot is used once: the files are read again
    this.#snapshot = undefined;
    await this.#state(0, true);
  }
}
