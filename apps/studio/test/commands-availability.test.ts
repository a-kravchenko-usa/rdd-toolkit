import { chmodSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { agentIntegrationSources } from "@rdd-toolkit/agents";
import { initializeProject } from "@rdd-toolkit/core";
import { CommandService } from "../src/server/commands.js";
import type { CommandsMessage } from "../src/server/commands-protocol.js";
import { COMMAND_IDS } from "@rdd-toolkit/agents";
import { waitUntil } from "./terminal-harness.js";
import { removeRenameSkill } from "./rename-skill-support.js";

// Story v2/010 (VC-02, FR-002, FR-028): which commands are available, from the manifest's installed resources and the presence of each Skill
// file alone. No agent is started or looked for: availability never touches a search path.

const roots: string[] = [];
const services: CommandService[] = [];
afterEach(() => {
  for (const service of services.splice(0)) service.dispose();
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

async function project(integration = true, renameSkill = true): Promise<string> {
  const root = realpathSync(mkdtempSync(path.join(os.tmpdir(), "rdd-avail-")));
  roots.push(root);
  const result = await initializeProject({ root, toolkitVersion: "0.0.0", ...(integration ? { integrationSources: agentIntegrationSources(["claude-code"]) } : {}) });
  if (result.status !== "initialized") throw new Error("not initialized");
  // a project on methodology 2.2.0 has no rename Skill: one is made by removing what `rdd init` installed (see rename-skill-support.ts)
  if (integration && !renameSkill) removeRenameSkill(root);
  return root;
}

async function watching(root: string): Promise<{ service: CommandService; latest: () => CommandsMessage }> {
  const service = new CommandService({ root, registry: undefined as never, hooks: { periodMs: 40 } });
  services.push(service);
  service.start();
  await waitUntil(() => service.message() !== undefined, 10_000, "the first reading");
  return { service, latest: () => service.message() as CommandsMessage };
}

const skill = (root: string, command: string): string => path.join(root, ".claude", "skills", command, "SKILL.md");
const unavailable = (message: CommandsMessage): string[] => (message.status === "available" ? (message.agents[0]?.commands ?? []).filter((item) => !item.available).map((item) => item.id) : ["(all)"]);

describe("command availability (VC-02)", () => {
  it("offers the ten commands, the adapter's choices and no conversation in a project with the integration and every Skill", async () => {
    const { latest } = await watching(await project());
    const message = latest();
    expect(message).toMatchObject({ type: "commands", status: "available", agents: [{ id: "claude-code", displayName: "Claude Code" }], lastAgent: null, conversations: [] });
    if (message.status !== "available") return;
    const [agent] = message.agents;
    if (agent === undefined) throw new Error("no agent is offered");
    expect(agent.commands).toEqual(COMMAND_IDS.map((id) => ({ id, available: true })));
    expect(agent.choices.models.map((c) => c.id)).toEqual(["opus", "sonnet", "haiku"]);
    expect(agent.choices.efforts.map((c) => c.id)).toEqual(["low", "medium", "high", "max"]);
    // Only the id and the label are told: the arguments stay on the server.
    expect(Object.keys(agent.choices.models[0] ?? {})).toEqual(["id", "label"]);
  });

  it("says /rdd-rename-version is not installed in a project that records no such Skill (a project on methodology 2.2.0), and the other nine are available (Story v3/010, SC-003 case c)", async () => {
    const { latest } = await watching(await project(true, false));
    const message = latest();
    if (message.status !== "available") throw new Error("not available");
    const items = message.agents[0]?.commands ?? [];
    expect(items.filter((item) => !item.available).map((item) => item.id)).toEqual(["rdd-rename-version"]);
    expect(items).toHaveLength(10);
  });

  it("says not installed for a Skill that is removed, a link or a folder, and picks a restored file up again", async () => {
    const root = await project();
    const { latest } = await watching(root);
    const plan = skill(root, "rdd-plan");
    const text = readFileSync(plan, "utf8");

    rmSync(plan);
    await waitUntil(() => unavailable(latest()).includes("rdd-plan"), 5_000, "the removal");
    expect(unavailable(latest())).toEqual(["rdd-plan"]);

    writeFileSync(plan, text);
    await waitUntil(() => unavailable(latest()).length === 0, 5_000, "the restored file");

    const outside = path.join(path.dirname(root), `${path.basename(root)}-outside.md`);
    roots.push(outside);
    renameSync(plan, outside);
    symlinkSync(outside, plan);
    await waitUntil(() => unavailable(latest()).includes("rdd-plan"), 5_000, "a link");

    rmSync(plan);
    mkdirSync(plan);
    await waitUntil(() => unavailable(latest()).includes("rdd-plan"), 5_000, "a folder");
    rmSync(plan, { recursive: true });

    // A folder of the Skill that is a link out of the project: the file is outside the root.
    const folder = path.dirname(skill(root, "rdd-tasks"));
    const moved = `${root}-skill`;
    roots.push(moved);
    renameSync(folder, moved);
    symlinkSync(moved, folder);
    await waitUntil(() => unavailable(latest()).includes("rdd-tasks"), 5_000, "a linked folder");
  });

  it("never opens a Skill: one that cannot be read is still available", async () => {
    const root = await project();
    for (const id of COMMAND_IDS) chmodSync(skill(root, id), 0o000);
    const { latest } = await watching(root);
    expect(unavailable(latest())).toEqual([]);
  });

  it("says not installed for a Skill the manifest does not list, even when the file is there", async () => {
    const root = await project();
    const file = path.join(root, ".rdd", "manifest.json");
    const manifest = JSON.parse(readFileSync(file, "utf8")) as { integrations: Array<{ resources: Array<{ path: string }> }> };
    const integration = manifest.integrations[0] as { resources: Array<{ path: string }> };
    integration.resources = integration.resources.filter((resource) => !resource.path.includes("/rdd-fix/"));
    writeFileSync(file, `${JSON.stringify(manifest, null, 2)}\n`);
    const { latest } = await watching(root);
    expect(unavailable(latest())).toEqual(["rdd-fix"]);
  });

  it("states why no command can be run: an invalid manifest, no integration, an unregistered one, a folder that is not initialized", async () => {
    const invalid = await project();
    writeFileSync(path.join(invalid, ".rdd", "manifest.json"), "{ not json");
    expect((await watching(invalid)).latest()).toEqual({ type: "commands", status: "unavailable", reason: "manifest-unreadable" });

    expect((await watching(await project(false))).latest()).toEqual({ type: "commands", status: "unavailable", reason: "no-integration" });

    const foreign = await project();
    const file = path.join(foreign, ".rdd", "manifest.json");
    const manifest = JSON.parse(readFileSync(file, "utf8")) as { integrations: Array<{ id: string }> };
    (manifest.integrations[0] as { id: string }).id = "another-agent";
    writeFileSync(file, `${JSON.stringify(manifest, null, 2)}\n`);
    expect((await watching(foreign)).latest()).toEqual({ type: "commands", status: "unavailable", reason: "integration-unregistered" });

    const plain = realpathSync(mkdtempSync(path.join(os.tmpdir(), "rdd-plain-")));
    roots.push(plain);
    expect((await watching(plain)).latest()).toEqual({ type: "commands", status: "unavailable", reason: "not-initialized" });
  });

  it("tells a subscriber only when the message changes", async () => {
    const root = await project();
    const { service } = await watching(root);
    const seen: CommandsMessage[] = [];
    service.subscribe((message) => seen.push(message));
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(seen).toEqual([]);
    rmSync(skill(root, "rdd-fix"));
    await waitUntil(() => seen.length === 1, 5_000, "one change");
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(seen).toHaveLength(1);
  });
});
