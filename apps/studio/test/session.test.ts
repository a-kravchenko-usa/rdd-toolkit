import { describe, expect, it } from "vitest";
import { Credentials, cookieName, sessionCookie } from "../src/server/session.js";

// Story v2/002, slice 3: the launch credential and the session (FR-018, FR-019, FR-020, D-10; AC-025, AC-027).

const keyOf = (credentials: Credentials, port = 5000): string => new URL(credentials.launchAddress(port)).searchParams.get("key") ?? "";

describe("the launch credential (AC-025)", () => {
  it("is 256 bits of base64url, in the launch address and nowhere else", () => {
    const credentials = new Credentials();
    const address = credentials.launchAddress(5123);
    expect(address).toMatch(/^http:\/\/127\.0\.0\.1:5123\/launch\?key=[A-Za-z0-9_-]{43}$/);
    expect(Buffer.from(keyOf(credentials, 5123), "base64url")).toHaveLength(32);
    expect(JSON.stringify(Object.entries(credentials))).not.toContain(keyOf(credentials));
  });

  it("differs between launches, whatever the port, the time or the process", () => {
    const keys = Array.from({ length: 200 }, () => keyOf(new Credentials()));
    expect(new Set(keys).size).toBe(200);
    expect(keyOf(new Credentials(), 1)).not.toBe(keyOf(new Credentials(), 1));
    for (const key of keys) {
      expect(key).not.toContain(String(process.pid));
      expect(key).not.toContain(String(Date.now()).slice(0, 8));
    }
  });

  it("is not derived from anything the process knows: no two keys share a long prefix", () => {
    const keys = Array.from({ length: 100 }, () => keyOf(new Credentials()));
    const prefixes = new Set(keys.map((key) => key.slice(0, 6)));
    expect(prefixes.size).toBeGreaterThan(90);
  });
});

describe("single use and the session (AC-027)", () => {
  it("is usable once: the first use makes a session, every later use is refused", () => {
    const credentials = new Credentials();
    const key = keyOf(credentials);
    expect(credentials.matchesUnusedLaunch(key)).toBe(true);
    const session = credentials.consumeLaunch(key);
    expect(session).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(credentials.matchesUnusedLaunch(key)).toBe(false);
    expect(credentials.consumeLaunch(key)).toBeUndefined();
    expect(credentials.matchesSession(session ?? "")).toBe(true);
  });

  it("refuses a value that is not the credential and consumes nothing", () => {
    const credentials = new Credentials();
    const key = keyOf(credentials);
    for (const wrong of ["", "x", key.slice(1), `${key}x`, key.replace(/.$/, key.endsWith("A") ? "B" : "A"), "A".repeat(43)]) expect(credentials.consumeLaunch(wrong)).toBeUndefined();
    expect(credentials.matchesUnusedLaunch(key)).toBe(true);
  });

  it("has no session before the credential was used, and a session that is never the credential", () => {
    const credentials = new Credentials();
    const key = keyOf(credentials);
    expect(credentials.matchesSession(key)).toBe(false);
    const session = credentials.consumeLaunch(key) ?? "";
    expect(session).not.toBe(key);
    expect(credentials.matchesSession(key)).toBe(false);
    expect(credentials.matchesSession("")).toBe(false);
  });

  it("does not accept another instance's session", () => {
    const [a, b] = [new Credentials(), new Credentials()];
    const sessionA = a.consumeLaunch(keyOf(a)) ?? "";
    b.consumeLaunch(keyOf(b));
    expect(b.matchesSession(sessionA)).toBe(false);
  });
});

describe("the cookie (FR-019, FR-020)", () => {
  it("names the cookie by port and sets exactly HttpOnly, SameSite=Strict and Path=/", () => {
    expect(cookieName(4555)).toBe("rdd-studio-4555");
    expect(sessionCookie(4555, "value")).toBe("rdd-studio-4555=value; Path=/; HttpOnly; SameSite=Strict");
    expect(sessionCookie(4555, "value")).not.toMatch(/Domain|Max-Age|Expires|Secure/i);
  });

  it("uses a different name for every port, so that instances never overwrite each other", () => {
    expect(new Set([1, 2, 3, 65535].map(cookieName)).size).toBe(4);
  });
});
