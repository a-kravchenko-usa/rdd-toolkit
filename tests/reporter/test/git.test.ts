import { appendFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { describeTestedState } from "../src/git.js";
import { Fixture } from "./fixture.js";

let fixture: Fixture | undefined;
afterEach(() => fixture?.cleanup());

function setup(): Fixture {
  fixture = new Fixture();
  fixture.write("src.txt", "one\n");
  fixture.commit();
  return fixture;
}

describe("describeTestedState", () => {
  it("reports an exact commit as clean", () => {
    const f = setup();
    const head = f.git("rev-parse", "HEAD");
    expect(describeTestedState(f.root, ["tests/status"])).toEqual({ revision: head, tree: "clean" });
  });

  it("distinguishes uncommitted changes from the commit and from each other", () => {
    const f = setup();
    appendFileSync(`${f.root}/src.txt`, "two\n");
    const first = describeTestedState(f.root, ["tests/status"]);
    expect(first.tree).toMatch(/^dirty:[0-9a-f]{12}$/);
    expect(describeTestedState(f.root, ["tests/status"])).toEqual(first);
    appendFileSync(`${f.root}/src.txt`, "three\n");
    expect(describeTestedState(f.root, ["tests/status"]).tree).not.toBe(first.tree);
  });

  it("treats untracked files as uncommitted work", () => {
    const f = setup();
    f.write("new.txt", "x");
    const a = describeTestedState(f.root, ["tests/status"]);
    expect(a.tree).toMatch(/^dirty:/);
    f.write("new.txt", "y");
    expect(describeTestedState(f.root, ["tests/status"]).tree).not.toBe(a.tree);
  });

  it("ignores the generated status directory so recording cannot change the tested state", () => {
    const f = setup();
    f.write("tests/status/TEST-STATUS.md", "a");
    expect(describeTestedState(f.root, ["tests/status"]).tree).toBe("clean");
    f.commit("status");
    f.write("tests/status/TEST-STATUS.md", "b");
    expect(describeTestedState(f.root, ["tests/status"]).tree).toBe("clean");
  });

  it("follows the committed revision", () => {
    const f = setup();
    const before = describeTestedState(f.root, []);
    f.write("src.txt", "changed\n");
    const head = f.commit();
    expect(describeTestedState(f.root, [])).toEqual({ revision: head, tree: "clean" });
    expect(head).not.toBe(before.revision);
  });
});
