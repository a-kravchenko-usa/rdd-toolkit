import crypto from "node:crypto";
import path from "node:path";
import { loadAssets } from "./assets.js";
import type { AssetTable } from "./assets.js";
import { HEARTBEAT_MS, createChannel } from "./channel.js";
import { claimProject } from "./claim.js";
import { CommandService } from "./commands.js";
import { createDocuments } from "./documents/index.js";
import { KnowledgeSearch } from "./search.js";
import { Git } from "./workingTree/git.js";
import { WorkingTree } from "./workingTree/service.js";
import { readVersionStatus } from "./records.js";
import { versionOfPath } from "@rdd-toolkit/core";
import { createSystemOpener } from "./opener.js";
import { ownerOfPeer, peerCheckAvailable } from "./peer.js";
import { ActivityRegistry, createObservation, prepareObservation } from "./observation/index.js";
import { RecordsDelivery } from "./records.js";
import { TerminalCapability } from "./terminal/capability.js";
import { TerminalConnection } from "./terminal/connection.js";
import { createTerminals, terminalRootIdentity } from "./terminal/index.js";
import { StopControl } from "./launcher/stop.js";
import { locations, settingsFolder } from "./launcher/locations.js";
import { readLauncherRecord, rootKey } from "./launcher/record.js";
import { ReentryChannel } from "./launcher/reentry.js";
import { LauncherService } from "./launcher/service.js";
import { OwnedResources } from "./registry.js";
import { createAttachments } from "./attachments/index.js";
import { ContextReporting } from "./reporting/index.js";
import { FIRST_PAINT_TOKEN, LIMITS, LOOPBACK_HOST, MODE_TOKEN, closeServer, createStudioServer, listen, refuseSocket } from "./server.js";
import type { InstanceState } from "./server.js";
import { Credentials } from "./session.js";
import { ModeService } from "./mode/service.js";
import { ThemeService } from "./theme/service.js";
import type { OpenResult, StudioPausePoint, StudioRequest, StudioResult, StudioSignal } from "./types.js";

/** From the signal that starts a graceful shutdown to the end of the process: the bound of NFR-4. */
export const SHUTDOWN_LIMIT_MS = 5_000;
/** The same bound once the instance owns terminals: Story 002's 5 seconds plus the terminals' own budget, which overlap (Story v2/004, PD-11). */
export const SHUTDOWN_LIMIT_WITH_TERMINALS_MS = 7_000;
/** How long a Git that Working Tree Review has running is given to finish before the shutdown ends it (inside the shutdown bound). */
const TREE_GRACE_MS = 1_000;
/** How long a connection may keep an ending instance waiting before it is closed forcibly. */
export const GRACE_MS = 2_000;

/**
 * The read-only archive's one question (Story v2/011, FR-019, PD-6): does this document stand beneath a version recorded `Released` now? Asked at each open and write of a document and
 * read from the records on disk. A path that is not beneath a version reads nothing; a status that cannot be read is not `Released`, so current work is never blocked.
 */
export async function releasedDocument(root: string, path: string): Promise<boolean> {
  const version = versionOfPath(path);
  return version !== undefined && version !== path && (await readVersionStatus(root, version)) === "Released";
}

/** The signal that aborted the run; an abort without a name is taken as SIGINT. */
export function signalName(signal: AbortSignal): StudioSignal {
  const reason: unknown = signal.reason;
  return reason === "SIGTERM" || reason === "SIGHUP" ? reason : "SIGINT";
}

const whenAborted = (signal: AbortSignal): Promise<void> =>
  new Promise((resolve) => {
    if (signal.aborted) resolve();
    else signal.addEventListener("abort", () => resolve(), { once: true });
  });

const codeOf = (error: unknown): string => {
  const code = (error as NodeJS.ErrnoException | undefined)?.code;
  if (typeof code === "string") return code;
  return error instanceof Error ? error.name : "UNKNOWN";
};

