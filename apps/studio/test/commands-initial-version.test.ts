import { cpSync, mkdtempSync, realpathSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { expect, it, vi } from "vitest";
import { agentIntegrationSources } from "@rdd-toolkit/agents";
import { initializeProject } from "@rdd-toolkit/core";
import { answer, createCommandsBench, dispatch } from "./commands-harness.js";
import { waitUntil } from "./terminal-harness.js";

// Story v2/013 (AC-014): the first version that initialization registers is one Studio shows In Development and accepts a New Story in,
// with no change to Studio. The agent is the bench's FIXTURE agent; no real agent is looked for or started.

vi.setConfig({ testTimeout: 40_000 });

it("shows the registered v1 as In Development and starts a New Story in its empty stories folder", async () => {
  const bench = await createCommandsBench();
  const fresh = realpathSync(mkdtempSync(path.join(os.tmpdir(), "rdd-initial-version-")));
  try {
    const initialized = await initializeProject({ root: fresh, toolkitVersion: "0.0.0", initialVersion: { created: "2026-12-15" }, integrationSources: agentIntegrationSources(["claude-code"]) });
    expect(initialized).toMatchObject({ status: "initialized", initialVersion: "v1" });
    // The bench's project already has the integration and the contracted methodology: only its knowledge is replaced by the fresh one.
    const ongoing = path.join(bench.root, "knowledge", "ongoing");
    rmSync(ongoing, { recursive: true });
    cpSync(path.join(fresh, "knowledge", "ongoing"), ongoing, { recursive: true });

    // The test instance has the records delivery off unless it is asked for.
    const { instance, client } = await bench.start({ hooks: { records: { periodMs: 200 } } });
    try {
      const versions = (): Array<{ path: string; status: unknown }> => {
        const message = [...client.of("records")].reverse().find((candidate) => candidate["status"] === "read");
        return (message?.["versions"] ?? []) as Array<{ path: string; status: unknown }>;
      };
      await waitUntil(() => versions().length > 0, 20_000, "the records");
      expect(versions()).toEqual([expect.objectContaining({ path: "knowledge/ongoing/v1", status: "In Development" })]);

      const message = dispatch("rdd-specify", { kind: "stories", path: "knowledge/ongoing/v1/stories" }, "The first one");
      client.send(message);
      expect((await answer(client, message.request))["outcome"]).toBe("started");
      await waitUntil(() => bench.agentRuns().length === 1, 10_000, "the fixture agent's start");
      expect(bench.agentRuns()[0]?.arguments.at(-1)).toBe("/rdd-specify The first one");
    } finally {
      await instance.stop("SIGINT");
    }
  } finally {
    await bench.dispose();
    rmSync(fresh, { recursive: true, force: true });
  }
});
