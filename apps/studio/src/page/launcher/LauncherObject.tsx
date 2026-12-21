import { SKY_EDGE, SKY_INK, SKY_PLATE, measureText, type Theme } from "@rdd-toolkit/presentation/foundation";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { LauncherModel } from "./controller.js";
import { DEFAULT_FACE, FaceTile, Picture, type Face } from "./faces.js";
import { accessibleName, plateWords } from "./words.js";
import type { LauncherView } from "./protocol.js";

// Story v2.2/005 (FR-001, FR-002, FR-008; AC-001, AC-007): the launcher object, the approved Hanging Tile: the app icon itself hung by two cords from the top edge, in the top-right
// band. What it says is in words on an opaque plate in every state, never by colour alone; one native button lies over the drawing.

const PLATE_HEIGHT = 22;
const FONT = 11;
const TILE = 34;
export const OBJECT_HEIGHT = 46;
export const OBJECT_TOP = 4;
export const OBJECT_RIGHT = 12;
/** The plate's words are cut to this width; the whole name is in the accessible name and the tooltip. */
const NAME_ROOM = 124;
const sans = 'ui-rounded, "SF Pro Rounded", system-ui, sans-serif';

const tokens = (theme: Theme) => {
  const light = theme === "light";
  return {
    ink: SKY_INK[theme],
    muted: light ? "#5c5f77" : "#cfc8e4",
    plate: SKY_PLATE[theme],
    edge: SKY_EDGE[theme],
    strong: light ? "#93786f" : "#a39dd4",
    warn: light ? "#f0b429" : "#e0a93a",
    wood: light ? "#a57f59" : "#cfa781",
    shade: light ? "rgba(120,80,70,0.30)" : "rgba(0,0,0,0.42)",
    ghost: light ? "rgba(255,250,245,0.62)" : "rgba(45,42,69,0.62)",
  };
};

function cut(text: string): string {
  if (measureText(text, FONT, 700, sans) <= NAME_ROOM) return text;
  const characters = [...text];
  let kept = characters.length;
  while (kept > 1 && measureText(`${characters.slice(0, kept).join("")}…`, FONT, 700, sans) > NAME_ROOM) kept--;
  return `${characters.slice(0, kept).join("")}…`;
}

export const faceOf = (view: LauncherView, picture?: ImageBitmap): Face =>
  view.icon?.kind === "upload" ? { kind: "upload", picture } : view.icon?.kind === "builtin" ? { kind: "builtin", id: view.icon.id as Extract<Face, { kind: "builtin" }>["id"] } : DEFAULT_FACE;

/** The object's sizes for a state: the plate as wide as its words. */
export function objectLayout(view: LauncherView): { readonly width: number; readonly plate: number; readonly words: string; readonly face: { readonly x: number; readonly y: number; readonly size: number } } {
  const words = view.state === "present" ? cut(plateWords(view)) : plateWords(view);
  const plate = Math.ceil(measureText(words, FONT, 700, sans)) + 22 + (view.state === "attention" ? 18 : view.state === "working" ? 24 : 0);
  const width = plate + 8 + TILE + 8;
  return { width, plate, words, face: { x: width - TILE - 8, y: 9, size: TILE } };
}

function Badge({ kind, x, y, theme }: { kind: "attention" | "unavailable"; x: number; y: number; theme: Theme }): ReactNode {
  const t = tokens(theme);
  return (
    <g transform={`translate(${String(x)} ${String(y)})`} data-badge={kind}>
      <circle r="8.5" fill={kind === "attention" ? t.warn : t.plate} stroke={t.ink} strokeWidth="1.3" />
      {kind === "attention" ? <text y="0.6" textAnchor="middle" dominantBaseline="central" fontFamily={sans} fontWeight="800" fontSize="12" fill="#3d405b">!</text> : <path d="M-4.4 0H4.4" stroke={t.ink} strokeWidth="2" strokeLinecap="round" />}
    </g>
  );
}