/**
 * Runs Studio for one project until it is stopped (plan §4.2). Phase A (the usage checks, the project
 * and its manifest) is complete when this is called. Phase B is a transaction: claim exclusivity, bind
 * the port, become ready; each step registers its undo with the owned resources before the next step
 * starts, and a failure or an interruption at any step runs them in reverse, so that a failed attempt
 * leaves no listener and no state of its own and never disturbs an instance that already serves the project.
 */
export async function runStudio(request: StudioRequest): Promise<StudioResult> {
  const resources = new OwnedResources();
  const forced: Array<() => void> = [];
  const pause = async (point: StudioPausePoint): Promise<void> => {
    await request.hooks?.pause?.(point, request.signal);
  };
  const interrupted = async (): Promise<StudioResult> => {
    await resources.disposeAll(SHUTDOWN_LIMIT_MS);
    return { status: "interrupted", signal: signalName(request.signal) };
  };

  await pause("before-claim");
  if (request.signal.aborted) return interrupted();

  // The root's identity at the start of Phase B (PD-7): the launch-time root that observation compares with. No effect on the project.
  const launchObservation = await prepareObservation(request.root, request.hooks?.observation);
  // The terminals' view of the same fact (Story v2/004, PD-7): the launch directory's identity, so that a session is never started in a replacement.
  const terminalRoot = terminalRootIdentity(request.root, request.hooks?.terminal);
  if (request.signal.aborted) return interrupted();

  // The page is Studio's own installed files: read once, before anything is acquired.
  let assets: AssetTable;
  try {
    assets = loadAssets(request.hooks?.assetsDirectory);
  } catch (error) {
    return { status: "not-installed", reason: error instanceof Error ? ((error as NodeJS.ErrnoException).code ?? error.message) : "no page" };
  }

  // The page carries the choice of theme as one literal that the server replaces (Story v3.1/007): without it the first paint cannot follow the choice, so the server does not start.
  if (assets.get("/")?.body.toString("utf8").split(FIRST_PAINT_TOKEN).length !== 2) return { status: "not-installed", reason: "the page has no first-paint theme token" };
  // The same for the presentation it opens in (Story v3.2/002).
  if (assets.get("/")?.body.toString("utf8").split(MODE_TOKEN).length !== 2) return { status: "not-installed", reason: "the page has no presentation token" };

  // B1: claim exclusivity for the project (the only project-local state of an instance).
  const claimed = claimProject(request.root);
  if (claimed.status === "held") return { status: "already-running", pid: claimed.holder.pid, address: claimed.holder.address };
  if (claimed.status === "unavailable") return { status: "exclusivity-unavailable", reason: claimed.reason };
  const claim = claimed.claim;
  const removeForcedEnding = request.onForcedEnding(() => {
    for (const end of forced) end();
  });
  forced.push(() => claim.end());
  resources.own("claim", () => {
    removeForcedEnding();
    claim.end();
  });
  await pause("claimed");
  if (request.signal.aborted) return interrupted();

  // B2: bind the loopback listener. Availability is established by binding, never by a probe.
  const tuning = request.hooks?.tuning;
  const graceMs = tuning?.graceMs ?? GRACE_MS;
  const id = crypto.randomBytes(8).toString("hex");
  // The user's choice of theme (Story v3.1/007): read for each first picture and for the connected pages, written only on a choice made in one of them.
  const settings = request.hooks?.settingsFolder ?? settingsFolder();
  const theme = new ThemeService(settings, { broadcast: (text) => state.channel.broadcast(text), connected: () => state.channel.hasClients() });
  // The user's choice of presentation (Story v3.2/002), in a file of its own beside it: read for each page that is served, written only on a choice.
  const mode = new ModeService(settings);
  const state: InstanceState = {
    port: 0,
    root: request.root,
    name: path.basename(request.root) || request.root,
    id,
    credentials: new Credentials(request.hooks?.launcher?.now),
    capability: new TerminalCapability(request.hooks?.terminal?.clock?.now),
    themeChoice: () => theme.current(),
    pageMode: () => mode.current(),
    assets,
    channel: createChannel({ instance: id, heartbeatMs: tuning?.heartbeatMs ?? HEARTBEAT_MS, onRefusal: (socket) => refuseSocket(socket, 400, state), ...(tuning?.backlog === undefined ? {} : { backlog: tuning.backlog }), ...(tuning?.authenticatedPayload === undefined ? {} : { authenticatedPayload: tuning.authenticatedPayload }) }),
  };
  const server = createStudioServer(state, { ...LIMITS, ...tuning?.limits });
  let port: number;
  try {
    port = await listen(server, request.port ?? 0);
  } catch (error) {
    await resources.disposeAll(SHUTDOWN_LIMIT_MS);
    const code = codeOf(error);
    return request.port === undefined ? { status: "no-port", code } : { status: "port-unavailable", port: request.port, code };
  }
  state.port = port;
  // Registered in this order, disposed in the reverse one: the heartbeat, the channel's clients, the listener, then the claim.
  resources.own("http-server", () => closeServer(server, graceMs));
  resources.own("channel", () => state.channel.close(graceMs));
  resources.own("heartbeat", state.channel.startHeartbeat());
  theme.start();
  resources.own("theme", () => theme.dispose());
  await pause("bound");
  if (request.signal.aborted) return interrupted();

  // How the instance learns that it must stop because of a failure of its own: the server, and document access (Story v2/005, SG-1).
  let fail: (error: Error) => void = () => undefined;
  const failed = new Promise<Error>((resolve) => {
    fail = resolve;
  });

  // Documents (Story v2/005): content access through Core's port. The working directory comes to rest at the launch-time root as the resource starts (SG-1); a failure of
  // the port to return there stops Studio through the controlled shutdown below (`failed`), with a class and no path or content. The settings are read ONCE here, before the
  // instance reports ready. Registered before observation and the terminals, so it is disposed after them.
  const documents = createDocuments({
    root: request.root,
    hooks: request.hooks?.documents,
    onFault: () => fail(Object.assign(new Error("document access failed"), { code: "DOCUMENT_ACCESS_FAULT" })),
    // Story v2/011 (FR-019): a document beneath a version recorded Released is read-only. The status is read from the records on disk, at each open and write.
    released: (path) => releasedDocument(request.root, path),
  });
  resources.own("documents", () => documents.dispose());
  forced.unshift(() => documents.abandonSync());
  request.hooks?.documents?.control?.(documents);

  // B3: ready. The address is recorded for a second launch; the instance serves once it is reported.
  const address = `http://${LOOPBACK_HOST}:${port}/`;
  try {
    claim.recordAddress(address);
  } catch (error) {
    await resources.disposeAll(SHUTDOWN_LIMIT_MS);
    return { status: "exclusivity-unavailable", reason: `the instance's record cannot be written (${codeOf(error)})` };
  }
  // The re-entry channel of the project's launcher (Story v2.2/005, PD-3, P-4): only while a launcher's record exists for this project, opened before the instance is reported ready
  // when there is one already, or when this Studio makes it. Without a record there is no new surface at all.
  const launcherHooks = request.hooks?.launcher;
  let reentry: ReentryChannel | undefined;
  let ended = false;
  const openChannel = async (): Promise<void> => {
    if (reentry !== undefined || ended) return;
    const platform = process.platform;
    // Linux: the key is accepted only over a connection of the user running Studio (PD-3); without the kernel's tables nothing is issued
    if (platform === "linux") state.entryPeer = (incoming) => ownerOfPeer(incoming, undefined, request.hooks?.peerTables) === "own";
    const channel = await ReentryChannel.open({
      root: request.root,
      instance: id,
      issue: () => {
        if (platform === "linux" && !peerCheckAvailable(request.hooks?.peerTables)) return { refused: "no-peer-check" };
        const entry = state.credentials.entryAddress(port);
        return entry === undefined ? { refused: "busy" } : { address: entry };
      },
      directory: launcherHooks?.temporary,
      now: launcherHooks?.now,
      watchdogMs: launcherHooks?.watchdogMs,
    });
    if (channel === undefined) return;
    if (ended || reentry !== undefined) return channel.close();
    reentry = channel;
    resources.own("reentry", () => channel.close());
    forced.unshift(() => channel.close());
  };
  const launcher = new LauncherService({
    root: request.root,
    openChannel,
    // no launcher, no channel (P-4): what was opened for it is closed with it
    closeChannel: () => {
      reentry?.close();
      reentry = undefined;
    },
    locations: launcherHooks?.locations,
    machine: launcherHooks?.machine,
    toolkit: launcherHooks?.toolkit,
    fail: launcherHooks?.fail,
  });
  resources.own("launcher", () => launcher.dispose());
  const found = readLauncherRecord((launcherHooks?.locations ?? locations()).records, rootKey(request.root));
  if (found.status === "record" && found.record.root === request.root) await openChannel();
  await pause("ready-before-open");
  if (request.signal.aborted) return interrupted();
  claim.commit();
  const launchAddress = state.credentials.launchAddress(port);
  request.report({ kind: "ready", address, launchAddress: request.open ? undefined : launchAddress });

  // Observation (Story v2/003) starts once the instance has reported ready; its scan never delays anything. It is registered after
  // the heartbeat, so it is disposed first, and a scan in progress is abandoned, not awaited.
  // The records delivery (Story v2/009) is told each text the observation publishes; it reads the contracted records through Core only and
  // sends the page the derived facts as its own message. The observation's code, messages and timing are unchanged.
  const records = new RecordsDelivery({ root: request.root, broadcast: (text) => state.channel.broadcast(text), hooks: request.hooks?.records });
  // The command dispatch (Story v2/010) is made once the terminals exist; until then there is nothing to tell it.
  let commands: CommandService | undefined;
  const observation = createObservation(
    launchObservation,
    (text) => {
      state.channel.broadcast(text);
      records.notice(text);
      commands?.notice();
    },
    request.hooks?.observation,
  );
  // Transient activity is a state of its own, delivered after the project state; no shipped code begins any (FR-025).
  const activity = new ActivityRegistry((text) => state.channel.broadcast(text));
  state.channel.onConnection((send) => {
    send(observation.stateMessage());
    const current = records.message();
    if (current !== undefined) send(current);
    send(activity.message());
    theme.greet(send);
  });
  resources.own("activity", () => activity.dispose());
  resources.own("observation", () => observation.dispose());
  resources.own("records", () => records.dispose());
  request.hooks?.observation?.control?.({ activity });
  observation.start();
  records.start();

  // Context reporting (Story v3/006, continued as v2.4/003): switched off until that Story shows it on the page (Product Owner decision, 2026-12-21). It exists
  // only when a test asks for it; the shipped command passes no hooks, so no agent is asked to report and nothing is made. When it exists: nothing is made
  // until an agent that can report is started; registered before the terminals, so it ends after them; a forced ending removes its private folder too.
  const reporting = request.hooks?.reporting === undefined ? undefined : new ContextReporting(request.hooks.reporting);
  if (reporting !== undefined) {
    resources.own("reporting", () => reporting.dispose());
    forced.unshift(() => reporting.dispose());
    request.hooks?.reporting?.control?.(reporting);
  }

  // Image attachments (Story v2.1/011): the private tree in the temporary directory is made here, so that its lock is held for the instance's life.
  // Registered before the terminals, so it ends after them: a session whose process end is confirmed has then already removed its images, and a
  // forced ending applies the same rule once the sessions are ended. Abandoned instances are recovered once, after this instance is up; it
  // delays nothing and its failure is swallowed.
  const attachments = createAttachments(request.hooks?.attachments);
  resources.own("attachments", () => attachments.dispose());
  forced.unshift(() => attachments.disposeSync());
  request.hooks?.attachments?.control?.(attachments);
  setImmediate(() => void attachments.sweepAbandoned().catch(() => undefined));

  // Terminals (Story v2/004): a session exists only after a request; the registry ends every session on every ending path. It is
  // registered last, so it is disposed first, and a second signal ends the sessions synchronously before anything else is released.
  const terminals = createTerminals({ root: request.root, expectedRoot: terminalRoot, hooks: request.hooks?.terminal });
  resources.own("terminals", () => terminals.disposeAll());
  forced.unshift(() => terminals.forceEndSync());
  if (reporting !== undefined) terminals.subscribe(() => reporting.retain((id) => terminals.get(id) !== undefined));
  const now = request.hooks?.terminal?.clock?.now ?? (() => Date.now());
  // Registered after the terminals, so it is disposed before them: a detection in flight is ended and nothing further is started.
  if (request.hooks?.commands?.disabled !== true) {
    const service = new CommandService({ root: request.root, registry: terminals, reporting, hooks: request.hooks?.commands });
    commands = service;
    resources.own("commands", () => service.dispose());
    service.start();
  }
  // Working Tree Review (Story v2/011): Git is found and run only when a page asks; nothing of it happens at Studio's start
  const tree = new WorkingTree({ root: request.root, git: new Git(request.root, request.hooks?.git ?? {}), reader: () => documents.reader() });
  resources.own("working-tree", () => tree.dispose(TREE_GRACE_MS));
  // Knowledge Search (Story v2/011): names from the observation, contents through Core's reader, only when a page asks
  const search = new KnowledgeSearch({ observed: () => observation.observed(), reader: () => documents.reader() });
  // Stop from the page (Story v2.2/005, PD-5): it joins the race below, so that it is followed by exactly the shutdown a signal is followed by.
  let requestStop: () => void = () => undefined;
  const stopRequested = new Promise<void>((resolve) => {
    requestStop = resolve;
  });
  const stop = new StopControl(
    {
      running: () => terminals.list().flatMap((session) => (session.state === "ended" ? [] : [{ id: session.id, agent: session.agent !== undefined }])),
      idle: (id) => terminals.get(id)?.idle() ?? Promise.resolve("unknown" as const),
      refuseNew: () => terminals.refuseNew(),
    },
    () => requestStop(),
  );
  state.channel.setTerminals((transport) => new TerminalConnection({ registry: terminals, capability: state.capability, limits: terminals.limits, transport, now, documents, commands, tree, search, reporting, attachments, stop, launcher, theme, mode }));
  request.hooks?.terminal?.control?.(terminals);

  // B4: ask the system to open the browser, never waiting for it, and say what happened.
  let ending = false;
  resources.own("opener", () => {
    ending = true;
  });
  // Linux (Story v2.2/004, L-4): the credential of an automatically opened address is accepted only over a connection of the user running Studio. If the kernel
  // tables that say whose a connection is cannot be read, no browser is opened and the launch address is printed, as with `--no-open`.
  const peerChecked = request.open && process.platform === "linux";
  if (peerChecked && peerCheckAvailable(request.hooks?.peerTables)) state.launchPeer = (incoming) => ownerOfPeer(incoming, undefined, request.hooks?.peerTables) === "own";
  if (peerChecked && state.launchPeer === undefined) request.report({ kind: "open-failed", reason: "the owner of a local connection cannot be determined here", launchAddress });
  else if (request.open) {
    const opener = request.opener ?? createSystemOpener();
    // What the opener started is owned: it is ended with the instance, and at once on a forced ending.
    const { end, kill } = opener;
    if (end !== undefined) resources.own("opener-process", () => end.call(opener));
    if (kill !== undefined) forced.push(() => kill.call(opener));
    const settle = (result: OpenResult): void => {
      if (ending) return;
      request.report(result.ok ? { kind: "opened" } : { kind: "open-failed", reason: result.reason, launchAddress });
    };
    void opener(launchAddress).then(settle, () => settle({ ok: false, reason: "the opener failed" }));
  }

  // Serving: until a signal or the page asks for a stop, or the server fails.
  server.on("error", (error) => fail(error));
  request.hooks?.serving?.({ own: (name, dispose) => resources.own(name, dispose), fail: (error) => fail(error) });
  const outcome = await Promise.race([whenAborted(request.signal).then(() => undefined), stopRequested.then(() => undefined), failed]);

  // Graceful shutdown, or the shutdown after a failure: the same cleanup, claim last. A launch that arrives from now on is told that Studio is stopping.
  ended = true;
  (reentry as ReentryChannel | undefined)?.stopping();
  await resources.disposeAll(SHUTDOWN_LIMIT_WITH_TERMINALS_MS);
  return outcome === undefined ? { status: "stopped" } : { status: "failed", code: codeOf(outcome) };
}
