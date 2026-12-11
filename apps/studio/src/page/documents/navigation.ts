// Story v2/005, plan §2.3 (FR-034, PD-6e; AC-004, AC-042): the address and history of the document workspace. With `capability-store.ts` it is the only module of
// the page that touches the address fragment and the history. The address of a view is `#doc=<path>[&anchor=<anchor>]`: meaningful only for the running instance,
// never carrying the access credential (the claim ticket and the capability live elsewhere). A document opens FROM THE ADDRESS only when the history entry's state
// was written by Studio's page for this instance, so a fragment typed by hand opens nothing (AC-004).

export type Mode = "preview" | "source";

export interface DocLocation {
  readonly path: string;
  readonly anchor?: string | undefined;
  readonly mode?: Mode | undefined;
  /** The heading index (Preview) or line (Source) that was in view. */
  readonly position?: number | undefined;
}

export interface HistoryEnvironment {
  state(): unknown;
  hash(): string;
  push(state: unknown, hash: string): void;
  replace(state: unknown, hash: string): void;
  onPop(callback: () => void): () => void;
}

export function addressOf(location: Pick<DocLocation, "path" | "anchor">): string {
  return `#doc=${encodeURIComponent(location.path)}${location.anchor === undefined || location.anchor === "" ? "" : `&anchor=${encodeURIComponent(location.anchor)}`}`;
}

export function parseAddress(hash: string): { path: string; anchor?: string } | undefined {
  const match = /^#?doc=([^&]*)(?:&anchor=([^&]*))?$/.exec(hash);
  if (match === null || match[1] === undefined || match[1] === "") return undefined;
  try {
    const path = decodeURIComponent(match[1]);
    const anchor = match[2] === undefined ? undefined : decodeURIComponent(match[2]);
    return anchor === undefined ? { path } : { path, anchor };
  } catch {
    return undefined;
  }
}

interface StoredState {
  readonly rdd: string;
  readonly path: string;
  readonly anchor?: string | undefined;
  readonly mode?: Mode | undefined;
  readonly position?: number | undefined;
}

const stateOf = (instance: string, location: DocLocation): StoredState => ({ rdd: instance, path: location.path, anchor: location.anchor, mode: location.mode, position: location.position });

export class Navigation {
  constructor(
    private readonly env: HistoryEnvironment,
    private readonly instance: string,
  ) {}

  push(location: DocLocation): void {
    this.env.push(stateOf(this.instance, location), addressOf(location));
  }

  replace(location: DocLocation): void {
    this.env.replace(stateOf(this.instance, location), addressOf(location));
  }

  /** The location of the current history entry, only if Studio's page wrote it for THIS instance (a hand-typed fragment, or another instance's entry, opens nothing). */
  current(): DocLocation | undefined {
    const state = this.env.state() as Partial<StoredState> | null;
    if (typeof state !== "object" || state === null || state.rdd !== this.instance || typeof state.path !== "string") return undefined;
    const address = parseAddress(this.env.hash());
    if (address === undefined || address.path !== state.path) return undefined;
    return { path: state.path, anchor: typeof state.anchor === "string" ? state.anchor : undefined, mode: state.mode === "source" || state.mode === "preview" ? state.mode : undefined, position: typeof state.position === "number" ? state.position : undefined };
  }

  /** The window was closed: the address holds no document any more (a reload must not bring it back). Nothing is pushed: the history entry is replaced. */
  leave(): void {
    this.env.replace(null, "");
  }

  /** Reports every back, forward and reload restoration: the location to show, or `undefined` for an entry that holds no document. */
  onPop(callback: (location: DocLocation | undefined) => void): () => void {
    return this.env.onPop(() => callback(this.current()));
  }
}
