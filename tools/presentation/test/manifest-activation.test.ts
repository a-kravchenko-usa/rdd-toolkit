import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { checkReleases, manifestOf } from "../src/check.js";
import { readLedger, serialize, type ProducedLine } from "../src/ledger.js";
import { type ArtifactIdentity, formatProblems, type Manifest, manifestProblems, PRESENTATION_CONTRACTS } from "../src/manifest.js";
import { layoutOf, RELEASES } from "../src/paths.js";
import { PAGE_FILES } from "../src/provenance.js";
import { repositoryRoot } from "../src/root.js";

// Story v3/005, Slice 9 (FR-052, D-3, AC-048; IT-R13): manifest version 1 defines the presentation artifact, its three contracts and
// `studioBuiltFrom`. Every existing line and release stays as it was; the contract text and the tool agree on every field; the rules a consumer
// applies to the new field are restated here (coherence rule 5, gate 6), so that no test depends on a consumer's repository.

const documentation = { kind: "documentation" as const, package: "@rdd-toolkit/public-documentation", version: "1.2.0", file: "rdd-toolkit-public-documentation-1.2.0.tgz", integrity: `sha512-${"A".repeat(86)}==`, producedBy: { release: "presentation-4", commit: "a".repeat(40) } };
const presentation = { kind: "presentation" as const, package: "@rdd-toolkit/presentation", version: "1.0.0", file: "rdd-toolkit-presentation-1.0.0.tgz", integrity: `sha512-${"B".repeat(86)}==`, producedBy: { release: "presentation-6", commit: "c".repeat(40) } };
const identities = new Map<string, ArtifactIdentity>([
  [documentation.file, { package: documentation.package, version: documentation.version, producedBy: documentation.producedBy, contracts: { documentationFormat: 1 } }],
  [presentation.file, { package: presentation.package, version: presentation.version, producedBy: presentation.producedBy, contracts: { appearance: 1, snapshot: 1, components: 1 } }],
]);
const manifest = (change: (m: Record<string, unknown>) => void = () => {}): Manifest => {
  const m: Record<string, unknown> = {
    manifestVersion: 1,
    release: "presentation-6",
    kind: "internal",
    publicPresentationApproval: null,
    productRelease: `v3-development@${"b".repeat(40)}`,
    source: { commit: "c".repeat(40), tag: "presentation-6", clean: true },
    methodologyVersion: "2.2.0",
    contracts: { manifest: 1, appearance: 1, components: 1, documentationFormat: 1, snapshot: 1 },
    artifacts: [structuredClone(documentation), structuredClone(presentation)],
    studioBuiltFrom: { package: presentation.package, integrity: presentation.integrity },
  };
  change(m);
  return m as unknown as Manifest;
};

