import http from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it } from "vitest";
import { ownerOfPeer, peerCheckAvailable, readKernelTable } from "../src/server/peer.js";

// Story v2.2/004, slice 4 (plan §3, L-4, AC-003): whose connection it is, read from the kernel's connection tables. The text of the tables is injected for the
// forms and the refusals; one test reads the real tables of a real connection (Linux only).

const HEADER = "  sl  local_address rem_address   st tx_queue rx_queue tr tm->when retrnsmt   uid  timeout inode\n";
const row = (local: string, remote: string, uid: number): string => `   0: ${local} ${remote} 01 00000000:00000000 00:00000000 00000000  ${String(uid).padStart(5, " ")}        0 12345 1 0000000000000000 20 4 30 10 -1\n`;
const hex = (port: number): string => port.toString(16).toUpperCase().padStart(4, "0");
const V4 = "0100007F";
const V6_MAPPED = "0000000000000000FFFF00000100007F";
const request = (clientPort: number | undefined, serverPort: number | undefined): Parameters<typeof ownerOfPeer>[0] => ({ socket: { remotePort: clientPort, localPort: serverPort } as never });
const tables = (v4: string | undefined, v6: string | undefined) => (table: string): string | undefined => (table.endsWith("tcp6") ? v6 : v4);

describe("the owner of the client of a loopback connection", () => {
  it("is the user of the row whose local port is the client's and whose remote port is the server's, for an IPv4 connection", () => {
    const read = tables(HEADER + row(`${V4}:${hex(40000)}`, `${V4}:${hex(5000)}`, 1000) + row(`${V4}:${hex(5000)}`, `${V4}:${hex(40000)}`, 1234), HEADER);
    expect(ownerOfPeer(request(40000, 5000), 1000, read)).toBe("own");
    expect(ownerOfPeer(request(40000, 5000), 2000, read)).toBe("other");
  });

  it("finds an IPv4 connection of a dual-stack client in the second table (IPv4-mapped addresses)", () => {
    const read = tables(HEADER, HEADER + row(`${V6_MAPPED}:${hex(41000)}`, `${V6_MAPPED}:${hex(5000)}`, 1000));
    expect(ownerOfPeer(request(41000, 5000), 1000, read)).toBe("own");
    expect(ownerOfPeer(request(41000, 5000), 1001, read)).toBe("other");
  });

  it("is unknown when no row matches, a port is missing, a table cannot be read or a row is not about loopback", () => {
    const read = tables(HEADER + row(`${V4}:${hex(40000)}`, `${V4}:${hex(5000)}`, 1000), HEADER);
    expect(ownerOfPeer(request(40001, 5000), 1000, read)).toBe("unknown");
    expect(ownerOfPeer(request(40000, 5001), 1000, read)).toBe("unknown");
    expect(ownerOfPeer(request(undefined, 5000), 1000, read)).toBe("unknown");
    expect(ownerOfPeer(request(40000, undefined), 1000, read)).toBe("unknown");
    expect(ownerOfPeer(request(40000, 5000), 1000, tables(undefined, undefined))).toBe("unknown");
    expect(ownerOfPeer(request(40000, 5000), 1000, tables(HEADER + row(`0A00A8C0:${hex(40000)}`, `0A00A8C0:${hex(5000)}`, 1000), HEADER))).toBe("unknown");
    expect(ownerOfPeer(request(40000, 5000), 1000, tables(HEADER + row(`${V4}:${hex(40000)}`, `${V4}:${hex(5000)}`, 1000).replace("1000", "abc"), HEADER))).toBe("unknown");
  });

  it("can be made only when both tables can be read", () => {
    expect(peerCheckAvailable(tables(HEADER, HEADER))).toBe(true);
    expect(peerCheckAvailable(tables(HEADER, undefined))).toBe(false);
    expect(peerCheckAvailable(tables(undefined, HEADER))).toBe(false);
  });
});

describe.skipIf(process.platform !== "linux")("the real tables (Linux)", () => {
  const servers: http.Server[] = [];
  afterEach(() => {
    for (const server of servers.splice(0)) server.close();
  });

  it("can be read, and say that a connection made by this process belongs to this user", async () => {
    expect(peerCheckAvailable()).toBe(true);
    expect(readKernelTable("/proc/net/tcp")).toContain("local_address");
    const owners: string[] = [];
    const server = http.createServer((incoming, response) => {
      owners.push(ownerOfPeer(incoming), ownerOfPeer(incoming, (process.getuid?.() ?? 0) + 1));
      response.end("ok");
    });
    servers.push(server);
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const { port } = server.address() as AddressInfo;
    await new Promise<void>((resolve, reject) => http.get({ host: "127.0.0.1", port, agent: false }, (reply) => (reply.resume(), reply.on("end", resolve))).on("error", reject));
    expect(owners).toEqual(["own", "other"]);
  });
});
