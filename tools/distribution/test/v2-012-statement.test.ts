import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { checkStatementForm, parseStatement } from "../src/statement.js";
import { contract } from "./support/fixture.js";

// Story v2/012, slice 10 (FR-016; AC-016; VC-06): the shipped statement's disclosures claim no more than the evidence of slices 3 to 9 supports. This is a DRAFT: the final wording is
// approved by the Product Owner before the statement's fingerprint (slice 12). The browsers are named only by `studio-browsers` claims, and a claim without a record is refused by the
// consistency gate (see `studio-statement.test.ts`).

const here = path.dirname(new URL(import.meta.url).pathname);
const statementText = readFileSync(path.join(here, "..", "contract", "PLATFORMS.md"), "utf8");
const text = (id: string): string => contract.disclosures.find((item) => item.id === id)?.description ?? "";

describe("the statement and its required disclosures (Story v2/012, slice 10)", () => {
  it("carries every required disclosure exactly once, in its canonical sentence, and no untagged claim", () => {
    const parsed = parseStatement(statementText);
    expect(checkStatementForm(parsed, contract.disclosures)).toEqual([]);
    for (const disclosure of contract.disclosures) expect(parsed.claims.filter((claim) => claim.type === "disclosure" && claim.fields["id"] === disclosure.id), disclosure.id).toHaveLength(1);
    // Each canonical sentence appears once in the file: no second copy of a changed disclosure is left behind.
    for (const id of ["studio-terminal", "studio-documents", "known-limitations", "bundled-methodology-scope", "studio-records"]) expect(statementText.split(text(id)).length - 1, id).toBe(1);
  });

  it("cites the withdrawn Release Blocker RB-002 nowhere, and names RB-004 for the hostile-output verification that is not complete", () => {
    expect(statementText).not.toContain("RB-002");
    expect(text("studio-terminal")).toContain("Release Blocker RB-004");
  });

  it("lists the known limitations of the specification (macOS and Apple silicon, Claude Code and Q-003, Q-009, Q-010, Q-015, Q-006, Q-019 to Q-022, the unfinished migration acceptance with F-6)", () => {
    const limits = text("known-limitations");
    for (const part of ["macOS only", "Apple silicon", "Claude Code", "Issue Q-003", "Issue Q-009", "Issue Q-010", "Issue Q-015", "Issue Q-006", "Q-019 to Q-022", "unfinished real-agent acceptance", "F-6", "Issue Q-024"]) expect(limits, part).toContain(part);
  });

  it("names the bundled methodology version and the unfinished migration acceptance, and keeps public distribution out of the claim", () => {
    const scope = text("bundled-methodology-scope");
    for (const part of ["version 2.2.0", "unfinished", "F-6", "Issue Q-024", "Release Blocker RB-005", "public distribution"]) expect(scope, part).toContain(part);
  });

  it("says that records are shown for a project the package initializes, as far as the installed checks verified it", () => {
    const records = text("studio-records");
    for (const part of ["declares methodology 2.2.0", "record contract", "verified from the installed package", "external edit was delivered without a restart", "each delivered as unknown"]) expect(records, part).toContain(part);
  });

  it("claims no browser result in any disclosure: the page's behavior in a browser is said to be unverified except where a browser claim names it", () => {
    for (const id of ["studio-terminal", "studio-documents", "studio-browsers"]) expect(text(id), id).toMatch(/browser/);
    expect(text("studio-browsers")).toContain("only in the browsers and versions that this statement names");
  });
});

