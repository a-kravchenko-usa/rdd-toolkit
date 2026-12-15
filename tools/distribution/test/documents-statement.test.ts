import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { canonicalSentence, checkStatementForm, parseStatement } from "../src/statement.js";
import { contract } from "./support/fixture.js";

// Story v2/005, slice 11 (FR-045, FR-014 to FR-021; gate PA-1, approved 2026-12-09 with five corrections): the package statement's document
// disclosure, as a contract the statement must carry and the real statement does carry. The statements are checked for what they say about
// the verification scope, never for more than the evidence supports.

const here = path.dirname(new URL(import.meta.url).pathname);
const statementText = readFileSync(path.join(here, "..", "contract", "PLATFORMS.md"), "utf8");
const disclosure = contract.disclosures.find((item) => item.id === "studio-documents");
const text = disclosure?.description ?? "";
const part = (from: string, to: string): string => text.slice(text.indexOf(from), text.indexOf(to));

describe("the studio-documents disclosure", () => {
  it("is a required disclosure, once, and the real statement carries it in its canonical sentence", () => {
    expect(contract.disclosures.filter((item) => item.id === "studio-documents")).toHaveLength(1);
    const parsed = parseStatement(statementText);
    expect(parsed.claims.some((claim) => claim.type === "disclosure" && claim.fields["id"] === "studio-documents")).toBe(true);
    expect(checkStatementForm(parsed, contract.disclosures)).toEqual([]);
    expect(canonicalSentence({ type: "disclosure", fields: { id: "studio-documents" } }, contract.disclosures)).toBe(text);
  });

  it("states that a detected concurrent change is never overwritten, and does not claim the check-to-replace instant is closed (FS-1)", () => {
    expect(text).toContain("never overwrites a concurrent change that it detects");
    expect(text).toContain("does not close the instant between Studio's last check and its replacement");
    const notGuaranteed = text.slice(text.indexOf("Not guaranteed:"));
    expect(notGuaranteed).toContain("in the instant between Studio's last check and its replacement");
    expect(notGuaranteed).toContain("conditional creation");
    expect(notGuaranteed).toContain("not strictly exclusive");
    expect(text).not.toMatch(/exclusive creation|atomic creation|never replaces text that Studio has not seen/);
  });

  it("separates the tested kill of the Studio process from physical power loss, which is not tested and not claimed", () => {
    expect(part("Guaranteed and tested:", "Within the situations tested")).toContain("killed at the points the tests hold");
    const notGuaranteed = text.slice(text.indexOf("Not guaranteed:"));
    expect(notGuaranteed).toContain("physical power loss or an operating-system crash");
    expect(notGuaranteed).toContain("that was not tested (only the kill of the Studio process was), and nothing is claimed about it");
  });

  it("lists group ownership, access control lists, extended attributes, file flags and creation time as not preserved (FS-5)", () => {
    const notGuaranteed = text.slice(text.indexOf("Not guaranteed:"));
    for (const item of ["group ownership", "access control lists", "extended attributes", "file flags", "creation time"]) expect(notGuaranteed, item).toContain(item);
  });

  it("distinguishes the controlled cleanup of the temporary files Studio owns from abandoned ones it never removes on a later launch (FS-4)", () => {
    expect(text).toContain("Controlled cleanup: a temporary file that the running Studio created for a save is removed");
    const abandoned = text.slice(text.indexOf("Abandoned temporary files:"));
    for (const item of ["`.rdd-save-`", "16 hexadecimal characters", "never removes such a file on a later launch", "`rdd validate` does not report it", "you can delete it"]) expect(abandoned, item).toContain(item);
  });

  it("states the renderer and origin-scan guarantees only within what was verified: renderer output and sources, no browser, no run-time addresses", () => {
    const construction = part("By construction, tested on what the renderer produces", "Not guaranteed:");
    for (const item of ["but not in a real browser", "no browser was used to verify that a browser enforces it", "cannot see an address assembled while the page runs", "concerns only strings that name no host"]) expect(construction, item).toContain(item);
    expect(text).toContain("Not verified: the editor and the rendering were not driven in any browser");
    expect(text).toContain("(Issue Q-007)");
    expect(text).not.toContain("RB-002");
  });

  it("states that the limit raise needs the capability and fails closed, and that nothing is read by name-list protection beyond names", () => {
    expect(text).toContain("accepted only on a connection that has proved that capability");
    expect(text).toContain("if that field were absent such a save would be refused");
    expect(text).toContain("the list is by name only");
    expect(text).toContain("the content is not scanned");
  });

  it("corrects the observation disclosure instead of contradicting it: the project view reads metadata only, the workspace is described apart", () => {
    const observation = contract.disclosures.find((item) => item.id === "studio-observation")?.description ?? "";
    expect(observation).toContain("the observation itself reads no file content and writes nothing to the project");
    expect(observation).not.toContain("no file content is read and nothing is written to the project");
  });

  it("names every package the page now bundles in the third-party disclosure", () => {
    const third = contract.disclosures.find((item) => item.id === "third-party-code")?.description ?? "";
    for (const name of ["CodeMirror 6", "Lezer", "micromark", "mdast", "React", "xterm.js", "bundled and not carried as files"]) expect(third, name).toContain(name);
  });

  it("says released history is read-only, that the status is read before each write, and discloses the instant without a bound (Story v2/011, NFR-7)", () => {
    const text = disclosure?.description ?? "";
    expect(text).toContain("Released history is read-only in Studio");
    expect(text).toContain("reading the status from disk immediately before each write");
    expect(text).toContain("Terminals, editors and other programs are not restricted");
    expect(text).toContain("its maximum is not known and none is claimed");
    expect(text).not.toMatch(/release[^.]*within \d/);
  });
});

