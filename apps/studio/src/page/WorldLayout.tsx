import { createRef, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { TERMINAL_NOTICE } from "../shared/terminal-notice.js";
import { EMPTY_WORKSPACE_TEXT } from "./documents/DocumentWorkspace.js";
import type { Theme } from "./documents/theme.js";
import { RESTART_TEXT, unavailableText, type TerminalsModel } from "./terminal/terminals.js";
import {
  Cloud, FloatingWindow, Scene, SeasonSwitch, TitleBar, WorldBoundary, approved, clampRect, cloudStyleOf, documentVars, pastelIsometric, planetOf, still, terminalStyleOf, trackOf, useCloud, useResolvedTheme, useSeason, useWindowStack, wilderness,
  type Limits, type Placed, type Rect,
} from "./world/index.js";

// The presentation of the Studio page (Story v2/007, plan §5.2): the visual foundation's world behind everything, and Studio's EXISTING capabilities in its windows. This
// arrangement is PROVISIONAL until the real-data Stories (roadmap 015 and 016): it is the smallest presentation that hosts what Studio already does, in the approved
// visual language, and it adds no capability. The world draws the open country at rest (no building, billboard or object: nothing is drawn for the project, D-1) and takes
// no navigation input. Every capability region is a SIBLING of the world's boundary, so nothing depends on the world drawing (FR-019).

export interface TerminalPart {
  readonly model: TerminalsModel;
  /** The existing terminal area (its tab bar, notice, panes, status line and confirmation), given by the page. */
  readonly area: ReactNode;
  /** Start a new terminal (the placeholder's activation). */
  readonly onNew: () => void;
  /** Close the selected terminal, with the existing confirmation when it is not idle; `false` when there is nothing to close. */
  readonly onCloseSelected: () => boolean;
}

export interface WorldLayoutProps {
  /** The Studio theme choice (Light, Dark or System). */
  readonly theme: Theme;
  readonly identity: ReactNode;
  readonly connection: ReactNode;
  readonly themeControl: ReactNode;
  /** The observed view of the project. */
  readonly knowledge: ReactNode;
  /** The document workspace, or `undefined` when no document is open. */
  readonly document: ReactNode | undefined;
  /** The open document's project-relative path (the title of its window). */
  readonly documentPath: string | undefined;
  /** The close control of the document window: saves first, and stays open (saying why) when it cannot. */
  readonly onCloseDocument: () => void;
  readonly terminal: TerminalPart | undefined;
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

const KNOWLEDGE_LIMITS: Limits = approved.windows.documentLimits;

export function WorldLayout(props: WorldLayoutProps) {
  const view = useViewport(props.viewport);
  const resolved = useResolvedTheme(props.theme);
  const { season, choose: chooseSeason } = useSeason();
  const chrome = pastelIsometric.chrome[resolved];
  const document_ = chrome.document;
  const stack = useWindowStack(["knowledge", "document", "terminal"]);
  const narrow = view.width < NARROW;

  // ---- the world: the baseline's open country, at rest ---------------------------------------------------------------------------
  const world = useMemo(() => {
    const params = approved.layout;
    const planet = planetOf(params, view);
    const track = trackOf(0, view, params);
    const g = (track.lo + track.gf) / 2; // the middle of the open country
    return { params, planet, g, gaps: wilderness(track, g, params, view, still) };
  }, [view]);
  const worldLayer = useMemo(() => (
    <svg width="100%" height="100%" style={{ display: "block" }}>
      <WorldBoundary>
        <Scene
          skin={pastelIsometric}
          ctx={{ theme: resolved, season, view, planet: world.planet, params: world.params, offset: world.g * 2.2, spin: 0, longitudeStep: (approved.turn.longitudeStep * Math.PI) / 180, buildings: [] as Placed[], gaps: world.gaps, selectedId: null, openFileId: null }}
          interactive={false}
          rocketUnit={approved.rocketUnit}
          objectOf={() => undefined}
          roleOf={() => "folder"}
          onOpen={() => undefined}
          onHover={() => undefined}
        />
      </WorldBoundary>
    </svg>
  ), [resolved, season, view, world]);

  // ---- the windows: the approved defaults, held in the page's memory only --------------------------------------------------------
  const [knowledgeRect, setKnowledgeRect] = useState<Rect | null>(null);
  const [documentRect, setDocumentRect] = useState<Rect | null>(null);
  const [terminalRect, setTerminalRect] = useState<Rect | null>(null);
  const top = 52;
  const knowledgeDefault: Rect = narrow ? { x: 8, y: top, w: view.width - 16, h: Math.max(180, view.height - top - 56) } : { x: 16, y: top, w: Math.min(440, Math.max(300, view.width * 0.3)), h: view.height - top - 16 };
  const documentDefault: Rect = narrow
    ? { x: 8, y: top, w: view.width - 16, h: Math.max(180, view.height - top - 56) }
    : { w: Math.min(900, Math.max(KNOWLEDGE_LIMITS.minW, (view.width * approved.windows.documentWidthPercent) / 100)), h: view.height - top - 16, x: 0, y: top };
  if (!narrow) documentDefault.x = view.width - 16 - documentDefault.w;
  const knowledgeNow = clampRect(knowledgeRect ?? knowledgeDefault, view, KNOWLEDGE_LIMITS);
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

  // ---- the terminal cloud ----------------------------------------------------------------------------------------------------------
  const terminal = props.terminal;
  const cloud = useCloud(approved.cloud.durationMs, undefined, (terminal?.model.sessions.length ?? 0) > 0 ? "open" : "idle");
  const cloudStyle = cloudStyleOf(chrome);
  const termStyle = terminalStyleOf(chrome);
  const cloudButton = useRef<HTMLButtonElement | null>(null);
  const closeRef = useMemo(() => createRef<HTMLButtonElement>(), []);
  const sessions = terminal?.model.sessions.length ?? 0;
  const previousSessions = useRef(sessions);
  useEffect(() => {
    if (terminal === undefined) return;
    // Sessions that appear while the cloud is shut (the list arrives after the channel connects, or another page started one) show the open cloud at once,
    // without the transformation; when the last session is gone the open cloud collapses.
    if (sessions > 0 && cloud.phase() === "idle") cloud.jump("open");
    else if (previousSessions.current > 0 && sessions === 0 && cloud.phase() === "open") cloud.close();
    previousSessions.current = sessions;
  }, [terminal, sessions, cloud]);
  const previousPhase = useRef(cloud.state.phase);
  useEffect(() => {
    if (previousPhase.current === "closing" && cloud.state.phase === "idle") cloudButton.current?.focus();
    previousPhase.current = cloud.state.phase;
  }, [cloud.state.phase]);

  const cloudBox = { w: approved.cloud.width, h: approved.cloud.width * 0.5, x: 0, y: 0 };
  cloudBox.x = Math.min(Math.max(8, (view.width * approved.cloud.x) / 100 - cloudBox.w / 2), Math.max(8, view.width - 8 - cloudBox.w));
  cloudBox.y = Math.min(Math.max(44, (view.height * approved.cloud.y) / 100 - cloudBox.h / 2), Math.max(44, view.height - 8 - cloudBox.h));
  const cw = Math.min(660, view.width - 16);
  const ch = Math.min(420, view.height - 24);
  const termDefault: Rect = { w: cw, h: ch, x: cloudBox.x + cloudBox.w / 2 - cw / 2, y: cloudBox.y - 8 };
  const terminalNow = clampRect(terminalRect ?? termDefault, view, approved.windows.cloudLimits);

  const access = terminal?.model.access;
  const canOpen = access === "ready" || access === "unknown";
  const captionText = terminal === undefined ? undefined : access === "needs-restart" ? RESTART_TEXT : access === "unavailable" ? unavailableText(terminal.model.reason) : TERMINAL_NOTICE;
  const captionWidth = Math.min(view.width - 16, 30 * 16);
  const captionLeft = Math.min(Math.max(8, cloudBox.x + cloudBox.w / 2 - captionWidth / 2), Math.max(8, view.width - 8 - captionWidth));
  const openFromPlaceholder = (): void => {
    if (terminal === undefined || !canOpen || cloud.phase() !== "idle") return;
    stack.raise("terminal");
    cloud.open();
    terminal.onNew();
  };
  const closeFromPuff = (): void => {
    if (terminal === undefined) return;
    if (!terminal.onCloseSelected()) cloud.close();
  };

  return (
    <div className="world-page" data-narrow={narrow ? "true" : "false"} style={pageVars}>
      <div className="world-layer" aria-hidden="true">{worldLayer}</div>

      <div className="world-chips">
        <div className="world-chip world-identity">{props.identity}</div>
        <div className="world-chip world-connection">{props.connection}</div>
      </div>
      <div className="world-controls">
        <div className="world-chip world-theme">{props.themeControl}</div>
        <SeasonSwitch chrome={chrome} value={typeof season === "string" ? season : season.to} onChange={chooseSeason} inline />
      </div>

      <FloatingWindow
        rect={knowledgeNow}
        onRect={setKnowledgeRect}
        view={view}
        limits={KNOWLEDGE_LIMITS}
        z={stack.z("knowledge")}
        onRaise={() => stack.raise("knowledge")}
        frame={document_}
        scheme={resolved}
        className="world-window world-knowledge"
        label="Knowledge"
      >
        <TitleBar style={document_} title="Knowledge" />
        <div className="world-window-body" style={vars}>
          {documentOpen ? null : <p className="workspace-empty">{EMPTY_WORKSPACE_TEXT}</p>}
          {props.knowledge}
        </div>
      </FloatingWindow>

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
          <Cloud
            cloud={cloudStyle}
            term={termStyle}
            box={cloudBox}
            rect={terminalNow}
            onRect={setTerminalRect}
            phase={cloud.state.phase}
            p={cloud.state.p}
            view={view}
            limits={approved.windows.cloudLimits}
            scheme={resolved}
            z={stack.z("terminal")}
            fadeTop={approved.cloud.fadeTop}
            fadeBottom={approved.cloud.fadeBottom}
            label="Terminals"
            masked={false}
            scroll
            closeRef={closeRef}
            onOpen={openFromPlaceholder}
            onClose={closeFromPuff}
            onRaise={() => stack.raise("terminal")}
            buttonRef={cloudButton}
            disabled={!canOpen}
          >
            {terminal.area}
          </Cloud>
          {cloud.state.phase === "idle" && captionText !== undefined ? (
            <p className="cloud-caption" data-notice={canOpen ? "terminal" : "unavailable"} style={{ left: captionLeft, top: cloudBox.y + cloudBox.h + 6, width: captionWidth }}>{captionText}</p>
          ) : null}
        </>
      )}
    </div>
  );
}
