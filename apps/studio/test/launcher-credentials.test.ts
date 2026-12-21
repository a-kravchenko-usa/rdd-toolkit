import { describe, expect, it } from "vitest";
import { Credentials, ENTRY_KEYS, ENTRY_KEY_MS, SESSIONS } from "../src/server/session.js";
import { ENTRY_CAPABILITIES, ENTRY_TICKETS, TICKET_LIFETIME_MS, TerminalCapability } from "../src/server/terminal/capability.js";

// Story v2.2/005, slice 3 (PD-4; AC-014): the additive sets. The initial credential and capability behave as before (their own suites are unchanged); here the keys and tickets of a
// re-entry: single use, bounded, expiring, and never replacing what an open page holds.

const keyOf = (address: string | undefined): string => new URL(address ?? "http://x/").searchParams.get("key") ?? "";
const clock = (): { now: () => number; pass: (ms: number) => void } => {
  let at = 1_000_000;
  return { now: () => at, pass: (ms) => void (at += ms) };
};

describe("entry keys (PD-4)", () => {
  it("are accepted once, each with its own session, and leave the initial credential unused", () => {
    const credentials = new Credentials();
    const initial = keyOf(credentials.launchAddress(1));
    const first = keyOf(credentials.entryAddress(1));
    expect(first).not.toBe(initial);
    expect(credentials.isEntryKey(first)).toBe(true);
    expect(credentials.isEntryKey(initial)).toBe(false);
    const session = credentials.consumeLaunch(first) as string;
    expect(session).toBeDefined();
    expect(credentials.consumeLaunch(first)).toBeUndefined();
    expect(credentials.matchesUnusedLaunch(initial)).toBe(true);
    const other = credentials.consumeLaunch(initial) as string;
    expect(credentials.matchesSession(session)).toBe(true);
    expect(credentials.matchesSession(other)).toBe(true);
    expect(credentials.matchesSession(first)).toBe(false);
  });

  it("are at most four unused at once, and expire after 30 seconds", () => {
    const time = clock();
    const credentials = new Credentials(time.now);
    const keys = Array.from({ length: ENTRY_KEYS }, () => keyOf(credentials.entryAddress(1)));
    expect(credentials.entryAddress(1)).toBeUndefined();
    time.pass(ENTRY_KEY_MS);
    expect(credentials.matchesUnusedLaunch(keys[0] as string)).toBe(true);
    time.pass(1);
    expect(credentials.matchesUnusedLaunch(keys[0] as string)).toBe(false);
    expect(credentials.consumeLaunch(keys[1] as string)).toBeUndefined();
    expect(credentials.entryAddress(1)).toBeDefined();
  });

  it("keep sixteen sessions, giving up the oldest for the seventeenth", () => {
    const credentials = new Credentials();
    const sessions = Array.from({ length: SESSIONS + 1 }, () => credentials.consumeLaunch(keyOf(credentials.entryAddress(1))) as string);
    expect(credentials.matchesSession(sessions[0] as string)).toBe(false);
    for (const session of sessions.slice(1)) expect(credentials.matchesSession(session)).toBe(true);
  });
});

describe("re-entry tickets and capabilities (PD-4)", () => {
  it("give a new capability each time, once per ticket, and the earlier ones keep working", () => {
    const capability = new TerminalCapability();
    const initial = capability.claim(capability.issueTicket()) as string;
    const ticket = capability.issueEntryTicket();
    const second = capability.claim(ticket) as string;
    expect(second).not.toBe(initial);
    expect(capability.claim(ticket)).toBeUndefined();
    const third = capability.claim(capability.issueEntryTicket()) as string;
    for (const value of [initial, second, third]) expect(capability.verify(value)).toBe(true);
    expect(capability.verify(ticket)).toBe(false);
  });

  it("expire like the first ticket, and are at most eight waiting", () => {
    const time = clock();
    const capability = new TerminalCapability(time.now);
    const stale = capability.issueEntryTicket();
    time.pass(TICKET_LIFETIME_MS + 1);
    expect(capability.claim(stale)).toBeUndefined();
    const tickets = Array.from({ length: ENTRY_TICKETS + 1 }, () => capability.issueEntryTicket());
    expect(capability.claim(tickets[0] as string)).toBeUndefined();
    expect(capability.claim(tickets[1] as string)).toBeDefined();
  });

  it("keep sixteen, giving up the one verified least recently, and never the initial one", () => {
    const capability = new TerminalCapability();
    const initial = capability.claim(capability.issueTicket()) as string;
    const next = (): string => capability.claim(capability.issueEntryTicket()) as string;
    const given = Array.from({ length: ENTRY_CAPABILITIES }, next);
    expect(capability.verify(given[0] as string)).toBe(true);
    next();
    expect(capability.verify(given[1] as string)).toBe(false);
    expect(capability.verify(given[0] as string)).toBe(true);
    expect(capability.verify(initial)).toBe(true);
  });
});
