import { describe, expect, it } from "vitest";
import { DEFAULT_DOCUMENT_LIMITS } from "../src/server/documents/limits.js";
import { projectWith, startWithDocuments } from "./documents-helpers.js";

// Story v2/011, slice 12 (plan VC-30; AC-043): why the page has a gate. The server is unchanged: more document requests in flight than its bound, and it refuses and closes the
// connection, which several windows re-checking their files would do.

describe("the server's bound on document requests in flight", () => {
  it("refuses and closes a connection that sends more than four at once", async () => {
    const root = projectWith({ "knowledge/a.md": "x".repeat(1_000_000) });
    const { instance, client } = await startWithDocuments({ root });
    try {
      for (let id = 1; id <= DEFAULT_DOCUMENT_LIMITS.inFlightPerConnection * 3; id += 1) client.send(JSON.stringify({ type: "doc-check", id, path: "knowledge/a.md" }));
      const closed = await client.closed;
      expect(closed).toEqual({ code: 1008, reason: "refused" });
    } finally {
      await instance.stop("SIGINT");
    }
  });
});
