import { readFile, readdir, stat } from "node:fs/promises";
import path from "node:path";
import { checkPreparationRecord } from "./prepare.js";

/**
 * Development-only verification of a project's Story 000 records against the migration Skill's fixed
 * templates (plan section 4.10, decision K-3). It is never run by the product, is not packed, and
 * puts no migration logic in the CLI or Core. It reads files and reports findings by code and
 * location; it never prints a record's content.
 */

export interface RecordFinding {
  code: string;
  location: string;
}

const STATES = ["Not Started", "In Progress", "Awaiting Approval", "Completed"];
const PHASES = ["analysis", "review", "promotion", "disposition", "done"];
const STATUSES = ["verified-inspection", "verified-execution", "confirmed-intent", "inferred", "documented-only", "unknown"];
const OUTCOMES = ["confirmed", "contradicted", "outdated", "intended-not-implemented", "not-verifiable", "superseded", "-"];
const KINDS = ["product", "design", "architecture", "data-contracts", "operations", "testing", "process", "decisions", "requirements", "plans", "reference", "other"];
const TEMPORAL = ["current", "historical", "intended", "mixed", "unknown"];
const TRUST = ["unverified", "verified", "partly-verified", "contradicted", "obsolete", "superseded", "see sections"];
const FINDING_TYPES = ["source-contradiction", "undocumented-behavior", "unknown-rationale", "defect", "improvement", "security", "test-gap", "methodology-gap", "contradicted", "outdated", "intended-not-implemented"];
const HUB_FIELDS = ["Name", "Version", "Kind", "Closure", "Owner", "Next identifiers", "Next action"];
const CONFORMANCE = ["implemented", "partly-implemented", "not-implemented", "unknown"];
const OWNER_LINES = ["instance", "session", "agent", "started", "generation", "checkpoint"];
const MARKER = "Withdrawn pending re-verification";

interface Table {
  heading: string;
  header: string[];
  rows: string[][];
}

function tablesOf(text: string): Table[] {
  const tables: Table[] = [];
  let heading = "";
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] ?? "";
    if (/^#{1,6} /.test(line)) heading = line.replace(/^#+ /, "").trim();
    if (line.startsWith("|") && (lines[i + 1] ?? "").startsWith("|---")) {
      const cells = (row: string): string[] => row.slice(1, row.endsWith("|") ? -1 : undefined).split("|").map((cell) => cell.trim());
      const table: Table = { heading, header: cells(line), rows: [] };
      i += 2;
      while (i < lines.length && (lines[i] ?? "").startsWith("|")) {
        table.rows.push(cells(lines[i] ?? ""));
        i++;
      }
      i--;
      tables.push(table);
    }
  }
  return tables;
}

