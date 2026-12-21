import { readFileSync } from "node:fs";
import type { IncomingMessage } from "node:http";

// Story v2.2/004 (plan §3, residual L-4): who owns the other end of a loopback connection.
//
// On Linux the browser that `xdg-open` starts may show the launch address in its process arguments for as long as it runs (macOS's opener shows
// it for milliseconds). Another user of the machine could then read the address and be first to use it. The kernel records the owner of every
// socket in `/proc/net/tcp` (IPv4) and `/proc/net/tcp6` (an IPv4 connection of a dual-stack client), without privileges (probe E-10). When Studio
// has asked the opener to open the address, the credential is therefore accepted only over a connection whose client socket belongs to the user
// running Studio. This is a check of the connection and of nothing else: the credential, its single use, the session and the gate are unchanged.
//
// It reads the two kernel tables and nothing else; it opens nothing in the project and decides nothing by a clock.

const TABLES: readonly string[] = ["/proc/net/tcp", "/proc/net/tcp6"];
/** 127.0.0.1 in the kernel's table form, and the same address as an IPv4-mapped IPv6 one. */
const LOOPBACK: ReadonlySet<string> = new Set(["0100007F", "0000000000000000FFFF00000100007F"]);

/** Reads one table as text, or `undefined` when it cannot be read. Replaced by a test. */
export type TableReader = (table: string) => string | undefined;

export const readKernelTable: TableReader = (table) => {
  try {
    return readFileSync(table, "utf8");
  } catch {
    return undefined;
  }
};

export type Owner = "own" | "other" | "unknown";

/** True when both tables can be read, so that the check can be made at all. Asked once at the start; without it no browser is opened. */
export function peerCheckAvailable(read: TableReader = readKernelTable): boolean {
  return TABLES.every((table) => read(table) !== undefined);
}

/**
 * The owner of the client socket of `request`'s connection: the row whose local port is the client's and whose remote port is the server's,
 * both on loopback. `unknown` when either port is missing, a table cannot be read, or no row matches: nothing is then assumed.
 */
export function ownerOfPeer(request: Pick<IncomingMessage, "socket">, uid: number | undefined = process.getuid?.(), read: TableReader = readKernelTable): Owner {
  const clientPort = request.socket.remotePort;
  const serverPort = request.socket.localPort;
  if (uid === undefined || clientPort === undefined || serverPort === undefined) return "unknown";
  const wantLocal = clientPort.toString(16).toUpperCase().padStart(4, "0");
  const wantRemote = serverPort.toString(16).toUpperCase().padStart(4, "0");
  for (const table of TABLES) {
    const text = read(table);
    if (text === undefined) continue;
    for (const line of text.split("\n").slice(1)) {
      const columns = line.trim().split(/\s+/);
      const [local, remote] = [columns[1], columns[2]];
      if (local === undefined || remote === undefined) continue;
      const [localAddress, localPort] = local.split(":");
      const [remoteAddress, remotePort] = remote.split(":");
      if (localPort !== wantLocal || remotePort !== wantRemote) continue;
      if (!LOOPBACK.has(localAddress ?? "") || !LOOPBACK.has(remoteAddress ?? "")) continue;
      const owner = Number.parseInt(columns[7] ?? "", 10);
      if (!Number.isInteger(owner)) return "unknown";
      return owner === uid ? "own" : "other";
    }
  }
  return "unknown";
}
