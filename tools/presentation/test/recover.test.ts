import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { checkReleases } from "../src/check.js";
import { readLedger } from "../src/ledger.js";
import { produce, Refusal } from "../src/produce.js";
import { recover, RecoverRefusal, type RecoverMode } from "../src/recover.js";
import { FixtureRepo } from "./support/repo.js";
import { internal } from "./support/produce.js";

// IT-R3 (Story v3/004, plan §1.7, correction 1): interruption after each step, and recovery.

let repo: FixtureRepo | undefined;
afterEach(() => {
  repo?.cleanup();
  repo = undefined;
});
const T = 120_000;
const dead = () => false;

class Stop extends Error {}

/** Runs produce for presentation-1 and stops it right after `step`, leaving whatever that step left. */
async function interrupted(step: number): Promise<FixtureRepo> {
  const r = new FixtureRepo();
  const { approval } = r.ready("presentation-1");
  await expect(produce(internal(r, "presentation-1", approval, { seams: { after: (n) => { if (n === step) throw new Stop(); } } }))).rejects.toBeInstanceOf(Stop);
  return r;
}

const state = (r: FixtureRepo) => ({
  releases: readdirSync(path.join(r.root, "presentation-releases")).sort(),
  ledger: r.read("presentation-releases/ledger.jsonl").toString("utf8"),
  staging: existsSync(path.join(r.root, ".presentation-release-staging")),
});
const run = (r: FixtureRepo, mode: RecoverMode) => recover({ root: r.root, mode, isAlive: dead });
const refused = (r: FixtureRepo, mode: RecoverMode): string => {
  try {
    run(r, mode);
  } catch (error) {
    if (error instanceof RecoverRefusal) return error.report.join("\n");
    throw error;
  }
  throw new Error("expected a refusal");
};

/** No partial directory ever exists under a final name: a placed directory is always the complete release. */
function noPartial(r: FixtureRepo): void {
  const placed = path.join(r.root, "presentation-releases/presentation-1");
  if (existsSync(placed)) expect(readdirSync(placed).sort()).toEqual(["manifest.json", "rdd-toolkit-public-documentation-1.0.0.tgz"]);
}

