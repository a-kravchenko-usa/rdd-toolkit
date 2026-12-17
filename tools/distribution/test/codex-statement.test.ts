import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { canonicalSentence, checkStatementForm, parseStatement } from "../src/statement.js";
import { contract } from "./support/fixture.js";

// Story v3/002, task 6.3 (FR-021, AC-033): what the shipped statement says about OpenAI Codex. The wording is the Product Owner's to
// review; these tests hold that the limitations are stated, that what was checked against a real Codex names its version, and that
// what has not been verified is said to be unverified.

const here = import.meta.dirname;
const statementText = readFileSync(path.join(here, "..", "contract", "PLATFORMS.md"), "utf8");
const disclosure = contract.disclosures.find((item) => item.id === "codex-integration");
const text = disclosure?.description ?? "";
const part = (from: string, to: string): string => text.slice(text.indexOf(from), to === "" ? undefined : text.indexOf(to));

describe("the codex-integration disclosure", () => {
  it("is a required disclosure, once, and the real statement carries it in its canonical sentence", () => {
    expect(contract.disclosures.filter((item) => item.id === "codex-integration")).toHaveLength(1);
    const parsed = parseStatement(statementText);
    expect(parsed.claims.filter((claim) => claim.type === "disclosure" && claim.fields["id"] === "codex-integration")).toHaveLength(1);
    expect(checkStatementForm(parsed, contract.disclosures)).toEqual([]);
    expect(canonicalSentence({ type: "disclosure", fields: { id: "codex-integration" } }, contract.disclosures)).toBe(text);
  });

  it("separates what was checked against a real Codex, on a named version, from what was not", () => {
    const checked = part("Checked against a real Codex", "Run end to end against that Codex version");
    expect(checked).toContain("version 0.178.0 only");
    expect(checked).toContain("with small test Skills in throwaway projects and not from this package");
    const run = part("Run end to end against that Codex version", "Not verified against a real Codex");
    for (const claim of ["once each and on one very small Story", "from Specify to Reconcile", "the Specify, Plan and Tasks approval gates", "unchanged until Reconcile", "handed from Claude Code to Codex", "/rdd-plan sent from Studio"]) expect(run, claim).toContain(claim);
    for (const condition of ["projects with Git, a test command that records its results and a typecheck", "Codex stopped before writing code", "Q-028", "Q-029"]) expect(run, condition).toContain(condition);
    const pending = part("Not verified against a real Codex", "Limitations:");
    for (const claim of ["other methodology commands sent from Studio", "the rdd-migrate Skill, including the .claude/ path it prints", "no other Codex version was checked", "are no evidence about Codex"]) expect(pending, claim).toContain(claim);
  });

  it.each([
    ["the undocumented Skill syntax", "a syntax that OpenAI does not document"],
    ["the unsupported paths", "a closing parenthesis, a backslash, a control character or text that is not valid Unicode"],
    ["further Skills loaded by a mention", "a $name mention in the user's text loads that Skill too"],
    ["untrusted folders", "except in a folder that Codex has marked untrusted"],
    ["session-only and saved model settings", "the key s keeps a choice to the session and Enter saves it as the user's default"],
    ["no continuation from Studio", "Studio cannot continue a Codex conversation"],
    ["the required launch argument", "with --no-daemon, which this package passes on every start of Codex"],
    ["a command already launched", "not a command Codex had already launched, which can keep running and keep changing files"],
  ])("states %s", (_label, sentence) => {
    expect(text).toContain(sentence);
  });

  it("promises nowhere that closing a terminal stops changes to the project", () => {
    expect(text).not.toMatch(/guarantee/i);
    expect(statementText).not.toContain("Claude Code is the only supported");
    expect(contract.disclosures.find((item) => item.id === "known-limitations")?.description).toContain("Issue Q-027");
  });
});