describe("the existing releases are unchanged (AC-048)", () => {
  const ledger = path.join(repositoryRoot, RELEASES, "ledger.jsonl");
  const raw = readFileSync(ledger, "utf8").split("\n").filter(Boolean);
  // The releases before presentation-6 were produced before the keys existed and never hold them; presentation-6 and every later release carry both together (FR-052), checked against their
  // own manifest and the presentation artifact by `checkReleases`. A line that held only one of them would be a defect.
  const firstWithKeys = raw.findIndex((line) => (JSON.parse(line) as ProducedLine).release === "presentation-6");
  const carriesKeys = (parsed: ProducedLine): boolean => "studioBuiltFrom" in parsed && "studioBuild" in parsed;

  it("re-serializes every committed ledger line byte for byte; the releases before presentation-6 hold neither new key, and presentation-6 and every later one hold both", () => {
    expect(firstWithKeys).toBeGreaterThanOrEqual(5);
    raw.forEach((line, index) => {
      const parsed = JSON.parse(line) as ProducedLine;
      expect(serialize(parsed)).toBe(line);
      if (index < firstWithKeys) expect("studioBuiltFrom" in parsed || "studioBuild" in parsed, parsed.release).toBe(false);
      else expect(carriesKeys(parsed), parsed.release).toBe(true);
    });
    expect(readLedger(ledger).problems).toEqual([]);
  });

  it("rebuilds each committed manifest from its line exactly (studioBuiltFrom only where its line holds it), and check finds the root consistent", () => {
    for (const line of readLedger(ledger).lines.filter((candidate): candidate is ProducedLine => candidate.status === "produced")) {
      const file = readFileSync(path.join(repositoryRoot, RELEASES, line.release, "manifest.json"), "utf8");
      const written = JSON.parse(file) as Manifest;
      expect(JSON.stringify(manifestOf(line, written.publicPresentationApproval?.date ?? null))).toBe(JSON.stringify(written));
      expect("studioBuiltFrom" in written, line.release).toBe("studioBuiltFrom" in line);
    }
    expect(checkReleases(layoutOf(repositoryRoot).releases, { repository: repositoryRoot })).toEqual([]);
  });

  it("writes the optional keys after artifacts and only when present", () => {
    // The last line before presentation-6 has no keys: the optional keys are written only when present, so adding them and removing them again restores the line byte for byte.
    const line = JSON.parse(raw[firstWithKeys - 1]!) as ProducedLine;
    expect(carriesKeys(line)).toBe(false);
    const withKeys: ProducedLine = { ...line, studioBuiltFrom: { package: presentation.package, integrity: presentation.integrity }, studioBuild: { page: { "index.html": "1".repeat(64), "assets/studio.js": "2".repeat(64), "assets/studio.css": "3".repeat(64) }, inputs: 3, inputsDigest: "4".repeat(64) } };
    const keys = Object.keys(JSON.parse(serialize(withKeys)) as object);
    expect(keys.slice(keys.indexOf("artifacts"), keys.indexOf("artifacts") + 4)).toEqual(["artifacts", "studioBuiltFrom", "studioBuild", "build"]);
    expect(serialize({ ...withKeys, studioBuiltFrom: undefined, studioBuild: undefined } as ProducedLine)).toBe(raw[firstWithKeys - 1]);
  });

  // Issue Q-084: the first-picture script is a file of the page, and its digest was recorded nowhere.
  it("records a digest for every file of the page that Studio ships, and refuses the first-picture script's anywhere but in its place", () => {
    const inventory = readFileSync(path.join(repositoryRoot, "tools/distribution/contract/inventory.json"), "utf8");
    const shipped = [...inventory.matchAll(/"lib\/studio\/dist\/page\/([^"]+)", "type": "file"/g)].map((match) => match[1]!);
    expect(shipped.length).toBeGreaterThan(0);
    expect([...PAGE_FILES].sort()).toEqual(shipped.sort());

    const line = JSON.parse(raw[firstWithKeys]!) as ProducedLine;
    const { "index.html": index, ...rest } = line.studioBuild!.page;
    const page = { "index.html": index, "assets/first-paint.js": "5".repeat(64), ...rest };
    const written = serialize({ ...line, studioBuild: { ...line.studioBuild!, page } });
    expect((JSON.parse(written) as ProducedLine).studioBuild!.page).toEqual(page);
    expect(Object.keys((JSON.parse(written) as ProducedLine).studioBuild!.page)).toEqual([...PAGE_FILES]);
    // the reader compares each line with its fixed form: the same digests in another order are not that form
    const elsewhere = JSON.stringify({ ...line, studioBuild: { ...line.studioBuild!, page: { ...rest, "assets/first-paint.js": page["assets/first-paint.js"], "index.html": index } } });
    expect(serialize(JSON.parse(elsewhere) as ProducedLine)).not.toBe(elsewhere);
  });

  it("writes both keys, after artifacts, on the latest committed line, as it was produced", () => {
    const latest = JSON.parse(raw[raw.length - 1]!) as ProducedLine;
    const keys = Object.keys(JSON.parse(serialize(latest)) as object);
    expect(keys.slice(keys.indexOf("artifacts"), keys.indexOf("artifacts") + 4)).toEqual(["artifacts", "studioBuiltFrom", "studioBuild", "build"]);
  });
});

