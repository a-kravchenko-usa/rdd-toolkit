import { describe, expect, it } from "vitest";
import { mockFolders } from "../src/mockData.js";

describe("sandbox mock data", () => {
  it("provides non-empty mock folders", () => {
    expect(mockFolders.length).toBeGreaterThan(0);
  });
});
