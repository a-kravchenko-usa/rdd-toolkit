import crypto from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { gate, headerValues } from "../src/server/gate.js";
import type { GateRequest } from "../src/server/gate.js";
import { Credentials } from "../src/server/session.js";

// Story v2/002, slice 3: the request gate as a pure function (FR-016 to FR-018, FR-020, FR-023; AC-021 to AC-024, AC-027, AC-031).

const PORT = 4321;
const credentials = new Credentials();
const launch = new URL(credentials.launchAddress(PORT));
const KEY = launch.searchParams.get("key") ?? "";
const instance = { port: PORT, credentials };

afterEach(() => vi.restoreAllMocks());

function sessionOf(creds: Credentials, port: number): string {
  const value = creds.consumeLaunch(new URL(creds.launchAddress(port)).searchParams.get("key") ?? "");
  if (value === undefined) throw new Error("no session");
  return value;
}
const live = new Credentials();
const SESSION = sessionOf(live, PORT);
const sessionInstance = { port: PORT, credentials: live };
const COOKIE = `rdd-studio-${PORT}=${SESSION}`;

/** The headers of a request, given as lines `Name: value` in order, as they would arrive. */
const headers = (...lines: string[]): string[] => lines.flatMap((line) => [line.slice(0, line.indexOf(":")), line.slice(line.indexOf(":") + 1).trim()]);
const request = (lines: string[], extra: Partial<GateRequest> = {}): GateRequest => ({ method: "GET", url: "/", rawHeaders: headers(...lines), upgrade: false, ...extra });
const GOOD = [`Host: 127.0.0.1:${PORT}`, `Cookie: ${COOKIE}`];

describe("Host (FR-016, AC-021)", () => {
  it("accepts exactly the instance's loopback name and port", () => {
    expect(gate(request(GOOD), sessionInstance)).toEqual({ kind: "accept" });
  });

  it.each([
    ["absent", []],
    ["empty", ["Host: "]],
    ["another name", ["Host: localhost:4321"]],
    ["another port", ["Host: 127.0.0.1:4322"]],
    ["no port", ["Host: 127.0.0.1"]],
    ["the wildcard address", ["Host: 0.0.0.0:4321"]],
    ["a non-loopback address", ["Host: 192.168.1.5:4321"]],
    ["an IPv6 loopback", ["Host: [::1]:4321"]],
    ["a look-alike prefix", ["Host: localhost.example.net:4321"]],
    ["a look-alike suffix", ["Host: example.net.localhost:4321"]],
    ["a trailing dot", ["Host: 127.0.0.1.:4321"]],
    ["a userinfo prefix", ["Host: evil@127.0.0.1:4321"]],
    ["repeated", ["Host: 127.0.0.1:4321", "Host: 127.0.0.1:4321"]],
    ["repeated with another", ["Host: 127.0.0.1:4321", "Host: example.net"]],
    ["a name with a trailing space inside", ["Host: 127.0.0.1:4321 x"]],
  ])("refuses a Host that is %s, whatever else the request carries", (_label, lines) => {
    expect(gate(request([...lines, `Cookie: ${COOKIE}`, `Origin: http://127.0.0.1:${PORT}`]), sessionInstance)).toEqual({ kind: "refuse", status: 403 });
  });

  it("finds a repeated Host through the raw headers, whatever the case of its name", () => {
    expect(gate(request([`Host: 127.0.0.1:${PORT}`, `hOsT: 127.0.0.1:${PORT}`, `Cookie: ${COOKIE}`]), sessionInstance)).toEqual({ kind: "refuse", status: 403 });
    expect(headerValues(headers("hOsT: a", "HOST: b", "Other: c"), "host")).toEqual(["a", "b"]);
  });
});

