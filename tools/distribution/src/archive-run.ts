import { existsSync, readFileSync, readdirSync, realpathSync, writeFileSync } from "node:fs";
import path from "node:path";
import { buildSyntheticProject, DEVELOPMENT_VERSION, editRecord, PATHS } from "./records-run.js";
import { answer, claim, digests, launch, saveFrame, sha256 } from "./document-run.js";
import type { Launched, Session } from "./document-run.js";
import { commandEnvironment, dispatch, prepareStandIn } from "./commands-run.js";
import type { StudioCheck, StudioChecksInput } from "./studio-run.js";

// The verification of the read-only archive from an installed package (Story v2/012, slice 7; FR-009; AC-007; SC-002).
//
// A version whose hub says `Released` on disk is an archive: Studio delivers the release, refuses to start a New Story or a Release for it (the stand-in agent of slice 6 records nothing),
// and answers a save and a recreation of a document beneath it read-only, with the file's bytes unchanged. These checks run OUTSIDE the loopback-only block: the refusals of a command are
// reached only once terminals are available, and inside the block they are not (a terminal lists its processes with `/bin/ps`, which macOS refuses to run in a `sandbox-exec` block), so a
// refusal observed there would be `terminals-unavailable`, not the refusal this check is about. No isolation claim is made. The refusals are the product's existing ones.

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

const KIND_RECREATE = 17;

function recreateFrame(id: number, file: string, text: string): Buffer {
  const header = Buffer.from(JSON.stringify({ id, path: file }), "utf8");
  const prefix = Buffer.alloc(5);
  prefix[0] = KIND_RECREATE;
  prefix.writeUInt32BE(header.length, 1);
  return Buffer.concat([prefix, header, Buffer.from(text, "utf8")]);
}

export interface ArchiveChecksInput extends StudioChecksInput {
  /** A seam of the CHECK, never of the product: rewrites the stand-in's source. */
  readonly alterStandIn?: (source: string) => string;
}

type Json = Record<string, unknown>;

/** The status the last `records` message delivered for the version at `versionPath`, or `undefined`. */
function deliveredStatus(texts: readonly Json[], versionPath: string): unknown {
  const message = [...texts].reverse().find((candidate) => candidate["type"] === "records" && candidate["status"] === "read");
  return ((message?.["versions"] as Json[] | undefined) ?? []).find((version) => version["path"] === versionPath)?.["status"];
}

