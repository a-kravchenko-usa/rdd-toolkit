import { describe, expect, it } from "vitest";
import { LOOPBACK_PROFILE, loopbackBlock } from "./network-block.js";

// Story v2/002, slice 4 (C-4, AC-040): the network block that lets loopback through is only used once its positive control holds.

describe("the loopback-permitting network block (macOS)", () => {
  const macIt = process.platform === "darwin" ? it : it.skip;

  macIt("is effective: loopback is permitted for connecting and listening, a non-loopback address and a name lookup are blocked", async () => {
    const block = await loopbackBlock();
    expect(block.steps.map((step) => [step.name, step.passed])).toEqual([
      ["listener", true],
      ["outside-connects", true],
      ["loopback-connect-permitted", true],
      ["loopback-listen-permitted", true],
      ["non-loopback-blocked", true],
      ["lookup-fails", true],
    ]);
    expect(block.effective).toBe(true);
  });

  macIt("wraps a command with the profile, leaving its arguments untouched", async () => {
    const block = await loopbackBlock();
    expect(block.wrap("/bin/echo", ["a b", "c"])).toEqual(["sandbox-exec", ["-p", LOOPBACK_PROFILE, "/bin/echo", "a b", "c"]]);
  });

  it("denies network access and re-allows loopback only, in that order", () => {
    expect(LOOPBACK_PROFILE).toBe('(version 1)(allow default)(deny network*)(allow network-outbound (remote ip "localhost:*"))(allow network-inbound (local ip "localhost:*"))(allow network-bind (local ip "localhost:*"))');
    expect(LOOPBACK_PROFILE).not.toContain("(allow network* ");
  });

  it("is never claimed on a platform without sandbox-exec", async () => {
    const block = await loopbackBlock();
    if (process.platform !== "darwin") expect(block.effective).toBe(false);
  });
});
