import { afterEach, describe, expect, it } from "vitest";
import { FIXED_REFUSAL, cleanupRoots, exchange, header, parseReply, send, startInstance } from "./clients.js";
import type { TestInstance } from "./clients.js";

// Story v2/002, slice 3 (PC-1, plan §4.3.1): Node's HTTP server answers some requests by itself. None of
// those answers may reach a client before the gate has run, except the fixed refusal. These tests send
// raw bytes and assert exactly the bytes received (R-13).

const running: TestInstance[] = [];
const started = async (options: Parameters<typeof startInstance>[0] = {}): Promise<TestInstance> => {
  const instance = await startInstance(options);
  running.push(instance);
  return instance;
};
afterEach(async () => {
  for (const instance of running.splice(0)) await instance.stop("SIGINT");
  cleanupRoots();
});

const lines = (...parts: string[]): string => `${parts.join("\r\n")}\r\n\r\n`;
const noInterim = (raw: string): void => {
  expect(raw).not.toMatch(/100 Continue|HTTP\/1\.1 1\d\d/);
  expect(raw.match(/HTTP\/1\.[01] \d{3}/g)?.length ?? 0).toBeLessThanOrEqual(1);
};

describe("Expect: 100-continue", () => {
  it("never receives an interim 100 Continue: refused by the gate without a credential", async () => {
    const instance = await started();
    const raw = await exchange(instance.port, lines("POST /api/project HTTP/1.1", `Host: 127.0.0.1:${instance.port}`, "Expect: 100-continue", "Content-Length: 5", "Connection: close"));
    noInterim(raw);
    expect([403, 413]).toContain(parseReply(raw).status);
    expect(parseReply(raw).body).toBe(FIXED_REFUSAL);
  });

  it("never receives it with a valid session and a body either: the body is refused (413) and the connection closed", async () => {
    const instance = await started();
    const cookie = await instance.login();
    const raw = await exchange(instance.port, lines("POST /api/project HTTP/1.1", `Host: 127.0.0.1:${instance.port}`, `Cookie: ${cookie}`, "Expect: 100-continue", "Content-Length: 5", "Connection: close"));
    noInterim(raw);
    const reply = parseReply(raw);
    expect(reply.status).toBe(413);
    expect(reply.body).toBe(FIXED_REFUSAL);
  });

  it("never receives it with a valid session on a route that takes no body: the answer is the route's own, with no interim response", async () => {
    const instance = await started();
    const cookie = await instance.login();
    const raw = await exchange(instance.port, lines("GET / HTTP/1.1", `Host: 127.0.0.1:${instance.port}`, `Cookie: ${cookie}`, "Expect: 100-continue", "Connection: close"));
    noInterim(raw);
    expect(parseReply(raw).status).toBe(200);
  });

  it("refuses another Expect value with a 417 and the fixed refusal after the gate, and a 403 before it", async () => {
    const instance = await started();
    const cookie = await instance.login();
    const authenticated = await exchange(instance.port, lines("GET / HTTP/1.1", `Host: 127.0.0.1:${instance.port}`, `Cookie: ${cookie}`, "Expect: something-else", "Connection: close"));
    expect(parseReply(authenticated).status).toBe(417);
    expect(parseReply(authenticated).body).toBe(FIXED_REFUSAL);
    const anonymous = await exchange(instance.port, lines("GET / HTTP/1.1", `Host: 127.0.0.1:${instance.port}`, "Expect: something-else", "Connection: close"));
    expect(parseReply(anonymous).status).toBe(403);
    expect(parseReply(anonymous).body).toBe(FIXED_REFUSAL);
  });
});

describe("what Node would answer on its own", () => {
  it("answers CONNECT with the fixed 403 and closes the connection", async () => {
    const instance = await started();
    const reply = parseReply(await exchange(instance.port, lines("CONNECT example.net:443 HTTP/1.1", "Host: example.net:443")));
    expect(reply.status).toBe(403);
    expect(reply.body).toBe(FIXED_REFUSAL);
  });

  it("answers a malformed request line, a missing Host and an oversized header with the fixed body and no echo", async () => {
    const instance = await started();
    for (const [label, text, status] of [
      ["a malformed request line", lines("THIS IS NOT HTTP"), 400],
      ["a request line with a control character", lines("GET /\u0001 HTTP/1.1", `Host: 127.0.0.1:${instance.port}`), 400],
      ["a malformed header", lines("GET / HTTP/1.1", `Host: 127.0.0.1:${instance.port}`, "Bad Header Name: x"), 400],
      ["an unsupported version", lines("GET / HTTP/9.9", `Host: 127.0.0.1:${instance.port}`), 400],
      ["an oversized header", lines("GET / HTTP/1.1", `Host: 127.0.0.1:${instance.port}`, `X-Big: ${"b".repeat(10000)}`), 431],
    ] as const) {
      const reply = parseReply(await exchange(instance.port, text));
      expect(reply.status, label).toBe(status);
      expect(reply.body, label).toBe(FIXED_REFUSAL);
      expect(reply.raw, label).not.toContain("THIS IS NOT HTTP");
      expect(reply.raw, label).not.toContain("bbbb");
    }
    const noHost = parseReply(await exchange(instance.port, lines("GET / HTTP/1.1", "Connection: close")));
    expect(noHost.status).toBe(403);
    expect(noHost.body).toBe(FIXED_REFUSAL);
  });

  it("answers a request that never finishes its headers with a 408 and the fixed refusal", async () => {
    const instance = await started({ hooks: { tuning: { limits: { headersTimeout: 250, checkingInterval: 50 } } } });
    const reply = parseReply(await exchange(instance.port, `GET / HTTP/1.1\r\nHost: 127.0.0.1:${instance.port}\r\nX-Partial: `, 2500));
    expect(reply.status).toBe(408);
    expect(reply.body).toBe(FIXED_REFUSAL);
  });

  it("adds no header that names the product, its framework or a version, and every refusal has the hardening headers", async () => {
    const instance = await started();
    const reply = await send(instance.port, { host: "example.net" });
    expect(reply.status).toBe(403);
    for (const name of ["server", "x-powered-by", "via", "x-aspnet-version"]) expect(reply.headers.has(name)).toBe(false);
    expect(header(reply, "content-security-policy")).toContain("default-src 'none'");
    expect(header(reply, "content-length")).toBe(String(Buffer.byteLength(FIXED_REFUSAL)));
    expect(new Set(reply.headers.keys())).toEqual(new Set(["content-security-policy", "x-frame-options", "x-content-type-options", "referrer-policy", "cross-origin-resource-policy", "cross-origin-opener-policy", "cache-control", "content-type", "content-length", "date", "connection"]));
  });
});

