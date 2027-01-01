import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { ConnectionStatus, PRODUCT_NAME, ProjectIdentity, titleOf } from "./components";
import { CommandsController, type CommandsModel } from "./commands/controller.js";
import { createConnection } from "./connection";
import type { ConnectionState, Scheduler } from "./connection";
import { initialRecords, pageSnapshot, reduceRecords } from "./facts";
import type { HeldRecords } from "./facts";
import { factsOf, lifecycleOf } from "@rdd-toolkit/presentation/world";
import { versionOfPath } from "@rdd-toolkit/presentation/commands";
import { initialObservation, reduce, viewOf } from "./observation";
import type { ObservationModel } from "./observation";
import { copyContentOf } from "./documents/copy-content.js";
import { DocumentWindows, type DocumentWindow } from "./documents/windows.js";
import { Compare } from "./documents/Compare.js";
import { applyTheme, browserThemeHost, choiceOfRoot } from "./theme/root.js";
import { ThemeController, type ThemeModel } from "./theme/controller.js";
import { useLight } from "./theme/useLight.js";
import { DocumentWorkspace } from "./documents/DocumentWorkspace.js";
import { browserHistory } from "./documents/browser-address.js";
import { Navigation } from "./documents/navigation.js";
import { browserEnvironment } from "./terminal/capability-store";
import { TerminalController } from "./terminal/controller";
import { TerminalWindow } from "./terminal/TerminalWindow";
import { initialTerminals } from "./terminal/terminals";
import type { TerminalsModel } from "./terminal/terminals";
import { Emulators } from "./terminal/emulators.js";
import { TerminalView, xtermHost } from "./terminal/xterm-view";
import { createKept } from "./layout/kept.js";
import type { LayoutProps, TerminalPart } from "./layout/props.js";
import { ModeController, modeOfPage, type ModeModel } from "./mode/controller.js";
import { DocumentLine, markOf } from "./workbench/DocumentLine.js";
import { WorkbenchLayout } from "./workbench/WorkbenchLayout.js";
import { WorldLayout } from "./WorldLayout.js";
import { otherMode } from "../shared/mode.js";
import { useClock } from "@rdd-toolkit/presentation/foundation";
import { SearchController, initialSearch, type SearchModel } from "./search/controller.js";
import { WorkingTreeController, initialWorkingTree, type WorkingTreeModel } from "./workingTree/controller.js";
import { StopController, initialStop, type StopModel } from "./stop/controller.js";
import { LauncherController, initialLauncher, type LauncherModel } from "./launcher/controller.js";

interface Identity {
  name: string;
  root: string;
  instance: string;
}

const scheduler: Scheduler = {
  set: (callback, ms) => globalThis.setTimeout(callback, ms),
  clear: (handle) => globalThis.clearTimeout(handle as number),
};

function isIdentity(value: unknown): value is Identity {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return typeof candidate["name"] === "string" && typeof candidate["root"] === "string" && typeof candidate["instance"] === "string";
}

