import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { CityWorld, OpenCountry } from "./CityWorld.js";
import type { Facts } from "./facts";
import type { Theme } from "./documents/theme.js";
import type { ObservationView } from "./observation";
import { ActivityNotes, ObservationStatusChip } from "./status.js";
import { TerminalCloud } from "./terminal/TerminalCloud.js";
import { RESTART_TEXT, unavailableText, type TerminalsModel } from "./terminal/terminals.js";
import {
  Cloud, FloatingWindow, TitleBar, WorldBoundary, approved, clampRect, cloudStyleOf, documentVars, pastelIsometric, terminalStyleOf, useWindowStack, daylightWindow, hourOf, planetOf, seasonAt, skyAt,
  type Rect,
} from "./world/index.js";

// The presentation of the Studio page (Story v2/007, plan §5.2): the visual foundation's world behind everything, and Studio's EXISTING capabilities in its windows. Since Story v2/009
// the arrangement is settled: the world is the way to the project's knowledge (the provisional Knowledge window is gone), the observation's status stands beside the identity and
// the connection in words, the document window is at the right and the terminal clouds are as before. The world draws the project's two cities (Ongoing and Fundamental) when the
// page gives it the observed view (`city`, see CityWorld.tsx); without it, or while no city can be drawn, it is the baseline's open country at rest. Every capability region is a
// SIBLING of the world's boundary, so nothing depends on the world drawing (FR-019).

/** What the page gives the world to draw the city from (Story v2/008). */
export interface CityPart {
  /** The observed view of the project. */
  readonly view: ObservationView;
  /** The project's recorded facts (Story v2/009); their states reach the objects only through the page's mapping. */
  readonly facts?: Facts | undefined;
  /** Open a Markdown document by its project-relative path (the call a billboard or a document object makes). */
  readonly onOpen: (path: string) => void;
}

export interface TerminalPart {
  readonly model: TerminalsModel;
  /** The body of one terminal's cloud (the emulator and what is said below it), given by the page; `visible` gives the emulator the focus, `onFocusEscape` hands focus to the cloud's close puff. */
  readonly bodyOf: (id: string, options: { visible: boolean; onFocusEscape: () => void }) => ReactNode;
  /** Spawn a new terminal (the placeholder's activation). */
  readonly onNew: () => void;
  /** Close a terminal, with the existing confirmation when a program may still be running in it. */
  readonly onClose: (id: string) => void;
  /** The user took hold of a terminal's cloud: it becomes the one that has the focus. */
  readonly onSelect: (id: string) => void;
}

export interface WorldLayoutProps {
  /** The user's clock, renewed every minute: the sun, the moon, the season and whether the page is light or dark all follow it. */
  readonly now: Date;
  readonly identity: ReactNode;
  readonly connection: ReactNode;
  /** The observed view of the project: its status stands in words beside the connection, and the activity it reports, when it reports any, is shown (FR-024). */
  readonly observed?: ObservationView | undefined;
  /** The document workspace, or `undefined` when no document is open. */
  readonly document: ReactNode | undefined;
  /** The open document's project-relative path (the title of its window). */
  readonly documentPath: string | undefined;
  /** The close control of the document window: saves first, and stays open (saying why) when it cannot. */
  readonly onCloseDocument: () => void;
  readonly terminal: TerminalPart | undefined;
  /** The data the city is drawn from; left out, the world is the open country. */
  readonly city?: CityPart | undefined;
  /** The page's viewport; the page supplies it so a test can render at a size. */
  readonly viewport?: { readonly width: number; readonly height: number } | undefined;
}

const DEFAULT_VIEWPORT = { width: 1280, height: 800 } as const;
const NARROW = 900;
const readViewport = (): { width: number; height: number } => ({ width: typeof globalThis.innerWidth === "number" ? globalThis.innerWidth : DEFAULT_VIEWPORT.width, height: typeof globalThis.innerHeight === "number" ? globalThis.innerHeight : DEFAULT_VIEWPORT.height });

function useViewport(given: WorldLayoutProps["viewport"]): { width: number; height: number } {
  const [view, setView] = useState(readViewport);
  useEffect(() => {
    if (given !== undefined) return;
    const update = (): void => setView(readViewport());
    globalThis.addEventListener("resize", update);
    return () => globalThis.removeEventListener("resize", update);
  }, [given]);
  return given ?? view;
}