describe("upgrades", () => {
  const handshake = (instance: TestInstance, cookie: string, overrides: Record<string, string | null> = {}): string => {
    const base: Record<string, string> = {
      Host: `127.0.0.1:${instance.port}`,
      Upgrade: "websocket",
      Connection: "Upgrade",
      "Sec-WebSocket-Key": "dGhlIHNhbXBsZSBub25jZQ==",
      "Sec-WebSocket-Version": "13",
      Origin: `http://127.0.0.1:${instance.port}`,
      Cookie: cookie,
    };
    const merged = { ...base, ...overrides };
    return lines("GET /api/channel HTTP/1.1", ...Object.entries(merged).filter((entry): entry is [string, string] => entry[1] !== null).map(([name, value]) => `${name}: ${value}`));
  };

  it("completes a well-formed handshake only for an authenticated client with the own origin", async () => {
    const instance = await started();
    const cookie = await instance.login();
    const raw = await exchange(instance.port, handshake(instance, cookie), 300);
    expect(raw.startsWith("HTTP/1.1 101 ")).toBe(true);
  });

  it("answers a handshake that ws would refuse with its own text with the fixed refusal, after a valid gate", async () => {
    const instance = await started();
    const cookie = await instance.login();
    for (const [label, overrides] of [
      ["a key that is not 16 bytes", { "Sec-WebSocket-Key": "c2hvcnQ=" }],
      ["no key", { "Sec-WebSocket-Key": null }],
      ["a key with bad characters", { "Sec-WebSocket-Key": "!!!!!!!!!!!!!!!!!!!!!!==" }],
      ["version 8", { "Sec-WebSocket-Version": "8" }],
      ["no version", { "Sec-WebSocket-Version": null }],
      ["an Upgrade that is not websocket (h2c)", { Upgrade: "h2c", Connection: "Upgrade, HTTP2-Settings", "HTTP2-Settings": "AAMAAABkAAQCAAAAAAIAAAAA" }],
    ] as const) {
      const raw = await exchange(instance.port, handshake(instance, cookie, overrides), 400);
      const reply = parseReply(raw);
      expect(reply.status, label).toBe(400);
      expect(reply.body, label).toBe(FIXED_REFUSAL);
      expect(raw, label).not.toMatch(/<html|Missing|Invalid|header/);
      expect(raw.startsWith("HTTP/1.1 101"), label).toBe(false);
    }
  });

  it("treats a request without Connection: Upgrade as a plain request, which the channel path answers with 426", async () => {
    const instance = await started();
    const cookie = await instance.login();
    const reply = parseReply(await exchange(instance.port, handshake(instance, cookie, { Connection: "keep-alive" }), 300));
    expect(reply.status).toBe(426);
    expect(reply.body).toBe(FIXED_REFUSAL);
  });

  it("refuses a method other than GET on the channel path, and an upgrade to another path, after a valid gate", async () => {
    const instance = await started();
    const cookie = await instance.login();
    const post = handshake(instance, cookie).replace("GET /api/channel", "POST /api/channel");
    expect(parseReply(await exchange(instance.port, post, 300)).status).toBe(400);
    const elsewhere = handshake(instance, cookie).replace("GET /api/channel", "GET /api/project");
    expect(parseReply(await exchange(instance.port, elsewhere, 300)).status).toBe(404);
  });
});

describe("keep-alive and pipelining", () => {
  it("checks every request on a connection on its own: the second of two pipelined requests without a credential is refused", async () => {
    const instance = await started();
    const cookie = await instance.login();
    const first = `GET /api/project HTTP/1.1\r\nHost: 127.0.0.1:${instance.port}\r\nCookie: ${cookie}\r\n\r\n`;
    const second = `GET /api/project HTTP/1.1\r\nHost: 127.0.0.1:${instance.port}\r\n\r\n`;
    const raw = await exchange(instance.port, first + second, 400);
    const statuses = [...raw.matchAll(/HTTP\/1\.1 (\d{3})/g)].map((match) => Number(match[1]));
    expect(statuses).toEqual([200, 403]);
  });

  it("does not remember an authenticated connection: a later request on the same connection without the session is refused", async () => {
    const instance = await started();
    const cookie = await instance.login();
    const raw = await exchange(instance.port, `GET / HTTP/1.1\r\nHost: 127.0.0.1:${instance.port}\r\nCookie: ${cookie}\r\n\r\nGET / HTTP/1.1\r\nHost: 127.0.0.1:${instance.port}\r\n\r\n`, 400);
    expect([...raw.matchAll(/HTTP\/1\.1 (\d{3})/g)].map((match) => Number(match[1]))).toEqual([200, 403]);
  });
});