export function App(props: { ticket?: string | undefined }) {
  const [identity, setIdentity] = useState<Identity | undefined>();
  const [terminals, setTerminals] = useState<TerminalsModel>(initialTerminals);
  const [controller, setController] = useState<TerminalController | undefined>();
  // Story v3.2/002: the emulators outlive the views that show them
  const [emulators, setEmulators] = useState<Emulators<HTMLElement> | undefined>();
  // The command dispatch (Story v2/010): in page memory only, like everything it holds.
  const [commander, setCommander] = useState<CommandsController | undefined>();
  const [commandsModel, setCommandsModel] = useState<CommandsModel | undefined>();
  const [documents, setDocuments] = useState<DocumentWindows | undefined>();
  const [windows, setWindows] = useState<readonly DocumentWindow[]>([]);
  // Story v3/008: whether the project's root README.md opens, as the last link check said
  const [readme, setReadme] = useState(false);
  const [documentFront, setDocumentFront] = useState<{ readonly key: number; readonly serial: number }>({ key: 0, serial: 0 });
  // Working Tree Review (Story v2/011): in page memory only; Git is asked by the server, and only on the reasons the controller knows.
  const [tree, setTree] = useState<WorkingTreeController | undefined>();
  const [treeModel, setTreeModel] = useState<WorkingTreeModel>(initialWorkingTree);
  const [finder, setFinder] = useState<SearchController | undefined>();
  const [searchModel, setSearchModel] = useState<SearchModel>(initialSearch);
  // Stop Studio (Story v2.2/005): offered only while the page holds the capability
  const [stopper, setStopper] = useState<StopController | undefined>();
  const [stopModel, setStopModel] = useState<StopModel>(initialStop);
  // The project's launcher (Story v2.2/005): shown once the server has told its state
  const [launcherController, setLauncherController] = useState<LauncherController | undefined>();
  const [launcherModel, setLauncherModel] = useState<LauncherModel>(initialLauncher);
  const themeHost = useRef(browserThemeHost());
  // Story v3.1/007: the light is the choice's (always midday, always midnight, or the user's own clock), and the page is light or dark with it. The clock is handed to the layout too.
  const now = useClock();
  const [themeModel, setThemeModel] = useState<ThemeModel>(() => ({ choice: choiceOfRoot(), unremembered: 0 }));
  const [theming] = useState(() => {
    const controller: ThemeController = new ThemeController(themeModel.choice, () => setThemeModel(controller.model));
    return controller;
  });
  const light = useLight(themeModel.choice, now);
  // drawn again only when the daylight passes one half, not for each frame of a change
  const theme = useSyncExternalStore(light.subscribe, light.theme, light.theme);
  useLayoutEffect(() => applyTheme(themeHost.current, theme), [theme]);
  const onChooseTheme = useCallback((next: ThemeModel["choice"]) => theming.choose(next), [theming]);
  // Story v3.2/002: which of the two presentations this page shows; the server served the page in the one chosen last
  const [modeModel, setModeModel] = useState<ModeModel>(() => ({ mode: modeOfPage(), unremembered: 0 }));
  const [moding] = useState(() => {
    const controller: ModeController = new ModeController(modeModel.mode, () => setModeModel(controller.model));
    return controller;
  });
  const switched = useRef(false);
  const [kept] = useState(createKept);
  // the terminal that was chosen when the page changed its presentation: it is shown there and does not take the focus, which stays with the control that was pressed, until the user turns to it
  const chosen = useRef<string | undefined>(undefined);
  const [hushed, setHushed] = useState<string | undefined>(undefined);
  const onSwitchMode = useCallback(() => {
    switched.current = true;
    setHushed(chosen.current);
    moding.switchTo(otherMode(moding.model.mode));
  }, [moding]);
  const [state, setState] = useState<ConnectionState>("connecting");
  const [observation, setObservation] = useState<ObservationModel>(initialObservation);
  // The project's records (Story v2/009): page memory only; a later `records` message replaces them wholly, a lost connection keeps them (SD-11).
  const [records, setRecords] = useState<HeldRecords>(initialRecords);
  const facts = factsOf(records);
  // The model is reduced outside React's updater so that a resynchronization can be requested from the same step.
  const held = useRef<ObservationModel>(initialObservation());

  useEffect(() => {
    let cancelled = false;
    let stop: (() => void) | undefined;
    void (async () => {
      try {
        const response = await fetch("/api/project", { cache: "no-store", credentials: "same-origin" });
        const value: unknown = response.ok ? await response.json() : undefined;
        if (!isIdentity(value)) throw new Error("no identity");
        if (cancelled) return;
        setIdentity(value);
        globalThis.document.title = titleOf(value.name);
        // The channel is always the page's own origin: nothing here is configurable.
        const address = `${globalThis.location.protocol === "https:" ? "wss:" : "ws:"}//${globalThis.location.host}/api/channel`;
        const channel: { current?: ReturnType<typeof createConnection> } = {};
        theming.connect((text) => channel.current?.send(text) ?? false);
        moding.connect((text) => channel.current?.send(text) ?? false);
        const terminal = new TerminalController({
          send: (text) => void channel.current?.send(text),
          sendBinary: (data) => channel.current?.sendBinary(data) ?? false,
          scheduler,
          changed: () => setTerminals(terminal.model),
          instance: value.instance,
          env: browserEnvironment(),
          ticket: props.ticket,
          defaultSize: () => ({ cols: 100, rows: 30 }),
        });
        setController(terminal);
        setEmulators(new Emulators(xtermHost(), terminal));
        const command: CommandsController = new CommandsController({
          send: (text) => channel.current?.send(text) ?? false,
          scheduler,
          changed: () => setCommandsModel(command.model),
          size: () => terminal.startSize(),
          arrived: (session) => terminal.selectWhenListed(session),
        });
        setCommander(command);
        setCommandsModel(command.model);
        const working: WorkingTreeController = new WorkingTreeController({
          send: (text) => channel.current?.send(text) ?? false,
          now: () => Date.now(),
          changed: () => setTreeModel(working.model),
        });
        setTree(working);
        const finding: SearchController = new SearchController({ send: (text) => channel.current?.send(text) ?? false, scheduler, changed: () => setSearchModel(finding.model) });
        setFinder(finding);
        const stopping: StopController = new StopController({ send: (text) => channel.current?.send(text) ?? false, changed: () => setStopModel(stopping.model) });
        setStopper(stopping);
        const launching: LauncherController = new LauncherController({
          send: (text) => channel.current?.send(text) ?? false,
          sendBinary: (data) => channel.current?.sendBinary(data) ?? false,
          picture: (bytes) => createImageBitmap(new Blob([bytes as BlobPart], { type: "image/png" })).catch(() => undefined),
          changed: () => setLauncherModel(launching.model),
        });
        setLauncherController(launching);
        const navigation = new Navigation(browserHistory(), value.instance);
        // the document windows (Story v2/011, FR-033): the pinned one and those unpinned from it
        const docs: DocumentWindows = new DocumentWindows({
          send: (text) => channel.current?.send(text) ?? false,
          sendBinary: (data) => channel.current?.sendBinary(data) ?? false,
          scheduler,
          now: () => Date.now(),
          changed: () => {
            setWindows(docs.list());
            setDocumentFront(docs.front);
            setReadme(docs.readmeAvailable);
          },
          navigation,
        });
        setDocuments(docs);
        setWindows(docs.list());
        const removePop = navigation.onPop((location) => void (location === undefined ? docs.leaveHistory() : docs.open(location, { push: false })));
        const connection = createConnection({
          instance: value.instance,
          scheduler,
          onChange: (next) => {
            setState(next);
            if (next !== "connected" && next !== "connecting") {
              terminal.channelClosed(next === "stopped");
              command.setConnected(false);
              working.setLive(false);
              finding.setLive(false);
              stopping.setLive(false);
              launching.setLive(false);
              theming.setLive(false);
              moding.setLive(false);
            }
            if (next !== "connected" && next !== "connecting") docs.channelClosed(next === "stopped");
            // A document address held by a reload or a history entry of this instance opens once the channel is live (PD-6e: a hand-typed one opens nothing).
            if (next === "connected") {
              docs.channelOpened();
              docs.checkReadme();
              const restored = navigation.current();
              if (restored !== undefined && docs.pinnedPath === undefined) void docs.open(restored, { push: false });
            }
          },
          onOpen: () => terminal.channelOpened(),
          onDocumentMessage: (message) => docs.receiveReply(message),
          onDocumentFrame: (data) => docs.receiveFrame(data),
          onTerminalMessage: (message) => {
            terminal.receive(message);
            // commands travel only for a page that holds the terminal capability
            command.setConnected(terminal.model.live);
            working.setLive(terminal.model.live);
            finding.setLive(terminal.model.live);
            stopping.setLive(terminal.model.live);
            launching.setLive(terminal.model.live);
            theming.setLive(terminal.model.live);
            moding.setLive(terminal.model.live);
          },
          onTreeMessage: (message) => working.receive(message),
          onSearchMessage: (message) => finding.receive(message),
          onStopMessage: (message) => stopping.receive(message),
          onLauncherMessage: (message) => launching.receive(message),
          onThemeMessage: (message) => theming.receive(message),
          onModeMessage: (message) => moding.receive(message),
          onLauncherFrame: (data) => launching.receiveFrame(data),
          onCommandMessage: (message) => command.receive(message),
          onBinary: (data) => terminal.receiveFrame(data),
          onMessage: (message) => {
            // Observation serves TIMELINESS only (FR-028): a change in the project makes the page re-check the open document; correctness rests on the conditional save.
            // The recorded facts are their own message; the observation's model never sees it.
            if (typeof message === "object" && message !== null && (message as { type?: unknown }).type === "records") {
              setRecords((previous) => reduceRecords(previous, message));
              return;
            }
            docs.checkDisk();
            const reduction = reduce(held.current, message);
            held.current = reduction.model;
            setObservation(reduction.model);
            if (reduction.resync) connection.resync();
          },
          createSocket: (handlers) => {
            const socket = new globalThis.WebSocket(address);
            socket.binaryType = "arraybuffer";
            socket.onopen = () => handlers.open();
            socket.onmessage = (event: MessageEvent<unknown>) => handlers.message(event.data);
            socket.onclose = (event: CloseEvent) => handlers.close(event.code);
            socket.onerror = () => handlers.error();
            return { close: () => socket.close(), send: (text) => socket.send(text), sendBinary: (data) => socket.send(data as unknown as ArrayBufferView<ArrayBuffer>) };
          },
        });
        channel.current = connection;
        // The browser's own confirmation when the tab is closed or reloaded while text is unsaved, in conflict, or could not be saved (FR-019); the page re-checks the disk when it
        // is focused or becomes visible again (FR-028).
        const beforeUnload = (event: BeforeUnloadEvent): void => {
          if (!docs.blocksLeaving) return;
          event.preventDefault();
          event.returnValue = "";
        };
        const recheck = (): void => {
          if (globalThis.document.visibilityState === "hidden") return;
          docs.checkDisk();
          docs.checkReadme();
        };
        // the working tree is read again only when the page comes back into sight
        const lookAgain = (): void => {
          if (globalThis.document.visibilityState !== "hidden") working.changedOutside();
        };
        globalThis.addEventListener("beforeunload", beforeUnload);
        globalThis.document.addEventListener("visibilitychange", lookAgain);
        globalThis.addEventListener("focus", recheck);
        globalThis.document.addEventListener("visibilitychange", recheck);
        stop = () => {
          removePop();
          globalThis.removeEventListener("beforeunload", beforeUnload);
          globalThis.document.removeEventListener("visibilitychange", lookAgain);
          globalThis.removeEventListener("focus", recheck);
          globalThis.document.removeEventListener("visibilitychange", recheck);
          connection.stop();
        };
        connection.start();
      } catch {
        // The page cannot identify its instance: it says so and never shows another one's data.
        if (!cancelled) setState("gave-up");
      }
    })();
    return () => {
      cancelled = true;
      stop?.();
    };
  }, []);

  // Documents use the same capability as terminals: a page that has lost it can read and write nothing more, and says so (FR-047).
  useEffect(() => {
    if (terminals.access === "needs-restart") documents?.capabilityLost();
  }, [terminals.access, documents]);

  useEffect(() => emulators?.list(terminals.sessions.map((session) => session.id)), [emulators, terminals.sessions]);

  // a program that ended in a terminal may have changed files (Story v2/011, PD-14)
  const ended = terminals.sessions.filter((session) => session.state === "ended").length;
  const endedBefore = useRef(0);
  useEffect(() => {
    if (ended > endedBefore.current) tree?.changedOutside();
    endedBefore.current = ended;
  }, [ended, tree]);

  chosen.current = terminals.selected;
  const terminalPart: TerminalPart | undefined = controller === undefined || emulators === undefined ? undefined : {
    model: terminals,
    onNew: () => {
      setHushed(undefined);
      controller.newTerminal();
    },
    onClose: (id) => controller.requestClose(id),
    onSelect: (id) => {
      setHushed(undefined);
      controller.select(id);
    },
    onSeen: (id, finished) => controller.seen(id, finished),
    onRename: (id, name) => controller.rename(id, name),
    bodyOf: (id, options) => (
      <TerminalWindow
        model={options.frozen ?? terminals}
        id={id}
        actions={{ onConfirm: () => controller.confirmClose(), onCancel: () => controller.cancelClose(), onFiles: (files) => void controller.attachImages(id, files), onDismissNotice: () => controller.dismissNotice(id) }}
        droppable={options.wrapped === false && options.frozen === undefined}
        pane={<TerminalView id={id} visible={options.visible && id !== hushed} controller={controller} emulators={emulators} onFocusEscape={options.onFocusEscape} resting={options.resting} onTail={options.onTail} />}
      />
    ),
  };
  // the observed view is computed once per change and shared by the Knowledge window and the city
  const observed = useMemo(() => viewOf(observation, state), [observation, state]);
  const openDocument = useCallback((path: string) => void documents?.open({ path }, { push: true }), [documents]);
  // a document that is to be kept (Story v3.2/002) is kept as soon as it is open: until then there is nothing to keep
  const keeping = useRef<string | undefined>(undefined);
  const keepDocument = useCallback(
    (path: string) => {
      keeping.current = path;
      openDocument(path);
    },
    [openDocument],
  );
  useEffect(() => {
    const pinned = windows.find((window) => window.pinned);
    if (keeping.current === undefined || pinned === undefined) return;
    if (pinned.model.path !== keeping.current) keeping.current = undefined;
    else if (pinned.model.phase === "open") {
      keeping.current = undefined;
      documents?.unpin();
    }
  }, [documents, windows]);
  const openReadme = useCallback(() => documents?.openReadme(), [documents]);
  // Story v2/011 (FR-019): each open document follows its version's recorded status; from the moment the page reads `Released` nothing of it is saved
  const openPaths = windows.map((window) => window.model.path ?? "").join("\n");
  useEffect(() => {
    documents?.lifecycle((path) => {
      const version = versionOfPath(path);
      return version === undefined || version === path ? undefined : lifecycleOf(facts, version);
    });
  }, [documents, facts, openPaths]);
  // the world is drawn from the snapshot of what the page holds (Story v3/005, FR-011); before any `knowledge` area there is none, and nothing of a project to draw
  const cityPart = useMemo(() => {
    if (documents === undefined) return undefined;
    const snapshot = pageSnapshot(observed, records);
    return { view: observed, snapshot, onOpen: openDocument, onKeep: keepDocument };
  }, [documents, observed, records, openDocument, keepDocument]);
  /** The workspace of one window: what is done in it is done by its own controller. */
  const workspaceOf = (window: DocumentWindow) => {
    const of = () => documents?.of(window.key);
    const shown = of();
    return (
      <DocumentWorkspace
        model={window.model}
        memory={window.model.path === undefined ? undefined : kept.memories.of(window.key, window.model.path)}
        arrange={modeModel.mode === "workbench" ? DocumentLine : undefined}
        theme={theme}
        actions={{
          onMode: (mode, position) => of()?.setMode(mode, position),
          onEdit: (text) => of()?.edit(text),
          onSaveNow: () => of()?.saveNow(),
          onComposition: (composing) => of()?.setComposing(composing),
          onKeepMine: () => of()?.keepMine(),
          onUseDisk: () => of()?.useDisk(),
          onRecreate: () => of()?.recreate(),
          onCheck: () => of()?.checkDisk(),
          onDismissStay: () => of()?.dismissStay(),
          onDiscardText: () => of()?.discardText(),
          onConfirm: () => of()?.confirmAsking(),
          onKeepText: () => of()?.keepText(),
          onClearDiscarded: () => of()?.clearDiscarded(),
          linkView: (target) => of()?.linkView(target) ?? { kind: "unchecked" },
          imageView: shown === undefined ? undefined : (image) => shown.imageView(image, theme),
          onImages: (images) => of()?.showImages(images, theme),
          compare: (pageText, diskText) => <Compare pageText={pageText} diskText={diskText} />,
        }}
      />
    );
  };
  useEffect(() => {
    kept.memories.keep(windows.flatMap((window) => (window.model.path === undefined ? [] : [{ key: window.key, path: window.model.path }])));
  }, [kept, openPaths]);
  const documentViews = windows.map((window) => ({ key: window.key, pinned: window.pinned, path: window.model.path, canUnpin: window.pinned && window.model.phase === "open", onCopy: copyContentOf(window.model), state: markOf(window.model), body: workspaceOf(window) }));

  const layout: LayoutProps = {
    now,
    theme: { theme, light, choice: themeModel.choice, unremembered: themeModel.unremembered, onChoose: onChooseTheme },
    identity: identity === undefined ? <h1>{PRODUCT_NAME}</h1> : <ProjectIdentity name={identity.name} root={identity.root} />,
    connection: <ConnectionStatus state={state} />,
    observed,
    documents: documentViews,
    documentFront,
    onCloseDocument: (key) => void documents?.requestClose(key),
    onUnpinDocument: (key) => {
      // the key is the pinned window's: the one the holder unpins
      if (windows.find((window) => window.pinned)?.key !== key) return;
      // kept while the world is not shown, it stands there where it stood (Story v3.2/002)
      const places = kept.world.documents;
      if (moding.model.mode === "workbench" && places.pinned !== undefined) places.windows = { ...places.windows, [key]: places.pinned };
      documents?.unpin();
    },
    terminal: terminalPart,
    readme: readme ? { onOpen: openReadme } : undefined,
    city: cityPart,
    workingTree: tree === undefined ? undefined : { model: treeModel, controller: tree },
    search: finder === undefined ? undefined : { model: searchModel, controller: finder },
    stop: stopper === undefined ? undefined : { model: stopModel, controller: stopper },
    launcher: launcherController === undefined ? undefined : { model: launcherModel, controller: launcherController, project: identity?.name ?? "" },
    commands: commander === undefined || commandsModel === undefined ? undefined : { model: commandsModel, controller: commander },
    mode: { mode: modeModel.mode, unremembered: modeModel.unremembered, arrived: switched.current, onSwitch: onSwitchMode },
    kept,
  };

  // one of the two, never both: the world costs drawing and listens to the page's keys
  return <main>{modeModel.mode === "workbench" ? <WorkbenchLayout {...layout} /> : <WorldLayout {...layout} />}</main>;
}