describe("Origin (FR-017, AC-022, AC-023)", () => {
  it("accepts the instance's own origin and a plain request without an Origin", () => {
    expect(gate(request([...GOOD, `Origin: http://127.0.0.1:${PORT}`]), sessionInstance)).toEqual({ kind: "accept" });
    expect(gate(request(GOOD), sessionInstance)).toEqual({ kind: "accept" });
  });

  it("refuses the same plain request without the credential, so that omitting the Origin never grants access (C-1)", () => {
    expect(gate(request([`Host: 127.0.0.1:${PORT}`]), sessionInstance)).toEqual({ kind: "refuse", status: 403 });
  });

  it.each(["null", "http://example.net", "http://127.0.0.1:4322", "http://localhost:4321", "http://localhost:4322", "https://127.0.0.1:4321", "http://[::1]:4321", "http://10.0.0.1:4321", "http://127.0.0.1:4321/", "HTTP://127.0.0.1:4321", ""])(
    "refuses the origin %j",
    (origin) => {
      expect(gate(request([...GOOD, `Origin: ${origin}`]), sessionInstance)).toEqual({ kind: "refuse", status: 403 });
    },
  );

  it("refuses a repeated Origin, even when each value is the instance's own", () => {
    expect(gate(request([...GOOD, `Origin: http://127.0.0.1:${PORT}`, `Origin: http://127.0.0.1:${PORT}`]), sessionInstance)).toEqual({ kind: "refuse", status: 403 });
  });

  it("requires the instance's own origin for an upgrade", () => {
    expect(gate(request(GOOD, { upgrade: true }), sessionInstance)).toEqual({ kind: "refuse", status: 403 });
    expect(gate(request([...GOOD, "Origin: null"], { upgrade: true }), sessionInstance)).toEqual({ kind: "refuse", status: 403 });
    expect(gate(request([...GOOD, `Origin: http://127.0.0.1:${PORT}`], { upgrade: true }), sessionInstance)).toEqual({ kind: "accept" });
  });
});

describe("fetch metadata (defense in depth, FR-020, FR-021)", () => {
  it.each(["same-origin", "none"])("accepts Sec-Fetch-Site %s", (site) => {
    expect(gate(request([...GOOD, `Sec-Fetch-Site: ${site}`]), sessionInstance)).toEqual({ kind: "accept" });
  });

  it.each(["same-site", "cross-site", "", "SAME-ORIGIN"])("refuses Sec-Fetch-Site %j (another port of this host is same-site, so another instance's page is refused too)", (site) => {
    expect(gate(request([...GOOD, `Sec-Fetch-Site: ${site}`]), sessionInstance)).toEqual({ kind: "refuse", status: 403 });
  });

  it("refuses a repeated Sec-Fetch-Site", () => {
    expect(gate(request([...GOOD, "Sec-Fetch-Site: none", "Sec-Fetch-Site: none"]), sessionInstance)).toEqual({ kind: "refuse", status: 403 });
  });
});

describe("no request carries a body", () => {
  it.each([
    ["a Content-Length", ["Content-Length: 5"]],
    ["a malformed Content-Length", ["Content-Length: x"]],
    ["a repeated Content-Length", ["Content-Length: 0", "Content-Length: 0"]],
    ["Transfer-Encoding", ["Transfer-Encoding: chunked"]],
    ["both", ["Content-Length: 0", "Transfer-Encoding: chunked"]],
  ])("refuses %s with 413 before anything else is looked at", (_label, lines) => {
    expect(gate(request([...GOOD, ...lines]), sessionInstance)).toEqual({ kind: "refuse", status: 413 });
  });

  it("accepts an explicit zero length", () => {
    expect(gate(request([...GOOD, "Content-Length: 0"]), sessionInstance)).toEqual({ kind: "accept" });
  });

  it("answers an earlier failing check first: a wrong Host with a body is a 403, not a 413", () => {
    expect(gate(request(["Host: example.net", "Content-Length: 5"]), sessionInstance)).toEqual({ kind: "refuse", status: 403 });
  });
});

