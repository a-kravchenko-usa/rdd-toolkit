import { existsSync, mkdirSync, readdirSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import type { AttachmentStore } from "../src/server/attachments/index.js";
import { cleanup, listing, makeTemp, startHolder } from "./attachments-helpers.js";
import { cleanupRoots, startInstance } from "./clients.js";

// Story v2.1/011, slice 2 (FR-018, FR-019, AC-018, AC-019): the instance makes its private folder at its start, holds the lock for its life,
// recovers only what is provably abandoned after it is up, and removes its own folder at both endings when nothing is left in it.
const temps: string[] = [];
afterEach(() => {
  cleanup(temps);
  cleanupRoots();
});

const rootOf = (temp: string): string => path.join(temp, `rdd-studio-attachments-${String(process.getuid?.() ?? 0)}`);
const waitFor = async (condition: () => boolean, what: string): Promise<void> => {
  for (let i = 0; i < 200; i++) {
    if (condition()) return;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  throw new Error(`never: ${what}`);
};

describe("the instance's folder in the temporary directory", () => {
  it("exists while the instance runs, holds a lock, and is gone after a graceful stop", async () => {
    const temp = makeTemp(temps);
    const instance = await startInstance({ hooks: { attachments: { root: temp } } });
    expect(readdirSync(rootOf(temp))).toHaveLength(1);
    await instance.stop();
    expect(listing(temp)).toEqual([]);
  });

  it("is gone after a forced ending too, when the sessions are ended and nothing is left in it", async () => {
    const temp = makeTemp(temps);
    const instance = await startInstance({ hooks: { attachments: { root: temp } } });
    instance.forceEnd();
    expect(listing(temp)).toEqual([]);
    await instance.stop();
  });

  it("removes a provably dead instance's folder after it is up, and leaves a live one's, a foreign one and a lockless one alone", async () => {
    const temp = makeTemp(temps);
    const root = rootOf(temp);
    const dead = path.join(root, "i-1111111111111111");
    const live = path.join(root, "i-2222222222222222");
    const holder = startHolder(dead);
    await holder.claimed;
    holder.child.kill("SIGKILL");
    await holder.exited;
    mkdirSync(path.join(dead, "aa"), { recursive: true });
    const alive = startHolder(live);
    await alive.claimed;
    mkdirSync(path.join(root, "not-ours"), { recursive: true });
    mkdirSync(path.join(root, "i-3333333333333333"), { recursive: true });
    const instance = await startInstance({ hooks: { attachments: { root: temp } } });
    await waitFor(() => !existsSync(dead), "the dead instance's folder is removed");
    expect(existsSync(live)).toBe(true);
    expect(existsSync(path.join(root, "not-ours"))).toBe(true);
    expect(existsSync(path.join(root, "i-3333333333333333"))).toBe(true);
    alive.child.kill("SIGKILL");
    await alive.exited;
    await instance.stop();
  });

  it("is unavailable, and Studio still serves, when the temporary directory cannot be used", async () => {
    let store: AttachmentStore | undefined;
    const instance = await startInstance({ hooks: { attachments: { root: path.join(makeTemp(temps), "absent"), control: (made) => (store = made) } } });
    expect(store?.available).toBe(false);
    expect((await instance.stop()).status).toBeDefined();
  });
});
