import { existsSync, mkdirSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import { checkPng } from "../src/server/launcher/png.js";
import { rootKey } from "../src/server/launcher/record.js";
import { BUILTIN_ICONS, ICON_BYTES, ICON_PIECE, ICON_UPLOAD_FRAME } from "../src/shared/launcher.js";
import { cleanupRoots, startInstance } from "./clients.js";
import type { TestInstance } from "./clients.js";
import { ENTRY, launcherPlaces } from "./launcher-helpers.js";
import type { LauncherPlaces } from "./launcher-helpers.js";
import { SIGNATURE, chunk, header, png } from "./png-fixtures.js";
import { TerminalClient, authenticated, claimed, launch } from "./terminal-client.js";

// Story v2.2/005, slice 5 (PD-10; FR-005, FR-026; AC-004, AC-026; SC-006 step 2 on the server's side): what is accepted as an icon, and how it reaches Studio.

vi.setConfig({ testTimeout: 60_000 });

describe("the validator", () => {
  it("accepts a square PNG of 256 to 4,096 pixels, and every built-in icon the Toolkit ships", () => {
    for (const side of [256, 1024, 4096]) expect(checkPng(png(side)), String(side)).toEqual({ ok: true, side });
    const assets = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "src", "launcher-assets");
    expect(readdirSync(assets).sort()).toEqual(BUILTIN_ICONS.map((id) => `${id}.png`).sort());
    for (const id of BUILTIN_ICONS) expect(checkPng(readFileSync(path.join(assets, `${id}.png`))), id).toEqual({ ok: true, side: 1024 });
  });

  it("refuses each way of being wrong, with its reason", () => {
    const good = png(256);
    const badCrc = Buffer.from(good);
    badCrc.writeUInt32BE(1, badCrc.length - 4);
    const cases: Array<[string, Buffer, string]> = [
      ["text in a .png", Buffer.from("not a picture at all"), "not-png"],
      ["empty", Buffer.alloc(0), "not-png"],
      ["a bad checksum", badCrc, "incomplete"],
      ["cut short", good.subarray(0, good.length - 20), "incomplete"],
      ["trailing bytes", Buffer.concat([good, Buffer.from("x")]), "incomplete"],
      ["no data", Buffer.concat([SIGNATURE, header(256, 256), chunk("IEND", Buffer.alloc(0))]), "incomplete"],
      ["data before the header", Buffer.concat([SIGNATURE, chunk("IDAT", Buffer.alloc(1)), header(256, 256), chunk("IEND", Buffer.alloc(0))]), "incomplete"],
      ["two headers", png(256, 256, { extra: [header(256, 256)] }), "incomplete"],
      ["a length past the end", Buffer.concat([SIGNATURE, Buffer.from([0xff, 0xff, 0xff, 0xff]), Buffer.from("IHDR"), Buffer.alloc(8)]), "incomplete"],
      ["not square", png(512, 256), "not-square"],
      ["255 pixels", png(255), "too-small"],
      ["4,097 pixels", Buffer.concat([SIGNATURE, header(4097, 4097), chunk("IDAT", Buffer.alloc(1)), chunk("IEND", Buffer.alloc(0))]), "too-large"],
      ["a huge size in a tiny file", Buffer.concat([SIGNATURE, header(100_000, 100_000), chunk("IDAT", Buffer.alloc(1)), chunk("IEND", Buffer.alloc(0))]), "too-large"],
      ["animated", png(256, 256, { extra: [chunk("acTL", Buffer.alloc(8))] }), "animated"],
      ["5 MiB and a byte", png(256, 256, { pad: ICON_BYTES }), "too-many-bytes"],
    ];
    for (const [name, bytes, reason] of cases) expect(checkPng(bytes), name).toEqual({ ok: false, reason });
  });
});

