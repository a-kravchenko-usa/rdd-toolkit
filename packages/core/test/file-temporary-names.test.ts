import path from "node:path";
import { chmodSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DOCUMENT_TEMPORARY_NAME, isDocumentTemporaryName } from "../src/documents/access.js";
import { fixture } from "./documents-helpers.js";
import { write } from "./initialization-helpers.js";

// Story v2/005, slice 2 (plan SG-2): the save temporary's name is declared once, and no content read ever returns its content.

describe("the save temporary's name (SG-2)", () => {
  it("is `.rdd-save-` and 16 lowercase hexadecimal characters and `.tmp`, and nothing else", () => {
    expect(DOCUMENT_TEMPORARY_NAME.source).toBe("^\\.rdd-save-[0-9a-f]{16}\\.tmp$");
    for (const name of [".rdd-save-0123456789abcdef.tmp", ".rdd-save-ffffffffffffffff.tmp"]) expect(isDocumentTemporaryName(name), name).toBe(true);
    for (const name of [
      "rdd-save-0123456789abcdef.tmp",
      ".rdd-save-0123456789abcde.tmp",
      ".rdd-save-0123456789abcdef0.tmp",
      ".rdd-save-0123456789ABCDEF.tmp",
      ".rdd-save-0123456789abcdef.md",
      ".rdd-save-0123456789abcdef.tmp.md",
      "init-0123456789abcdef.tmp",
      "x.rdd-save-0123456789abcdef.tmp",
      "",
    ]) {
      expect(isDocumentTemporaryName(name), name).toBe(false);
    }
  });

  it("is refused by every read operation, by name, even when such a file exists and is readable (defense in depth)", async () => {
    const { root, documents } = fixture();
    write(root, "knowledge/.rdd-save-0123456789abcdef.tmp", "text that was being saved");
    chmodSync(path.join(root, "knowledge/.rdd-save-0123456789abcdef.tmp"), 0o600);
    expect(await documents.readExact("knowledge/.rdd-save-0123456789abcdef.tmp", { maxBytes: 100 })).toEqual({ status: "refused" });
    expect(await documents.probeExact("knowledge/.rdd-save-0123456789abcdef.tmp", { prefixBytes: 8 })).toEqual({ status: "refused" });
    expect(await documents.readExact("knowledge/.rdd-save-0123456789abcdef.tmp", { maxBytes: 100 }), "and one that does not exist, identically").toEqual({ status: "refused" });
    expect(await documents.readExact("knowledge/.rdd-save-fedcba9876543210.tmp", { maxBytes: 100 })).toEqual({ status: "refused" });
  });

  it("is refused as the target of the write operations (the replacement is slice 3; the refusal is decided by name first)", async () => {
    const { documents } = fixture();
    expect(await documents.replaceIfUnchanged("knowledge/.rdd-save-0123456789abcdef.tmp", Buffer.from("x"), "0".repeat(64), { maxBytes: 10 })).toEqual({ status: "refused" });
    expect(await documents.createIfAbsent("knowledge/.rdd-save-0123456789abcdef.tmp", Buffer.from("x"))).toEqual({ status: "refused" });
  });
});
