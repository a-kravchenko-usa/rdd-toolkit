import crypto from "node:crypto";

// Story v2/004, plan PD-4 (design A, approved with PC-3; FR-018, D-7): the terminal capability and the claim ticket that delivers it.
//
// The capability is 32 random bytes, one per instance, held as a SHA-256 digest with its plaintext kept only until it is delivered once.
// It is delivered only for a CLAIM TICKET, which is issued at the accepted launch exchange and travels in the launch redirect's URL fragment
// (a fragment is never sent in a request or a `Referer`). A holder of the session cookie alone has no ticket and can claim nothing. The ticket
// is 32 random bytes, held as a digest, single-use, and expires 30 seconds after the exchange. A failed claim consumes nothing.
// Comparison is in constant time over digests. Neither value is ever written, logged or echoed.

export const TICKET_LIFETIME_MS = 30_000;
/** Story v2.2/005 (PD-4): tickets of re-entry exchanges waiting to be claimed, and the capabilities they gave that are kept. */
export const ENTRY_TICKETS = 8;
export const ENTRY_CAPABILITIES = 16;

const BASE64URL_43 = /^[A-Za-z0-9_-]{43}$/;
const digest = (value: string): Buffer => crypto.createHash("sha256").update(value, "utf8").digest();
const generate = (): string => crypto.randomBytes(32).toString("base64url");

/** The fragment name the launch redirect carries the ticket under. */
export const CLAIM_FRAGMENT = "rdd-terminal-claim";

export class TerminalCapability {
  readonly #capabilityDigest: Buffer;
  #plaintext: string | undefined;
  #ticket: { digest: Buffer; expiresAt: number; used: boolean } | undefined;
  /** Unclaimed tickets of re-entry exchanges, oldest first. */
  #entryTickets: { digest: Buffer; expiresAt: number }[] = [];
  /** The capabilities given at re-entries, least recently verified first. The initial one is apart and never evicted. */
  readonly #entries: Buffer[] = [];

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

  /** A ticket for a re-entry exchange (Story v2.2/005): claiming it makes a NEW capability, so the earlier ones keep working. */
  issueEntryTicket(): string {
    const ticket = generate();
    this.#entryTickets.push({ digest: digest(ticket), expiresAt: this.now() + this.ticketMs });
    if (this.#entryTickets.length > ENTRY_TICKETS) this.#entryTickets.shift();
    return ticket;
  }

  #claimEntry(candidate: Buffer): string | undefined {
    const index = this.#entryTickets.findIndex((entry) => crypto.timingSafeEqual(candidate, entry.digest));
    const entry = this.#entryTickets[index];
    if (entry === undefined || this.now() > entry.expiresAt) return undefined;
    this.#entryTickets.splice(index, 1);
    const value = generate();
    this.#entries.push(digest(value));
    if (this.#entries.length > ENTRY_CAPABILITIES) this.#entries.shift();
    return value;
  }

  /**
   * Redeems a ticket: the capability's value for an unused, unexpired ticket of this instance, once. Any other candidate gets nothing
   * and consumes nothing, so a failed claim cannot spoil the user's own.
   */
  claim(candidate: string): string | undefined {
    if (!BASE64URL_43.test(candidate)) return undefined;
    const ticket = this.#ticket;
    const equal = ticket !== undefined && crypto.timingSafeEqual(digest(candidate), ticket.digest);
    if (!equal) return this.#claimEntry(digest(candidate));
    if (ticket.used || this.now() > ticket.expiresAt || this.#plaintext === undefined) return undefined;
    ticket.used = true;
    const value = this.#plaintext;
    this.#plaintext = undefined;
    return value;
  }

  /** Whether `candidate` is a capability of this instance. */
  verify(candidate: string): boolean {
    if (!BASE64URL_43.test(candidate)) return false;
    const given = digest(candidate);
    let found = -1;
    this.#entries.forEach((entry, index) => {
      if (crypto.timingSafeEqual(given, entry)) found = index;
    });
    // the one used now is the last to be given up
    if (found !== -1) this.#entries.push(...this.#entries.splice(found, 1));
    const initial = crypto.timingSafeEqual(given, this.#capabilityDigest);
    return initial || found !== -1;
  }
}
