import { Fragment, useEffect, useRef, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { hashId } from "../geometry.js";
import { paletteOf, type Palette } from "../skins/pastel-isometric/palette.js";
import { readable } from "../skins/shared/mix.js";
import type { ChromeStyle, Theme } from "../skin.js";
import type { SkyState } from "../sky.js";
import { CRUMB_ROW, RIBBON_PAD, moduleHeightIn, type MissionLayout } from "./layout.js";
import { stageSummary, type DirModule, type DocModule, type RibbonModule, type StageState } from "./modules.js";
import { missionPaletteOf, type MissionExtras } from "./palette.js";

// The navigation and operations ribbon: the immediate contents of the current Ongoing directory as interchangeable engineering modules in
// one horizontally scrolling strip. A directory module is a coloured cartridge with a name plate (a Story's also carries five stage
// lights, mock); a Markdown module is a sheet of paper with a few lines of stylized text. Both have exactly the same outer size, so the
// strip is even. Above the strip: the breadcrumbs (back to any parent) and the operations (the terminal, the split).
//
// Scrolling is meant to feel natural: a trackpad scrolls it sideways, a mouse wheel's vertical turns are translated to sideways, a mouse
// can drag it, the arrow keys step between modules, and the scrollbar is there too. No carousel, nothing rotates.

const css = `
@keyframes mc-in { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
@keyframes mc-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.45; } }
.mc-track > * { animation: mc-in 170ms ease-out both; }
.mc-module { transition: transform .14s ease, box-shadow .14s ease; }
.mc-module:not([aria-disabled="true"]):hover { transform: translateY(-3px); }
.mc-module:not([aria-disabled="true"]):active { transform: translateY(-1px); }
.mc-module:focus-visible { outline: 2px solid var(--mc-focus); outline-offset: 2px; }
.mc-led-active { animation: mc-pulse 1.6s ease-in-out infinite; }
.mc-scroller { scrollbar-width: thin; scrollbar-color: var(--mc-thumb) transparent; }
.mc-scroller::-webkit-scrollbar { height: 8px; }
.mc-scroller::-webkit-scrollbar-thumb { background: var(--mc-thumb); border-radius: 4px; }
.mc-scroller::-webkit-scrollbar-track { background: transparent; }
.mc-op, .mc-crumb { transition: background .14s ease; }
.mc-crumb[data-link="true"]:hover, .mc-op:not([aria-pressed="true"]):hover { background: rgba(255,255,255,0.18) !important; }
@media (prefers-reduced-motion: reduce) { .mc-track > *, .mc-led-active { animation: none; } .mc-module { transition: none; } }
`;

const plural = (n: number, word: string): string => `${n} ${word}${n === 1 ? "" : "s"}`;
const font = "ui-rounded, 'SF Pro Rounded', 'Nunito', system-ui, sans-serif";

interface Look { P: Palette; M: MissionExtras; chrome: ChromeStyle; layout: MissionLayout; height: number }

function Led({ state, M }: { state: StageState; M: MissionExtras }) {
  return <span className={state === "active" ? "mc-led-active" : undefined} style={{ flex: 1, height: 6, borderRadius: 3, background: state === "done" ? M.led.done : state === "active" ? M.led.active : "rgba(0,0,0,0.24)", boxShadow: state === "pending" ? "none" : `0 0 6px ${state === "done" ? M.led.done : M.led.active}66` }} />;
}

function FolderGlyph({ color }: { color: string }) {
  return (
    <svg width="14" height="11" viewBox="0 0 14 11" aria-hidden style={{ flex: "none" }}>
      <path d="M0 1.5C0 .7.7 0 1.5 0H5l1.5 1.8h6C13.3 1.8 14 2.5 14 3.3v6.2c0 .8-.7 1.5-1.5 1.5h-11C.7 11 0 10.3 0 9.5z" fill={color} />
    </svg>
  );
}

function DirCard({ module, look, onEnter }: { module: DirModule; look: Look; onEnter: (name: string) => void }) {
  const { P, M, layout } = look;
  const tone = P.tones[hashId(module.id) % P.tones.length]!;
  const story = module.stages !== undefined;
  const stripText = readable("#fdf1e8", tone.side);
  // What the plate has room for: the name always (two lines), the small print only when the module is tall enough. A Story's stage summary
  // lives in the header strip instead, where it always fits.
  const plateRoom = layout.moduleH - 19 - 5 - (story ? 17 : 8) - 6;
  const meta = module.empty ? "empty" : `${plural(module.folders, "folder")} · ${plural(module.files, "file")}`;
  const showMeta = plateRoom >= 42 && !(story && module.empty);
  const label = `${story ? "Story directory" : "Directory"} ${module.name}, ${module.empty ? "empty" : `${plural(module.folders, "folder")}, ${plural(module.files, "file")}`}${story ? `, stages: ${module.stages!.map((state, i) => `${["specify", "plan", "tasks", "implement", "reconcile"][i]} ${state}`).join(", ")}` : ""}`;
  return (
    <button
      type="button"
      className="mc-module"
      data-kind="dir"
      aria-disabled={module.empty}
      aria-label={label}
      title={`${module.name}${module.empty ? " (empty)" : ""}`}
      onClick={() => { if (!module.empty) onEnter(module.name); }}
      style={{
        flex: "none", width: layout.moduleW, height: layout.moduleH, boxSizing: "border-box", display: "flex", flexDirection: "column", padding: 0, overflow: "hidden", textAlign: "left",
        border: 0, borderRadius: 9, background: tone.front, boxShadow: `0 3px 0 ${tone.side}, 0 5px 8px rgba(0,0,0,0.25)`, cursor: module.empty ? "default" : "pointer",
        opacity: module.empty ? 0.55 : 1, font: `600 12px/1.15 ${font}`, color: P.label.text, scrollSnapAlign: "start",
      }}
    >
      <span style={{ display: "flex", alignItems: "center", gap: 6, height: 19, padding: "0 8px", background: tone.side, color: stripText, fontSize: 9.5, letterSpacing: "0.09em", fontWeight: 700, flex: "none" }}>
        <FolderGlyph color={tone.top} />
        {story ? "STORY" : "DIR"}
        <span style={{ marginLeft: "auto", opacity: 0.9, letterSpacing: story ? "0.02em" : undefined, fontSize: story ? 10 : undefined, fontWeight: story ? 600 : undefined, textTransform: story ? "lowercase" : undefined }}>{story ? stageSummary(module.stages!) : module.empty ? "empty" : module.folders + module.files}</span>
      </span>
      <span style={{ display: "flex", flexDirection: "column", justifyContent: "center", gap: 2, flex: 1, minHeight: 0, margin: "5px 5px 0", padding: "2px 7px", borderRadius: 6, background: P.label.plate, overflow: "hidden" }}>
        <span style={{ display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden", fontSize: 12.5, wordBreak: "break-word" }}>{module.name}</span>
        {showMeta ? <span style={{ fontSize: 10, fontWeight: 500, opacity: 0.7, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{meta}</span> : null}
      </span>
      <span style={{ display: "flex", gap: 3, height: 6, margin: story ? "5px 8px 6px" : "0 8px 4px", flex: "none" }}>
        {story ? module.stages!.map((state, i) => <Led key={i} state={state} M={M} />) : null}
      </span>
    </button>
  );
}

function DocCard({ module, look, open, onOpen }: { module: DocModule; look: Look; open: boolean; onOpen: (id: string) => void }) {
  const { P, chrome, layout } = look;
  const d = chrome.document;
  const sign = P.signs[hashId(module.id) % P.signs.length]!;
  const seed = hashId(module.name);
  const lineWidths = [0, 1, 2, 3, 4, 5].map((i) => 58 + ((seed >>> (i * 4)) & 15) * 2.6); // stable per name, a ragged right edge
  return (
    <button
      type="button"
      className="mc-module"
      data-kind="doc"
      aria-label={`Markdown document ${module.name}${open ? " (open)" : ""}`}
      title={module.name}
      onClick={() => onOpen(module.id)}
      style={{
        flex: "none", position: "relative", width: layout.moduleW, height: layout.moduleH, boxSizing: "border-box", display: "flex", flexDirection: "column", padding: "7px 9px 6px", overflow: "hidden", textAlign: "left",
        border: `1px solid ${open ? d.accent : d.frameBorder}`, borderRadius: 6, background: d.bodyBackground, color: d.bodyText, cursor: "pointer", scrollSnapAlign: "start",
        boxShadow: open ? `0 0 0 2px ${d.accent}, 0 3px 0 ${d.frameBorder}, 0 5px 8px rgba(0,0,0,0.25)` : `0 3px 0 ${d.frameBorder}, 0 5px 8px rgba(0,0,0,0.25)`, font: `600 12px/1.15 ${font}`,
      }}
    >
      {/* the dog-ear */}
      <span aria-hidden style={{ position: "absolute", top: 0, right: 0, width: 15, height: 15, background: `linear-gradient(225deg, ${look.M.rack} 50%, ${d.titleBackground} 50%)` }} />
      <span style={{ display: "flex", alignItems: "center", gap: 5, height: 12, flex: "none" }}>
        <span style={{ fontSize: 8.5, fontWeight: 800, letterSpacing: "0.08em", padding: "1px 5px", borderRadius: 4, background: sign.frame, color: readable("#ffffff", sign.frame, 3) }}>MD</span>
        {open ? <span aria-hidden style={{ width: 6, height: 6, borderRadius: 3, background: d.accent }} /> : null}
      </span>
      <span aria-hidden style={{ display: "flex", flexDirection: "column", gap: 4, flex: 1, minHeight: 0, overflow: "hidden", margin: "6px 0 5px" }}>
        <span style={{ height: 4, width: "52%", borderRadius: 2, background: sign.frame, opacity: 0.9, flex: "none" }} />
        {lineWidths.map((w, i) => <span key={i} style={{ height: 3, width: `${w}%`, borderRadius: 2, background: d.muted, opacity: 0.32, flex: "none" }} />)}
      </span>
      <span style={{ fontSize: 12, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", flex: "none" }}>{module.name}</span>
    </button>
  );
}

export interface RibbonProps {
  chrome: ChromeStyle;
  theme: Theme;
  sky: SkyState | undefined;
  layout: MissionLayout;
  /** The ribbon's own height (px), so the modules can be kept inside it. */
  height: number;
  version: string;
  path: readonly string[];
  modules: readonly RibbonModule[];
  openFileId: string | null;
  terminalOpen: boolean;
  split: boolean;
  onEnter: (name: string) => void;
  onOpenDoc: (id: string) => void;
  /** Go to the directory `depth` levels below the version (0 = the version itself). */
  onCrumb: (depth: number) => void;
  onToggleTerminal: () => void;
  onSwap: () => void;
}

export function Ribbon({ chrome, theme, sky, layout, height, version, path, modules, openFileId, terminalOpen, split, onEnter, onOpenDoc, onCrumb, onToggleTerminal, onSwap }: RibbonProps) {
  const P = paletteOf(theme, sky);
  const M = missionPaletteOf(theme, sky);
  const scroller = useRef<HTMLDivElement | null>(null);
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const pathKey = path.join("/");
  const dirs = modules.filter((module) => module.kind === "dir").length;
  const effective: MissionLayout = { ...layout, moduleH: moduleHeightIn(layout.moduleH, height) };
  const look: Look = { P, M, chrome, layout: effective, height };

  // a new directory starts at its beginning
  useEffect(() => { if (scroller.current !== null) scroller.current.scrollLeft = 0; }, [pathKey]);

  // a mouse wheel turns vertically; the strip is horizontal, so its vertical turns become sideways ones (a trackpad's sideways already scroll it)
  useEffect(() => {
    const element = scroller.current;
    if (element === null) return undefined;
    const onWheel = (event: WheelEvent): void => {
      if (event.ctrlKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY) || element.scrollWidth <= element.clientWidth) return;
      element.scrollLeft += event.deltaY * (event.deltaMode === 1 ? 16 : 1);
      event.preventDefault();
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, []);

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>): void => {
    if (event.pointerType !== "mouse" || event.button !== 0 || scroller.current === null) return;
    drag.current = { x: event.clientX, left: scroller.current.scrollLeft, moved: false };
  };
  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>): void => {
    const d = drag.current;
    if (d === null || scroller.current === null) return;
    const dx = event.clientX - d.x;
    if (!d.moved && Math.abs(dx) > 5) {
      d.moved = true;
      scroller.current.setPointerCapture(event.pointerId);
    }
    if (d.moved) scroller.current.scrollLeft = d.left - dx;
  };
  const onPointerEnd = (): void => { window.setTimeout(() => { drag.current = null; }, 0); };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>): void => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight" && event.key !== "Home" && event.key !== "End") return;
    const items = [...(scroller.current?.querySelectorAll<HTMLElement>(".mc-module") ?? [])];
    const at = items.indexOf(document.activeElement as HTMLElement);
    const next = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1 : at === -1 ? 0 : at + (event.key === "ArrowRight" ? 1 : -1);
    items[Math.min(items.length - 1, Math.max(0, next))]?.focus();
    event.preventDefault();
  };

  const vars = { "--mc-focus": chrome.document.accent, "--mc-thumb": M.rackHi } as CSSProperties;
  const crumbs = [version, ...path];
  const opStyle = (pressed: boolean): CSSProperties => ({
    font: `600 12px/1 ${font}`, height: 22, padding: "0 10px", borderRadius: 11, cursor: "pointer", border: `1px solid ${pressed ? chrome.chipBackground : "rgba(255,255,255,0.28)"}`,
    background: pressed ? chrome.chipBackground : "rgba(255,255,255,0.1)", color: pressed ? chrome.chipText : M.text,
  });

  return (
    <nav aria-label="Ongoing directory" style={{ ...vars, height: "100%", boxSizing: "border-box", display: "flex", flexDirection: "column", background: M.rack, borderTop: `3px solid ${M.rackHi}`, color: M.text, font: `600 12px/1 ${font}` }}>
      <style>{css}</style>
      <div style={{ height: CRUMB_ROW, flex: "none", display: "flex", alignItems: "center", gap: 6, padding: "0 14px", minWidth: 0 }}>
        <span style={{ color: M.textMuted, fontSize: 10, letterSpacing: "0.1em", fontWeight: 700, whiteSpace: "nowrap" }}>ONGOING 2</span>
        <span aria-hidden style={{ color: M.textMuted, fontWeight: 400 }}>/</span>
        <ol style={{ display: "flex", alignItems: "center", gap: 5, margin: 0, padding: 0, listStyle: "none", minWidth: 0, overflow: "hidden", flex: "0 1 auto" }}>
          {crumbs.map((name, depth) => {
            const current = depth === crumbs.length - 1;
            return (
              <Fragment key={depth}>
                {depth > 0 ? <li aria-hidden style={{ color: M.textMuted, fontWeight: 400 }}>/</li> : null}
                <li style={{ minWidth: 0, display: "flex" }}>
                  <button
                    type="button"
                    className="mc-crumb"
                    data-link={!current}
                    aria-current={current ? "location" : undefined}
                    disabled={current}
                    title={name}
                    onClick={() => onCrumb(depth)}
                    style={{ font: "inherit", height: 22, padding: "0 9px", maxWidth: 200, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", border: 0, borderRadius: 11, cursor: current ? "default" : "pointer", background: current ? "rgba(255,255,255,0.16)" : "transparent", color: current ? M.text : M.textMuted }}
                  >
                    {name}
                  </button>
                </li>
              </Fragment>
            );
          })}
        </ol>
        <span style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8, flex: "none" }}>
          <span style={{ color: M.textMuted, fontWeight: 500, fontSize: 11 }}>{plural(dirs, "folder")} · {plural(modules.length - dirs, "file")}</span>
          {split ? <button type="button" className="mc-op" onClick={onSwap} title="Swap the document and the terminal" style={opStyle(false)}>⇄ Swap</button> : null}
          <button type="button" className="mc-op" aria-pressed={terminalOpen} onClick={onToggleTerminal} title={terminalOpen ? "Close the terminal" : "Open a terminal in the display"} style={opStyle(terminalOpen)}>&gt;_ Terminal</button>
        </span>
      </div>
      <div
        ref={scroller}
        className="mc-scroller"
        role="group"
        aria-label={`Contents of ${crumbs.join(" / ")}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onClickCapture={(event) => { if (drag.current?.moved === true) { event.stopPropagation(); event.preventDefault(); } }}
        onKeyDown={onKeyDown}
        style={{ flex: 1, minHeight: 0, overflowX: "auto", overflowY: "hidden", scrollSnapType: "x proximity", scrollPaddingLeft: 18, padding: `6px 0 ${RIBBON_PAD - 6}px`, touchAction: "pan-x", cursor: "default", maskImage: "linear-gradient(90deg, transparent 0, #000 14px, #000 calc(100% - 22px), transparent 100%)" }}
      >
        <div key={pathKey} className="mc-track" style={{ display: "flex", alignItems: "flex-start", gap: layout.moduleGap, width: "max-content", minWidth: "100%", padding: "0 22px 0 18px", boxSizing: "border-box" }}>
          {modules.length === 0 ? <span style={{ alignSelf: "center", color: M.textMuted, fontWeight: 500 }}>This directory is empty.</span> : null}
          {modules.map((module) => module.kind === "dir"
            ? <DirCard key={module.id} module={module} look={look} onEnter={onEnter} />
            : <DocCard key={module.id} module={module} look={look} open={module.id === openFileId} onOpen={onOpenDoc} />)}
        </div>
      </div>
    </nav>
  );
}
