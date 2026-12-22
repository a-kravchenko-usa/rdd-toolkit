// The release-rule tests that need a temporary Git repository (UT-R3 and UT-R7): complex infrastructure tests (tests/complex-tests.json).
import { afterEach, describe, expect, it } from "vitest";
import { checkApproval, parseApprovals } from "../src/approval.js";
import { describe as describeRevision } from "../src/identity.js";
import { APPROVALS, FixtureRepo } from "./support/repo.js";

let repo: FixtureRepo | undefined;
afterEach(() => {
  repo?.cleanup();
  repo = undefined;
});

describe("the described product release (UT-R3)", () => {
  it("derives vN at a Released revision and vN-development at an In Development revision", async () => {
    repo = new FixtureRepo("In Development");
    const development = repo.git("rev-parse", "HEAD");
    repo.hub("v9", "Released");
    const released = repo.commit("release v9");
    expect(await describeRevision(repo.root, development, "v9-development")).toEqual({ ok: true, revision: development, label: "v9-development", productRelease: `v9-development@${development}` });
    expect(await describeRevision(repo.root, released.slice(0, 7), "v9")).toEqual({ ok: true, revision: released, label: "v9", productRelease: `v9@${released}` });
    expect(await describeRevision(repo.root, released, "v9-development")).toMatchObject({ ok: false, problem: expect.stringMatching(/reads "Released", so the label is v9/) });
    expect(await describeRevision(repo.root, development, "v9")).toMatchObject({ ok: false });
  });

  it("reads a version name with further numbers, as v3.0", async () => {
    repo = new FixtureRepo();
    repo.hub("v3.0", "In Development");
    const development = repo.commit("v3.0");
    repo.hub("v3.0", "Released");
    const released = repo.commit("release v3.0");
    expect(await describeRevision(repo.root, development, "v3.0-development")).toMatchObject({ ok: true, productRelease: `v3.0-development@${development}` });
    expect(await describeRevision(repo.root, released, "v3.0")).toMatchObject({ ok: true, productRelease: `v3.0@${released}` });
    expect(await describeRevision(repo.root, development, "v3.0")).toMatchObject({ ok: false, problem: expect.stringMatching(/the label is v3\.0-development/) });
    for (const label of ["v3.", "v3.00", "3.0", "v3.0-beta"]) expect(await describeRevision(repo.root, development, label)).toMatchObject({ ok: false, problem: expect.stringMatching(/not vN/) });
  });

  it("refuses a missing or unreadable hub, a bad label and an unknown revision", async () => {
    repo = new FixtureRepo();
    const head = repo.git("rev-parse", "HEAD");
    expect(await describeRevision(repo.root, head, "v8")).toMatchObject({ ok: false, problem: expect.stringMatching(/does not exist/) });
    expect(await describeRevision(repo.root, head, "version-9")).toMatchObject({ ok: false, problem: expect.stringMatching(/not vN/) });
    expect(await describeRevision(repo.root, "f".repeat(40), "v9")).toMatchObject({ ok: false, problem: expect.stringMatching(/names no commit/) });
    repo.write("knowledge/ongoing/v9/v9.md", "# Version v9\n\nNo status here.\n");
    const broken = repo.commit("broken hub");
    expect(await describeRevision(repo.root, broken, "v9")).toMatchObject({ ok: false, problem: expect.stringMatching(/unreadable/) });
  });
});

describe("approval entries (UT-R7)", () => {
  const today = "2026-12-16";
  it("accepts a well-formed internal-release entry and a public-presentation entry, at the tag", () => {
    repo = new FixtureRepo();
    const internal = repo.approve("presentation-1");
    const pub = repo.approve("presentation-1", "public-presentation");
    repo.commit();
    repo.tag("presentation-1");
    expect(checkApproval(repo.root, "presentation-1", internal, "internal-release", "presentation-1", today)).toMatchObject({ ok: true, record: internal });
    expect(checkApproval(repo.root, "presentation-1", pub, "public-presentation", "presentation-1", today)).toMatchObject({ ok: true });
  });

  it.each<[string, (r: FixtureRepo) => string, RegExp]>([
    ["a mention of the release with no entry", (r) => { r.write(APPROVALS, "# Approvals\n\n## presentation-1\n\nThe Product Owner approved presentation-1.\n"); return `${APPROVALS}#presentation-1`; }, /resolves to 0 approval entries/],
    ["the wrong type", (r) => r.approve("presentation-1", "public-presentation"), /resolves to 0|Type/],
    ["another release", (r) => r.approve("presentation-2"), /resolves to 0|Release/],
    ["a decision by someone else", (r) => r.approve("presentation-1", "internal-release", { "Decided by": "Claude" }), /Decided by/],
    ["an empty decision", (r) => r.approve("presentation-1", "internal-release", { Decision: '""' }), /Decision is not a non-empty quotation/],
    ["an unquoted decision", (r) => r.approve("presentation-1", "internal-release", { Decision: "approved" }), /Decision is not a non-empty quotation/],
    ["an invalid date", (r) => r.approve("presentation-1", "internal-release", { Date: "2026-02-30" }), /Date/],
    ["a future date", (r) => r.approve("presentation-1", "internal-release", { Date: "2027-01-01" }), /Date/],
    ["a field contradicting the heading", (r) => r.approve("presentation-1", "internal-release", { Release: "presentation-2" }), /Release is "presentation-2"/],
    ["a duplicate entry", (r) => { r.approve("presentation-1"); return r.approve("presentation-1"); }, /more than one internal-release entry/],
  ])("refuses %s", (_, make, message) => {
    repo = new FixtureRepo();
    const reference = make(repo);
    repo.commit();
    repo.tag("presentation-1");
    const result = checkApproval(repo.root, "presentation-1", reference, "internal-release", "presentation-1", today);
    expect(result.ok).toBe(false);
    expect((result as { problems: string[] }).problems.join("\n")).toMatch(message);
  });

  it("refuses an entry present only in the working tree, not at the tag", () => {
    repo = new FixtureRepo();
    repo.tag("presentation-1");
    const reference = repo.approve("presentation-1");
    expect(checkApproval(repo.root, "presentation-1", reference, "internal-release", "presentation-1", today)).toMatchObject({ ok: false, problems: [expect.stringMatching(/resolves to 0 approval entries/)] });
    expect(parseApprovals(repo.read(APPROVALS).toString("utf8"))).toHaveLength(1);
  });
});
