import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { canonicalSentence, checkStatementForm, parseStatement } from "../src/statement.js";
import { contract } from "./support/fixture.js";

// The package statement's disclosures of what Studio reads and writes: documents, Working Tree Review and Knowledge Search.

const statementText = readFileSync(path.join(import.meta.dirname, "..", "contract", "PLATFORMS.md"), "utf8");
const disclosed = (id: string): string => contract.disclosures.find((item) => item.id === id)?.description ?? "";
const contains = (text: string, parts: readonly string[]): void => {
  for (const part of parts) expect(text, part).toContain(part);
};

describe("the studio-documents disclosure", () => {
  const text = disclosed("studio-documents");
  it("is a required disclosure, once, and the real statement carries it in its canonical sentence", () => {
    expect(contract.disclosures.filter((item) => item.id === "studio-documents")).toHaveLength(1);
    const parsed = parseStatement(statementText);
    expect(parsed.claims.filter((claim) => claim.type === "disclosure" && claim.fields["id"] === "studio-documents")).toHaveLength(1);
    expect(checkStatementForm(parsed, contract.disclosures)).toEqual([]);
    expect(canonicalSentence({ type: "disclosure", fields: { id: "studio-documents" } }, contract.disclosures)).toBe(disclosed("studio-documents"));
  });

  it("states that a save needs the version last loaded, and that the check-to-save instant is not closed", () => {
    contains(text, ["only if the file on disk still has the version the page last loaded or saved", "shows a conflict and writes nothing", "does not close the instant between that check and the save", "is overwritten"]);
    expect(text).not.toMatch(/exclusive creation|atomic creation|never overwrites/);
  });

  it("claims nothing about a power loss, keeps no history, and tells what a killed save can leave", () => {
    contains(text, ["What a power loss or an operating-system crash during a save leaves behind has not been tested", "keeps no history, backup or copy", "`.rdd-save-`", "16 hexadecimal characters", "does not remove it later", "you can delete it"]);
  });

  it("lists the file attributes that a save does not preserve", () => {
    contains(text.slice(text.indexOf("but not its")), ["group ownership", "access control lists", "extended attributes", "file flags", "creation time"]);
  });

  it("states that protection is by name only and that released versions are read-only in Studio alone", () => {
    contains(text, ["`.env`", "by name only", "content is not scanned", "documents of a released version are read-only in Studio", "can still land in it", "terminals, editors and other programs are not restricted"]);
    expect(text).not.toMatch(/release[^.]*within \d/);
  });

  it("states how a shown document treats HTML, images and links", () => {
    contains(text, ["raw HTML appears as text except simple image tags, comments and bare `<div>` and `<p>` tags", "only images that are files of the project are shown, never images from the web", "a link opens only an `http` or `https` address, on your click"]);
  });
});

// The one place the package says that Studio runs Git.
describe("the studio-working-tree disclosure", () => {
  const review = disclosed("studio-working-tree");
  it("is a required disclosure, once, and the real statement carries it in its canonical sentence", () => {
    expect(contract.disclosures.filter((item) => item.id === "studio-working-tree")).toHaveLength(1);
    const parsed = parseStatement(statementText);
    expect(parsed.claims.filter((claim) => claim.type === "disclosure" && claim.fields["id"] === "studio-working-tree")).toHaveLength(1);
    expect(checkStatementForm(parsed, contract.disclosures)).toEqual([]);
    expect(canonicalSentence({ type: "disclosure", fields: { id: "studio-working-tree" } }, contract.disclosures)).toBe(disclosed("studio-working-tree"));
  });

  it("says when Git runs, what it never does, what a discard cannot close and that nothing is kept", () => {
    contains(review, [
      "runs the Git installed on your computer",
      "never on a timer",
      "It never commits, pushes, pulls",
      "shown without a difference and never discarded",
      "submodules are not examined",
      "in the instant between Studio's last check and Git's action is discarded too",
      "some may already be discarded",
      "cannot be recovered through Studio",
    ]);
  });
});

// The one place the package says that Studio reads document contents for a search.
describe("the studio-search disclosure", () => {
  it("is a required disclosure, once, and the real statement carries it in its canonical sentence", () => {
    expect(contract.disclosures.filter((item) => item.id === "studio-search")).toHaveLength(1);
    const parsed = parseStatement(statementText);
    expect(parsed.claims.filter((claim) => claim.type === "disclosure" && claim.fields["id"] === "studio-search")).toHaveLength(1);
    expect(checkStatementForm(parsed, contract.disclosures)).toEqual([]);
    expect(canonicalSentence({ type: "disclosure", fields: { id: "studio-search" } }, contract.disclosures)).toBe(disclosed("studio-search"));
  });

  it("says what is read, what never is and the limits", () => {
    contains(disclosed("studio-search"), ["only inside the project's `knowledge/` folder", "only when you tick the option", "never reads through a link", "protected name", "no document over 1 MiB", "Nothing is stored or indexed", "5,000 documents and 64 MiB", "says it is partial"]);
  });
});
