// Story v2/004, plan PD-4 (design A; FR-018, D-7): the page's side of the terminal capability. The ONLY module of the page that touches
// `localStorage`, `location.hash` and `history.replaceState` (a guard enforces it).
//
// The claim ticket arrives once, in the fragment of the launch redirect's address. It is read and removed from the address before anything is
// rendered, kept in memory only, and redeemed over the channel. The capability it is exchanged for is kept in this origin's `localStorage` under
// one key (web storage is scoped by origin including the port, so no other port, instance or site can read it) and presented as the first
// message of each later connection. It is never put in a cookie, an address or a request header.

export const CAPABILITY_KEY = "rdd-studio-terminal";
export const CLAIM_FRAGMENT = "rdd-terminal-claim";
const TOKEN = /^[A-Za-z0-9_-]{43}$/;

/** What the module needs from the browser; a test supplies its own. */
export interface BrowserEnvironment {
  /** `location.hash`, with or without the leading `#`. */
  hash(): string;
  /** Replaces the address with `path` (no fragment) without a new history entry. */
  replaceAddress(path: string): void;
  /** `location.pathname + location.search`. */
  currentPath(): string;
  /** `localStorage`, or undefined when the browser offers none. */
  storage(): { getItem(key: string): string | null; setItem(key: string, value: string): void; removeItem(key: string): void } | undefined;
}

export function browserEnvironment(): BrowserEnvironment {
  const location = globalThis.location;
  return {
    hash: () => location.hash,
    replaceAddress: (path) => globalThis.history.replaceState(globalThis.history.state, "", path),
    currentPath: () => location.pathname + location.search,
    storage: () => {
      try {
        return globalThis.localStorage;
      } catch {
        return undefined;
      }
    },
  };
}

/** Reads the claim ticket from the address, removes the fragment from it, and returns the ticket (undefined when there is none or it is not well formed). */
export function takeClaimTicket(env: BrowserEnvironment): string | undefined {
  const hash = env.hash().replace(/^#/, "");
  if (hash === "") return undefined;
  // A document address (Story v2/005, FR-034) is no credential and survives a reload; it is read by `documents/navigation.ts`, never here.
  if (/^doc=/.test(hash)) return undefined;
  // Whatever else the fragment held, it leaves the address now.
  env.replaceAddress(env.currentPath());
  const match = new RegExp(`^${CLAIM_FRAGMENT}=([A-Za-z0-9_-]+)$`).exec(hash);
  const ticket = match?.[1];
  return ticket !== undefined && TOKEN.test(ticket) ? ticket : undefined;
}

/** The stored capability of this instance, or undefined (another instance's value is removed: a reused port, EC-10). */
export function loadCapability(env: BrowserEnvironment, instance: string): string | undefined {
  const storage = env.storage();
  if (storage === undefined) return undefined;
  try {
    const raw = storage.getItem(CAPABILITY_KEY);
    if (raw === null) return undefined;
    const value: unknown = JSON.parse(raw);
    const record = typeof value === "object" && value !== null ? (value as { instance?: unknown; value?: unknown }) : undefined;
    if (record?.instance === instance && typeof record.value === "string" && TOKEN.test(record.value)) return record.value;
    storage.removeItem(CAPABILITY_KEY);
  } catch {
    // An unreadable value is as good as none.
  }
  return undefined;
}

export function saveCapability(env: BrowserEnvironment, instance: string, value: string): boolean {
  try {
    env.storage()?.setItem(CAPABILITY_KEY, JSON.stringify({ instance, value }));
    return env.storage() !== undefined;
  } catch {
    return false;
  }
}

/** Removes the stored capability (the instance stopped, another instance answered, or the capability was refused). */
export function forgetCapability(env: BrowserEnvironment): void {
  try {
    env.storage()?.removeItem(CAPABILITY_KEY);
  } catch {
    // Nothing more can be done.
  }
}
