import { describe, expect, it, vi } from "vitest";
import { main, producedLines } from "../src/cli.js";
import type { Produced } from "../src/produce.js";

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

describe("what produce prints (Story v3.1/006, FR-013, AC-011)", () => {
  const line = { release: "v1.2.0", status: "produced", kind: "internal", artifacts: [{ file: "a.tgz", integrity: "sha512-x", producedBy: { release: "v1.2.0" } }], productRelease: "none", source: { commit: "abc" } };
  const result = { release: "v1.2.0", line, directory: "/elsewhere", reused: false } as unknown as Produced;
  const section = "## 1.2.0 (2026-12-16)\n\n### New\n\n- Something.";

  it("ends a production with the changelog section, after every other line", () => {
    const lines = producedLines({ ...result, section }, "presentation-releases/v1.2.0");
    expect(lines[0]).toBe("Produced v1.2.0 (internal) at presentation-releases/v1.2.0:");
    expect(lines.at(-1)).toBe(section);
    expect(lines.at(-2)).toBe("  productRelease none; source abc");
  });

  it("prints no section for a reused release", () => {
    const lines = producedLines({ ...result, reused: true }, "presentation-releases/v1.2.0");
    expect(lines[0]).toMatch(/^Reused v1\.2\.0/);
    expect(lines.join("\n")).not.toContain("## ");
  });
});