describe("the credential (FR-018, FR-019, AC-024, AC-027)", () => {
  const fresh = (): { instance: typeof instance; key: string; session: string; cookie: string } => {
    const creds = new Credentials();
    const key = new URL(creds.launchAddress(PORT)).searchParams.get("key") ?? "";
    return { instance: { port: PORT, credentials: creds }, key, session: "", cookie: "" };
  };

  it("lets the unused launch credential through /launch, once", () => {
    const { instance: inst, key } = fresh();
    const decision = gate(request([`Host: 127.0.0.1:${PORT}`], { url: `/launch?key=${key}` }), inst);
    expect(decision).toEqual({ kind: "launch", key });
    inst.credentials.consumeLaunch(key);
    expect(gate(request([`Host: 127.0.0.1:${PORT}`], { url: `/launch?key=${key}` }), inst)).toEqual({ kind: "refuse", status: 403 });
  });

  it.each([
    ["a wrong key", (key: string) => `/launch?key=${key.slice(0, -1)}${key.endsWith("A") ? "B" : "A"}`],
    ["a truncated key", (key: string) => `/launch?key=${key.slice(0, -1)}`],
    ["an extended key", (key: string) => `/launch?key=${key}x`],
    ["an empty key", () => "/launch?key="],
    ["no key", () => "/launch"],
    ["another parameter", (key: string) => `/launch?k=${key}`],
    ["an extra parameter", (key: string) => `/launch?key=${key}&x=1`],
    ["a repeated key", (key: string) => `/launch?key=${key}&key=${key}`],
    ["an encoded key", (key: string) => `/launch?key=%${(key.codePointAt(0) ?? 0).toString(16).padStart(2, "0")}${key.slice(1)}`],
    ["a fragment-like suffix", (key: string) => `/launch?key=${key}#x`],
    ["a trailing slash", (key: string) => `/launch/?key=${key}`],
  ])("refuses /launch with %s", (_label, target) => {
    const { instance: inst, key } = fresh();
    expect(gate(request([`Host: 127.0.0.1:${PORT}`], { url: target(key) }), inst)).toEqual({ kind: "refuse", status: 403 });
  });

  it("refuses /launch for a method other than GET, and for an upgrade, even with the right key", () => {
    const { instance: inst, key } = fresh();
    for (const method of ["POST", "HEAD", "OPTIONS", "PUT", "DELETE"]) expect(gate(request([`Host: 127.0.0.1:${PORT}`], { url: `/launch?key=${key}`, method }), inst)).toEqual({ kind: "refuse", status: 403 });
    expect(gate(request([`Host: 127.0.0.1:${PORT}`, `Origin: http://127.0.0.1:${PORT}`], { url: `/launch?key=${key}`, upgrade: true }), inst)).toEqual({ kind: "refuse", status: 403 });
  });

  it("refuses the launch credential in a cookie or anywhere other than /launch, and any path before the session exists", () => {
    const { instance: inst, key } = fresh();
    expect(gate(request([`Host: 127.0.0.1:${PORT}`], { url: `/?key=${key}` }), inst)).toEqual({ kind: "refuse", status: 403 });
    expect(gate(request([`Host: 127.0.0.1:${PORT}`, `Cookie: rdd-studio-${PORT}=${key}`]), inst)).toEqual({ kind: "refuse", status: 403 });
    expect(gate(request([`Host: 127.0.0.1:${PORT}`]), inst)).toEqual({ kind: "refuse", status: 403 });
  });

  it("accepts the session cookie of this instance and nothing that differs from it", () => {
    expect(gate(request(GOOD), sessionInstance)).toEqual({ kind: "accept" });
    for (const value of [SESSION.slice(0, -1), `${SESSION}x`, `${SESSION.slice(0, -1)}${SESSION.endsWith("A") ? "B" : "A"}`, "", " "]) {
      expect(gate(request([`Host: 127.0.0.1:${PORT}`, `Cookie: rdd-studio-${PORT}=${value}`]), sessionInstance)).toEqual({ kind: "refuse", status: 403 });
    }
  });

  it("accepts the session among other cookies, ignores every other cookie, and refuses a repeated own cookie", () => {
    expect(gate(request([`Host: 127.0.0.1:${PORT}`, `Cookie: a=b; ${COOKIE}; rdd-studio-9999=zzz`]), sessionInstance)).toEqual({ kind: "accept" });
    expect(gate(request([`Host: 127.0.0.1:${PORT}`, `Cookie: ${COOKIE}`, `Cookie: ${COOKIE}`]), sessionInstance)).toEqual({ kind: "refuse", status: 403 });
    expect(gate(request([`Host: 127.0.0.1:${PORT}`, `Cookie: ${COOKIE}; ${COOKIE}`]), sessionInstance)).toEqual({ kind: "refuse", status: 403 });
  });

  it("refuses another instance's session, the same value under another port's name, and an earlier instance's session on a reused port (EC-4)", () => {
    const other = new Credentials();
    const otherSession = sessionOf(other, 4322);
    expect(gate(request([`Host: 127.0.0.1:${PORT}`, `Cookie: rdd-studio-4322=${otherSession}`]), sessionInstance)).toEqual({ kind: "refuse", status: 403 });
    expect(gate(request([`Host: 127.0.0.1:${PORT}`, `Cookie: rdd-studio-${PORT}=${otherSession}`]), sessionInstance)).toEqual({ kind: "refuse", status: 403 });
    expect(gate(request([`Host: 127.0.0.1:${PORT}`, `Cookie: rdd-studio-4322=${SESSION}`]), sessionInstance)).toEqual({ kind: "refuse", status: 403 });
  });

  it("compares in constant time over digests, for the launch credential and the session", () => {
    const spy = vi.spyOn(crypto, "timingSafeEqual");
    gate(request([`Host: 127.0.0.1:${PORT}`], { url: `/launch?key=${KEY}` }), instance);
    gate(request(GOOD), sessionInstance);
    expect(spy).toHaveBeenCalledTimes(2);
    for (const call of spy.mock.calls) expect((call[0] as Buffer).length).toBe(32);
  });
});