/** Runs the archive checks of the installed Studio (outside the block, see above). Each check says what it saw. */
export async function checkInstalledArchive(input: ArchiveChecksInput): Promise<StudioCheck[]> {
  const checks: StudioCheck[] = [];
  const check = (id: string, passed: boolean, detail: string): void => void checks.push({ id, passed, detail });
  check("archive-outside-the-network-block", true, "these checks run without the network block: the refusals of a command are reached only once terminals are available, and inside the block they are not (a terminal lists its processes with /bin/ps, which macOS refuses to run inside a sandbox-exec block); no isolation claim is made for them");
  const standIn = prepareStandIn(input.node ?? process.execPath, input.alterStandIn);
  let started: Launched | undefined;
  let session: Session | undefined;
  try {
    const synthetic = buildSyntheticProject(input);
    const folder = `${DEVELOPMENT_VERSION}/stories/001-building`;
    const document = `${folder}/01-spec.md`;
    const body = "# A synthetic specification\n\nWritten by the check, beneath a version in development.\n";
    writeFileSync(path.join(synthetic.project, ...document.split("/")), body);
    const documentFile = path.join(synthetic.project, ...document.split("/"));
    const root = realpathSync(synthetic.project);
    const before = digests(input.project);
    started = await launch(input, commandEnvironment(input, standIn), undefined);
    session = await claim(started);
    const wire = session.wire;

    // 1. With the version in development the document opens editable; the page holds its version.
    let next = 1;
    const openId = next++;
    wire.send({ type: "doc-open", id: openId, path: document });
    const opened = await answer(wire, openId);
    const loadedVersion = String(opened.frame?.header["version"] ?? "");
    check("archive-document-editable-while-in-development", opened.frame?.header["editable"] === true && loadedVersion === sha256(readFileSync(documentFile)), `a document beneath ${DEVELOPMENT_VERSION}, recorded In Development, opened editable at its version ${loadedVersion.slice(0, 12)}`);

    // 2. The hub says Released on disk; Studio delivers it.
    editRecord(input.project, PATHS.v2Hub, "- **Status:** In Development", "- **Status:** Released");
    const delivered = await wire.until(() => deliveredStatus(wire.texts, DEVELOPMENT_VERSION) === "Released", 20_000);
    check("archive-release-delivered", delivered, delivered ? "the version's recorded status, changed on disk, was delivered as Released without a restart" : `the delivered status stayed ${JSON.stringify(deliveredStatus(wire.texts, DEVELOPMENT_VERSION))}`);

    // 3. New Story and Release for that version are refused, and the stand-in agent was never started.
    const newStory = await dispatch(wire, "rdd-specify", { kind: "stories", path: `${DEVELOPMENT_VERSION}/stories` }, "a new Story for the archive", 15_000);
    const release = await dispatch(wire, "rdd-release-version", { kind: "version", path: DEVELOPMENT_VERSION }, "v2", 15_000);
    await sleep(800);
    const refused = (result: Json | undefined): boolean => result?.["outcome"] === "refused" && result["reason"] === "version-not-in-development";
    check("archive-new-story-and-release-refused-and-agent-not-started", refused(newStory) && refused(release) && standIn.starts().length === 0, `a New Story: ${String(newStory?.["outcome"] === "refused" ? newStory["reason"] : JSON.stringify(newStory?.["outcome"]))}; a Release: ${String(release?.["outcome"] === "refused" ? release["reason"] : JSON.stringify(release?.["outcome"]))}; the stand-in agent's record holds ${String(standIn.starts().length)} starts`);

    // 4. The document stays readable, read-only.
    const reopenId = next++;
    wire.send({ type: "doc-open", id: reopenId, path: document });
    const reopened = await answer(wire, reopenId);
    check("archive-document-opens-read-only", reopened.frame?.header["editable"] === false && reopened.frame.header["readOnly"] === "released-version" && reopened.frame.body.equals(readFileSync(documentFile)), `the same document, now beneath a Released version: editable ${String(reopened.frame?.header["editable"])}, reason ${String(reopened.frame?.header["readOnly"])}, the bytes shown are the file's`);

    // 5. A save with the loaded version and a recreation beneath it are answered read-only; the file's bytes are unchanged and nothing is created.
    const saveId = next++;
    wire.sendBinary(saveFrame(saveId, document, loadedVersion, "# Overwritten in the archive\n"));
    const save = await answer(wire, saveId);
    const created = `${folder}/recreated-in-the-archive.md`;
    const recreateId = next++;
    wire.sendBinary(recreateFrame(recreateId, created, "# Created in the archive\n"));
    const recreate = await answer(wire, recreateId);
    const temporaries = readdirSync(path.join(synthetic.project, ...folder.split("/"))).filter((name) => /^\.rdd-save-[0-9a-f]{16}\.tmp$/.test(name));
    check("archive-save-and-recreate-answered-read-only-with-the-disk-unchanged", save.reply?.["type"] === "doc-cannot-save" && save.reply["reason"] === "released-version" && recreate.reply?.["type"] === "doc-cannot-save" && recreate.reply["reason"] === "released-version" && readFileSync(documentFile, "utf8") === body && !existsSync(path.join(synthetic.project, ...created.split("/"))) && temporaries.length === 0, `a save with the loaded version: ${String(save.reply?.["type"])} ${String(save.reply?.["reason"])}; a recreation: ${String(recreate.reply?.["type"])} ${String(recreate.reply?.["reason"])}; the document holds its bytes, the recreated file does not exist, ${String(temporaries.length)} temporary files`);

    // 6. Studio stops cleanly; the project differs only by the one hub edit this check made.
    wire.destroy();
    started.child.kill("SIGTERM");
    const outcome = await started.done;
    const after = digests(input.project);
    const changed = [...new Set([...before.keys(), ...after.keys()])].filter((name) => before.get(name) !== after.get(name)).sort();
    check("archive-stop-is-clean-and-project-changed-only-by-the-release", outcome.code === 0 && JSON.stringify(changed) === JSON.stringify([PATHS.v2Hub]) && root.length > 0, `exit ${String(outcome.code)}; the only change to the project: ${changed.join(", ")} (the check's own edit of the hub)`);
  } catch (error) {
    check("archive-run", false, `the archive checks could not complete: ${error instanceof Error ? error.message : String(error)}`);
  } finally {
    session?.wire.destroy();
    if (started !== undefined && started.child.exitCode === null && started.child.signalCode === null) {
      started.child.kill("SIGTERM");
      await Promise.race([started.done, sleep(7000)]);
      if (started.child.exitCode === null && started.child.signalCode === null) started.child.kill("SIGKILL");
    }
    standIn.dispose();
  }
  return checks;
}