describe("the transfer, in a real instance", () => {
  let places: LauncherPlaces;
  const running: TestInstance[] = [];
  afterEach(async () => {
    for (const instance of running.splice(0)) await instance.stop("SIGINT");
    cleanupRoots();
    places.dispose();
  });

  async function connected(): Promise<{ instance: TestInstance; client: TerminalClient; home: string; again: () => Promise<TerminalClient> }> {
    places = await launcherPlaces();
    const home = path.join(places.base, "home");
    // on Linux the launcher's folder is under the data folder, which a home that was used has; macOS's is directly in the home
    if (process.platform === "linux") mkdirSync(path.join(home, ".local", "share"), { recursive: true });
    const instance = await startInstance({ root: places.root, hooks: { launcher: { ...places.hooks, machine: { home, dataHome: undefined, path: "/usr/bin:/bin", graphical: true }, toolkit: ENTRY } } });
    running.push(instance);
    const session = await launch(instance);
    const { client, capability } = await claimed(instance, session);
    await client.waitFor((c) => c.of("launcher-state").length > 0, "the state");
    return { instance, client, home, again: () => authenticated(instance, session.cookie, capability) };
  }
  const send = (client: TerminalClient, bytes: Buffer, announced = bytes.length): void => {
    client.send({ type: "launcher-icon-begin", bytes: announced });
    for (let at = 0; at < bytes.length; at += ICON_PIECE) client.socket.send(Buffer.concat([Buffer.from([ICON_UPLOAD_FRAME]), bytes.subarray(at, at + ICON_PIECE)]));
    client.send({ type: "launcher-icon-end" });
  };
  const stored = (): string => path.join(places.records, rootKey(places.root), "icon.png");
  /** The picture the server sent: the pieces of kind 4 after its announcement. */
  const picture = (client: TerminalClient): Buffer => Buffer.concat(client.binary.filter((frame) => frame[0] === 4).map((frame) => frame.subarray(1)));

  it("takes an image in pieces, stores exactly those bytes on creation, and sends them to every page that has not got them", async () => {
    const { client, again } = await connected();
    const bytes = png(512, 512, { pad: 600_000, colour: [10, 120, 200] });
    send(client, bytes);
    expect(await client.next("launcher-icon-result")).toEqual({ type: "launcher-icon-result", outcome: "accepted", side: 512, bytes: bytes.length });
    expect(existsSync(stored())).toBe(false);
    client.send({ type: "launcher-create", name: "Mine", icon: { kind: "upload" } });
    expect(await client.next("launcher-result", 30_000)).toMatchObject({ outcome: "done" });
    expect(readFileSync(stored()).equals(bytes)).toBe(true);
    await client.waitFor((c) => picture(c).length === bytes.length, "the picture");
    expect(picture(client).equals(bytes)).toBe(true);
    expect(client.of("launcher-icon-data")).toEqual([{ type: "launcher-icon-data", bytes: bytes.length }]);

    const later = await again();
    await later.waitFor((c) => picture(c).length === bytes.length, "the picture after a reload");
    expect(picture(later).equals(bytes)).toBe(true);
  });

  it("refuses a bad image with its reason and keeps nothing: a creation asking for it then makes nothing", async () => {
    const { client } = await connected();
    send(client, png(128));
    expect(await client.next("launcher-icon-result")).toEqual({ type: "launcher-icon-result", outcome: "refused", reason: "too-small" });
    client.send({ type: "launcher-create", name: "Mine", icon: { kind: "upload" } });
    expect(await client.next("launcher-result")).toMatchObject({ outcome: "refused", reason: "icon" });
    send(client, png(256), png(256).length + 1);
    expect(await client.next("launcher-icon-result")).toMatchObject({ outcome: "refused", reason: "incomplete" });
    client.send({ type: "launcher-icon-begin", bytes: ICON_BYTES + 1 });
    expect(await client.next("launcher-icon-result")).toMatchObject({ outcome: "refused", reason: "too-many-bytes" });
    expect(existsSync(stored())).toBe(false);
  });

  it("forgets a cancelled image, and refuses a piece that nothing announced or that exceeds what was announced", async () => {
    const { client, again } = await connected();
    send(client, png(256));
    await client.next("launcher-icon-result");
    client.send({ type: "launcher-icon-cancel" });
    client.send({ type: "launcher-create", name: "Mine", icon: { kind: "upload" } });
    expect(await client.next("launcher-result")).toMatchObject({ outcome: "refused", reason: "icon" });

    const unannounced = await again();
    unannounced.socket.send(Buffer.from([ICON_UPLOAD_FRAME, 1, 2, 3]));
    expect(await unannounced.closed).toEqual({ code: 1008, reason: "refused" });
    const excess = await again();
    excess.send({ type: "launcher-icon-begin", bytes: 2 });
    excess.socket.send(Buffer.from([ICON_UPLOAD_FRAME, 1, 2, 3]));
    expect(await excess.closed).toEqual({ code: 1008, reason: "refused" });
    expect(existsSync(stored())).toBe(false);
  });
});
