import { useEffect, useRef, useState } from "react";
import { ConnectionStatus, PRODUCT_NAME, ProjectIdentity, titleOf } from "./components";
import { createConnection } from "./connection";
import type { ConnectionState, Scheduler } from "./connection";
import { initialObservation, reduce, viewOf } from "./observation";
import type { ObservationModel } from "./observation";
import { ProjectState } from "./tree";
import { DocumentController } from "./documents/controller.js";
import type { WorkspaceModel } from "./documents/controller.js";
import { Compare } from "./documents/Compare.js";
import { ThemeControl } from "./documents/ThemeControl.js";
import { applyTheme, browserThemeHost, currentTheme } from "./documents/theme.js";
import type { Theme } from "./documents/theme.js";
import { DocumentWorkspace } from "./documents/DocumentWorkspace.js";
import { browserHistory } from "./documents/browser-address.js";
import { Navigation } from "./documents/navigation.js";
import { browserEnvironment } from "./terminal/capability-store";
import { TerminalController } from "./terminal/controller";
import { TerminalArea, tabKeyAction } from "./terminal/TerminalArea";
import { initialTerminals } from "./terminal/terminals";
import type { TerminalsModel } from "./terminal/terminals";
import { TerminalView } from "./terminal/xterm-view";
import { WorldLayout, type TerminalPart } from "./WorldLayout.js";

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
  const [documents, setDocuments] = useState<DocumentController | undefined>();
  const [workspace, setWorkspace] = useState<WorkspaceModel | undefined>();
  const themeHost = useRef(browserThemeHost());
  const [theme, setTheme] = useState<Theme>(() => currentTheme(themeHost.current));
  const [themeRemembered, setThemeRemembered] = useState(true);
  const [state, setState] = useState<ConnectionState>("connecting");
  const [observation, setObservation] = useState<ObservationModel>(initialObservation);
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
        const navigation = new Navigation(browserHistory(), value.instance);
        const docs: DocumentController = new DocumentController({
          send: (text) => channel.current?.send(text) ?? false,
          sendBinary: (data) => channel.current?.sendBinary(data) ?? false,
          scheduler,
          now: () => Date.now(),
          changed: () => setWorkspace(docs.model),
          navigation,
          themeRemembered: (remembered) => setThemeRemembered(remembered),
        });
        setDocuments(docs);
        setWorkspace(docs.model);
        const removePop = navigation.onPop((location) => void (location === undefined ? docs.close() : docs.open(location, { push: false })));
        const connection = createConnection({
          instance: value.instance,
          scheduler,
          onChange: (next) => {
            setState(next);
            if (next !== "connected" && next !== "connecting") terminal.channelClosed(next === "stopped");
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
          onTerminalMessage: (message) => terminal.receive(message),
          onBinary: (data) => terminal.receiveFrame(data),
          onMessage: (message) => {
            // Observation serves TIMELINESS only (FR-028): a change in the project makes the page re-check the open document; correctness rests on the conditional save.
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

  const chooseTheme = (next: Theme): void => {
    // At once, to the whole page, without a reload; then the server is told so that it is remembered for this project.
    applyTheme(themeHost.current, next);
    setTheme(next);
    documents?.setTheme(next);
  };

  const terminalPart: TerminalPart | undefined = controller === undefined ? undefined : {
    model: terminals,
    onNew: () => controller.newTerminal(),
    onCloseSelected: () => {
      if (terminals.selected === undefined) return false;
      controller.requestClose(terminals.selected);
      return true;
    },
    area: (
      <TerminalArea
        model={terminals}
        actions={{
          onNew: () => controller.newTerminal(),
          onSelect: (id) => controller.select(id),
          onClose: (id) => controller.requestClose(id),
          onConfirm: () => controller.confirmClose(),
          onCancel: () => controller.cancelClose(),
          onTabKey: (event) => {
            const action = tabKeyAction(event.key);
            if (action === undefined) return;
            event.preventDefault();
            if (action === "next") controller.selectRelative(1);
            else if (action === "previous") controller.selectRelative(-1);
            else {
              const ids = terminals.sessions.map((session) => session.id);
              const target = action === "first" ? ids[0] : ids[ids.length - 1];
              if (target !== undefined) controller.select(target);
            }
          },
        }}
        renderPane={(id, visible) => <TerminalView id={id} visible={visible} controller={controller} onFocusEscape={() => globalThis.document.getElementById(`tab-${id}`)?.focus()} />}
      />
    ),
  };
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
        theme={theme}
        identity={identity === undefined ? <h1>{PRODUCT_NAME}</h1> : <ProjectIdentity name={identity.name} root={identity.root} />}
        connection={<ConnectionStatus state={state} />}
        themeControl={<ThemeControl theme={theme} onChange={chooseTheme} remembered={themeRemembered} />}
        knowledge={<ProjectState view={viewOf(observation, state)} onOpen={documents === undefined ? undefined : (path) => void documents.open({ path }, { push: true })} />}
        document={documentPart}
        documentPath={workspace?.path}
        onCloseDocument={() => void documents?.requestClose()}
        terminal={terminalPart}
      />
    </main>
  );
}
