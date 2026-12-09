import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { canonicalSentence, checkStatementForm, parseStatement } from "../src/statement.js";
import { contract } from "./support/fixture.js";

// Story v2/004, slice 8 (FR-020, FR-025, PD-13; gate PA-1, F-3): the package statement's terminal disclosure, as a contract that the
// statement must carry and the real statement does carry. The consistency gate itself is exercised by the statement tests of Story v2/002.

const here = path.dirname(new URL(import.meta.url).pathname);
const statementText = readFileSync(path.join(here, "..", "contract", "PLATFORMS.md"), "utf8");
const disclosure = contract.disclosures.find((item) => item.id === "studio-terminal");
const noticeSource = readFileSync(path.join(here, "..", "..", "..", "apps", "studio", "src", "shared", "terminal-notice.ts"), "utf8");
const notice = /export const TERMINAL_NOTICE =\s*"([^"]+)"/.exec(noticeSource)?.[1] ?? "";

describe("the studio-terminal disclosure", () => {
  it("is a required disclosure and the real statement carries it in its canonical sentence", () => {
    expect(disclosure).toBeDefined();
    const parsed = parseStatement(statementText);
    expect(parsed.claims.some((claim) => claim.type === "disclosure" && claim.fields["id"] === "studio-terminal")).toBe(true);
    expect(checkStatementForm(parsed, contract.disclosures)).toEqual([]);
    expect(canonicalSentence({ type: "disclosure", fields: { id: "studio-terminal" } }, contract.disclosures)).toBe(disclosure?.description);
  });

  it("opens with the notice that Studio shows, word for word (PD-13: one source, repeated unchanged)", () => {
    expect(notice.length).toBeGreaterThan(100);
    expect(disclosure?.description.startsWith(notice)).toBe(true);
  });

  it("states what is guaranteed and tested, and what is not, including the accepted restoration limit (Issue Q-009)", () => {
    const text = disclosure?.description ?? "";
    for (const part of ["Guaranteed and tested:", "Not guaranteed:", "is not a sandbox", "the terminal capability is never a cookie", "Issue Q-009", "met only in part", "survives"]) expect(text, part).toContain(part);
  });

  it("keeps what holds by construction apart from what was tested, and does not claim hostile output was tested (Issue Q-013, Product Owner requirement of 2026-12-08)", () => {
    const text = disclosure?.description ?? "";
    const tested = text.slice(text.indexOf("Guaranteed and tested:"), text.indexOf("By construction and by checks"));
    expect(tested.length).toBeGreaterThan(100);
    // The clause that overstated the evidence is no longer in the "Guaranteed and tested" part, in any wording.
    for (const phrase of ["cannot run script in the page", "read or write the clipboard", "open a window", "navigate it"]) expect(tested, phrase).not.toContain(phrase);
    const construction = text.slice(text.indexOf("By construction and by checks"), text.indexOf("Not guaranteed:"));
    for (const part of ["not verified by running hostile output", "No test feeds a hostile escape sequence", "it is not claimed that", "Issue Q-013", "Release Blocker RB-002", "unverified"]) expect(construction, part).toContain(part);
    expect(text.match(/Guaranteed and tested:/g)).toHaveLength(1);
  });

  it("separates what was checked inside the network block from what was not: the terminal checks make no isolation claim and no browser was used", () => {
    const text = disclosure?.description ?? "";
    expect(text).toContain("outside the network block");
    expect(text).toContain("cover only the checks that ran inside the block");
    expect(text).toContain("no browser was used");
    expect(text).toContain("Node.js 24.22.2 only");
    expect(statementText).toMatch(/\*\*outside\*\* the network block/);
    // The Studio claim and the isolation claim say which checks ran inside the block and which did not (F-3).
    expect(statementText).toContain("its terminal checks ran without that block");
    expect(statementText).toContain("the terminal checks of that run ran outside the block and are not covered");
    // No isolation or browser claim is attached to the terminal run: the only isolation claims are the ones of the blocked run.
    expect(parseStatement(statementText).claims.filter((claim) => claim.type === "studio-browsers")).toEqual([]);
  });

  it("is not weaker than the third-party disclosure it sits beside: that one names every packaged component", () => {
    const third = contract.disclosures.find((item) => item.id === "third-party-code")?.description ?? "";
    for (const name of ["node-pty", "xterm.js", "React", "ws"]) expect(third, name).toContain(name);
  });
});
