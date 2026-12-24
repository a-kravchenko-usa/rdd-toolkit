import http from "node:http";
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { runStudio } from "../src/server/run.js";
import type { Opener, StudioEvent, StudioResult } from "../src/server/types.js";
import { BUILT_PAGE, cleanupRoots, makeProject, settingsRoot, sleep } from "./clients.js";

// Story v2.2/004, slice 4 (plan §3 "Launch address and other users", L-4, AC-003, NFR-1): when Studio has asked the opener to open the launch address on Linux, the
// credential is used only over a connection of the user running Studio. Another user's connection, and one whose owner cannot be found, get the refusal and do NOT use
// the credential up. The real connection of this test is the client; the kernel tables are the real ones, rewritten only where the owner has to be someone else.

const linux = process.platform === "linux";
afterEach(() => cleanupRoots());

const HEADER_UID = 7;
/** The real table with every owner replaced: what the kernel would say if another user had made the connection. */
const asOtherUser = (table: string): string | undefined => {
  try {
    const text = readFileSync(table, "utf8");
    const other = String((process.getuid?.() ?? 0) + 1);
    return text.split("\n").map((line, index) => (index === 0 ? line : line.trim().split(/\s+/).map((cell, column) => (column === HEADER_UID ? other : cell)).join(" "))).join("\n");
  } catch {
    return undefined;
  }
};
const real = (table: string): string | undefined => {
  try {
    return readFileSync(table, "utf8");
  } catch {
    return undefined;
  }
};

interface Run {
  controller: AbortController;
  events: StudioEvent[];
  result: Promise<StudioResult>;
  ready: Promise<string>;
  launch: () => string;
}

function start(options: { open: boolean; tables?: (table: string) => string | undefined }): Run {
  const controller = new AbortController();
  const events: StudioEvent[] = [];
  let announce: (address: string) => void = () => undefined;
  const ready = new Promise<string>((resolve) => (announce = resolve));
  let launchAddress = "";
  const opener: Opener = (address) => {
    launchAddress = address;
    return new Promise(() => undefined);
  };
  const result = runStudio({
    root: makeProject(),
    port: undefined,
    open: options.open,
    signal: controller.signal,
    report: (event) => {
      events.push(event);
      if (event.kind === "ready") announce(event.address);
      if (event.kind === "ready" && event.launchAddress !== undefined) launchAddress = event.launchAddress;
    },
    onForcedEnding: () => () => undefined,
    opener,
    hooks: { assetsDirectory: BUILT_PAGE, settingsFolder: settingsRoot(), ...(options.tables === undefined ? {} : { peerTables: (table: string) => options.tables?.(table) }) },
  });
  return { controller, events, result, ready, launch: () => launchAddress };
}

const get = (address: string): Promise<number> =>
  new Promise((resolve, reject) => {
    http.get(address, { agent: false }, (reply) => (reply.resume(), reply.on("end", () => resolve(reply.statusCode ?? 0)))).on("error", reject);
  });

describe.skipIf(!linux)("the launch address over a connection of another user (Linux)", () => {
  it("is refused over another user's connection with the fixed refusal, does not use the credential up, and then serves the user's own connection", async () => {
    let tables = asOtherUser;
    const run = start({ open: true, tables: (table) => tables(table) });
    await run.ready;
    await sleep(50);
    expect(run.launch()).toMatch(/\/launch\?key=/);
    expect(await get(run.launch())).toBe(403);
    expect(await get(run.launch())).toBe(403);
    tables = real;
    expect(await get(run.launch()), "the credential still works for its owner").toBe(303);
    expect(await get(run.launch()), "and only once").toBe(403);
    run.controller.abort("SIGTERM");
    expect(await run.result).toEqual({ status: "stopped" });
  });

  it("is refused over a connection whose owner cannot be found, and not used up", async () => {
    let tables: (table: string) => string | undefined = (table) => (table.endsWith("tcp") ? "  sl  local_address rem_address   st tx_queue rx_queue tr tm->when retrnsmt   uid  timeout inode\n" : real(table));
    const run = start({ open: true, tables: (table) => tables(table) });
    await run.ready;
    await sleep(50);
    expect(await get(run.launch())).toBe(403);
    tables = real;
    expect(await get(run.launch())).toBe(303);
    run.controller.abort("SIGTERM");
    await run.result;
  });

  it("opens no browser and prints the launch address when the tables cannot be read, as with --no-open", async () => {
    const run = start({ open: true, tables: () => undefined });
    await run.ready;
    await sleep(50);
    expect(run.events.map((event) => event.kind)).toEqual(["ready", "open-failed"]);
    expect(run.events[1]).toMatchObject({ kind: "open-failed", reason: "the owner of a local connection cannot be determined here", launchAddress: expect.stringMatching(/\/launch\?key=/) as string });
    expect(run.launch(), "no opener was asked").toBe("");
    run.controller.abort("SIGTERM");
    expect(await run.result).toEqual({ status: "stopped" });
  });

  it("does not check anything for a launch with --no-open: the printed address works over any connection", async () => {
    const run = start({ open: false, tables: asOtherUser });
    await run.ready;
    expect(await get(run.launch())).toBe(303);
    run.controller.abort("SIGTERM");
    await run.result;
  });
});
