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

  it("tells what is typed into a running terminal truthfully, and how images are kept, in the notice and in the disclosure alike (Story v2.1/011, FR-023, AC-021)", () => {
    const text = disclosure?.description ?? "";
    // The notice (shown by Studio and printed by `rdd studio --help`) names the image copies; the disclosure opens with it unchanged
    expect(notice).toContain("Images you drop on an agent's terminal are copied to a private temporary folder outside the project, kept until that terminal's program ends, and read by the agent from there.");
    expect(text.startsWith(notice)).toBe(true);
    // The sentence that said nothing was typed into a running terminal is out of date and is replaced by the two real cases
    expect(text).not.toContain("types nothing into a running terminal");
    expect(text).not.toContain("beside a session's effort");
    expect(text).toContain("Studio types into a running terminal in two cases only: the command you send to a running conversation, which it types there and sends, and the path of an image you drop on an agent's terminal, which it pastes at the prompt and never sends.");
    expect(statementText).toContain(text);
  });

  it("states what is guaranteed and tested, and what is not, including the accepted restoration limit (Issue Q-009)", () => {
    const text = disclosure?.description ?? "";
    for (const part of ["Guaranteed and tested:", "Not guaranteed:", "is not a sandbox", "the terminal capability is never a cookie", "Issue Q-009", "met only in part", "survives"]) expect(text, part).toContain(part);
  });

  it("keeps what holds by construction apart from what was tested, claims hostile output only as far as it was executed (server emulator, real shell, page link opener) and never as a browser result (Issue Q-013; RB-004; Story v2/012, slice 10)", () => {
    const text = disclosure?.description ?? "";
    const tested = text.slice(text.indexOf("Guaranteed and tested:"), text.indexOf("By construction and by checks"));
    expect(tested.length).toBeGreaterThan(100);
    // What the executed checks cover is under "Guaranteed and tested", in the words of what ran: a real shell, a real instance, the output as output.
    for (const part of ["hostile output", "run by a real shell in a real Studio instance", "carried only as that terminal's output", "keeps the cursor on the screen", "without a title, clipboard or hyperlink sequence", "opens only an http or https address"]) expect(tested, part).toContain(part);
    // The clauses that would be browser results are still not in the "Guaranteed and tested" part, in any wording.
    for (const phrase of ["cannot run script in the page", "read or write the clipboard", "open a window", "navigate it", "draw outside"]) expect(tested, phrase).not.toContain(phrase);
    const construction = text.slice(text.indexOf("By construction and by checks"), text.indexOf("Not guaranteed:"));
    for (const part of ["not verified in a browser", "do not drive a browser", "it is not claimed that", "Issue Q-013", "Release Blocker RB-004", "unverified"]) expect(construction, part).toContain(part);
    // The withdrawn Release Blocker is no longer cited, and nothing says that hostile output was never executed.
    expect(text).not.toContain("RB-002");
    for (const stale of ["not verified by running hostile output", "No test feeds a hostile escape sequence"]) expect(text, stale).not.toContain(stale);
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
    expect(statementText).toContain("its terminal, command, archive and continuous-session checks ran without that block");
    expect(statementText).toContain("the terminal, command, archive and continuous-session checks of that run ran outside the block and are not covered");
    // No isolation or browser claim is attached to the terminal run: the only isolation claims are the ones of the blocked run.
    expect(parseStatement(statementText).claims.filter((claim) => claim.type === "studio-browsers")).toEqual([]);
  });

  it("is not weaker than the third-party disclosure it sits beside: that one names every packaged component", () => {
    const third = contract.disclosures.find((item) => item.id === "third-party-code")?.description ?? "";
    for (const name of ["node-pty", "xterm.js", "React", "ws"]) expect(third, name).toContain(name);
  });
});