export function WorldLayout(props: WorldLayoutProps) {
  const view = useViewport(props.viewport);
  // The time of day and the time of year come from the user's clock and calendar (no switch): the day is as long as the date makes it, the sun and the moon stand where the hour puts
  // them, the season is the calendar's, and the page is light by day and dark by night.
  const { now } = props;
  const sky = useMemo(() => skyAt(hourOf(now), view, planetOf(approved.layout, view), daylightWindow(now)), [now, view]);
  const season = useMemo(() => seasonAt(now), [now]);
  const resolved: Theme = sky.daylight >= 0.5 ? "light" : "dark";
  const chrome = pastelIsometric.chrome[resolved];
  const document_ = chrome.document;
  const stack = useWindowStack(["document", "terminal"]);
  const narrow = view.width < NARROW;

  // ---- the world without a city: the baseline's open country, at rest ----------------------------------------------------------------
  const worldLayer = useMemo(() => (
    <svg width="100%" height="100%" style={{ display: "block" }}>
      <WorldBoundary>
        <OpenCountry theme={resolved} season={season} sky={sky} viewport={view} />
      </WorldBoundary>
    </svg>
  ), [resolved, season, sky, view]);

  // ---- the windows: the approved defaults, held in the page's memory only --------------------------------------------------------
  const [documentRect, setDocumentRect] = useState<Rect | null>(null);
  const top = 52;
  const documentDefault: Rect = narrow
    ? { x: 8, y: top, w: view.width - 16, h: Math.max(180, view.height - top - 56) }
    : { w: Math.min(900, Math.max(approved.windows.documentLimits.minW, (view.width * approved.windows.documentWidthPercent) / 100)), h: view.height - top - 16, x: 0, y: top };
  if (!narrow) documentDefault.x = view.width - 16 - documentDefault.w;
  const documentNow = clampRect(documentRect ?? documentDefault, view, approved.windows.documentLimits);
  const documentOpen = props.document !== undefined;
  const previousPath = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (props.documentPath !== undefined && props.documentPath !== previousPath.current) stack.raise("document");
    previousPath.current = props.documentPath;
  }, [props.documentPath, stack]);
  const vars = { ...documentVars(document_), "--background": document_.bodyBackground, "--foreground": document_.bodyText } as CSSProperties;
  const pageVars = {
    "--chip-bg": chrome.chipBackground, "--chip-text": chrome.chipText, "--chip-border": chrome.chipBorder, "--chip-shadow": chrome.shadow, "--chip-current-bg": chrome.currentBackground,
    "--chip-current-text": chrome.currentText, "--chip-font": chrome.font,
  } as CSSProperties;

  // ---- the terminal clouds: the placeholder is always there, and every press of it spawns a terminal in a cloud of its own ----------------------------
  const terminal = props.terminal;
  const cloudStyle = cloudStyleOf(chrome);
  const termStyle = terminalStyleOf(chrome);
  const placeholderButton = useRef<HTMLButtonElement | null>(null);
  const placeholderClose = useRef<HTMLButtonElement | null>(null);
  // the terminals that were running when the page connected are simply there; one spawned after that grows out of the placeholder
  const baseline = useRef<ReadonlySet<string> | null>(null);
  if (terminal !== undefined && terminal.model.live && baseline.current === null) baseline.current = new Set(terminal.model.sessions.map((session) => session.id));

  // a terminal that appears comes to the front of the ones before it (each cloud is a drawing and its text, which must not mix with another's)
  const stacked = useRef(new Set<string>());
  const sessionKey = terminal?.model.sessions.map((session) => session.id).join(",") ?? "";
  useEffect(() => {
    for (const id of sessionKey === "" ? [] : sessionKey.split(",")) {
      if (stacked.current.has(id)) continue;
      stacked.current.add(id);
      stack.raise(`terminal:${id}`);
    }
  }, [sessionKey, stack]);

  const cloudBox = { w: approved.cloud.width, h: approved.cloud.width * 0.5, x: 0, y: 0 };
  cloudBox.x = Math.min(Math.max(8, (view.width * approved.cloud.x) / 100 - cloudBox.w / 2), Math.max(8, view.width - 8 - cloudBox.w));
  cloudBox.y = Math.min(Math.max(44, (view.height * approved.cloud.y) / 100 - cloudBox.h / 2), Math.max(44, view.height - 8 - cloudBox.h));

  const access = terminal?.model.access;
  const canOpen = access === "ready" || access === "unknown";
  const captionText = terminal === undefined ? undefined : access === "needs-restart" ? RESTART_TEXT : access === "unavailable" ? unavailableText(terminal.model.reason) : undefined;
  // what the server said that is not about one terminal (the limit is reached, a terminal could not be started...), under the placeholder, in words
  const statusText = terminal?.model.status !== undefined && terminal.model.status !== captionText ? terminal.model.status : undefined;
  const captionWidth = Math.min(view.width - 16, 30 * 16);
  const captionLeft = Math.min(Math.max(8, cloudBox.x + cloudBox.w / 2 - captionWidth / 2), Math.max(8, view.width - 8 - captionWidth));
  /** Where the first terminal's cloud starts: below the placeholder and the words under it, so that the placeholder is never covered. */
  const cloudsTop = cloudBox.y + cloudBox.h + 6 + 170;

  return (
    <div className="world-page" data-narrow={narrow ? "true" : "false"} style={pageVars}>
      {props.city === undefined ? (
        <div className="world-layer" aria-hidden="true">{worldLayer}</div>
      ) : (
        <CityWorld view={props.city.view} facts={props.city.facts} theme={resolved} season={season} sky={sky} viewport={view} chrome={chrome} openPath={props.documentPath} onOpen={props.city.onOpen} />
      )}

      <div className="world-chips">
        <div className="world-chip world-identity">{props.identity}</div>
        <div className="world-chip world-connection">{props.connection}</div>
        {props.observed === undefined ? null : (
          <div className="world-chip world-observation">
            <ObservationStatusChip view={props.observed} />
          </div>
        )}
      </div>
      {props.observed === undefined ? null : <ActivityNotes items={props.observed.activity} />}

      {documentOpen ? (
        <FloatingWindow
          rect={documentNow}
          onRect={setDocumentRect}
          view={view}
          limits={approved.windows.documentLimits}
          z={stack.z("document")}
          onRaise={() => stack.raise("document")}
          frame={document_}
          scheme={resolved}
          className="world-window world-document"
          label="Document"
        >
          <TitleBar style={document_} title={props.documentPath ?? "Document"} closeLabel="Close document" onClose={props.onCloseDocument} />
          <div className="world-window-body" style={vars}>{props.document}</div>
        </FloatingWindow>
      ) : null}

      {terminal === undefined ? null : (
        <>
          {terminal.model.sessions.map((session, index) => (
            <TerminalCloud
              key={session.id}
              label={session.label}
              index={index}
              initial={baseline.current?.has(session.id) === true ? "open" : "opening"}
              box={cloudBox}
              top={cloudsTop}
              view={view}
              scheme={resolved}
              cloud={cloudStyle}
              term={termStyle}
              z={stack.z(`terminal:${session.id}`)}
              onRaise={() => {
                stack.raise(`terminal:${session.id}`);
                terminal.onSelect(session.id);
              }}
              onClose={() => terminal.onClose(session.id)}
            >
              {(closeRef) => terminal.bodyOf(session.id, { visible: session.id === terminal.model.selected, onFocusEscape: () => closeRef.current?.focus() })}
            </TerminalCloud>
          ))}
          <Cloud
            cloud={cloudStyle}
            term={termStyle}
            box={cloudBox}
            rect={cloudBox}
            onRect={() => undefined}
            phase="idle"
            p={0}
            view={view}
            limits={approved.windows.cloudLimits}
            scheme={resolved}
            z={1040}
            fadeTop={approved.cloud.fadeTop}
            fadeBottom={approved.cloud.fadeBottom}
            label="Terminals"
            closeRef={placeholderClose}
            onOpen={() => { if (canOpen) terminal.onNew(); }}
            onClose={() => undefined}
            onRaise={() => undefined}
            buttonRef={placeholderButton}
            disabled={!canOpen}
          >
            {null}
          </Cloud>
          {captionText === undefined && statusText === undefined ? null : (
            <div className="cloud-caption" data-notice={canOpen ? "terminal" : "unavailable"} style={{ left: captionLeft, top: cloudBox.y + cloudBox.h + 6, width: captionWidth }}>
              {captionText === undefined ? null : <p>{captionText}</p>}
              {statusText === undefined ? null : <p role="status" aria-live="polite" className="cloud-status">{statusText}</p>}
            </div>
          )}
        </>
      )}
    </div>
  );
}
