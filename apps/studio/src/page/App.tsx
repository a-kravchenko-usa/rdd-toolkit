import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ConnectionStatus, PRODUCT_NAME, ProjectIdentity, titleOf } from "./components";
import { CommandsController, type CommandsModel } from "./commands/controller.js";
import { createConnection } from "./connection";
import type { ConnectionState, Scheduler } from "./connection";
import { initialFacts, reduceFacts } from "./facts";
import type { Facts } from "./facts";
import { initialObservation, reduce, viewOf } from "./observation";
import type { ObservationModel } from "./observation";
import { DocumentController } from "./documents/controller.js";
import type { WorkspaceModel } from "./documents/controller.js";
import { Compare } from "./documents/Compare.js";
import { applyTheme, browserThemeHost } from "./documents/theme.js";
import type { Theme } from "./documents/theme.js";
import { DocumentWorkspace } from "./documents/DocumentWorkspace.js";
import { browserHistory } from "./documents/browser-address.js";
import { Navigation } from "./documents/navigation.js";
import { browserEnvironment } from "./terminal/capability-store";
import { TerminalController } from "./terminal/controller";
import { TerminalWindow } from "./terminal/TerminalWindow";
import { initialTerminals } from "./terminal/terminals";
import type { TerminalsModel } from "./terminal/terminals";
import { TerminalView } from "./terminal/xterm-view";
import { WorldLayout, type TerminalPart } from "./WorldLayout.js";
import { daylightAt, useClock } from "./world/index.js";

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
  // The command dispatch (Story v2/010): in page memory only, like everything it holds.
  const [commander, setCommander] = useState<CommandsController | undefined>();
  const [commandsModel, setCommandsModel] = useState<CommandsModel | undefined>();
  const [documents, setDocuments] = useState<DocumentController | undefined>();
  const [workspace, setWorkspace] = useState<WorkspaceModel | undefined>();
  const themeHost = useRef(browserThemeHost());
  // The page is light by day and dark by night, by the user's own clock: there is no theme control and no stored theme (the server's setting is no longer read by the page). The same clock
  // is handed to the layout, which derives the world's sky from it.
  const now = useClock();
  const theme: Theme = daylightAt(now) >= 0.5 ? "light" : "dark";
  useLayoutEffect(() => applyTheme(themeHost.current, theme), [theme]);
  const [state, setState] = useState<ConnectionState>("connecting");
  const [observation, setObservation] = useState<ObservationModel>(initialObservation);
  // The project's recorded facts (Story v2/009): page memory only; a later `records` message replaces them wholly, a lost connection keeps them (SD-11).
  const [facts, setFacts] = useState<Facts>(initialFacts);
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
        const terminal = new TerminalController({
          send: (text) => void channel.current?.send(text),
          scheduler,
          changed: () => setTerminals(terminal.model),
          instance: value.instance,
          env: browserEnvironment(),
          ticket: props.ticket,
          defaultSize: () => ({ cols: 100, rows: 30 }),
        });
        setController(terminal);
        const command: CommandsController = new CommandsController({
          send: (text) => channel.current?.send(text) ?? false,
          scheduler,
          changed: () => setCommandsModel(command.model),
          size: () => terminal.startSize(),
          arrived: (session) => terminal.selectWhenListed(session),
        });
        setCommander(command);
        setCommandsModel(command.model);
        const navigation = new Navigation(browserHistory(), value.instance);
        const docs: DocumentController = new DocumentController({
          send: (text) => channel.current?.send(text) ?? false,
          sendBinary: (data) => channel.current?.sendBinary(data) ?? false,
          scheduler,
          now: () => Date.now(),
          changed: () => setWorkspace(docs.model),
          navigation,
        });
        setDocuments(docs);
        setWorkspace(docs.model);
        const removePop = navigation.onPop((location) => void (location === undefined ? docs.close() : docs.open(location, { push: false })));
        const connection = createConnection({
          instance: value.instance,
          scheduler,
          onChange: (next) => {
            setState(next);
            if (next !== "connected" && next !== "connecting") {
              terminal.channelClosed(next === "stopped");
              command.setConnected(false);
            }
            if (next !== "connected" && next !== "connecting") docs.channelClosed(next === "stopped");
            // A document address held by a reload or a history entry of this instance opens once the channel is live (PD-6e: a hand-typed one opens nothing).
            if (next === "connected") {
              const restored = navigation.current();
              if (restored !== undefined && docs.model.phase === "none") void docs.open(restored, { push: false });
              else docs.channelOpened();
            }
          },
          onOpen: () => terminal.channelOpened(),
          onDocumentMessage: (message) => docs.receiveReply(message),
          onDocumentFrame: (data) => docs.receiveFrame(data),
          onTerminalMessage: (message) => {
            terminal.receive(message);
            // commands travel only for a page that holds the terminal capability
            command.setConnected(terminal.model.live);
          },
          onCommandMessage: (message) => command.receive(message),
          onBinary: (data) => terminal.receiveFrame(data),
          onMessage: (message) => {
            // Observation serves TIMELINESS only (FR-028): a change in the project makes the page re-check the open document; correctness rests on the conditional save.
            // The recorded facts are their own message; the observation's model never sees it.
            if (typeof message === "object" && message !== null && (message as { type?: unknown }).type === "records") {
              setFacts((previous) => reduceFacts(previous, message));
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
          if (globalThis.document.visibilityState !== "hidden") docs.checkDisk();
        };
        globalThis.addEventListener("beforeunload", beforeUnload);
        globalThis.addEventListener("focus", recheck);
        globalThis.document.addEventListener("visibilitychange", recheck);
        stop = () => {
          removePop();
          globalThis.removeEventListener("beforeunload", beforeUnload);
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

  const terminalPart: TerminalPart | undefined = controller === undefined ? undefined : {
    model: terminals,
    onNew: () => controller.newTerminal(),
    onClose: (id) => controller.requestClose(id),
    onSelect: (id) => controller.select(id),
    onPrefill: (id, text) => controller.prefill(id, text),
    bodyOf: (id, options) => (
      <TerminalWindow
        model={terminals}
        id={id}
        actions={{ onConfirm: () => controller.confirmClose(), onCancel: () => controller.cancelClose() }}
        pane={<TerminalView id={id} visible={options.visible} controller={controller} onFocusEscape={options.onFocusEscape} onTail={options.onTail} onSubmit={options.onSubmit} />}
      />
    ),
  };
  // the observed view is computed once per change and shared by the Knowledge window and the city
  const observed = useMemo(() => viewOf(observation, state), [observation, state]);
  const openDocument = useCallback((path: string) => void documents?.open({ path }, { push: true }), [documents]);
  const cityPart = useMemo(() => (documents === undefined ? undefined : { view: observed, facts, onOpen: openDocument }), [documents, observed, facts, openDocument]);
  const documentPart = documents === undefined || workspace === undefined || workspace.phase === "none" ? undefined : (
    <DocumentWorkspace
      model={workspace}
      actions={{
        onMode: (mode, position) => documents.setMode(mode, position),
        onEdit: (text) => documents.edit(text),
        onSaveNow: () => documents.saveNow(),
        onComposition: (composing) => documents.setComposing(composing),
        onKeepMine: () => documents.keepMine(),
        onUseDisk: () => documents.useDisk(),
        onRecreate: () => documents.recreate(),
        onCheck: () => documents.checkDisk(),
        onDismissStay: () => documents.dismissStay(),
        onClearDiscarded: () => documents.clearDiscarded(),
        linkView: (target) => documents.linkView(target),
        compare: (pageText, diskText) => <Compare pageText={pageText} diskText={diskText} />,
      }}
    />
  );

  return (
    <main>
      <WorldLayout
        now={now}
        identity={identity === undefined ? <h1>{PRODUCT_NAME}</h1> : <ProjectIdentity name={identity.name} root={identity.root} />}
        connection={<ConnectionStatus state={state} />}
        observed={observed}
        document={documentPart}
        documentPath={workspace?.path}
        onCloseDocument={() => void documents?.requestClose()}
        terminal={terminalPart}
        city={cityPart}
        commands={commander === undefined || commandsModel === undefined ? undefined : { model: commandsModel, controller: commander }}
      />
    </main>
  );
}
