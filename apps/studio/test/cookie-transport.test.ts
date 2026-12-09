import { afterEach, describe, expect, it } from "vitest";
import { cleanupRoots, send, startInstance } from "./clients.js";
import type { TestInstance } from "./clients.js";

// Story v2/002, slice 3 (PC-2, plan §4.4.1): per-port cookie names prevent collisions, but cookie transport is
// not isolated across loopback ports. These tests assert both halves, so that the documented boundary is
// not hidden: a genuine instance ignores other instances' sessions, and a non-browser client that holds a
// session is accepted (the gate cannot tell it from the browser).

const running: TestInstance[] = [];
afterEach(async () => {
  for (const instance of running.splice(0)) await instance.stop("SIGINT");
  cleanupRoots();
});
const started = async (): Promise<TestInstance> => {
  const instance = await startInstance();
  running.push(instance);
  return instance;
};

describe("two instances in one browser profile (FR-020, AC-028)", () => {
  it("each accepts only its own cookie when the browser sends both, and never lets the other's value out", async () => {
    const [a, b] = [await started(), await started()];
    const [cookieA, cookieB] = [await a.login(), await b.login()];
    const valueA = cookieA.split("=")[1] ?? "";
    const valueB = cookieB.split("=")[1] ?? "";
    expect(cookieA.split("=")[0]).not.toBe(cookieB.split("=")[0]);
    const both = `Cookie: ${cookieA}; ${cookieB}`;
    for (const [instance, own, other] of [[a, valueA, valueB], [b, valueB, valueA]] as const) {
      const reply = await send(instance.port, { target: "/api/project", headers: [both, "Sec-Fetch-Site: same-origin", `Origin: http://127.0.0.1:${instance.port}`] });
      expect(reply.status).toBe(200);
      expect(reply.raw).not.toContain(other);
      expect(reply.raw).not.toContain(own);
    }
    // Presenting only the other instance's cookie, under its own name or under this one's, is refused.
    expect((await send(b.port, { target: "/api/project", headers: [`Cookie: ${cookieA}`] })).status).toBe(403);
    expect((await send(b.port, { target: "/api/project", headers: [`Cookie: rdd-studio-${b.port}=${valueA}`] })).status).toBe(403);
    expect((await send(a.port, { target: "/api/project", headers: [`Cookie: rdd-studio-${a.port}=${valueB}`] })).status).toBe(403);
  });

  it("answering a request that carries another instance's session leaves nothing of it in a refusal, a redirect or any header", async () => {
    const [a, b] = [await started(), await started()];
    const cookieA = await a.login();
    const valueA = cookieA.split("=")[1] ?? "";
    const refused = await send(b.port, { target: "/api/project", headers: [`Cookie: ${cookieA}`] });
    const redirected = await send(b.port, { target: `/launch?key=${valueA}`, headers: [`Cookie: ${cookieA}`] });
    for (const reply of [refused, redirected]) {
      expect(reply.status).toBe(403);
      expect(reply.raw).not.toContain(valueA);
    }
  });

  it("establishing a session with one instance never touches the other's: the second instance's cookie is a different name, and reloading either does not end the other's session", async () => {
    const [a, b] = [await started(), await started()];
    const cookieA = await a.login();
    const cookieB = await b.login();
    expect((await send(a.port, { target: "/api/project", headers: [`Cookie: ${cookieA}`] })).status).toBe(200);
    expect((await send(b.port, { target: "/api/project", headers: [`Cookie: ${cookieB}`] })).status).toBe(200);
    expect((await send(a.port, { target: "/", headers: [`Cookie: ${cookieA}`] })).status).toBe(200);
    expect((await send(b.port, { target: "/api/project", headers: [`Cookie: ${cookieB}`] })).status).toBe(200);
  });
});

describe("the documented boundary of cookie transport (BR-10, plan §4.4.1)", () => {
  it("accepts a non-browser client that holds the session: with the Host and the cookie and no Origin (plain HTTP), or with the instance's own origin (WebSocket)", async () => {
    const instance = await started();
    const cookie = await instance.login();
    expect((await send(instance.port, { target: "/api/project", headers: [`Cookie: ${cookie}`] })).status).toBe(200);
    expect((await send(instance.port, { target: "/api/project", headers: [`Cookie: ${cookie}`, `Origin: http://127.0.0.1:${instance.port}`] })).status).toBe(200);
  });

  it("refuses that same request when the browser says it came from another page of this host, or from another instance's origin", async () => {
    const [a, b] = [await started(), await started()];
    const cookie = await a.login();
    expect((await send(a.port, { target: "/api/project", headers: [`Cookie: ${cookie}`, "Sec-Fetch-Site: same-site"] })).status).toBe(403);
    expect((await send(a.port, { target: "/api/project", headers: [`Cookie: ${cookie}`, `Origin: http://127.0.0.1:${b.port}`] })).status).toBe(403);
    expect((await send(a.port, { target: "/api/project", headers: [`Cookie: ${cookie}`, "Sec-Fetch-Site: cross-site", "Origin: http://example.net"] })).status).toBe(403);
  });
});
