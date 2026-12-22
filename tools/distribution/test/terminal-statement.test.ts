import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { canonicalSentence, checkStatementForm, parseStatement } from "../src/statement.js";
import { contract } from "./support/fixture.js";

// The package statement's terminal disclosure: it opens with the notice Studio itself shows, and says what is typed, seen and left running.

const statementText = readFileSync(path.join(import.meta.dirname, "..", "contract", "PLATFORMS.md"), "utf8");
const disclosed = (id: string): string => contract.disclosures.find((item) => item.id === id)?.description ?? "";
const contains = (text: string, parts: readonly string[]): void => {
  for (const part of parts) expect(text, part).toContain(part);
};
const text = disclosed("studio-terminal");
const noticeSource = readFileSync(path.join(import.meta.dirname, "..", "..", "..", "apps", "studio", "src", "shared", "terminal-notice.ts"), "utf8");
const notice = /export const TERMINAL_NOTICE =\s*"([^"]+)"/.exec(noticeSource)?.[1] ?? "";

describe("the studio-terminal disclosure", () => {
  it("is a required disclosure, once, and the real statement carries it in its canonical sentence", () => {
    expect(contract.disclosures.filter((item) => item.id === "studio-terminal")).toHaveLength(1);
    const parsed = parseStatement(statementText);
    expect(parsed.claims.filter((claim) => claim.type === "disclosure" && claim.fields["id"] === "studio-terminal")).toHaveLength(1);
    expect(checkStatementForm(parsed, contract.disclosures)).toEqual([]);
    expect(canonicalSentence({ type: "disclosure", fields: { id: "studio-terminal" } }, contract.disclosures)).toBe(disclosed("studio-terminal"));
  });

  it("opens with the notice that Studio shows, word for word (one source, repeated unchanged)", () => {
    expect(notice.length).toBeGreaterThan(100);
    expect(notice).toContain("Images you drop on a terminal are copied to a private temporary folder outside the project, kept until that terminal's program ends, and readable from there by what runs in it.");
    expect(text.startsWith(notice)).toBe(true);
  });

  it("tells what is typed into a running terminal, and that nothing is sent without the user", () => {
    contains(text, [
      "Nothing is sent without your own press of Send.",
      "Studio types into a running terminal in two cases only: the command you send to a running conversation, which it types there and sends, and the path of an image you drop on a terminal, which it pastes there and never sends.",
    ]);
    expect(text).not.toContain("types nothing into a running terminal");
  });

  it("states who can read a prompt, what can outlive Studio, and what other pages and computers cannot do", () => {
    contains(text, ["anyone who can list processes on this computer can read them", "If Studio is killed by force, a program that detached itself from its terminal, for example one started with `nohup`, can keep running", "cannot list, open, read or type into a terminal"]);
  });

  it("limits the hostile-output statement to the one browser it was checked in", () => {
    expect(text).toContain("The display of deliberately malicious terminal output has been checked in one browser only, Google Chrome on macOS.");
    expect(text).not.toMatch(/cannot run script|cannot read or write the clipboard/);
  });

  it("sits beside a third-party disclosure that names the packaged components", () => {
    contains(disclosed("third-party-code"), ["node-pty", "xterm.js", "React", "ws", "CodeMirror 6", "Lezer", "micromark", "mdast", "THIRD-PARTY-NOTICES.md"]);
  });
});