describe("the statement's claims and distinctions after the rehearsal (Story v2/012; Product Owner approval of 2026-12-15): what is verified, where it ran, and what is not claimed", () => {
  const claims = parseStatement(statementText).claims;
  const of = (type: string): Array<Record<string, string>> => claims.filter((claim) => claim.type === type).map((claim) => ({ ...claim.fields }));

  // Story v2.2/004 (FR-016, FR-017, AC-016): the Linux claims name the distribution release, the processor, the Node.js version and the evidence tier: twelve of them (Debian 12 and
  // Ubuntu 24.04, arm64 at tier V1 and x64 at tier V2, three Node.js versions each), and a Studio claim for each. Native x64 (V3) and a desktop or browser (V4) are claimed nowhere.
  it("claims the macOS runs of the three Node.js versions and the full Linux runs of the twelve environments, and makes no \"not re-run\" claim", () => {
    expect(of("verified").map((fields) => fields["node"]).sort()).toEqual(["20.19.0", "22.12.0", "24.22.2"]);
    for (const fields of of("verified")) expect(fields).toMatchObject({ os: "macOS", arch: "arm64" });
    expect(of("linux").map((fields) => `${String(fields["outcome"])} ${String(fields["distribution"])} ${String(fields["arch"])} ${String(fields["tier"])} ${String(fields["node"])}`).sort()).toEqual(
      ["debian-12", "ubuntu-24.04"].flatMap((distribution) => [["arm64", "V1"], ["x64", "V2"]].flatMap(([arch, tier]) => ["20.19.0", "22.12.0", "24.22.2"].map((node) => `full ${distribution} ${String(arch)} ${String(tier)} ${node}`))).sort(),
    );
    expect(of("studio-linux")).toHaveLength(12);
    expect(of("linux").some((fields) => fields["tier"] === "V3" || fields["tier"] === "V4"), "no native or desktop claim is made").toBe(false);
    expect(of("not-rerun")).toEqual([]);
    expect(of("windows")).toHaveLength(1);
  });

  it("separates verified command-line compatibility from supported platforms, and says what the Linux runs were", () => {
    for (const part of ["not full verification of the range", "not a declaration that macOS or any Node.js version is a supported platform", "every other version of the declared range is unverified", "installed package's command-line matrix", "not native x64", "No real desktop, real browser or real `xdg-open` was involved", "was not verified for this package", "not declared a supported platform"]) expect(statementText, part).toContain(part);
  });

  it("separates the checks that ran inside the network block from those that ran outside it, in the Studio claim, the isolation claim and the prose", () => {
    const [studio] = parseStatement(statementText).claims.filter((claim) => claim.type === "studio");
    expect(studio?.sentence).toContain("ran with every non-loopback connection blocked, and its terminal, command, archive and continuous-session checks ran without that block");
    expect(statementText).toContain("the terminal, command, archive and continuous-session checks of that run ran outside the block and are not covered");
    expect(statementText).toContain("**outside** the network block (a command starts a terminal, which needs `/bin/ps`)");
    expect(statementText).toContain("No isolation claim is made for these checks.");
  });

  it("separates automated terminal verification from browser verification: hostile output was run against the server and the page's link opener, never in a browser, and no browser is claimed", () => {
    expect(statementText).toContain("**it was not run in a browser**");
    expect(statementText).toContain("including what a browser does with a terminal program's hostile output");
    expect(of("studio-browsers")).toEqual([]);
  });

  it("says that the commands ran against a stand-in program and not a real agent", () => {
    expect(statementText).toContain("a **stand-in program named `claude` in place of an agent**");
    expect(statementText).toContain("nothing is claimed here about a real agent");
  });

  it("claims no complete run of the project's tests and gives no readiness or performance figure", () => {
    expect(statementText).toContain("makes no claim about a complete run of the project's tests");
    for (const word of ["readiness", "median", "accepted a connection", "guarantee of speed"]) expect(statementText.toLowerCase(), word).not.toContain(word);
  });

  it("discloses the forced-kill limitation once, in the terminal disclosure: a detached program can survive a SIGKILL of Studio, and only the one recorded case is described", () => {
    const terminal = text("studio-terminal");
    expect(terminal.split("after Studio is killed by force (SIGKILL)").length - 1).toBe(1);
    for (const part of ["a program that detached itself from its terminal, for example one started with `nohup`, can keep running", "recorded one such program after a forced kill, with its identity, and stopped it itself, and examined no other case"]) expect(terminal, part).toContain(part);
  });
});