describe("studioBuiltFrom and the presentation contracts (FR-051, FR-052)", () => {
  it("accepts a release with both artifacts and studioBuiltFrom equal to the presentation artifact", () => {
    expect(manifestProblems(manifest(), identities)).toEqual([]);
  });

  it.each<[string, (m: Record<string, unknown>) => void, RegExp]>([
    ["no studioBuiltFrom with a presentation artifact", (m) => delete m["studioBuiltFrom"], /studioBuiltFrom: expected what RDD Studio's page is built from/],
    ["studioBuiltFrom without a presentation artifact", (m) => { m["artifacts"] = [structuredClone(documentation)]; m["contracts"] = { manifest: 1, documentationFormat: 1 }; }, /studioBuiltFrom: expected absent for a release without a presentation artifact/],
    ["its keys in the other order", (m) => (m["studioBuiltFrom"] = { integrity: presentation.integrity, package: presentation.package }), /studioBuiltFrom: expected \{ package, integrity \}, in that order/],
    ["a further key", (m) => (m["studioBuiltFrom"] = { package: presentation.package, integrity: presentation.integrity, version: "1.0.0" }), /in that order/],
    ["another integrity (coherence rule 5)", (m) => (m["studioBuiltFrom"] = { package: presentation.package, integrity: `sha512-${"C".repeat(86)}==` }), /gate 4, manifest studioBuiltFrom: expected/],
    ["another package (coherence rule 5)", (m) => (m["studioBuiltFrom"] = { package: "@rdd-toolkit/public-documentation", integrity: presentation.integrity }), /gate 4, manifest studioBuiltFrom: expected/],
    ["a contract of the artifact missing from the union", (m) => (m["contracts"] = { manifest: 1, appearance: 1, documentationFormat: 1, snapshot: 1 }), /gate 4, manifest contracts: expected the union/],
    ["two presentation artifacts", (m) => (m["artifacts"] = [structuredClone(documentation), structuredClone(presentation), { ...structuredClone(presentation), package: "@rdd-toolkit/presentation-two", file: "b.tgz" }]), /each kind, package and file named once/],
  ])("refuses %s", (_, change, message) => {
    expect(manifestProblems(manifest(change), identities).join("\n")).toMatch(message);
  });

  it.each(PRESENTATION_CONTRACTS.map((contract) => [contract]))("gate 6 requires %s at major 1 when the presentation artifact is present", (contract) => {
    const majors = { appearance: 1, snapshot: 1, components: 1, [contract]: 2 };
    const two = new Map(identities);
    two.set(presentation.file, { ...identities.get(presentation.file)!, contracts: majors });
    const problems = manifestProblems(manifest((m) => (m["contracts"] = { manifest: 1, documentationFormat: 1, ...majors })), two);
    expect(problems).toEqual([`gate 6, manifest contracts.${contract}: expected a supported major (1); found 2`]);
  });

  it("checks no presentation contract in a release without the presentation artifact", () => {
    const m = manifest((value) => {
      value["artifacts"] = [structuredClone(documentation)];
      value["contracts"] = { manifest: 1, documentationFormat: 1 };
      delete value["studioBuiltFrom"];
    });
    expect(manifestProblems(m, identities)).toEqual([]);
  });

  it("still refuses any field that version 1 does not define", () => {
    expect(formatProblems({ ...manifest(), capabilities: ["world"] }).join("\n")).toMatch(/gate 2, manifest capabilities: expected no field beyond manifest version 1/);
  });
});

describe("the contract text and the tool agree (AC-048)", () => {
  const text = readFileSync(path.join(repositoryRoot, RELEASES, "MANIFEST.md"), "utf8");
  const section = (heading: string): string => text.slice(text.indexOf(heading), text.indexOf("\n## ", text.indexOf(heading) + 1));

  it("lists in section 3 exactly the manifest fields the tool writes and accepts", () => {
    const fields = [...section("## 3.").matchAll(/^\| `([A-Za-z[\]]+)` \|/gm)].map((match) => match[1]!.replace("[]", ""));
    expect(fields).toEqual(Object.keys(manifest()));
  });

  it("defines the presentation kind, its three contracts and the provenance step, and no longer calls them reserved", () => {
    expect(text).not.toMatch(/reserved by name only and not emitted/);
    expect(section("## 3.")).toMatch(/`presentation` \(section 4b\)/);
    for (const contract of PRESENTATION_CONTRACTS) expect(section("## 3.")).toContain(`\`${contract}\``);
    expect(section("## 4b.")).toContain("`@rdd-toolkit/presentation`, file `rdd-toolkit-presentation-<version>.tgz`");
    expect(section("## 4b.")).toMatch(/\*\*Provenance\.\*\*/);
  });

  it("gives the ledger's key order as the tool writes it", () => {
    const order = section("## 5.").slice(section("## 5.").indexOf("```text"), section("## 5.").indexOf("```", section("## 5.").indexOf("```text") + 7));
    const keys = [...order.matchAll(/\b([a-zA-Z]+)\b(?= \{|,|\[| \})/g)].map((match) => match[1]!);
    const produced = ["release", "kind", "baseline", "source", "described", "productRelease", "methodologyVersion", "contracts", "artifacts", "studioBuiltFrom", "studioBuild", "build", "approvals", "currencyAssessment", "prePublicationVerification", "freezeStart", "drift"];
    expect(produced.filter((key) => keys.includes(key))).toEqual(produced);
    expect(produced.map((key) => keys.indexOf(key))).toEqual([...produced.map((key) => keys.indexOf(key))].sort((a, b) => a - b));
  });

  it("states the compatibility record's two fields as the gate reads them", () => {
    expect(section("## 6.")).toContain("- **Result:** compatible");
    expect(section("## 6.")).toContain("- **Tool sources:** <digest>");
  });
});
