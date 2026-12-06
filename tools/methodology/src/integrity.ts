import { parseManifest, resourceSetIdentity } from "@rdd-toolkit/methodology";
import type { Manifest } from "@rdd-toolkit/methodology";
import { LedgerFormatError, parseLedger } from "./ledger.js";
import { readFileFacts, readTextIfPresent, scanResourceRoot } from "./scan.js";
import { ToolFailure } from "./errors.js";

export type IntegrityCode =
  | "manifest-unreadable"
  | "manifest-invalid"
  | "resource-missing"
  | "resource-unlisted"
  | "stored-undecodable"
  | "resource-not-regular"
  | "resource-size"
  | "resource-checksum"
  | "ledger-missing"
  | "ledger-unreadable"
  | "ledger-invalid"
  | "ledger-lacks-version"
  | "ledger-identity";

/** One way in which a distributed copy is inconsistent. The subject is a logical path, a stored name, a version, `manifest` or `ledger`. */
export interface IntegrityFinding {
  readonly code: IntegrityCode;
  readonly subject: string;
  readonly message: string;
}

export interface IntegrityInput {
  readonly resourceRoot: string;
  readonly manifestPath: string;
  /** When given, the ledger is checked as well. */
  readonly ledgerPath?: string;
}

function order(a: IntegrityFinding, b: IntegrityFinding): number {
  for (const [x, y] of [
    [a.subject, b.subject],
    [a.code, b.code],
    [a.message, b.message],
  ] as const) {
    if (x < y) return -1;
    if (x > y) return 1;
  }
  return 0;
}

/**
 * Checks a distributed copy against its own manifest, and optionally its ledger (FR-014). The
 * inputs are only the resource root, the manifest and the ledger: there is no parameter for the
 * development copy or any other source, so the result cannot depend on them. Nothing is modified.
 * Findings are sorted, so the output is deterministic.
 */
export async function verifyIntegrity(input: IntegrityInput): Promise<IntegrityFinding[]> {
  const findings: IntegrityFinding[] = [];

  let manifestText: string | undefined;
  try {
    manifestText = await readTextIfPresent(input.manifestPath, "manifest");
  } catch (error) {
    if (!(error instanceof ToolFailure)) throw error;
    return [{ code: "manifest-unreadable", subject: "manifest", message: "the manifest cannot be read" }];
  }
  if (manifestText === undefined) {
    return [{ code: "manifest-unreadable", subject: "manifest", message: "the manifest does not exist" }];
  }

  let manifest: Manifest;
  try {
    manifest = parseManifest(manifestText);
  } catch (error) {
    return [{ code: "manifest-invalid", subject: "manifest", message: `the manifest is invalid: ${(error as Error).message}` }];
  }

  const scan = await scanResourceRoot(input.resourceRoot);
  const listed = new Map(manifest.resources.map((entry) => [entry.path, entry]));

  for (const item of scan.entries) {
    if (item.type !== "file") {
      findings.push({
        code: "resource-not-regular",
        subject: item.logical ?? item.stored,
        message: "the stored entry is a symbolic link or not a regular file",
      });
      if (item.logical !== undefined && !listed.has(item.logical)) {
        findings.push({ code: "resource-unlisted", subject: item.logical, message: "the stored entry is not listed in the manifest" });
      }
      continue;
    }
    if (item.logical === undefined) {
      findings.push({ code: "stored-undecodable", subject: item.stored, message: "the stored name does not map to a logical path" });
      continue;
    }
    const entry = listed.get(item.logical);
    if (entry === undefined) {
      findings.push({ code: "resource-unlisted", subject: item.logical, message: "the stored file is not listed in the manifest" });
      continue;
    }
    const facts = await readFileFacts(item.absolute);
    if (facts === undefined) {
      findings.push({ code: "resource-not-regular", subject: item.logical, message: "the stored file cannot be read" });
    } else if (facts.size !== entry.size) {
      findings.push({
        code: "resource-size",
        subject: item.logical,
        message: `the size differs from the manifest (manifest ${entry.size}, found ${facts.size})`,
      });
    } else if (facts.sha256 !== entry.sha256) {
      findings.push({ code: "resource-checksum", subject: item.logical, message: "the checksum differs from the manifest" });
    }
  }

  const stored = new Set(scan.entries.map((item) => item.logical).filter((value): value is string => value !== undefined));
  for (const entry of manifest.resources) {
    if (!stored.has(entry.path)) {
      findings.push({ code: "resource-missing", subject: entry.path, message: "the listed resource is missing" });
    }
  }

  if (input.ledgerPath !== undefined) findings.push(...(await ledgerFindings(input.ledgerPath, manifest)));
  return findings.sort(order);
}

async function ledgerFindings(ledgerPath: string, manifest: Manifest): Promise<IntegrityFinding[]> {
  let text: string | undefined;
  try {
    text = await readTextIfPresent(ledgerPath, "version ledger");
  } catch (error) {
    if (!(error instanceof ToolFailure)) throw error;
    return [{ code: "ledger-unreadable", subject: "ledger", message: "the version ledger cannot be read" }];
  }
  if (text === undefined) {
    return [{ code: "ledger-missing", subject: "ledger", message: "the version ledger does not exist" }];
  }
  let ledger;
  try {
    ledger = parseLedger(text);
  } catch (error) {
    if (!(error instanceof LedgerFormatError)) throw error;
    return [{ code: "ledger-invalid", subject: "ledger", message: `the version ledger is invalid: ${error.message}` }];
  }
  const recorded = ledger.versions.find((entry) => entry.version === manifest.methodologyVersion);
  if (recorded === undefined) {
    return [
      {
        code: "ledger-lacks-version",
        subject: manifest.methodologyVersion,
        message: "the version ledger does not record the manifest's version",
      },
    ];
  }
  if (recorded.identity !== resourceSetIdentity(manifest.resources)) {
    return [
      {
        code: "ledger-identity",
        subject: manifest.methodologyVersion,
        message: "the version ledger records this version for a different resource set (a path, kind or content changed under an unchanged version)",
      },
    ];
  }
  return [];
}
