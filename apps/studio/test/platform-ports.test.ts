import net from "node:net";
import { describe, expect, it } from "vitest";

// Story v2/002, PD-5 and EC-2: a characterization of the platform, so that a change of its behavior is noticed.
// On macOS a loopback bind succeeds beside a program that holds the same port on all interfaces, so Studio
// cannot detect such an occupant by binding; it is disclosed, not probed (a non-loopback probe is forbidden, NFR-1).

const macIt = process.platform === "darwin" ? it : it.skip;

function listen(host: string, port: number): Promise<{ server: net.Server; port: number }> {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once("error", reject);
    server.listen({ host, port, exclusive: true }, () => {
      const address = server.address();
      resolve({ server, port: typeof address === "object" && address !== null ? address.port : 0 });
    });
  });
}

const close = (server: net.Server): Promise<void> => new Promise((resolve) => server.close(() => resolve()));

describe("binding the loopback address beside another listener (macOS)", () => {
  macIt("succeeds beside a listener on all IPv4 interfaces (the documented, undetectable case)", async () => {
    const wildcard = await listen("0.0.0.0", 0);
    try {
      const loopback = await listen("127.0.0.1", wildcard.port);
      expect(loopback.port).toBe(wildcard.port);
      await close(loopback.server);
    } finally {
      await close(wildcard.server);
    }
  });

  macIt("succeeds beside a listener on all IPv6 interfaces", async () => {
    const wildcard = await listen("::", 0);
    try {
      const loopback = await listen("127.0.0.1", wildcard.port);
      expect(loopback.port).toBe(wildcard.port);
      await close(loopback.server);
    } finally {
      await close(wildcard.server);
    }
  });

  macIt("fails with EADDRINUSE only beside a listener on the same loopback address", async () => {
    const first = await listen("127.0.0.1", 0);
    try {
      await expect(listen("127.0.0.1", first.port)).rejects.toMatchObject({ code: "EADDRINUSE" });
    } finally {
      await close(first.server);
    }
  });
});

// Story v2.2/004 (FR-004, "Words"): on Linux a listener on all interfaces holds the loopback address too, so the occupant IS detected by binding.
const linuxIt = process.platform === "linux" ? it : it.skip;

describe("binding the loopback address beside another listener (Linux)", () => {
  linuxIt("fails with EADDRINUSE beside a listener on all IPv4 interfaces, so such a port is refused", async () => {
    const wildcard = await listen("0.0.0.0", 0);
    try {
      await expect(listen("127.0.0.1", wildcard.port)).rejects.toMatchObject({ code: "EADDRINUSE" });
    } finally {
      await close(wildcard.server);
    }
  });

  linuxIt("fails with EADDRINUSE beside a listener on the same loopback address, and succeeds on a free port", async () => {
    const first = await listen("127.0.0.1", 0);
    try {
      await expect(listen("127.0.0.1", first.port)).rejects.toMatchObject({ code: "EADDRINUSE" });
    } finally {
      await close(first.server);
    }
    const free = await listen("127.0.0.1", 0);
    await close(free.server);
  });
});
