import { updateLocationSetIdentity } from "@rdd-toolkit/methodology";
import { describe, expect, it } from "vitest";
import type { InitializationIntegration, InstallableResource, IntegrationSource } from "../src/initialization/types.js";
import { admitTargets } from "../src/update/admission.js";

// Story v3/002, Slice 3 (FR-008; plan §3.2): the one rule by which an update may write a distributed skill at a second location. Each
// condition is tested both ways, on the admission itself, which reads nothing from a project.

const text = (value: string): Uint8Array => new TextEncoder().encode(value);
const skill = (path: string, body: string): InstallableResource => ({ path, kind: "skill", bytes: text(body) });

const bundled: InstallableResource[] = [
  { path: "RULES.txt", kind: "governing", bytes: text("rules") },
  skill("dist/skills/alpha/FILE", "alpha body"),
  skill("dist/skills/beta/FILE", "beta body"),
];
const accepted = [updateLocationSetIdentity(bundled.map((r) => ({ path: r.path, kind: r.kind })))];

function admit(path: string, body: string, options: { root?: string; admits?: IntegrationSource["admits"]; resources?: InstallableResource[] } = {}) {
  const resources = options.resources ?? bundled;
  const directory = path.slice(0, path.lastIndexOf("/"));
  const contribution: InitializationIntegration = { id: "second", directories: [directory], files: [{ path, kind: "skill", content: text(body) }] };
  const source: IntegrationSource = {
    id: "second",
    contribute: () => contribution,
    ...(options.root === undefined ? {} : { skillsRoot: options.root }),
    ...(options.admits === undefined ? {} : { admits: options.admits }),
  };
  return admitTargets(resources, [source], [contribution], [updateLocationSetIdentity(resources.map((r) => ({ path: r.path, kind: r.kind })))]);
}

describe("admission of a distributed skill at a second location", () => {
  it("admits the bundled bytes at <declared location>/<name>/<file>, as a bundle pass-through", () => {
    const admitted = admit(".second/skills/alpha/FILE", "alpha body", { root: ".second/skills" });
    expect(admitted.integrations).toEqual([{ id: "second", directories: [".second/skills/alpha"], files: [{ path: ".second/skills/alpha/FILE", kind: "skill", bytes: text("alpha body"), origin: "bundle", integration: "second" }] }]);
  });

  it("still admits a skill at its own distributed path, with or without a declared location", () => {
    expect(admit("dist/skills/alpha/FILE", "alpha body").integrations[0]?.files[0]?.origin).toBe("bundle");
  });

  describe("condition 1: the source declares a location, and the location is admissible", () => {
    it("refuses when no location is declared", () => {
      expect(() => admit(".second/skills/alpha/FILE", "alpha body")).toThrow(/is a skill that the methodology does not bundle/);
    });

    it("cannot be opened by the source's own admits rule", () => {
      expect(() => admit(".second/skills/alpha/FILE", "alpha body", { admits: () => true })).toThrow(/is a skill that the methodology does not bundle/);
    });

    it.each(["knowledge/skills", "Knowledge", ".rdd/skills", ".RDD"])("refuses a location inside the project's own directories: %s", (root) => {
      expect(() => admit(`${root}/alpha/FILE`, "alpha body", { root })).toThrow(/it is inside the project's knowledge or the Toolkit's control directory/);
    });

    it.each([".git/skills", "a/.GIT"])("refuses a location that names version-control data: %s", (root) => {
      expect(() => admit(`${root}/alpha/FILE`, "alpha body", { root })).toThrow(/it names version-control data/);
    });
  });

  describe("condition 2: the path is the declared location followed by exactly a name and a file", () => {
    it.each(["elsewhere/alpha/FILE", ".second/skillsX/alpha/FILE", ".second/skills/FILE", ".second/skills/alpha/deeper/FILE", ".second/skills/deeper/alpha/FILE"])("refuses %s", (path) => {
      expect(() => admit(path, "alpha body", { root: ".second/skills" })).toThrow(/is not at the integration's skills location/);
    });

    it("refuses a path that is not a valid project path before anything else", () => {
      expect(() => admit(".second/skills/../FILE", "alpha body", { root: ".second/skills" })).toThrow(/it is not a valid project path/);
    });
  });

  describe("condition 3: exactly one bundled skill has that name and file", () => {
    it.each([".second/skills/gamma/FILE", ".second/skills/alpha/OTHER", ".second/skills/ALPHA/FILE"])("refuses %s", (path) => {
      expect(() => admit(path, "alpha body", { root: ".second/skills" })).toThrow(/is a skill that the methodology does not bundle/);
    });

    it("refuses when two bundled skills share the name and file", () => {
      const twice = [...bundled, skill("other/skills/alpha/FILE", "alpha body")];
      expect(() => admit(".second/skills/alpha/FILE", "alpha body", { root: ".second/skills", resources: twice })).toThrow(/is a skill that the methodology does not bundle/);
    });

    it("refuses when the only bundled resource with that name and file is not a skill", () => {
      const notASkill: InstallableResource[] = [{ path: "RULES.txt", kind: "governing", bytes: text("rules") }, skill("dist/skills/beta/FILE", "beta body")];
      expect(() => admit(".second/skills/alpha/FILE", "rules", { root: ".second/skills", resources: notASkill })).toThrow(/is a skill that the methodology does not bundle/);
    });
  });

  describe("condition 4: the bytes are the bundled skill's", () => {
    it.each(["alpha body!", "beta body", "", "ALPHA BODY"])("refuses %j", (body) => {
      expect(() => admit(".second/skills/alpha/FILE", body, { root: ".second/skills" })).toThrow(/differs from the bundled resource/);
    });
  });

  it("keeps the accepted location set of the methodology a property of the bundled paths alone", () => {
    expect(accepted).toEqual([updateLocationSetIdentity(bundled.map((r) => ({ path: r.path, kind: r.kind })))]);
    expect(() => admitTargets(bundled, [], [], ["0".repeat(64)])).toThrow(/its resource locations are not accepted for updates/);
  });
});
