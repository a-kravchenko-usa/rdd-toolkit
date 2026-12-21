import crypto from "node:crypto";

// The launch credential and the session (FR-018, FR-019, D-10; plan §4.4). Every value is 256 bits from the
// operating system's secure source, held in memory only (as SHA-256 digests), never written, logged or
// echoed. Comparison is in constant time over digests of equal length.
//
// Story v2.2/005 (PD-4) adds, without changing the initial credential: ENTRY KEYS, single-use launch keys that a launch of the project's launcher obtains over the re-entry channel
// (at most four unused at once, each for 30 seconds), and sessions as a bounded set, so that a second page does not lock the first one out.

const BASE64URL_43 = /^[A-Za-z0-9_-]{43}$/;

const digest = (value: string): Buffer => crypto.createHash("sha256").update(value, "utf8").digest();

/** The name of the session cookie of the instance on `port`: one name per port, so that instances sharing a host never overwrite each other (FR-020). */
export const cookieName = (port: number): string => `rdd-studio-${port}`;

const generate = (): string => crypto.randomBytes(32).toString("base64url");

export const ENTRY_KEY_MS = 30_000;
export const ENTRY_KEYS = 4;
export const SESSIONS = 16;

export class Credentials {
  readonly #launch: string;
  #launchDigest: Buffer;
  #used = false;
  /** The sessions, oldest first. */
  readonly #sessions: Buffer[] = [];
  /** Unused entry keys. */
  #entries: { digest: Buffer; expiresAt: number }[] = [];

  constructor(private readonly now: () => number = () => Date.now()) {
    this.#launch = generate();
    this.#launchDigest = digest(this.#launch);
  }

  /** The credential-bearing launch address of the instance on `port`: the only place the credential ever appears. */
  launchAddress(port: number): string {
    return `http://127.0.0.1:${port}/launch?key=${this.#launch}`;
  }

  /** A fresh single-use key as a launch address, or `undefined` while four are already waiting to be used. */
  entryAddress(port: number): string | undefined {
    this.#expire();
    if (this.#entries.length >= ENTRY_KEYS) return undefined;
    const key = generate();
    this.#entries.push({ digest: digest(key), expiresAt: this.now() + ENTRY_KEY_MS });
    return `http://127.0.0.1:${port}/launch?key=${key}`;
  }

  #expire(): void {
    const now = this.now();
    this.#entries = this.#entries.filter((entry) => entry.expiresAt >= now);
  }

  #entryOf(candidate: Buffer): number {
    this.#expire();
    let found = -1;
    this.#entries.forEach((entry, index) => {
      if (crypto.timingSafeEqual(candidate, entry.digest)) found = index;
    });
    return found;
  }

  /** Whether `candidate` is an unused entry key (not the initial launch credential). Consumes nothing. */
  isEntryKey(candidate: string): boolean {
    return BASE64URL_43.test(candidate) && this.#entryOf(digest(candidate)) !== -1;
  }

  /** Whether `candidate` is the launch credential or an entry key and it has not been used yet. Consumes nothing. */
  matchesUnusedLaunch(candidate: string): boolean {
    if (!BASE64URL_43.test(candidate)) return false;
    const given = digest(candidate);
    const initial = crypto.timingSafeEqual(given, this.#launchDigest) && !this.#used;
    return this.#entryOf(given) !== -1 || initial;
  }

  /** Uses a launch key once: returns the new session value, or undefined when it does not match or was used. */
  consumeLaunch(candidate: string): string | undefined {
    if (!this.matchesUnusedLaunch(candidate)) return undefined;
    const entry = this.#entryOf(digest(candidate));
    if (entry === -1) this.#used = true;
    else this.#entries.splice(entry, 1);
    const session = generate();
    this.#sessions.push(digest(session));
    if (this.#sessions.length > SESSIONS) this.#sessions.shift();
    return session;
  }

  /** Whether `candidate` is a session of this instance. */
  matchesSession(candidate: string): boolean {
    if (!BASE64URL_43.test(candidate)) return false;
    const given = digest(candidate);
    let found = false;
    for (const session of this.#sessions) if (crypto.timingSafeEqual(given, session)) found = true;
    return found;
  }
}

/** The `Set-Cookie` value that establishes the session: a browser-session cookie the page's scripts cannot read and other sites cannot make the browser attach. */
export function sessionCookie(port: number, value: string): string {
  return `${cookieName(port)}=${value}; Path=/; HttpOnly; SameSite=Strict`;
}
