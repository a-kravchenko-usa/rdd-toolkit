import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { canonicalSentence, checkStatementForm, parseStatement } from "../src/statement.js";
import { contract } from "./support/fixture.js";

// What the shipped statement says about OpenAI Codex: what was tested names its version, and the limitations are stated.

const statementText = readFileSync(path.join(import.meta.dirname, "..", "contract", "PLATFORMS.md"), "utf8");
const disclosed = (id: string): string => contract.disclosures.find((item) => item.id === id)?.description ?? "";
const text = disclosed("codex-integration");

describe("the codex-integration disclosure", () => {
  it("is a required disclosure, once, and the real statement carries it in its canonical sentence", () => {
    expect(contract.disclosures.filter((item) => item.id === "codex-integration")).toHaveLength(1);
    const parsed = parseStatement(statementText);
    expect(parsed.claims.filter((claim) => claim.type === "disclosure" && claim.fields["id"] === "codex-integration")).toHaveLength(1);
    expect(checkStatementForm(parsed, contract.disclosures)).toEqual([]);
    expect(canonicalSentence({ type: "disclosure", fields: { id: "codex-integration" } }, contract.disclosures)).toBe(disclosed("codex-integration"));
  });

  it.each([
    ["the one tested version and platform", "tested with Codex 0.178.0 on macOS only"],
    ["what was not tested", "Other Codex versions, `rdd-migrate` and most RDD commands sent from Studio have not been tested with it"],
    ["the undocumented Skill syntax", "a syntax that OpenAI does not document"],
    ["the unsupported paths", "a closing parenthesis, a backslash, a control character or text that is not valid Unicode"],
    ["further Skills loaded by a mention", "A `$name` mention in your text loads the Skill of that name too"],
    ["untrusted folders", "does not load the project's `AGENTS.md` in a folder that it has marked untrusted"],
    ["no continuation from Studio", "Studio cannot continue a Codex conversation"],
    ["the required launch argument", "starts Codex with `--no-daemon`"],
    ["a command already launched", "can keep running and keep changing files"],
  ])("states %s", (_label, sentence) => {
    expect(text).toContain(sentence);
  });

  it("promises nowhere that closing a terminal stops changes to the project", () => {
    expect(text).not.toMatch(/guarantee/i);
    expect(statementText).not.toContain("Claude Code is the only supported");
  });
});
