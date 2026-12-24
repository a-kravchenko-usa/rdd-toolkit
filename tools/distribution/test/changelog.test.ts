import { describe, expect, it } from "vitest";
import { checkChangelog } from "../src/changelog.js";

const VERSION = "3.1.0";

const SECTION = ["## 3.1.0 (2026-12-30)", "", "One sentence before the groups.", "", "### After updating", "", "- Run the update.", "", "### New", "", "- A new thing", "  in two lines.", "- Another one."].join("\n");
const OLDER = ["## 3.0.0 (2026-12-22)", "", "### New", "", "- The first release."].join("\n");

/** A changelog with these parts; a finished one by default. */
function changelog(parts: { unreleased?: string; section?: string; older?: string } = {}): string {
  const { unreleased = "## Unreleased", section = SECTION, older = OLDER } = parts;
  return `${["# Changelog", "What changed for users.", unreleased, section, older].filter((part) => part !== "").join("\n\n")}\n`;
}

const check = (text: string, version = VERSION) => checkChangelog(Buffer.from(text), version);
const problemsOf = (text: string, version = VERSION): string[] => {
  const result = check(text, version);
  if (result.ok) throw new Error("expected a refusal");
  return result.problems;
};

const MISSING = "CHANGELOG.md is missing or cannot be read. Restore it in the repository root.";
const NO_SECTION = 'CHANGELOG.md has no section for 3.1.0. Give the text under "Unreleased" the heading "## 3.1.0 (YYYY-MM-DD)", put a new, empty "## Unreleased" above it, and have the text approved.';
const NO_DATE = 'The section for 3.1.0 has no valid date. Write its heading as "## 3.1.0 (YYYY-MM-DD)", with the day of publication.';
const NO_ENTRY = "The section for 3.1.0 has no entry. Add what changed for users and have it approved.";
const NO_UNRELEASED = 'CHANGELOG.md has no "## Unreleased" heading. Add it, empty, above the versions.';
const otherHeading = (heading: string): string => `CHANGELOG.md has the heading "${heading}". Every "##" heading is "Unreleased" or a version with its date, such as "## 3.1.0 (2026-12-30)".`;

describe("a finished changelog (FR-010, FR-013)", () => {
  it("passes and returns the section of the version as written, its heading included", () => {
    expect(check(changelog())).toEqual({ ok: true, section: SECTION });
    expect(check(changelog(), "3.0.0")).toEqual({ ok: true, section: OLDER });
  });

  it("returns the section byte for byte, CRLF line endings and letters outside ASCII included", () => {
    const section = "## 3.1.0 (2026-12-30)\r\n\r\n### New\r\n\r\n- Ünïcode “quotes” and a long dash —.";
    expect(check(`# Changelog\r\n\r\n## Unreleased\r\n\r\n${section}\r\n\r\n## 3.0.0 (2026-12-22)\r\n`)).toEqual({ ok: true, section });
  });

  it("returns the last section of the file without its final line break", () => {
    expect(check(changelog({ older: "" }))).toEqual({ ok: true, section: SECTION });
  });

  it("accepts 29 February of a leap year, and a date that is not today's", () => {
    for (const date of ["2028-02-29", "2000-02-29", "1999-01-01", "2999-12-31"]) {
      expect(check(changelog({ section: SECTION.replace("2026-12-30", date) })).ok, date).toBe(true);
    }
  });
});

