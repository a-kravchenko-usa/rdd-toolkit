import { describe, expect, it } from "vitest";
import { CAPABILITY_KEY, CLAIM_FRAGMENT, forgetCapability, loadCapability, saveCapability, takeClaimTicket } from "../../src/page/terminal/capability-store";
import type { BrowserEnvironment } from "../../src/page/terminal/capability-store";

// Story v2/004, slice 7 (FR-018, D-7, PD-4; AC-020 page side): issuance on the page (the ticket leaves the address first and is never stored), storage (one
// key, this origin's web storage) and reconnect behavior (a reload, a second window, another instance, nothing stored).

const TICKET = "T".repeat(43);
const CAPABILITY = "C".repeat(43);

function fake(options: { hash?: string; storage?: boolean } = {}) {
  const calls: string[] = [];
  const data = new Map<string, string>();
  let hash = options.hash ?? "";
  const env: BrowserEnvironment = {
    hash: () => hash,
    replaceAddress: (path) => {
      calls.push(`replace ${path}`);
      hash = "";
    },
    currentPath: () => "/some/path?q=1",
    storage: () => (options.storage === false ? undefined : { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => void data.set(key, value), removeItem: (key) => void data.delete(key) }),
  };
  return { env, data, calls, hash: () => hash };
}

describe("issuance on the page: the ticket (PD-4)", () => {
  it("reads the claim ticket from the fragment and removes the fragment from the address, keeping the path and query", () => {
    const page = fake({ hash: `#${CLAIM_FRAGMENT}=${TICKET}` });
    expect(takeClaimTicket(page.env)).toBe(TICKET);
    expect(page.calls).toEqual(["replace /some/path?q=1"]);
    expect(page.hash()).toBe("");
  });

  it("removes any other fragment from the address too, and returns nothing for a ticket that is not well formed", () => {
    for (const hash of [`#${CLAIM_FRAGMENT}=short`, `#${CLAIM_FRAGMENT}=${TICKET}x`, `#other=${TICKET}`, "#x", `#${CLAIM_FRAGMENT}=`]) {
      const page = fake({ hash });
      expect(takeClaimTicket(page.env), hash).toBeUndefined();
      expect(page.calls, hash).toEqual(["replace /some/path?q=1"]);
    }
  });

  it("does nothing when there is no fragment, and never stores the ticket", () => {
    const page = fake();
    expect(takeClaimTicket(page.env)).toBeUndefined();
    expect(page.calls).toEqual([]);
    const withTicket = fake({ hash: `#${CLAIM_FRAGMENT}=${TICKET}` });
    takeClaimTicket(withTicket.env);
    expect([...withTicket.data.values()].join("")).not.toContain(TICKET);
  });
});

describe("storage and reconnect: the capability", () => {
  it("keeps the capability under one key as {instance, value}, and gives it back for the same instance, as a reload or a second window needs", () => {
    const page = fake();
    expect(saveCapability(page.env, "inst-1", CAPABILITY)).toBe(true);
    expect([...page.data.keys()]).toEqual([CAPABILITY_KEY]);
    expect(CAPABILITY_KEY).toBe("rdd-studio-terminal");
    expect(JSON.parse(page.data.get(CAPABILITY_KEY) ?? "")).toEqual({ instance: "inst-1", value: CAPABILITY });
    expect(loadCapability(page.env, "inst-1")).toBe(CAPABILITY);
  });

  it("removes a value of another instance (a reused port) and gives nothing", () => {
    const page = fake();
    saveCapability(page.env, "old-instance", CAPABILITY);
    expect(loadCapability(page.env, "new-instance")).toBeUndefined();
    expect(page.data.size).toBe(0);
  });

  it("gives nothing for nothing stored, an unreadable value or a malformed capability, and removes what is unusable", () => {
    const page = fake();
    expect(loadCapability(page.env, "i")).toBeUndefined();
    page.data.set(CAPABILITY_KEY, "not json");
    expect(loadCapability(page.env, "i")).toBeUndefined();
    page.data.set(CAPABILITY_KEY, JSON.stringify({ instance: "i", value: "short" }));
    expect(loadCapability(page.env, "i")).toBeUndefined();
    expect(page.data.size).toBe(0);
  });

  it("forgets the capability when the instance stopped or refused it", () => {
    const page = fake();
    saveCapability(page.env, "i", CAPABILITY);
    forgetCapability(page.env);
    expect(loadCapability(page.env, "i")).toBeUndefined();
  });

  it("copes with a browser that offers no storage: nothing is kept and terminals need a restart", () => {
    const page = fake({ storage: false });
    expect(saveCapability(page.env, "i", CAPABILITY)).toBe(false);
    expect(loadCapability(page.env, "i")).toBeUndefined();
    expect(() => forgetCapability(page.env)).not.toThrow();
  });
});