const idOf = (cell: string): string => cell.replace(/#\d+$/, "");

async function read(file: string): Promise<string | undefined> {
  try {
    return await readFile(file, "utf8");
  } catch {
    return undefined;
  }
}

async function exists(file: string): Promise<boolean> {
  try {
    await stat(file);
    return true;
  } catch {
    return false;
  }
}

async function* markdownUnder(root: string): AsyncGenerator<string> {
  for (const entry of await readdir(root, { withFileTypes: true })) {
    const full = path.join(root, entry.name);
    if (entry.isDirectory()) yield* markdownUnder(full);
    else if (entry.name.endsWith(".md")) yield full;
  }
}

function checkVocabulary(findings: RecordFinding[], value: string, allowed: readonly string[], code: string, location: string): void {
  if (!allowed.includes(value)) findings.push({ code, location });
}

export async function checkRecords(project: string): Promise<RecordFinding[]> {
  const findings: RecordFinding[] = await checkPreparationRecord(project);
  const versions: string[] = [];
  try {
    for (const entry of await readdir(path.join(project, "knowledge", "ongoing"), { withFileTypes: true })) {
      if (entry.isDirectory() && !entry.name.startsWith(".") && (await exists(path.join(project, "knowledge", "ongoing", entry.name, "stories", "000-migration")))) versions.push(entry.name);
    }
  } catch {
    return [...findings, { code: "no-knowledge-ongoing", location: "knowledge/ongoing" }];
  }
  if (versions.length === 0) return [...findings, { code: "no-story-000", location: "knowledge/ongoing" }];
  if (versions.length > 1) findings.push({ code: "more-than-one-story-000", location: versions.join(",") });
  const version = versions[0] as string;
  const base = path.join(project, "knowledge", "ongoing", version, "stories", "000-migration");
  const rel = (file: string): string => path.relative(project, file).split(path.sep).join("/");

  const hub = await read(path.join(base, "000-migration.md"));
  if (hub === undefined) return [...findings, { code: "hub-missing", location: rel(path.join(base, "000-migration.md")) }];
  const hubLocation = rel(path.join(base, "000-migration.md"));
  const fields = new Map<string, string>();
  for (const match of hub.matchAll(/^- \*\*([^:*]+):\*\* ?(.*)$/gm)) fields.set(match[1] ?? "", (match[2] ?? "").trim());
  for (const field of HUB_FIELDS) if (!fields.has(field)) findings.push({ code: "hub-field-missing", location: `${hubLocation}: ${field}` });
  if (fields.get("Version") !== undefined && fields.get("Version") !== version) findings.push({ code: "hub-version-differs", location: hubLocation });
  const closure = fields.get("Closure") ?? "";
  const closed = /^Closed \S+ \(D-\d{4}\)$/.test(closure);
  if (!closed && closure !== "Not Closed") findings.push({ code: "closure-format", location: hubLocation });
  const hubTables = tablesOf(hub);
  for (const table of hubTables.filter((t) => t.heading === "Stages")) for (const row of table.rows) checkVocabulary(findings, row[1] ?? "", STATES, "stage-state", `${hubLocation}: ${row[0] ?? ""}`);
  const unitRows = (hubTables.find((t) => t.heading === "Units")?.rows ?? []).filter((row) => (row[0] ?? "") !== "");
  for (const row of unitRows) {
    checkVocabulary(findings, row[2] ?? "", STATES, "unit-state", `${hubLocation}: ${row[0] ?? ""}`);
    checkVocabulary(findings, row[3] ?? "", PHASES, "unit-phase", `${hubLocation}: ${row[0] ?? ""}`);
  }

  const used: Record<string, string[]> = { S: [], C: [], E: [], F: [], D: [], U: [], G: [], W: [] };
  const take = (id: string, location: string): void => {
    const bucket = used[id[0] ?? ""];
    if (bucket === undefined) return;
    if (bucket.includes(id)) findings.push({ code: "duplicate-identity", location: `${location}: ${id}` });
    bucket.push(id);
  };

  // A source identity is unique. A mixed source has one row per section, `S-NNNN#k` (section 3.2 of the Skill): the sections of one source share the
  // base identity and are told apart by their number, so only a repeated full identity, or a source recorded both whole and in sections, is a duplicate.
  const sourceIds = new Set<string>();
  const sectioned = new Set<string>();
  const whole = new Set<string>();
  const takeSource = (cell: string, location: string): void => {
    if (!/^S-\d{4}(#\d+)?$/.test(cell)) {
      take(idOf(cell), location);
      return;
    }
    const base = idOf(cell);
    if (sourceIds.has(cell) || (cell === base ? sectioned.has(base) : whole.has(base))) findings.push({ code: "duplicate-identity", location: `${location}: ${cell}` });
    sourceIds.add(cell);
    (cell === base ? whole : sectioned).add(base);
    if (!used["S"]?.includes(base)) used["S"]?.push(base);
  };

  // Inventory: shards and the counts per disposition state.
  const shardRows: string[] = [];
  const inventory = path.join(base, "inventory");
  if (await exists(inventory)) {
    for (const entry of (await readdir(inventory)).sort()) {
      if (!entry.endsWith(".md") || entry === "index.md") continue;
      const text = (await read(path.join(inventory, entry))) ?? "";
      for (const table of tablesOf(text)) {
        if (table.header[0] !== "S-id") continue;
        for (const row of table.rows) {
          const location = rel(path.join(inventory, entry));
          takeSource(row[0] ?? "", location);
          checkVocabulary(findings, row[4] ?? "", KINDS, "source-kind", `${location}: ${row[0] ?? ""}`);
          checkVocabulary(findings, row[5] ?? "", TEMPORAL, "source-temporal", `${location}: ${row[0] ?? ""}`);
          checkVocabulary(findings, row[6] ?? "", TRUST, "source-trust", `${location}: ${row[0] ?? ""}`);
          const disposition = row[9] ?? "";
          if (!/^(undecided|proposed:(retain|archive|remove)|retained|archived|removed|excluded \(X-\d{2}\)|retained-by-default \(G-\d{3}\))$/.test(disposition)) findings.push({ code: "disposition-state", location: `${location}: ${row[0] ?? ""}` });
          shardRows.push(disposition.replace(/ \(.*\)$/, "").replace(/^proposed:.*$/, "proposed"));
        }
      }
    }
    const index = (await read(path.join(inventory, "index.md"))) ?? "";
    const counts = tablesOf(index).find((t) => t.header[0] === "Disposition state");
    if (counts !== undefined) {
      const tally = new Map<string, number>();
      for (const state of shardRows) tally.set(state, (tally.get(state) ?? 0) + 1);
      // The index may list `proposed:retain`, `proposed:archive` and `proposed:remove` separately: compare the totals of the states that normalize alike.
      const listed = new Map<string, number>();
      for (const row of counts.rows) {
        const state = (row[0] ?? "").replace(/ \(.*\)$/, "").replace(/^proposed:.*$/, "proposed");
        listed.set(state, (listed.get(state) ?? 0) + Number(row[1]));
      }
      for (const [state, total] of listed) {
        if (total !== (tally.get(state) ?? 0)) findings.push({ code: "inventory-count", location: `${rel(path.join(inventory, "index.md"))}: ${state}` });
      }
    }
  }

  // Units: claims, evidence, promotion traceability.
  const unitsDir = path.join(base, "units");
  const incomplete: string[] = [];
  if (await exists(unitsDir)) {
    for (const entry of (await readdir(unitsDir)).sort()) {
      const text = await read(path.join(unitsDir, entry, "unit.md"));
      const location = rel(path.join(unitsDir, entry, "unit.md"));
      if (text === undefined) {
        findings.push({ code: "unit-record-missing", location });
        continue;
      }
      const unitId = /^U-\d{3}/.exec(entry)?.[0] ?? "";
      take(unitId, location);
      const state = /^- \*\*State:\*\* (.*)$/m.exec(text)?.[1]?.trim() ?? /^State: (.*)$/m.exec(text)?.[1]?.trim() ?? "";
      checkVocabulary(findings, state, STATES, "unit-state", location);
      if (state !== "Completed") incomplete.push(unitId);
      const evidenceIds: string[] = [];
      for (const table of tablesOf(text)) {
        if (table.header[0] !== "E-id") continue;
        for (const row of table.rows) {
          take(row[0] ?? "", location);
          evidenceIds.push(row[0] ?? "");
        }
      }
      for (const table of tablesOf(text)) {
        if (table.header[0] !== "C-id") continue;
        for (const row of table.rows) {
          const claim = row[0] ?? "";
          take(claim, location);
          checkVocabulary(findings, row[2] ?? "", STATUSES, "claim-status", `${location}: ${claim}`);
          checkVocabulary(findings, row[5] ?? "", OUTCOMES, "claim-outcome", `${location}: ${claim}`);
          for (const evidence of (row[3] ?? "").split(/[ ,]+/).filter((e) => /^E-\d{4}$/.test(e))) if (!evidenceIds.includes(evidence)) findings.push({ code: "evidence-missing", location: `${location}: ${claim} -> ${evidence}` });
          const confirmed = (row[2] ?? "") === "confirmed-intent";
          if (confirmed && !/^PO, \d{4}-\d{2}-\d{2}, D-\d{4}$/.test(row[10] ?? "")) findings.push({ code: "claim-confirmation", location: `${location}: ${claim}` });
          if (!confirmed && (row[10] ?? "-") !== "-") findings.push({ code: "claim-confirmation", location: `${location}: ${claim}` });
          if (confirmed) checkVocabulary(findings, row[11] ?? "", CONFORMANCE, "claim-conformance", `${location}: ${claim}`);
          else if ((row[11] ?? "-") !== "-") findings.push({ code: "claim-conformance", location: `${location}: ${claim}` });
          const promoted = /^(yes|promoted)/i.test(row[8] ?? "");
          if (promoted && !["verified-inspection", "verified-execution", "confirmed-intent"].includes(row[2] ?? "")) findings.push({ code: "promoted-without-verification", location: `${location}: ${claim}` });
        }
      }
    }
  }

  // Findings, decisions, withdrawals and gaps.
  const findingsText = (await read(path.join(base, "findings.md"))) ?? "";
  for (const table of tablesOf(findingsText)) {
    if (table.header[0] !== "F-id") continue;
    for (const row of table.rows) {
      take(row[0] ?? "", rel(path.join(base, "findings.md")));
      checkVocabulary(findings, row[1] ?? "", FINDING_TYPES, "finding-type", `findings.md: ${row[0] ?? ""}`);
    }
  }
  for (const [name, letter, pattern] of [["decisions.md", "D", /^## (D-\d{4})/gm], ["withdrawals.md", "W", /^## (W-\d{3})/gm], ["gaps.md", "G", /^## (G-\d{3})/gm]] as const) {
    const text = (await read(path.join(base, name))) ?? "";
    for (const match of text.matchAll(pattern)) take(match[1] ?? "", `${name}(${letter})`);
  }

  // Closure conditions.
  if (closed) {
    if (!(await exists(path.join(base, "assessment.md")))) findings.push({ code: "closed-without-assessment", location: rel(path.join(base, "assessment.md")) });
    if (shardRows.some((state) => state === "undecided" || state === "proposed")) findings.push({ code: "closed-with-undecided-disposition", location: rel(inventory) });
    const gapsText = (await read(path.join(base, "gaps.md"))) ?? "";
    for (const unit of incomplete) if (!gapsText.includes(unit)) findings.push({ code: "closed-with-unfinished-unit", location: `${hubLocation}: ${unit}` });
    const fundamental = path.join(project, "knowledge", "fundamental");
    if (await exists(fundamental)) for await (const file of markdownUnder(fundamental)) if ((await readFile(file, "utf8")).includes(MARKER)) findings.push({ code: "closed-with-withdrawal-marker", location: rel(file) });
  }

  // A lock left behind carries the fixed owner record.
  const lockOwner = await read(path.join(project, "knowledge", "ongoing", ".000-migration.lock", "owner.md"));
  if (lockOwner !== undefined) {
    const labels = lockOwner.split("\n").filter((line) => line.trim() !== "").map((line) => line.slice(0, line.indexOf(":")));
    if (JSON.stringify(labels) !== JSON.stringify(OWNER_LINES)) findings.push({ code: "owner-record", location: "knowledge/ongoing/.000-migration.lock/owner.md" });
  }

  // Counters stay ahead of the identities in use.
  const next = fields.get("Next identifiers") ?? "";
  for (const [letter, ids] of Object.entries(used)) {
    const counter = new RegExp(`\\b${letter}-(\\d+)\\b`).exec(next);
    if (counter === null) continue;
    for (const id of ids) if (Number(id.replace(/^[A-Z]-/, "")) >= Number(counter[1])) findings.push({ code: "counter-behind", location: `${hubLocation}: ${id}` });
  }
  return findings;
}