describe("order of the checks and uniformity (FR-023, AC-031)", () => {
  it("runs Host, Origin, fetch metadata, body and credential in that order, whatever else is wrong", () => {
    const bad = ["Host: example.net", "Origin: null", "Sec-Fetch-Site: cross-site", "Content-Length: 9"];
    expect(gate(request(bad), sessionInstance)).toEqual({ kind: "refuse", status: 403 });
    expect(gate(request([`Host: 127.0.0.1:${PORT}`, ...bad.slice(1)]), sessionInstance)).toEqual({ kind: "refuse", status: 403 });
    expect(gate(request([`Host: 127.0.0.1:${PORT}`, "Sec-Fetch-Site: cross-site", "Content-Length: 9"]), sessionInstance)).toEqual({ kind: "refuse", status: 403 });
    expect(gate(request([`Host: 127.0.0.1:${PORT}`, "Content-Length: 9"]), sessionInstance)).toEqual({ kind: "refuse", status: 413 });
  });

  it("returns only 403 or 413 from a refusal, never anything that names the check that failed", () => {
    const lines = [[], ["Host: x"], [...GOOD, "Origin: null"], [...GOOD, "Sec-Fetch-Site: cross-site"], [...GOOD, "Content-Length: 1"], [`Host: 127.0.0.1:${PORT}`]];
    for (const set of lines) {
      const decision = gate(request(set), sessionInstance);
      expect(decision.kind).toBe("refuse");
      if (decision.kind === "refuse") expect([403, 413]).toContain(decision.status);
    }
  });

  it("never throws on missing parts of a request", () => {
    expect(gate({ method: undefined, url: undefined, rawHeaders: [], upgrade: false }, sessionInstance)).toEqual({ kind: "refuse", status: 403 });
    expect(gate({ method: "GET", url: undefined, rawHeaders: ["Host"], upgrade: true }, sessionInstance)).toEqual({ kind: "refuse", status: 403 });
  });
});