describe("interruption and recovery (IT-R3)", () => {
  it("with no staging and a consistent root, reports nothing-to-recover", () => {
    repo = new FixtureRepo();
    expect(run(repo, { mode: "none" })).toBe("nothing-to-recover");
  });

  it.each([1, 3, 4])("after step %i: removes staging and consumes no identity, idempotently", async (step) => {
    repo = await interrupted(step);
    noPartial(repo);
    expect(state(repo).staging).toBe(true);
    expect(state(repo).releases).toEqual(["MANIFEST.md", "ledger.jsonl"]);
    expect(run(repo, { mode: "none" })).toBe("removed-staging");
    expect(state(repo)).toEqual({ releases: ["MANIFEST.md", "ledger.jsonl"], ledger: "", staging: false });
    expect(run(repo, { mode: "none" })).toBe("nothing-to-recover");
    // The identity was not consumed: presentation-1 can still be produced.
    const { approval } = { approval: "records/approvals.md#approval-pa-001-internal-release-of-presentation-1" };
    await produce(internal(repo, "presentation-1", approval));
    expect(readLedger(path.join(repo.root, "presentation-releases/ledger.jsonl")).lines.map((line) => line.release)).toEqual(["presentation-1"]);
  }, T);

  it("after step 5 (placed, no ledger line): refuses without a choice, then --complete verifies and appends the pending line", async () => {
    repo = await interrupted(5);
    noPartial(repo);
    expect(refused(repo, { mode: "none" })).toMatch(/choose --complete .* or --abandon/);
    expect(state(repo).staging).toBe(true);
    expect(run(repo, { mode: "complete" })).toBe("completed");
    expect(state(repo).staging).toBe(false);
    expect(readLedger(path.join(repo.root, "presentation-releases/ledger.jsonl")).lines).toHaveLength(1);
    expect(checkReleases(path.join(repo.root, "presentation-releases"))).toEqual([]);
    expect(run(repo, { mode: "complete" })).toBe("nothing-to-recover");
  }, T);

  it("after step 5: --complete refuses a placed directory that differs from the pending entry, changing nothing", async () => {
    repo = await interrupted(5);
    writeFileSync(path.join(repo.root, "presentation-releases/presentation-1/manifest.json"), "{}\n");
    const before = state(repo);
    expect(refused(repo, { mode: "complete" })).toMatch(/differs from the pending entry/);
    expect(state(repo)).toEqual(before);
    expect(existsSync(path.join(repo.root, ".presentation-release-staging/recover.claim"))).toBe(false);
  }, T);

  it("after step 5: --abandon records the identity as abandoned, removes the never-committed directory, and the identity is never reused", async () => {
    repo = await interrupted(5);
    expect(run(repo, { mode: "abandon", reason: "interrupted during a test" })).toBe("abandoned");
    expect(state(repo)).toEqual({ releases: ["MANIFEST.md", "ledger.jsonl"], ledger: '{"release":"presentation-1","status":"abandoned","reason":"interrupted during a test"}\n', staging: false });
    expect(run(repo, { mode: "none" })).toBe("nothing-to-recover");
    expect(checkReleases(path.join(repo.root, "presentation-releases"))).toEqual([]);
    const approval = "records/approvals.md#approval-pa-001-internal-release-of-presentation-1";
    await expect(produce(internal(repo, "presentation-1", approval))).rejects.toBeInstanceOf(Refusal);
  }, T);

  it("after step 6 (committed, not cleaned up): only removes staging; the ledger and release stay byte-identical; --abandon is refused", async () => {
    repo = await interrupted(6);
    noPartial(repo);
    const ledger = repo.read("presentation-releases/ledger.jsonl");
    const manifest = repo.read("presentation-releases/presentation-1/manifest.json");
    expect(refused(repo, { mode: "abandon", reason: "x" })).toMatch(/committed in the ledger and cannot be abandoned/);
    expect(run(repo, { mode: "none" })).toBe("cleaned-up-committed");
    expect(repo.read("presentation-releases/ledger.jsonl").equals(ledger)).toBe(true);
    expect(repo.read("presentation-releases/presentation-1/manifest.json").equals(manifest)).toBe(true);
    expect(readLedger(path.join(repo.root, "presentation-releases/ledger.jsonl")).lines).toHaveLength(1);
    expect(run(repo, { mode: "none" })).toBe("nothing-to-recover");
    expect(repo.read("presentation-releases/ledger.jsonl").equals(ledger)).toBe(true);
  }, T);

  it("refuses as busy while the owner is alive or another recover holds the claim", async () => {
    repo = await interrupted(3);
    expect(() => recover({ root: repo!.root, mode: { mode: "none" }, isAlive: () => true })).toThrow(/busy: produce/);
    writeFileSync(path.join(repo.root, ".presentation-release-staging/recover.claim"), "{}");
    expect(refused(repo, { mode: "none" })).toMatch(/busy: another recover/);
    expect(state(repo).staging).toBe(true);
  }, T);

  it("refuses a second produce while staging exists", async () => {
    repo = await interrupted(1);
    const approval = "records/approvals.md#approval-pa-001-internal-release-of-presentation-1";
    await expect(produce(internal(repo, "presentation-1", approval))).rejects.toThrow(/exists: another production is running or was interrupted; run recover/);
  }, T);

  it("with staging deleted by hand after placement: refuses, and --abandon records and removes the orphan", async () => {
    repo = await interrupted(5);
    rmSync(path.join(repo.root, ".presentation-release-staging"), { recursive: true, force: true });
    expect(refused(repo, { mode: "complete" })).toMatch(/without a ledger line and without a pending entry/);
    expect(run(repo, { mode: "abandon", reason: "staging lost" })).toBe("abandoned");
    expect(readFileSync(path.join(repo.root, "presentation-releases/ledger.jsonl"), "utf8")).toBe('{"release":"presentation-1","status":"abandoned","reason":"staging lost"}\n');
    expect(run(repo, { mode: "none" })).toBe("nothing-to-recover");
  }, T);
});
