import { describe, expect, it } from "vitest";
import { TICKET_LIFETIME_MS, TerminalCapability } from "../src/server/terminal/capability.js";

// Story v2/004, slice 4 (PD-4, design A; FR-018; AC-020 issuance and transport): the capability and the claim ticket that delivers it.

const TOKEN = /^[A-Za-z0-9_-]{43}$/;

describe("the claim ticket", () => {
  it("is 256 random bits, differs every time, and is not the capability", () => {
    const first = new TerminalCapability();
    const second = new TerminalCapability();
    const a = first.issueTicket();
    const b = second.issueTicket();
    expect(a).toMatch(TOKEN);
    expect(a).not.toBe(b);
    expect(first.claim(a)).toMatch(TOKEN);
    expect(first.claim(a)).toBeUndefined();
  });

  it("delivers the capability once, for the ticket of the launch exchange only, and never again", () => {
    const capability = new TerminalCapability();
    const ticket = capability.issueTicket();
    const value = capability.claim(ticket);
    expect(value).toMatch(TOKEN);
    expect(value).not.toBe(ticket);
    expect(capability.verify(value as string)).toBe(true);
    expect(capability.claim(ticket)).toBeUndefined();
    expect(capability.verify(ticket)).toBe(false);
  });

  it("is refused after its lifetime of 30 seconds, and accepted up to it (the clock is injected)", () => {
    let now = 1_000_000;
    const early = new TerminalCapability(() => now);
    const ticket = early.issueTicket();
    now += TICKET_LIFETIME_MS;
    expect(early.claim(ticket)).toMatch(TOKEN);
    const late = new TerminalCapability(() => now);
    const lateTicket = late.issueTicket();
    now += TICKET_LIFETIME_MS + 1;
    expect(late.claim(lateTicket)).toBeUndefined();
  });

  it("is refused when it is guessed, malformed, of another instance or never issued, and a failed claim consumes nothing", () => {
    const capability = new TerminalCapability();
    const other = new TerminalCapability();
    expect(capability.claim("x".repeat(43))).toBeUndefined();
    const ticket = capability.issueTicket();
    expect(capability.claim(`${ticket.slice(0, -1)}${ticket.endsWith("A") ? "B" : "A"}`)).toBeUndefined();
    expect(capability.claim(ticket.slice(1))).toBeUndefined();
    expect(capability.claim("")).toBeUndefined();
    expect(capability.claim(other.issueTicket())).toBeUndefined();
    expect(new TerminalCapability().claim(ticket)).toBeUndefined();
    // After every failure the real ticket still works.
    expect(capability.claim(ticket)).toMatch(TOKEN);
  });

  it("issues nothing a claim could redeem before a launch exchange", () => {
    const capability = new TerminalCapability();
    expect(capability.claim("A".repeat(43))).toBeUndefined();
  });
});

describe("the capability", () => {
  it("verifies only itself: not a ticket, not another instance's, not a malformed value", () => {
    const capability = new TerminalCapability();
    const other = new TerminalCapability();
    const value = capability.claim(capability.issueTicket()) as string;
    const foreign = other.claim(other.issueTicket()) as string;
    expect(capability.verify(value)).toBe(true);
    expect(capability.verify(foreign)).toBe(false);
    expect(capability.verify("")).toBe(false);
    expect(capability.verify(value.slice(1))).toBe(false);
    expect(capability.verify(`${value}x`)).toBe(false);
  });

  it("is not verifiable by a value that was never delivered (the plaintext is not guessable before the claim)", () => {
    const capability = new TerminalCapability();
    expect(capability.verify("A".repeat(43))).toBe(false);
  });
});
