import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { checkStatementForm, parseStatement } from "../src/statement.js";
import { contract } from "./support/fixture.js";

// The shipped statement is customer-facing (Product Owner decision, 2026-12-21): requirements, platforms, agents, security boundaries and
// limitations. It names no internal record, person or development history, and it claims no more than the product was tested for.

const statementText = readFileSync(path.join(import.meta.dirname, "..", "contract", "PLATFORMS.md"), "utf8");
const disclosed = (id: string): string => contract.disclosures.find((item) => item.id === id)?.description ?? "";
const contains = (text: string, parts: readonly string[]): void => {
  for (const part of parts) expect(text, part).toContain(part);
};

const claims = parseStatement(statementText).claims;
const of = (type: string): Array<Record<string, string>> => claims.filter((claim) => claim.type === type).map((claim) => ({ ...claim.fields }));

const INTERNAL: ReadonlyArray<[string, RegExp]> = [
  ["an internal identifier", /\b(?:Q|RB|FR|NFR|AC|SC|BR|US|OQ|PD|PA|FS|BH|VC|F|D|E|V)-?\d+\b/],
  ["a Story reference", /\bStor(?:y|ies) `?v?\d/],
  ["the Product Owner", /Product Owner/],
  ["a date of development", /\b20\d\d-\d\d-\d\d\b/],
  ["a verification narrative", /stand-in|candidate|tarball|evidence tier|network block|rehears|small sample|release-artifacts|\bIssue `|Release Blocker `/i],
];
const internalIn = (text: string): string[] => INTERNAL.filter(([, pattern]) => pattern.test(text)).map(([name]) => name);

describe("the statement and its required disclosures", () => {
  it("carries every required disclosure exactly once, in its canonical sentence, and no untagged claim", () => {
    expect(checkStatementForm(parseStatement(statementText), contract.disclosures)).toEqual([]);
    for (const { id, description } of contract.disclosures) {
      expect(claims.filter((claim) => claim.type === "disclosure" && claim.fields["id"] === id), id).toHaveLength(1);
      expect(statementText.split(description).length - 1, id).toBe(1);
    }
  });

  it("requires exactly the customer-facing disclosures", () => {
    expect(contract.disclosures.map((item) => item.id).sort()).toEqual([
      "bundled-methodology-scope", "claude-code-integration", "codex-integration", "engines-range", "known-limitations", "studio-browsers", "studio-documents", "studio-guarantees", "studio-launcher",
      "studio-observation", "studio-platform", "studio-records", "studio-search", "studio-terminal", "studio-wildcard-port", "studio-working-tree", "third-party-code", "windows",
    ]);
  });

  it("exposes no internal identifier, Story, person, date or verification narrative, in the statement or in a disclosure", () => {
    // What the reader sees: the claim tags are for the packaging checks
    expect(internalIn(statementText.replace(/<!--.*?-->/g, ""))).toEqual([]);
    for (const { id, description } of contract.disclosures) expect(internalIn(description), id).toEqual([]);
  });

  it.each([
    ["see Issue Q-013", "an internal identifier"],
    ["finding F-6", "an internal identifier"],
    ["since Story v2/011", "a Story reference"],
    ["accepted by the Product Owner", "the Product Owner"],
    ["checked on 2026-12-21", "a date of development"],
    ["ran against a stand-in program", "a verification narrative"],
  ])("would refuse %j", (text, name) => {
    expect(internalIn(text)).toContain(name);
  });
});

describe("what the statement says about requirements, platforms and agents", () => {
  it("states the engines range as the package declares it, and what is not tested", () => {
    const manifest = JSON.parse(readFileSync(path.join(import.meta.dirname, "..", "..", "..", "package.json"), "utf8")) as { engines: { node: string } };
    contains(disclosed("engines-range"), [`\`${manifest.engines.node}\``, "have not been tested"]);
  });

  it("claims the tested macOS and Linux environments and no other: no native x64, no desktop, no browser", () => {
    const three = "20.19.0,22.12.0,24.22.2";
    expect(of("verified")).toEqual([expect.objectContaining({ os: "macOS", arch: "arm64", node: three })]);
    expect(of("studio")).toEqual([expect.objectContaining({ os: "macOS", arch: "arm64", node: "24.22.2" })]);
    const environments = ["debian-12 arm64 V1", "debian-12 x64 V2", "ubuntu-24.04 arm64 V1", "ubuntu-24.04 x64 V2"].map((entry) => `${entry} ${three}`);
    const named = (type: string): string[] => of(type).map((fields) => `${String(fields["distribution"])} ${String(fields["arch"])} ${String(fields["tier"])} ${String(fields["node"])}`).sort();
    expect(named("linux")).toEqual(environments);
    expect(of("linux").every((fields) => fields["outcome"] === "full")).toBe(true);
    expect(named("studio-linux")).toEqual(environments);
    expect(of("studio-browsers")).toEqual([]);
    expect(disclosed("studio-browsers")).toContain("No browser is declared as supported yet");
  });

  it("states where Studio runs, Linux as Beta, x64 Linux only under emulation, and Windows as unsupported", () => {
    contains(disclosed("studio-platform"), ["macOS and, as Beta, on Linux", "on any other platform `rdd studio` refuses to start", "x64 Linux has been tested only under emulation", "`flock`", "`ps`", "prints the launch address"]);
    expect(disclosed("windows")).toBe("Windows is not supported and not verified.");
    expect(statementText).toContain("Linux is supported as **Beta**");
  });

  it("states the limits of the bundled methodology: written instructions, what real agents tried on the final text and what not, migration Available", () => {
    contains(disclosed("bundled-methodology-scope"), ["methodology 3.1.1", "No recorded test with a real agent used these changes.", "Superstories, new in 3.1.0, were tested with Claude Code only", "the Toolkit does not enforce them", "Testing with real agents mostly used earlier versions of the methodology and drafts of 3.1.0", "tried with Claude Code only, in three short sessions", "Preparing Stories in separate sessions was tried once", "Later stages were not tried this way", "`/rdd-migrate` is Available", "nothing technically prevents an agent"]);
    expect(disclosed("bundled-methodology-scope")).not.toContain("Experimental");
  });

  it("states that Claude Code may not load the project's instructions, and the limitations a user can meet", () => {
    expect(disclosed("claude-code-integration")).toContain("Whether it loads the project's instructions can depend on the folder and the environment");
    contains(disclosed("known-limitations"), ["hard links", "repairs nothing", "restored only in part", "more memory than Studio's own limit", "small window"]);
  });

  it("does not claim that a package was released, published or finally verified", () => {
    expect(statementText).not.toMatch(/this package (was|is) verified|fully verified|published|released product|production[- ]ready/i);
    expect(statementText).toContain("has been tested during development in these environments");
  });
});

describe("what the statement says about Studio's security boundaries", () => {
  it("states what Studio protects against and what it does not", () => {
    const text = disclosed("studio-guarantees");
    const not = text.slice(text.indexOf("They do not hold"));
    contains(not, ["processes of your own account", "privileged processes", "compromised browser", "can obtain that session", "Studio is not a sandbox"]);
  });

  it("states that a recorded state is no verification and that unknown is never zero", () => {
    contains(disclosed("studio-records"), ["a record and not a verification", "never as zero", "changes none of them"]);
  });

  it("states what a launcher keeps, and that its private socket is open to your own account", () => {
    contains(disclosed("studio-launcher"), ["overwrites nothing", "is not signed", "holds no password or key", "a process of your account that can reach it can open that Studio", "names node, not the launcher"]);
  });
});
