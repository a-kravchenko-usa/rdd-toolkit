import { createHash } from "node:crypto";
import { mkdirSync, renameSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { checkPreparationRecord, checkRecords, decodeCell, encodeCell, entryDigest } from "../src/index.js";
import { put, temp } from "./helpers.js";

/**
 * Story 009, corrections C-8 and C-9: the preparation record (methodology section 7.10) and its checker:
 * plain-text cells with the percent encoding, the whole approved set persisted first, the explicit state
 * transitions and the invalidation by a material change.
 */

const sha = (text: string): string => createHash("sha256").update(text).digest("hex");
const HEADER = ["# Preparation record", "Procedure: /somewhere/procedure.md", `Procedure SHA-256: ${"a".repeat(64)}`, "Resume: read the procedure at that location, then continue."].join("\n");
const TABLE_HEAD = "| ID | Category | Original path | Entry type | Digest | Moved to | State | Approval | Date | Note |\n|---|---|---|---|---|---|---|---|---|---|";

interface Row {
  id: string;
  category?: string;
  original: string;
  type?: string;
  digest: string;
  state: string;
  note?: string;
}

interface Confirmation {
  id: string;
  scope?: string;
  session: string;
  text?: string;
}

const ONE_CONFIRMATION: Confirmation[] = [{ id: "C-001", session: "s-1a2b3c4d" }];

function record(rows: Row[], confirmations: Confirmation[] = ONE_CONFIRMATION): string {
  const given = confirmations.map((c) => `| ${c.id} | ${c.scope ?? "relocation"} | ${c.session} | ${c.text ?? "Product Owner: no other process, session or person is changing the project"} | 2026-12-07 |`);
  const lines = rows.map((r) => `| ${r.id} | ${r.category ?? "a"} | ${encodeCell(r.original)} | ${r.type ?? "file"} | ${r.digest} | rdd-preparation/relocated/${r.id}-moved.txt | ${r.state} | Product Owner approved ${r.id} by name | 2026-12-07 | ${r.note ?? "-"} |`);
  return `${HEADER}\n\n## Relocations\n\n${TABLE_HEAD}\n${lines.join("\n")}\n\n## Confirmations\n\n| ID | Scope | Session | Confirmation | Date |\n|---|---|---|---|---|\n${given.join("\n")}${given.length > 0 ? "\n" : ""}\n## Helpers\n\n| ID | Path | Purpose | SHA-256 | Approval | Date |\n|---|---|---|---|---|---|\n`;
}

const codes = async (root: string): Promise<string[]> => (await checkPreparationRecord(root)).map((f) => f.code).sort();

describe("the plain-text encoding of a cell (C-9)", () => {
  it("encodes the Markdown delimiters, the percent sign, the backslash and control characters byte by byte, and nothing else", () => {
    expect(encodeCell("a|b")).toBe("a%7Cb");
    expect(encodeCell("`x`")).toBe("%60x%60");
    expect(encodeCell("100%")).toBe("100%25");
    expect(encodeCell("back\\slash")).toBe("back%5Cslash");
    expect(encodeCell("line\nbreak\tTab")).toBe("line%0Abreak%09Tab");
    expect(encodeCell("plain name-1.md")).toBe("plain name-1.md");
    expect(encodeCell("dossier-é")).toBe("dossier-é");
  });

  it("is reversed exactly, and refuses a cell that is not validly or canonically encoded", () => {
    for (const text of ["a|b`c\\d%e", "ünï|côde`", "tab\there", "", "%7C"]) expect(decodeCell(encodeCell(text))).toBe(text);
    expect(decodeCell("a%7")).toBeUndefined();
    expect(decodeCell("a%7c")).toBeUndefined();
    expect(decodeCell("a|b")).toBeUndefined();
    expect(decodeCell("a`b")).toBeUndefined();
  });
});

describe("the directory digest of the record format", () => {
  it("lists the entries directly inside, sorted by name in byte order, each with its own digest; a nested directory is computed the same way", async () => {
    const root = temp();
    put(root, "d/b.txt", "B");
    put(root, "d/a.txt", "A");
    put(root, "d/sub/c.txt", "C");
    const inner = sha(`c.txt\0file\0${sha("C")}\n`);
    const expected = sha(`a.txt\0file\0${sha("A")}\nb.txt\0file\0${sha("B")}\nsub\0directory\0${inner}\n`);
    expect(await entryDigest(path.join(root, "d"))).toEqual({ type: "directory", digest: expected });
  });
});

describe("the preparation record checker", () => {
  function project(): { root: string; digest: string } {
    const root = temp();
    put(root, "AGENTS.md", "legacy instructions");
    put(root, "CLAUDE.md", "more legacy");
    return { root, digest: sha("legacy instructions") };
  }

  it("accepts a persisted approved set whose first item is planned", async () => {
    const { root, digest } = project();
    put(root, "rdd-preparation/RECORD.md", record([{ id: "P-001", original: "AGENTS.md", digest, state: "planned" }, { id: "P-002", original: "CLAUDE.md", digest: sha("more legacy"), state: "approved" }]));
    expect(await codes(root)).toEqual([]);
  });

  it("accepts a completed item (moved: original gone, destination present, digest equal) and an item moved but not yet marked", async () => {
    const { root, digest } = project();
    mkdirSync(path.join(root, "rdd-preparation", "relocated"), { recursive: true });
    renameSync(path.join(root, "AGENTS.md"), path.join(root, "rdd-preparation", "relocated", "P-001-moved.txt"));
    put(root, "rdd-preparation/RECORD.md", record([{ id: "P-001", original: "AGENTS.md", digest, state: "moved" }, { id: "P-002", original: "CLAUDE.md", digest: sha("more legacy"), state: "approved" }]));
    expect(await codes(root)).toEqual([]);
    put(root, "rdd-preparation/RECORD.md", record([{ id: "P-001", original: "AGENTS.md", digest, state: "planned" }, { id: "P-002", original: "CLAUDE.md", digest: sha("more legacy"), state: "approved" }]));
    expect(await codes(root)).toEqual([]);
  });

  it("refuses a state that the file system contradicts: an approved item already moved, a moved item still in place, a digest that differs", async () => {
    const { root, digest } = project();
    put(root, "rdd-preparation/RECORD.md", record([{ id: "P-001", original: "AGENTS.md", digest, state: "moved" }]));
    expect(await codes(root)).toEqual(["prep-state-mismatch"]);
    put(root, "rdd-preparation/RECORD.md", record([{ id: "P-001", original: "AGENTS.md", digest: sha("something else"), state: "approved" }]));
    expect(await codes(root)).toEqual(["prep-state-mismatch"]);
  });

  it("an original that no longer matches its approved digest is detected, and its row is valid only once invalidated with a reason", async () => {
    const { root } = project();
    put(root, "rdd-preparation/RECORD.md", record([{ id: "P-001", original: "AGENTS.md", digest: sha("legacy instructions"), state: "approved" }]));
    put(root, "AGENTS.md", "legacy instructions\n# edited after approval");
    expect(await codes(root)).toEqual(["prep-state-mismatch"]);
    put(root, "rdd-preparation/RECORD.md", record([{ id: "P-001", original: "AGENTS.md", digest: sha("legacy instructions"), state: "invalidated", note: "original changed after approval" }, { id: "P-002", original: "AGENTS.md", digest: sha("legacy instructions\n# edited after approval"), state: "approved" }]));
    expect(await codes(root)).toEqual([]);
    put(root, "rdd-preparation/RECORD.md", record([{ id: "P-001", original: "AGENTS.md", digest: sha("legacy instructions"), state: "invalidated" }]));
    expect(await codes(root)).toEqual(["prep-note"]);
  });

  it("enforces one planned row and ID order: no approved row before a planned or moved one", async () => {
    const { root, digest } = project();
    put(root, "rdd-preparation/RECORD.md", record([{ id: "P-001", original: "AGENTS.md", digest, state: "approved" }, { id: "P-002", original: "CLAUDE.md", digest: sha("more legacy"), state: "planned" }]));
    expect(await codes(root)).toContain("prep-order");
    put(root, "rdd-preparation/RECORD.md", record([{ id: "P-001", original: "AGENTS.md", digest, state: "planned" }, { id: "P-002", original: "CLAUDE.md", digest: sha("more legacy"), state: "planned" }]));
    expect(await codes(root)).toContain("prep-order");
  });

  it("refuses markup in a cell: a backtick, a raw backslash, an unencoded delimiter or percent, an invalid state, a missing approval, an unordered or reused ID", async () => {
    const { root, digest } = project();
    const base = record([{ id: "P-001", original: "AGENTS.md", digest, state: "approved" }]);
    put(root, "rdd-preparation/RECORD.md", base.replace("| AGENTS.md |", "| `AGENTS.md` |"));
    expect(await codes(root)).toContain("prep-cell-original");
    put(root, "rdd-preparation/RECORD.md", base.replace("| AGENTS.md |", "| AGENTS%.md |"));
    expect(await codes(root)).toContain("prep-cell-original");
    put(root, "rdd-preparation/RECORD.md", base.replace("| approved |", "| pending |"));
    expect(await codes(root)).toContain("prep-state");
    put(root, "rdd-preparation/RECORD.md", base.replace("| Product Owner approved P-001 by name |", "| - |"));
    expect(await codes(root)).toContain("prep-approval");
    put(root, "rdd-preparation/RECORD.md", record([{ id: "P-002", original: "AGENTS.md", digest, state: "approved" }, { id: "P-001", original: "CLAUDE.md", digest: sha("more legacy"), state: "approved" }]));
    expect(await codes(root)).toContain("prep-id-order");
  });

  it("handles a name that holds the Markdown delimiters: the cell carries the percent encoding and the item is verified at its real path", async () => {
    const root = temp();
    const name = "knowledge/ongoing/sprint`1|old";
    put(root, `${name}/notes.md`, "legacy notes");
    const listing = await entryDigest(path.join(root, ...name.split("/")));
    put(root, "rdd-preparation/RECORD.md", record([{ id: "P-001", category: "b", original: name, type: "directory", digest: listing?.digest ?? "", state: "approved" }]));
    expect(await codes(root)).toEqual([]);
    expect(encodeCell(name)).toBe("knowledge/ongoing/sprint%601%7Cold");
    put(root, "rdd-preparation/RECORD.md", record([{ id: "P-001", category: "b", original: name, type: "directory", digest: listing?.digest ?? "", state: "approved" }]).replace("sprint%601%7Cold", "sprint`1|old"));
    expect((await codes(root)).length).toBeGreaterThan(0);
  });

  it("checks the header lines and the Helpers table (path, digest, approval)", async () => {
    const { root, digest } = project();
    put(root, "rdd-preparation/RECORD.md", record([{ id: "P-001", original: "AGENTS.md", digest, state: "approved" }]).replace("Procedure: /somewhere/procedure.md", "Procedure:"));
    expect(await codes(root)).toContain("prep-header");
    put(root, "rdd-preparation/helpers/digest.py", "print(1)");
    const helperDigest = sha("print(1)");
    const good = record([{ id: "P-001", original: "AGENTS.md", digest, state: "approved" }]) + `| H-001 | rdd-preparation/helpers/digest.py | directory digest | ${helperDigest} | Product Owner approved H-001 | 2026-12-07 |\n`;
    put(root, "rdd-preparation/RECORD.md", good);
    expect(await codes(root)).toEqual([]);
    put(root, "rdd-preparation/helpers/digest.py", "print(2)");
    expect(await codes(root)).toEqual(["prep-helper-changed"]);
    put(root, "rdd-preparation/RECORD.md", good.replace("Product Owner approved H-001", "-"));
    put(root, "rdd-preparation/helpers/digest.py", "print(1)");
    expect(await codes(root)).toEqual(["prep-helper-approval"]);
  });
});

describe("category e and the persisted coordination confirmations (correction package B-2/1: F-1, F-2)", () => {
  function project(): { root: string; digest: string } {
    const root = temp();
    put(root, ".cursorrules", "rules of another agent");
    put(root, "AGENTS.md", "legacy instructions");
    return { root, digest: sha("rules of another agent") };
  }

  it("accepts a legacy agent instruction file as category e, whatever its state, and refuses an unknown category", async () => {
    const { root, digest } = project();
    put(root, "rdd-preparation/RECORD.md", record([{ id: "P-001", category: "e", original: ".cursorrules", digest, state: "approved" }]));
    expect(await codes(root)).toEqual([]);
    put(root, "rdd-preparation/RECORD.md", record([{ id: "P-001", category: "f", original: ".cursorrules", digest, state: "approved" }]));
    expect(await codes(root)).toEqual(["prep-category"]);
  });

  it("a note may carry a reason on any row; only an invalidated row must give one", async () => {
    const { root, digest } = project();
    put(root, "rdd-preparation/RECORD.md", record([{ id: "P-001", category: "e", original: ".cursorrules", digest, state: "approved", note: "requested by name" }]));
    expect(await codes(root)).toEqual([]);
    put(root, "rdd-preparation/RECORD.md", record([{ id: "P-001", category: "e", original: ".cursorrules", digest, state: "approved", note: "" }]));
    expect(await codes(root)).toEqual(["prep-note"]);
  });

  it("needs a relocation confirmation once any row is planned, moved or reversed, and none while the rows only wait", async () => {
    const { root, digest } = project();
    const rows: Row[] = [{ id: "P-001", original: "AGENTS.md", digest: sha("legacy instructions"), state: "planned" }];
    put(root, "rdd-preparation/RECORD.md", record(rows, []));
    expect(await codes(root)).toEqual(["prep-confirmation-missing"]);
    put(root, "rdd-preparation/RECORD.md", record([{ id: "P-001", original: "AGENTS.md", digest: sha("legacy instructions"), state: "approved" }], []));
    expect(await codes(root)).toEqual([]);
    expect(digest).toHaveLength(64);
  });

  it("one confirmation per session and scope: a second session adds a row, a reused session identity is refused", async () => {
    const { root } = project();
    const rows: Row[] = [{ id: "P-001", original: "AGENTS.md", digest: sha("legacy instructions"), state: "planned" }];
    put(root, "rdd-preparation/RECORD.md", record(rows, [{ id: "C-001", session: "s-1a2b3c4d" }, { id: "C-002", session: "s-5e6f7a8b" }]));
    expect(await codes(root)).toEqual([]);
    put(root, "rdd-preparation/RECORD.md", record(rows, [{ id: "C-001", session: "s-1a2b3c4d" }, { id: "C-002", session: "s-1a2b3c4d" }]));
    expect(await codes(root)).toEqual(["prep-confirmation-session-reused"]);
    put(root, "rdd-preparation/RECORD.md", record(rows, [{ id: "C-001", session: "s-1a2b3c4d" }, { id: "C-002", scope: "reversal", session: "s-1a2b3c4d" }]));
    expect(await codes(root)).toEqual([]);
  });

  it("refuses an unknown scope, a missing session or confirmation, an unordered or reused ID, and markup in a cell", async () => {
    const { root } = project();
    const rows: Row[] = [{ id: "P-001", original: "AGENTS.md", digest: sha("legacy instructions"), state: "planned" }];
    const check = async (confirmations: Confirmation[]): Promise<string[]> => {
      put(root, "rdd-preparation/RECORD.md", record(rows, confirmations));
      return codes(root);
    };
    expect(await check([{ id: "C-001", scope: "everything", session: "s-1a2b3c4d" }])).toContain("prep-confirmation-scope");
    expect(await check([{ id: "C-001", session: "-" }])).toContain("prep-confirmation-session");
    expect(await check([{ id: "C-001", session: "two words" }])).toContain("prep-confirmation-session");
    expect(await check([{ id: "C-001", session: "s-1a2b3c4d", text: "-" }])).toContain("prep-confirmation-text");
    expect(await check([{ id: "C-002", session: "s-1a2b3c4d" }, { id: "C-001", session: "s-5e6f7a8b" }])).toContain("prep-confirmation-id-order");
    expect(await check([{ id: "C-001", session: "s-1a2b3c4d" }, { id: "C-001", session: "s-5e6f7a8b" }])).toContain("prep-confirmation-id-order");
    expect(await check([{ id: "C-1", session: "s-1a2b3c4d" }])).toContain("prep-confirmation-id");
    expect(await check([{ id: "C-001", session: "s-1a2b3c4d", text: "said `yes`" }])).toContain("prep-confirmation-cell");
  });

  it("a reversed row needs a confirmation of scope reversal besides the relocation one", async () => {
    const { root } = project();
    const rows: Row[] = [{ id: "P-001", original: "AGENTS.md", digest: sha("legacy instructions"), state: "reversed" }];
    put(root, "rdd-preparation/RECORD.md", record(rows, [{ id: "C-001", session: "s-1a2b3c4d" }]));
    expect(await codes(root)).toEqual(["prep-confirmation-missing"]);
    put(root, "rdd-preparation/RECORD.md", record(rows, [{ id: "C-001", session: "s-1a2b3c4d" }, { id: "C-002", scope: "reversal", session: "s-5e6f7a8b" }]));
    expect(await codes(root)).toEqual([]);
  });
});

describe("the record checker runs the preparation checks too", () => {
  it("check-records reports a preparation finding next to the Story 000 findings", async () => {
    const root = temp();
    put(root, "AGENTS.md", "x");
    put(root, "rdd-preparation/RECORD.md", record([{ id: "P-001", original: "AGENTS.md", digest: sha("other"), state: "approved" }]));
    expect((await checkRecords(root)).map((f) => f.code)).toEqual(expect.arrayContaining(["prep-state-mismatch"]));
  });
});