/** The drawing of the object in a state. `pending`: the icon is on its way, and its slot is empty. */
export function LauncherDrawing({ view, theme, pending, picture }: { view: LauncherView; theme: Theme; pending: boolean; picture?: ImageBitmap | undefined }): ReactNode {
  const t = tokens(theme);
  const at = objectLayout(view);
  const face = faceOf(view, picture);
  const ghost = view.state === "none" || view.state === "unavailable";
  const attention = view.state === "attention";
  const lead = attention ? 18 : 0;
  const x = at.face.x;
  return (
    <svg width={at.width} height={OBJECT_HEIGHT} viewBox={`0 0 ${String(at.width)} ${String(OBJECT_HEIGHT)}`} aria-hidden style={{ overflow: "visible", display: "block" }}>
      <g className="launcher-lift">
        <g data-plate={view.state}>
          <rect x={0} y={12} width={at.plate} height={PLATE_HEIGHT} rx={PLATE_HEIGHT / 2} fill={t.plate} stroke={attention ? (theme === "light" ? "#b26a00" : "#e0a93a") : ghost ? t.strong : t.edge} strokeWidth={attention ? 1.8 : 1.3} strokeDasharray={ghost ? "4 3" : undefined} />
          {attention ? (
            <g transform={`translate(13 ${String(12 + PLATE_HEIGHT / 2)})`}>
              <circle r="7" fill={t.warn} stroke={t.ink} strokeWidth="1.2" />
              <text y="0.5" textAnchor="middle" dominantBaseline="central" fontFamily={sans} fontWeight="800" fontSize="10" fill="#3d405b">!</text>
            </g>
          ) : null}
          <text x={11 + lead} y={12 + PLATE_HEIGHT / 2 + 0.5} dominantBaseline="central" fontFamily={sans} fontWeight="700" fontSize={FONT} fill={view.state === "unavailable" ? t.muted : t.ink}>{at.words}</text>
          {view.state === "working" ? (
            <g className="launcher-dots" fill={t.ink}>
              {[0, 1, 2].map((i) => <circle key={i} cx={at.plate - 24 + i * 7} cy={12 + PLATE_HEIGHT / 2 + 3} r="1.8" />)}
            </g>
          ) : null}
        </g>
        <g className={view.state === "working" ? "launcher-swing-wide" : view.state === "present" ? "launcher-swing" : undefined} style={{ transformOrigin: `${String(x + TILE / 2)}px 0px`, ...(attention ? { transform: "rotate(9deg)" } : {}) }}>
          <path d={`M${String(x + 8)} 0V10M${String(x + TILE - 8)} 0V10`} stroke={t.wood} strokeWidth="1.6" fill="none" strokeLinecap="round" />
          {ghost ? (
            <>
              <rect x={x} y={9} width={TILE} height={TILE} rx="9" fill={t.ghost} stroke={t.strong} strokeWidth="1.8" strokeDasharray="4 3" />
              <g fill={t.strong}>{[[-5, -5], [5, -5], [-5, 5], [5, 5]].map(([dx, dy]) => <circle key={`${String(dx)} ${String(dy)}`} cx={x + TILE / 2 + (dx as number)} cy={9 + TILE / 2 + (dy as number)} r="2.2" />)}</g>
            </>
          ) : (
            <>
              <rect x={x} y={12} width={TILE} height={TILE} rx="9" fill={t.shade} />
              {pending ? (
                <rect x={x} y={9} width={TILE} height={TILE} rx={TILE * 0.26} fill="none" stroke={t.strong} strokeWidth="1.5" strokeDasharray="3 3" />
              ) : face.kind === "builtin" ? (
                <FaceTile face={face} size={TILE} x={x} y={9} dim={attention} />
              ) : (
                <foreignObject x={x} y={9} width={TILE} height={TILE} style={attention ? { filter: "saturate(0.35) opacity(0.78)" } : undefined}>
                  <Picture picture={picture} size={TILE} />
                </foreignObject>
              )}
            </>
          )}
          {attention ? <Badge kind="attention" x={x + 3} y={12} theme={theme} /> : null}
          {view.state === "unavailable" ? <Badge kind="unavailable" x={x + TILE - 3} y={12} theme={theme} /> : null}
        </g>
      </g>
    </svg>
  );
}

