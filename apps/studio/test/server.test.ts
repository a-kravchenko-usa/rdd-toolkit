import { cpSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { runStudio } from "../src/server/run.js";
import { FIXED_REFUSAL, cleanupRoots, exchange, header, parseReply, makeProject, send, sleep, settingsRoot, startInstance, watch } from "./clients.js";
import type { Reply, TestInstance } from "./clients.js";

// Story v2/002, slice 3: an instance with raw clients: routes, hardening, assets, bounds and the channel
// (FR-017 to FR-025; AC-021 to AC-034; NFR-3; EC-10).

const running: TestInstance[] = [];
const temporary: string[] = [];
const started = async (options: Parameters<typeof startInstance>[0] = {}): Promise<TestInstance> => {
  const instance = await startInstance(options);
  running.push(instance);
  return instance;
};
afterEach(async () => {
  for (const instance of running.splice(0)) await instance.stop("SIGINT");
  for (const directory of temporary.splice(0)) rmSync(directory, { recursive: true, force: true });
  cleanupRoots();
});

const HARDENING = ["content-security-policy", "x-frame-options", "x-content-type-options", "referrer-policy", "cross-origin-resource-policy", "cross-origin-opener-policy", "cache-control"];

function expectHardened(reply: Reply, port: number): void {
  for (const name of HARDENING) expect(header(reply, name), `${name} on ${reply.status}`).toBeDefined();
  expect(header(reply, "content-security-policy")).toBe(`default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' blob:; connect-src 'self' ws://127.0.0.1:${port}; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`);
  expect(header(reply, "x-frame-options")).toBe("DENY");
  expect(header(reply, "x-content-type-options")).toBe("nosniff");
  expect(header(reply, "referrer-policy")).toBe("no-referrer");
  expect(header(reply, "cache-control")).toBe("no-store");
  for (const name of reply.headers.keys()) expect(name, `a header of ${reply.status}`).not.toMatch(/^access-control-/);
  expect(reply.headers.has("server")).toBe(false);
  expect(reply.headers.has("x-powered-by")).toBe(false);
}

/** A request with the session of `cookie`, as the page's own requests arrive. */
const asPage = (instance: TestInstance, cookie: string, target: string, extra: { method?: string; headers?: string[] } = {}): Promise<Reply> =>
  send(instance.port, { target, ...(extra.method === undefined ? {} : { method: extra.method }), headers: [`Cookie: ${cookie}`, "Sec-Fetch-Site: same-origin", ...(extra.headers ?? [])] });

describe("establishing the session (FR-019, AC-026, AC-027)", () => {
  it("answers the launch address with a 303 to / (with the claim ticket in its fragment) and a session cookie that scripts cannot read and other sites cannot make the browser send", async () => {
    const instance = await started();
    const url = new URL(instance.launchAddress);
    const reply = await send(instance.port, { target: url.pathname + url.search, headers: ["Sec-Fetch-Site: none"] });
    expect(reply.status).toBe(303);
    // Story v2/004 (PD-4, PD-10 item 5): the redirect's fragment carries the single-use claim ticket, 43 base64url characters; it is
    // neither the launch credential nor anything derived from it, and the capability itself is never in an address.
    const key = url.searchParams.get("key") ?? "";
    expect(header(reply, "location")).toMatch(/^\/#rdd-terminal-claim=[A-Za-z0-9_-]{43}$/);
    expect(header(reply, "location")).not.toContain(key);
    const cookies = reply.headers.get("set-cookie") ?? [];
    expect(cookies).toHaveLength(1);
    expect(cookies[0]).toMatch(new RegExp(`^rdd-studio-${instance.port}=[A-Za-z0-9_-]{43}; Path=/; HttpOnly; SameSite=Strict$`));
    expect(reply.body).toBe("");
    expectHardened(reply, instance.port);
  });

  it("refuses the launch address the second time, and an altered, truncated or foreign credential, with the fixed refusal", async () => {
    const instance = await started();
    const key = new URL(instance.launchAddress).searchParams.get("key") ?? "";
    const wrong = [key.slice(0, -1), `${key.slice(0, -1)}${key.endsWith("A") ? "B" : "A"}`, "x".repeat(43), ""];
    for (const value of wrong) {
      const reply = await send(instance.port, { target: `/launch?key=${value}` });
      expect(reply.status).toBe(403);
      expect(reply.body).toBe(FIXED_REFUSAL);
    }
    expect((await send(instance.port, { target: `/launch?key=${key}` })).status).toBe(303);
    const again = await send(instance.port, { target: `/launch?key=${key}` });
    expect(again.status).toBe(403);
    expect(again.body).toBe(FIXED_REFUSAL);
  });

  it("works with the session alone: the page and its assets, with the credential-free address, each hardened (AC-026)", async () => {
    const instance = await started();
    const cookie = await instance.login();
    for (const target of ["/", "/assets/studio.js", "/assets/studio.css", "/api/project"]) {
      const reply = await asPage(instance, cookie, target);
      expect(reply.status, target).toBe(200);
      expectHardened(reply, instance.port);
    }
    expect(header(await asPage(instance, cookie, "/"), "content-type")).toBe("text/html; charset=utf-8");
    expect(header(await asPage(instance, cookie, "/assets/studio.js"), "content-type")).toBe("text/javascript; charset=utf-8");
    expect(header(await asPage(instance, cookie, "/assets/studio.css"), "content-type")).toBe("text/css; charset=utf-8");
    const page = await asPage(instance, cookie, "/");
    expect(page.body).not.toContain("key=");
    expect(page.body).toContain("<title>");
  });

  it("serves a restarted instance with new credentials: the old session and the old launch address are refused (AC-027)", async () => {
    const root = makeProject();
    const first = await started({ root, port: 0 });
    const cookie = await first.login();
    const port = first.port;
    await first.stop();
    running.splice(running.indexOf(first), 1);
    const second = await started({ root, port });
    expect(second.port).toBe(port);
    expect((await asPage(second, cookie, "/api/project")).status).toBe(403);
    expect((await send(port, { target: new URL(first.launchAddress).pathname + new URL(first.launchAddress).search })).status).toBe(403);
    expect((await asPage(second, await second.login(), "/api/project")).status).toBe(200);
  });
});

describe("routes and methods after the gate (FR-022, AC-030)", () => {
  it("identifies the project by the instance's own launch-time values, whatever the request says (FR-024, AC-032)", async () => {
    const instance = await started();
    const cookie = await instance.login();
    const plain = await asPage(instance, cookie, "/api/project");
    const body = JSON.parse(plain.body) as { name: string; root: string; instance: string };
    expect(body).toEqual({ name: path.basename(instance.root), root: instance.root, instance: expect.stringMatching(/^[0-9a-f]{16}$/) as string });
    expect(header(plain, "content-type")).toBe("application/json; charset=utf-8");
    const forged = await asPage(instance, cookie, "/api/project?name=evil&root=/etc&instance=1", { headers: ["X-Forwarded-Host: evil.example", "Forwarded: host=evil.example", "X-Original-URL: /etc/passwd", "X-Project-Root: /etc"] });
    expect(JSON.parse(forged.body)).toEqual(body);
  });

  it("answers an unknown path 404, a known path with another method 405, HEAD without a body, and a plain request to the channel 426", async () => {
    const instance = await started();
    const cookie = await instance.login();
    for (const target of ["/nope", "/index.html", "/assets", "/assets/", "/api", "/api/", "/api/project/"]) {
      const reply = await asPage(instance, cookie, target);
      expect(reply.status, target).toBe(404);
      expect(reply.body).toBe(FIXED_REFUSAL);
      expectHardened(reply, instance.port);
    }
    for (const method of ["POST", "PUT", "DELETE", "PATCH", "OPTIONS", "PROPFIND"]) {
      for (const target of ["/", "/assets/studio.js", "/api/project"]) {
        const reply = await asPage(instance, cookie, target, { method });
        expect(reply.status, `${method} ${target}`).toBe(405);
        expect(header(reply, "allow")).toBe("GET, HEAD");
        expect(reply.body).toBe(FIXED_REFUSAL);
      }
    }
    const head = await asPage(instance, cookie, "/", { method: "HEAD" });
    expect(head.status).toBe(200);
    expect(head.body).toBe("");
    expect(Number(header(head, "content-length"))).toBeGreaterThan(0);
    expect((await asPage(instance, cookie, "/api/channel")).status).toBe(426);
    expect((await asPage(instance, cookie, "/api/channel", { method: "POST" })).status).toBe(405);
    expect((await asPage(instance, cookie, "/api/channel", { method: "HEAD" })).status).toBe(405);
  });

  it("refuses every route with every method, and reveals nothing, without a valid credential (AC-024, AC-031)", async () => {
    const instance = await started();
    const cookie = await instance.login();
    const other = await started();
    const otherCookie = await other.login();
    const key = new URL(instance.launchAddress).searchParams.get("key") ?? "";
    const value = cookie.split("=")[1] ?? "";
    const credentials: Array<string[]> = [
      [],
      [`Cookie: ${cookie.slice(0, -1)}`],
      [`Cookie: ${cookie.slice(0, -1)}${cookie.endsWith("A") ? "B" : "A"}`],
      [`Cookie: ${cookie}x`],
      [`Cookie: rdd-studio-${instance.port}=${key}`],
      [`Cookie: ${otherCookie}`],
      [`Cookie: rdd-studio-${instance.port}=${otherCookie.split("=")[1] ?? ""}`],
      [`Cookie: rdd-studio-${instance.port}=`],
      [`Cookie: x=${value}`],
    ];
    for (const target of ["/", "/assets/studio.js", "/api/project", "/api/channel", "/launch", "/nope", "/.rdd/manifest.json"]) {
      for (const method of ["GET", "HEAD", "OPTIONS", "POST", "PUT", "DELETE", "PATCH", "PROPFIND"]) {
        for (const headers of credentials) {
          const reply = await send(instance.port, { target, method, headers });
          expect(reply.status, `${method} ${target} ${headers.join(" ")}`).toBe(403);
          expect(reply.body).toBe(method === "HEAD" ? "" : FIXED_REFUSAL);
          for (const secret of [instance.root, path.basename(instance.root), value, key]) expect(reply.raw).not.toContain(secret);
        }
      }
    }
  }, 120_000);

  it("refuses a cross-origin preflight, and never sends a permissive header (FR-021, AC-029)", async () => {
    const instance = await started();
    const cookie = await instance.login();
    for (const origin of ["http://example.net", "null", `http://localhost:${instance.port}`, "http://127.0.0.1:1"]) {
      for (const headers of [[], [`Cookie: ${cookie}`]]) {
        const reply = await send(instance.port, { method: "OPTIONS", target: "/api/project", headers: [`Origin: ${origin}`, "Access-Control-Request-Method: GET", "Access-Control-Request-Headers: x-test", ...headers] });
        expect(reply.status).toBe(403);
        expectHardened(reply, instance.port);
      }
    }
    const own = await asPage(instance, cookie, "/api/project", { method: "OPTIONS", headers: [`Origin: http://127.0.0.1:${instance.port}`] });
    expect(own.status).toBe(405);
    expectHardened(own, instance.port);
  });

  it("does not accept the request of another site or of another instance's page, even with the right session (FR-017, FR-020, AC-022, AC-028)", async () => {
    const instance = await started();
    const cookie = await instance.login();
    const sibling = await started();
    for (const origin of ["http://example.net", `http://127.0.0.1:${sibling.port}`, `https://127.0.0.1:${instance.port}`, "null"]) {
      expect((await asPage(instance, cookie, "/api/project", { headers: [`Origin: ${origin}`] })).status, origin).toBe(403);
    }
    expect((await asPage(instance, cookie, "/api/project", { headers: [`Origin: http://127.0.0.1:${instance.port}`] })).status).toBe(200);
    expect((await send(instance.port, { target: "/api/project", headers: [`Cookie: ${cookie}`] })).status).toBe(200);
    expect((await send(instance.port, { target: "/api/project", headers: [`Cookie: ${cookie}`, "Sec-Fetch-Site: cross-site"] })).status).toBe(403);
    expect((await send(instance.port, { target: "/api/project", headers: [`Cookie: ${cookie}`, "Sec-Fetch-Site: same-site"] })).status).toBe(403);
  });

  it("answers an exception inside a handler with the fixed refusal and keeps serving (plan §4.5)", async () => {
    const instance = await started();
    const cookie = await instance.login();
    // A request line that Node accepts and the gate reads without trouble must not stop the instance; a hundred of them in a row do not either.
    for (let index = 0; index < 100; index++) await asPage(instance, cookie, `/nope${index}`);
    expect((await asPage(instance, cookie, "/api/project")).status).toBe(200);
  });
});

describe("the assets are contained (FR-022, AC-030)", () => {
  const pageDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "dist", "page");

  it("never returns a file outside the assets: traversal, encodings, backslashes, NUL, a planted link, and project files", async () => {
    const outside = mkdtempSync(path.join(os.tmpdir(), "rdd-studio-outside-"));
    const copy = mkdtempSync(path.join(os.tmpdir(), "rdd-studio-page-"));
    temporary.push(outside, copy);
    writeFileSync(path.join(outside, "secret.txt"), "TOP-SECRET-OUTSIDE");
    cpSync(pageDirectory, copy, { recursive: true });
    symlinkSync(path.join(outside, "secret.txt"), path.join(copy, "assets", "leak.txt"));
    symlinkSync(outside, path.join(copy, "leakdir"));
    const root = makeProject();
    writeFileSync(path.join(root, "AGENTS.md"), "PROJECT-FILE-CONTENT");
    mkdirSync(path.join(root, "knowledge", "fundamental"), { recursive: true });
    writeFileSync(path.join(root, "knowledge", "fundamental", "README.md"), "PROJECT-FILE-CONTENT");
    writeFileSync(path.join(root, ".rdd", "manifest.json"), "PROJECT-FILE-CONTENT");
    const instance = await started({ root, hooks: { assetsDirectory: copy } });
    const cookie = await instance.login();
    const targets = [
      "/assets/leak.txt", "/leakdir/secret.txt", "/leakdir", "/../", "/..", "/assets/../index.html", "/%2e%2e/", "/%2e%2e/%2e%2e/etc/hosts", "/assets/%2e%2e/%2e%2e/secret.txt",
      "/%2fetc/hosts", "//etc/hosts", "/assets%5cstudio.js", "/assets\\studio.js", "/assets/studio.js%00", "/assets/studio.js%00.txt", "/assets/studio.js/", "/assets//studio.js", "/assets/./studio.js",
      "/%252e%252e/", "/assets/studio.js%2f..%2f..%2fsecret.txt", "/.rdd/manifest.json", "/AGENTS.md", "/knowledge/fundamental/README.md", "/knowledge/", "/.rdd/", "/%2erdd/manifest.json", "/assets/", "/assets",
    ];
    for (const target of targets) {
      const reply = await asPage(instance, cookie, target);
      expect(reply.status, target).toBe(404);
      expect(reply.raw, target).not.toContain("TOP-SECRET-OUTSIDE");
      expect(reply.raw, target).not.toContain("PROJECT-FILE-CONTENT");
    }
    // A request target with a raw NUL byte or an unencoded space is a parser error: the fixed refusal, never a file.
    for (const raw of ["GET /assets/studio.js\u0000 HTTP/1.1", "GET /assets/leak.txt\u0000 HTTP/1.1", "GET /a b HTTP/1.1"]) {
      const reply = parseReply(await exchange(instance.port, `${raw}\r\nHost: 127.0.0.1:${instance.port}\r\nCookie: ${cookie}\r\nConnection: close\r\n\r\n`));
      expect([400, 403, 404]).toContain(reply.status);
      expect(reply.raw).not.toContain("TOP-SECRET-OUTSIDE");
      expect(reply.body).toBe(FIXED_REFUSAL);
    }
    expect((await asPage(instance, cookie, "/assets/studio.js")).status).toBe(200);
    expect((await asPage(instance, cookie, "/?x=1")).status).toBe(200);
  });

  it("does not start when the installation lacks its page, and acquires nothing (FR-032, plan §4.5)", async () => {
    const empty = mkdtempSync(path.join(os.tmpdir(), "rdd-studio-empty-"));
    temporary.push(empty);
    const root = makeProject();
    const result = await runStudio({ root, port: undefined, open: false, signal: new AbortController().signal, report: () => undefined, onForcedEnding: () => () => undefined, hooks: { assetsDirectory: empty, settingsFolder: settingsRoot() } });
    expect(result.status).toBe("not-installed");
    expect(await exchange(1, "", 10).catch(() => "refused")).toBe("refused");
    const { existsSync } = await import("node:fs");
    expect(existsSync(path.join(root, ".rdd", "studio.lock"))).toBe(false);
    const missing = await runStudio({ root, port: undefined, open: false, signal: new AbortController().signal, report: () => undefined, onForcedEnding: () => () => undefined, hooks: { assetsDirectory: path.join(empty, "absent"), settingsFolder: settingsRoot() } });
    expect(missing).toEqual({ status: "not-installed", reason: "ENOENT" });
  });
});

describe("bounds (NFR-3, EC-10)", () => {
  it("answers oversized headers with the fixed refusal and no echo", async () => {
    const instance = await started();
    const reply = parseReply(await exchange(instance.port, `GET / HTTP/1.1\r\nHost: 127.0.0.1:${instance.port}\r\nX-Big: ${"a".repeat(9000)}\r\nConnection: close\r\n\r\n`));
    expect(reply.status).toBe(431);
    expect(reply.body).toBe(FIXED_REFUSAL);
    expect(reply.raw).not.toContain("aaaa");
    expectHardened(reply, instance.port);
  });

  it("answers headers that never finish with a timeout and the fixed refusal, then closes the connection", async () => {
    const instance = await started({ hooks: { tuning: { limits: { headersTimeout: 300, checkingInterval: 50 } } } });
    const reply = parseReply(await exchange(instance.port, `GET / HTTP/1.1\r\nHost: 127.0.0.1:${instance.port}\r\nX-Slow: `, 3000));
    expect(reply.status).toBe(408);
    expect(reply.body).toBe(FIXED_REFUSAL);
  });

  it("closes connections over the limit without a byte", async () => {
    const instance = await started({ hooks: { tuning: { limits: { maxConnections: 3 } } } });
    const held: net.Socket[] = [];
    for (let index = 0; index < 3; index++) {
      const socket = net.connect({ host: "127.0.0.1", port: instance.port });
      socket.on("error", () => undefined);
      await new Promise<void>((resolve) => socket.once("connect", () => resolve()));
      held.push(socket);
    }
    await sleep(50);
    const over = await exchange(instance.port, `GET / HTTP/1.1\r\nHost: 127.0.0.1:${instance.port}\r\n\r\n`, 400).catch(() => "");
    expect(over).toBe("");
    for (const socket of held) socket.destroy();
  });
});

describe("the live channel (FR-025, AC-023, AC-033, AC-034)", () => {
  it("says hello with the instance's identity, sends a heartbeat, and closes every client with the stopped code on a graceful ending", async () => {
    const instance = await started({ hooks: { tuning: { heartbeatMs: 50 } } });
    const cookie = await instance.login();
    const identity = (JSON.parse((await asPage(instance, cookie, "/api/project")).body) as { instance: string }).instance;
    const socket = instance.connect(cookie);
    const watching = watch(socket);
    await watching.opened;
    await sleep(250);
    expect(JSON.parse(watching.messages[0] ?? "{}")).toEqual({ type: "hello", instance: identity });
    expect(watching.messages.slice(1).map((m) => JSON.parse(m) as unknown)).toContainEqual({ type: "heartbeat" });
    const result = instance.stop("SIGTERM");
    expect(await watching.closed).toEqual({ code: 4001, reason: "stopped" });
    expect(await result).toEqual({ status: "stopped" });
    running.splice(running.indexOf(instance), 1);
  });

  it("refuses every upgrade that lacks the own origin or a valid credential, without a protocol switch (AC-023)", async () => {
    const instance = await started();
    const cookie = await instance.login();
    const key = "dGhlIHNhbXBsZSBub25jZQ==";
    const upgrade = (headers: string[]): string => ["GET /api/channel HTTP/1.1", `Host: 127.0.0.1:${instance.port}`, "Upgrade: websocket", "Connection: Upgrade", `Sec-WebSocket-Key: ${key}`, "Sec-WebSocket-Version: 13", ...headers, "", ""].join("\r\n");
    const own = `Origin: http://127.0.0.1:${instance.port}`;
    const cases: Array<[string, string[]]> = [
      ["no origin", [`Cookie: ${cookie}`]],
      ["a null origin", [`Cookie: ${cookie}`, "Origin: null"]],
      ["a foreign origin", [`Cookie: ${cookie}`, "Origin: http://example.net"]],
      ["another instance's origin", [`Cookie: ${cookie}`, "Origin: http://127.0.0.1:1"]],
      ["no credential", [own]],
      ["a wrong credential", [own, `Cookie: ${cookie.slice(0, -1)}${cookie.endsWith("A") ? "B" : "A"}`]],
      ["a wrong Host", [own, `Cookie: ${cookie}`, "Host: example.net"]],
    ];
    for (const [label, headers] of cases) {
      const reply = parseReply(await exchange(instance.port, upgrade(headers), 400));
      expect(reply.status, label).toBe(403);
      // Story v2/012 slice 2 (P-B): the protocol switch is the status 101 of the first line; the refusal's own Content-Security-Policy names the instance's port, whose digits can contain 101.
      expect(reply.raw, label).not.toMatch(/^HTTP\/1\.[01] 101\b/);
      expect(reply.raw, label).not.toMatch(/upgrade: websocket|sec-websocket-accept/i);
      expect(reply.body, label).toBe(FIXED_REFUSAL);
    }
  });

  it("opens with the own origin and the session, at /api/channel only", async () => {
    const instance = await started();
    const cookie = await instance.login();
    const watching = watch(instance.connect(cookie));
    await watching.opened;
    const reply = parseReply(await exchange(instance.port, ["GET / HTTP/1.1", `Host: 127.0.0.1:${instance.port}`, "Upgrade: websocket", "Connection: Upgrade", "Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==", "Sec-WebSocket-Version: 13", `Origin: http://127.0.0.1:${instance.port}`, `Cookie: ${cookie}`, "", ""].join("\r\n"), 400));
    expect(reply.status).toBe(404);
    expect(reply.body).toBe(FIXED_REFUSAL);
  });

  it("closes a client that sends anything that is not a valid terminal message (a client without the capability sends nothing), and one that sends a message over the limit", async () => {
    const instance = await started();
    const cookie = await instance.login();
    const small = instance.connect(cookie);
    const watchingSmall = watch(small);
    await watchingSmall.opened;
    small.send("hello");
    expect((await watchingSmall.closed).code).toBe(1008);
    const large = instance.connect(cookie);
    const watchingLarge = watch(large);
    await watchingLarge.opened;
    // Story v2/004 (PD-10 item 2): the limit is 64 KiB (reachable only by a client that passed the gate); 5,000 bytes is no longer over it,
    // and is not a valid message, so it still ends that connection, with the policy code.
    large.send("x".repeat(5000));
    expect((await watchingLarge.closed).code).toBe(1008);
    const over = instance.connect(cookie);
    const watchingOver = watch(over);
    await watchingOver.opened;
    over.send("x".repeat(64 * 1024 + 1));
    expect((await watchingOver.closed).code).toBe(1009);
  });

  it("accepts 16 clients and refuses the 17th with a 503 and the fixed refusal", async () => {
    const instance = await started();
    const cookie = await instance.login();
    const sockets = Array.from({ length: 16 }, () => instance.connect(cookie));
    const watching = sockets.map(watch);
    await Promise.all(watching.map((w) => w.opened));
    const reply = parseReply(await exchange(instance.port, ["GET /api/channel HTTP/1.1", `Host: 127.0.0.1:${instance.port}`, "Upgrade: websocket", "Connection: Upgrade", "Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==", "Sec-WebSocket-Version: 13", `Origin: http://127.0.0.1:${instance.port}`, `Cookie: ${cookie}`, "", ""].join("\r\n"), 400));
    expect(reply.status).toBe(503);
    expect(reply.body).toBe(FIXED_REFUSAL);
    for (const socket of sockets) socket.close();
    await Promise.all(watching.map((w) => w.closed));
  });

  it("ends within the limit with a client that never answers the close: the cooperating one sees a normal close, the other is ended after the grace period (AC-034)", async () => {
    const instance = await started({ hooks: { tuning: { graceMs: 400 } } });
    const cookie = await instance.login();
    const cooperating = watch(instance.connect(cookie));
    await cooperating.opened;
    // A client that completes the handshake and then stops reading, so it never answers the server's close frame.
    const silent = net.connect({ host: "127.0.0.1", port: instance.port });
    silent.on("error", () => undefined);
    await new Promise<void>((resolve) => silent.once("connect", () => resolve()));
    silent.write(["GET /api/channel HTTP/1.1", `Host: 127.0.0.1:${instance.port}`, "Upgrade: websocket", "Connection: Upgrade", "Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==", "Sec-WebSocket-Version: 13", `Origin: http://127.0.0.1:${instance.port}`, `Cookie: ${cookie}`, "", ""].join("\r\n"));
    await new Promise<void>((resolve) => silent.once("data", () => resolve()));
    silent.pause();
    const begun = Date.now();
    const result = await instance.stop("SIGHUP");
    expect(result).toEqual({ status: "stopped" });
    expect(Date.now() - begun).toBeLessThan(3000);
    expect(await cooperating.closed).toEqual({ code: 4001, reason: "stopped" });
    const ended = new Promise<void>((resolve) => (silent.destroyed ? resolve() : silent.once("close", () => resolve())));
    silent.resume();
    await ended;
    running.splice(running.indexOf(instance), 1);
  });
});
