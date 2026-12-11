import { describe, expect, it } from "vitest";
import { mockFolders, mockProject } from "../src/mockData.js";

describe("sandbox mock data", () => {
  it("provides non-empty mock folders", () => {
    expect(mockFolders.length).toBeGreaterThan(0);
  });

  it("provides a fictional project with versions, stories and agents", () => {
    expect(mockProject.versions.length).toBeGreaterThan(0);
    expect(mockProject.versions.some((version) => version.stories.length > 0)).toBe(true);
    expect(mockProject.agents.length).toBeGreaterThan(0);
  });
});