const reducedMotion = (): boolean => typeof globalThis.matchMedia === "function" && globalThis.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * The object on the page. After a creation the chosen icon flies from where it was chosen to the tile, which shows an empty slot until it lands; under reduced motion the end state is
 * there at once.
 */
export function LauncherObject({ model, theme, onPress, buttonRef }: { model: LauncherModel; theme: Theme; onPress: () => void; buttonRef?: { current: HTMLButtonElement | null } }): ReactNode {
  const own = useRef<HTMLButtonElement | null>(null);
  const button = buttonRef ?? own;
  const chosen = useRef<DOMRect | undefined>(undefined);
  const [flight, setFlight] = useState<{ from: DOMRect; face: Face } | undefined>(undefined);
  const flying = useRef<HTMLDivElement | null>(null);
  const seen = useRef(model.arrivals);
  const view = model.view;

  // where the chosen icon stands, read while the creation interface is still there
  if (model.panel === "create" && model.sending) chosen.current = globalThis.document?.querySelector(".launcher-icons [data-on] :is(svg, canvas)")?.getBoundingClientRect() ?? chosen.current;

  // before the page is painted, so that the icon is never shown in its place before it has flown there
  useLayoutEffect(() => {
    if (model.arrivals === seen.current) return;
    seen.current = model.arrivals;
    if (view === undefined) return;
    if (chosen.current !== undefined && !reducedMotion()) setFlight({ from: chosen.current, face: faceOf(view, model.picture ?? model.upload?.picture) });
    button.current?.focus({ preventScroll: true });
  }, [model.arrivals, model.picture, model.upload, view, button]);

  useEffect(() => {
    const element = flying.current;
    const target = button.current?.getBoundingClientRect();
    if (flight === undefined || element === null || target === undefined || view === undefined || typeof element.animate !== "function") return setFlight(undefined);
    const to = objectLayout(view).face;
    const from = `translate(${String(flight.from.left)}px, ${String(flight.from.top)}px) scale(${String(flight.from.width / 44)})`;
    const over = `translate(${String(target.left + to.x)}px, ${String(target.top + to.y - 14)}px) scale(${String((to.size / 44) * 1.25)})`;
    const end = `translate(${String(target.left + to.x)}px, ${String(target.top + to.y)}px) scale(${String(to.size / 44)})`;
    const animation = element.animate([{ transform: from }, { transform: over, offset: 0.7 }, { transform: end }], { duration: 700, easing: "cubic-bezier(.2,.8,.2,1)", fill: "forwards" });
    animation.onfinish = () => setFlight(undefined);
    return () => animation.cancel();
  }, [flight, view, button]);

  if (view === undefined) return null;
  const at = objectLayout(view);
  const style: CSSProperties = { top: OBJECT_TOP, right: OBJECT_RIGHT, width: at.width, height: OBJECT_HEIGHT };
  return (
    <>
      <button
        ref={button}
        type="button"
        className="launcher-object"
        data-state={view.state}
        style={style}
        aria-label={accessibleName(view)}
        title={view.state === "present" ? view.name : undefined}
        aria-disabled={view.state === "working"}
        aria-haspopup="dialog"
        aria-expanded={model.panel !== "closed"}
        onClick={onPress}
      >
        <LauncherDrawing view={view} theme={theme} pending={flight !== undefined || model.sending} picture={model.picture ?? model.upload?.picture} />
      </button>
      {flight === undefined ? null : (
        <div ref={flying} className="launcher-flight" aria-hidden="true">
          {flight.face.kind === "builtin" ? <svg width="44" height="44" viewBox="0 0 64 64"><FaceTile face={flight.face} size={64} /></svg> : <Picture picture={flight.face.picture} size={44} />}
        </div>
      )}
      <p className="launcher-announce" role="status" aria-live="polite">{model.announce}</p>
    </>
  );
}
