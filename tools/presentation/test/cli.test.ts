import { describe, expect, it, vi } from "vitest";
import { main } from "../src/cli.js";

describe("presentation tools command line", () => {
  it("prints its usage and refuses an unknown command", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => undefined);
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(await main([])).toBe(0);
    expect(log.mock.calls[0]?.[0]).toMatch(/^Usage:/);
    expect(await main(["no-such-command"])).toBe(2);
    expect(error.mock.calls[0]?.[0]).toMatch(/unknown command "no-such-command"/);
    log.mockRestore();
    error.mockRestore();
  });
});