describe("each condition is refused with its own message (FR-010, FR-012, AC-009)", () => {
  it("1: no file, or text that is not UTF-8, is reported alone", () => {
    expect(checkChangelog(undefined, VERSION)).toEqual({ ok: false, problems: [MISSING] });
    expect(checkChangelog(Buffer.from([0x23, 0x20, 0xff, 0xfe]), VERSION)).toEqual({ ok: false, problems: [MISSING] });
  });

  it("2: no section, and more than one", () => {
    expect(problemsOf(changelog({ section: "" }))).toEqual([NO_SECTION]);
    expect(problemsOf(changelog({ section: `${SECTION}\n\n${SECTION}` }))).toEqual(["CHANGELOG.md has 2 sections for 3.1.0. Keep one."]);
  });

  it("2: a longer version number is not the version's section", () => {
    expect(problemsOf(changelog({ section: SECTION.replace("3.1.0", "3.1.01") }))[0]).toBe(NO_SECTION);
  });

  it.each(["## 3.1.0", "## 3.1.0 (YYYY-MM-DD)", "## 3.1.0 (2026-02-29)", "## 3.1.0 (2100-02-29)", "## 3.1.0 (2026-13-01)", "## 3.1.0 (2026-04-31)", "## 3.1.0 (2026-12-00)", "## 3.1.0 — 2026-12-30", "## 3.1.0(2026-12-30)", "## 3.1.0 (2026-12-30) "])("3: no valid date in %s, and not the message for another heading as well", (heading) => {
    expect(problemsOf(changelog({ section: SECTION.replace("## 3.1.0 (2026-12-30)", heading) }))).toEqual([NO_DATE]);
  });

  it("3: no entry", () => {
    expect(problemsOf(changelog({ section: "## 3.1.0 (2026-12-30)\n\nA sentence and no list." }))).toEqual([NO_ENTRY]);
  });

  it("4: no Unreleased heading, and two of them", () => {
    expect(problemsOf(changelog({ unreleased: "" }))).toEqual([NO_UNRELEASED]);
    expect(problemsOf(changelog({ unreleased: "## Unreleased\n\n## Unreleased" }))).toEqual(['CHANGELOG.md has "## Unreleased" 2 times. Keep one, empty, above the versions.']);
  });

  it("4: entries left are listed; their group heading and second lines go with them", () => {
    expect(problemsOf(changelog({ unreleased: "## Unreleased\n\n### Fixed\n\n- Studio no longer …" }))).toEqual(['CHANGELOG.md still has 1 entry under "Unreleased": "Studio no longer …". Move it into the section for 3.1.0, or remove it, and have the changed lines approved.']);
    expect(problemsOf(changelog({ unreleased: "## Unreleased\n\n### New\n\n- First,\n  continued.\n\n### Fixed\n\n- Second." }))).toEqual(['CHANGELOG.md still has 2 entries under "Unreleased": "First,", "Second.". Move them into the section for 3.1.0, or remove them, and have the changed lines approved.']);
  });

  it("4: an empty group heading and any other text are text left there", () => {
    expect(problemsOf(changelog({ unreleased: "## Unreleased\n\n### New" }))).toEqual(['CHANGELOG.md still has text under "Unreleased": "### New". Remove it.']);
    expect(problemsOf(changelog({ unreleased: "## Unreleased\n\nSoon.\n\n### New\n\n### Fixed" }))).toEqual(['CHANGELOG.md still has text under "Unreleased": "Soon.", "### New", "### Fixed". Remove it.']);
  });

  it("5: another heading, also inside a code block or a comment, so that nothing can hide there", () => {
    for (const heading of ["## 3.1", "## Unreleased ", "## unreleased", "##3.2.0 (2026-12-30)", "## 2.0.0", "## 2.0.0 (2026-02-30)"]) {
      expect(problemsOf(changelog({ older: `${OLDER}\n\n${heading}` })), heading).toContain(otherHeading(heading));
    }
    expect(problemsOf(changelog({ older: `${OLDER}\n\n\`\`\`\n## Hidden\n\`\`\`` }))).toEqual([otherHeading("## Hidden")]);
    expect(problemsOf(changelog({ older: `${OLDER}\n\n<!--\n## Hidden\n-->` }))).toEqual([otherHeading("## Hidden")]);
  });

  it("reports every problem together", () => {
    const text = changelog({ unreleased: "## Unreleased\n\n- Left over.", section: "## 3.1.0\n\nNothing yet.", older: "## Older" });
    expect(problemsOf(text)).toEqual([NO_DATE, NO_ENTRY, expect.stringContaining('1 entry under "Unreleased": "Left over."'), otherHeading("## Older")]);
  });

  it("a forgotten version number is stopped by what is left under Unreleased (spec, section 10)", () => {
    expect(problemsOf(changelog({ unreleased: "## Unreleased\n\n- New work.", section: "" }), "3.0.0")).toEqual([expect.stringContaining('"New work.". Move it into the section for 3.0.0')]);
  });
});
