import crypto from "node:crypto";

// The launch credential and the session (FR-018, FR-019, D-10; plan §4.4). Both are 256 bits from the
// operating system's secure source, held in memory only (as SHA-256 digests), never written, logged or
// echoed. Comparison is in constant time over digests of equal length.

const BASE64URL_43 = /^[A-Za-z0-9_-]{43}$/;

const digest = (value: string): Buffer => crypto.createHash("sha256").update(value, "utf8").digest();

/** The name of the session cookie of the instance on `port`: one name per port, so that instances sharing a host never overwrite each other (FR-020). */
export const cookieName = (port: number): string => `rdd-studio-${port}`;

const generate = (): string => crypto.randomBytes(32).toString("base64url");

export class Credentials {
  readonly #launch: string;
  #launchDigest: Buffer;
  #used = false;
  #session: Buffer | undefined;

  constructor() {
    this.#launch = generate();
    this.#launchDigest = digest(this.#launch);
  }

  /** The credential-bearing launch address of the instance on `port`: the only place the credential ever appears. */
  launchAddress(port: number): string {
    return `http://127.0.0.1:${port}/launch?key=${this.#launch}`;
  }

  /** Whether `candidate` is the launch credential and it has not been used yet. Consumes nothing. */
  matchesUnusedLaunch(candidate: string): boolean {
    if (!BASE64URL_43.test(candidate)) return false;
    const equal = crypto.timingSafeEqual(digest(candidate), this.#launchDigest);
    return equal && !this.#used;
  }

  /** Uses the launch credential once: returns the new session value, or undefined when it does not match or was used. */
  consumeLaunch(candidate: string): string | undefined {
    if (!this.matchesUnusedLaunch(candidate)) return undefined;
    this.#used = true;
    const session = generate();
    this.#session = digest(session);
    return session;
  }

  /** Whether `candidate` is this instance's session. */
  matchesSession(candidate: string): boolean {
    if (this.#session === undefined || !BASE64URL_43.test(candidate)) return false;
    return crypto.timingSafeEqual(digest(candidate), this.#session);
  }
}

/** The `Set-Cookie` value that establishes the session: a browser-session cookie the page's scripts cannot read and other sites cannot make the browser attach. */
export function sessionCookie(port: number, value: string): string {
  return `${cookieName(port)}=${value}; Path=/; HttpOnly; SameSite=Strict`;
}
