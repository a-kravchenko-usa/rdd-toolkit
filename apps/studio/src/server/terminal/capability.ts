import crypto from "node:crypto";

// Story v2/004, plan PD-4 (design A, approved with PC-3; FR-018, D-7): the terminal capability and the claim ticket that delivers it.
//
// The capability is 32 random bytes, one per instance, held as a SHA-256 digest with its plaintext kept only until it is delivered once.
// It is delivered only for a CLAIM TICKET, which is issued at the accepted launch exchange and travels in the launch redirect's URL fragment
// (a fragment is never sent in a request or a `Referer`). A holder of the session cookie alone has no ticket and can claim nothing. The ticket
// is 32 random bytes, held as a digest, single-use, and expires 30 seconds after the exchange. A failed claim consumes nothing.
// Comparison is in constant time over digests. Neither value is ever written, logged or echoed.

export const TICKET_LIFETIME_MS = 30_000;

const BASE64URL_43 = /^[A-Za-z0-9_-]{43}$/;
const digest = (value: string): Buffer => crypto.createHash("sha256").update(value, "utf8").digest();
const generate = (): string => crypto.randomBytes(32).toString("base64url");

/** The fragment name the launch redirect carries the ticket under. */
export const CLAIM_FRAGMENT = "rdd-terminal-claim";

export class TerminalCapability {
  readonly #capabilityDigest: Buffer;
  #plaintext: string | undefined;
  #ticket: { digest: Buffer; expiresAt: number; used: boolean } | undefined;

  constructor(
    private readonly now: () => number = () => Date.now(),
    private readonly ticketMs: number = TICKET_LIFETIME_MS,
  ) {
    const capability = generate();
    this.#plaintext = capability;
    this.#capabilityDigest = digest(capability);
  }

  /** Issues the claim ticket of the accepted launch exchange (once: the launch credential is single-use). */
  issueTicket(): string {
    const ticket = generate();
    this.#ticket = { digest: digest(ticket), expiresAt: this.now() + this.ticketMs, used: false };
    return ticket;
  }

  /**
   * Redeems a ticket: the capability's value for an unused, unexpired ticket of this instance, once. Any other candidate gets nothing
   * and consumes nothing, so a failed claim cannot spoil the user's own.
   */
  claim(candidate: string): string | undefined {
    const ticket = this.#ticket;
    if (ticket === undefined || ticket.used || !BASE64URL_43.test(candidate)) return undefined;
    const equal = crypto.timingSafeEqual(digest(candidate), ticket.digest);
    if (!equal || this.now() > ticket.expiresAt || this.#plaintext === undefined) return undefined;
    ticket.used = true;
    const value = this.#plaintext;
    this.#plaintext = undefined;
    return value;
  }

  /** Whether `candidate` is this instance's capability. */
  verify(candidate: string): boolean {
    if (!BASE64URL_43.test(candidate)) return false;
    return crypto.timingSafeEqual(digest(candidate), this.#capabilityDigest);
  }
}