// Story v2/011, slice 8: the Working Tree Review disclosure, the one place the package says that Studio runs Git.
describe("the studio-working-tree disclosure", () => {
  const review = contract.disclosures.find((item) => item.id === "studio-working-tree")?.description ?? "";

  it("is a required disclosure, once, carried by the real statement in its canonical sentence", () => {
    expect(contract.disclosures.filter((item) => item.id === "studio-working-tree")).toHaveLength(1);
    const parsed = parseStatement(statementText);
    expect(parsed.claims.some((claim) => claim.type === "disclosure" && claim.fields["id"] === "studio-working-tree")).toBe(true);
    expect(checkStatementForm(parsed, contract.disclosures)).toEqual([]);
    expect(canonicalSentence({ type: "disclosure", fields: { id: "studio-working-tree" } }, contract.disclosures)).toBe(review);
  });

  it("says when Git runs, what it is kept from doing, what a discard cannot close and that nothing is kept", () => {
    for (const phrase of [
      "runs the Git installed on your computer, only on your request",
      "never on a timer",
      "It never commits, pushes, pulls",
      "a file that needs a filter is shown without a difference and never discarded",
      "does not look into submodules",
    ]) expect(review, phrase).toContain(phrase);
    const notGuaranteed = review.slice(review.indexOf("Not guaranteed:"));
    for (const phrase of ["does not close the instant between its last check and Git's action", "some may already be discarded", "Studio keeps no copy"]) expect(notGuaranteed, phrase).toContain(phrase);
  });

  it("leaves the document disclosure's statement about version control to the document workspace", () => {
    expect(text).toContain("the document workspace keeps no copy of earlier versions and uses no version control");
  });
});

// Story v2/011, slice 9: the Knowledge Search disclosure, the one place the package says that Studio reads document contents for a search.
describe("the studio-search disclosure", () => {
  const search = contract.disclosures.find((item) => item.id === "studio-search")?.description ?? "";

  it("is a required disclosure, once, carried by the real statement, and says what is read, what never is and the limits", () => {
    expect(contract.disclosures.filter((item) => item.id === "studio-search")).toHaveLength(1);
    expect(parseStatement(statementText).claims.some((claim) => claim.type === "disclosure" && claim.fields["id"] === "studio-search")).toBe(true);
    expect(canonicalSentence({ type: "disclosure", fields: { id: "studio-search" } }, contract.disclosures)).toBe(search);
    for (const phrase of ["only inside the project's knowledge/ folder", "only when you tick the option", "never reads through a link", "protected name", "no document over 1 MiB", "Nothing is stored or indexed", "5,000 documents and 64 MiB", "says it is partial"]) expect(search, phrase).toContain(phrase);
  });
});
