// Review 2 (FR-030): the real floating window and the real Porthole cloud, each with the candidate arrange key. Dragging still works as it does today.
import { useCallback, useMemo, useRef, useState, type CSSProperties } from "react";
import {
  Cloud, FloatingWindow, Scene, TitleBar, WRAPPED, approved, clampRect, cloudStyleOf, cornerLayout, pastelIsometric, skyAt, stillSurface, terminalStyleOf, trackOf, still, wilderness, useWindowStack, wrappedBox,
  type Placed, type Rect, type Theme, type View,
} from "../../../world.js";
import { CloudArrangeKey, ArrangePad, WindowArrangeKey } from "./candidate/ArrangeControl.js";
import { ARRANGE_STEP, type ArrangeAction } from "./candidate/arrange.js";
import { Region } from "./candidate/region.js";

/** A wrapped cloud moves by the rule of its own drag (Cloud.tsx): wherever its small shape fits. */
function moveWrapped(rect: Rect, action: ArrangeAction, view: View): Rect {
  const dx = action === "left" ? -ARRANGE_STEP : action === "right" ? ARRANGE_STEP : 0;
  const dy = action === "up" ? -ARRANGE_STEP : action === "down" ? ARRANGE_STEP : 0;
  const right = Math.min(Math.max(rect.x + rect.w + dx, Math.min(WRAPPED.w, view.width)), view.width);
  return { ...rect, x: right - rect.w, y: Math.min(Math.max(rect.y + dy, 0), Math.max(0, view.height - WRAPPED.h)) };
}

function Sky({ view, theme }: { view: View; theme: Theme }) {
  const world = useMemo(() => {
    const params = approved.layout;
    const planet = cornerLayout.planetOf(params, view);
    const track = trackOf(0, view, params, cornerLayout.citySeparation);
    const g = (track.lo + track.gf) / 2;
    return { params, planet, g, gaps: wilderness(track, g, params, view, still, cornerLayout.placeGaps) };
  }, [view]);
  const sky = useMemo(() => skyAt(theme === "light" ? 12 : 0, view, world.planet), [theme, view, world]);
  return (
    <svg width={view.width} height={view.height} aria-hidden style={{ position: "absolute", inset: 0 }}>
      <Scene
        skin={pastelIsometric}
        ctx={{ theme, season: "summer", sky, surface: 1, view, planet: world.planet, params: world.params, offset: world.g * 2.2, spin: 0, longitudeStep: 0, buildings: [] as Placed[], gaps: world.gaps, selectedId: null, openFileId: null }}
        interactive={false}
        surface={stillSurface}
        objectOf={() => undefined}
        roleOf={() => "folder"}
        onOpen={() => undefined}
        onHover={() => undefined}
      />
    </svg>
  );
}

function Frames({ view, host, theme }: { view: View; host: HTMLElement; theme: Theme }) {
  const chrome = pastelIsometric.chrome[theme];
  const look = chrome.document;
  const stack = useWindowStack(["cloud", "document"]);
  const [open, setOpen] = useState<"document" | "cloud" | null>(null);
  const close = useCallback(() => setOpen(null), []);
  const limits = approved.windows.documentLimits;
  const cloudLimits = approved.windows.cloudLimits;

  const [docMoved, setDocMoved] = useState<Rect | null>(null);
  const docStart: Rect = { x: view.width - 16 - 400, y: 52, w: 400, h: Math.min(440, view.height - 68) };
  const docRect = clampRect(docMoved ?? docStart, view, limits);

  const [cloudMoved, setCloudMoved] = useState<Rect | null>(null);
  const [wrapped, setWrapped] = useState(false);
  const cloudStart: Rect = { x: 32, y: 96, w: Math.min(520, view.width - 48), h: 330 };
  const cloudRect = wrapped ? (cloudMoved ?? cloudStart) : clampRect(cloudMoved ?? cloudStart, view, cloudLimits);
  const small = wrappedBox(cloudRect);
  const shape = (next: boolean): void => {
    setOpen(null);
    setCloudMoved(next ? cloudRect : clampRect(cloudRect, view, cloudLimits));
    setWrapped(next);
  };

  const [there, setThere] = useState({ document: true, cloud: true });
  const docKey = useRef<HTMLButtonElement | null>(null);
  const cloudKey = useRef<HTMLButtonElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const toggle = (which: "document" | "cloud") => (): void => setOpen((now) => (now === which ? null : which));

  const shown = wrapped ? small : cloudRect;
  const say = (r: Rect): string => `left ${Math.round(r.x)}   top ${Math.round(r.y)}   ${Math.round(r.w)} × ${Math.round(r.h)}`;
  const scheme = theme;
  return (
    <>
      <Sky view={view} theme={theme} />
      <div className="s1-readout" aria-hidden>
        <b>Document window</b> {there.document ? say(docRect) : "closed"}
        <br />
        <b>Terminal cloud{wrapped ? " (wrapped)" : ""}</b> {there.cloud ? say(shown) : "closed"}
        {there.document && there.cloud ? null : <><br /><button type="button" onClick={() => setThere({ document: true, cloud: true })}>Bring both back</button></>}
      </div>

      {there.document ? (
        <FloatingWindow rect={docRect} onRect={setDocMoved} view={view} limits={limits} z={stack.z("document")} onRaise={() => stack.raise("document")} frame={look} scheme={scheme} label="Document">
          <TitleBar style={look} title="knowledge/fundamental/product/overview.md" closeLabel="Close document" onClose={() => { setOpen(null); setThere((t) => ({ ...t, document: false })); }} controls={<WindowArrangeKey look={look} name="document window" open={open === "document"} onToggle={toggle("document")} keyRef={docKey} />} />
          <div style={{ flex: 1, minHeight: 0, overflow: "auto", padding: "0.75rem 1rem 1rem", background: look.bodyBackground, color: look.bodyText, font: `0.9375rem/1.55 ${look.bodyFont}` }}>
            <h2 style={{ marginTop: 0 }}>Product overview</h2>
            <p>A fictional document. Move this window by its title bar and resize it from its edges, as today, or use the four-arrow key beside the close key and do not drag at all.</p>
            <p>The key opens a small pad. Each press is one step of 24 px, and the window stops where a drag would stop.</p>
          </div>
        </FloatingWindow>
      ) : null}
      {open === "document" && there.document ? <ArrangePad name="document window" rect={docRect} onRect={setDocMoved} view={view} limits={limits} look={look} host={host} z={1200} opener={docKey} onClose={close} /> : null}

      {there.cloud ? (
        <Cloud
          cloud={cloudStyleOf(chrome)}
          term={terminalStyleOf(chrome)}
          box={{ x: view.width * 0.45, y: 40, w: 132, h: 66 }}
          slim
          rect={cloudRect}
          onRect={setCloudMoved}
          phase="open"
          p={1}
          view={view}
          limits={cloudLimits}
          scheme={scheme}
          z={stack.z("cloud")}
          fadeTop={24}
          fadeBottom={12}
          masked={false}
          label="Terminal 1"
          header={
            <>
              <span className="ct-name" style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0, lineHeight: 1.2 }}>
                <b style={{ fontSize: "0.8125rem" }}>Terminal 1</b>
                <span style={{ fontSize: "0.6875rem", color: "var(--ct-muted)" }}>shell (mock)</span>
              </span>
              <CloudArrangeKey name="Terminal 1" open={open === "cloud"} onToggle={toggle("cloud")} keyRef={cloudKey} />
            </>
          }
          openness={wrapped ? 0 : 1}
          onWrap={() => shape(true)}
          onUnwrap={() => shape(false)}
          peek={<span style={{ font: "0.75rem ui-monospace, monospace" }}><b>Terminal 1</b><br />$ echo ready<br />ready</span>}
          closeRef={closeRef}
          buttonRef={buttonRef}
          onOpen={() => undefined}
          onClose={() => { setOpen(null); setThere((t) => ({ ...t, cloud: false })); }}
          onRaise={() => stack.raise("cloud")}
        >
          <pre style={{ margin: 0, font: "0.8125rem/1.5 ui-monospace, monospace", color: "var(--ct-ink)" }}>{"$ echo ready\nready\n$ "}</pre>
        </Cloud>
      ) : null}
      {there.cloud && wrapped ? (
        <aside data-porthole data-scheme={scheme} style={{ position: "absolute", left: small.x + small.w - 82, top: small.y + 10, zIndex: stack.z("cloud") + 2 }}>
          <CloudArrangeKey name="Terminal 1" open={open === "cloud"} onToggle={toggle("cloud")} keyRef={cloudKey} />
        </aside>
      ) : null}
      {open === "cloud" && there.cloud ? (
        <ArrangePad name="Terminal 1" rect={cloudRect} onRect={setCloudMoved} view={view} limits={cloudLimits} look={look} host={host} z={1200} opener={cloudKey} onClose={close} moveOnly={wrapped ? { move: (r, action) => moveWrapped(r, action, view) } : undefined} />
      ) : null}
    </>
  );
}

export function FramesReview() {
  const [theme, setTheme] = useState<Theme>("light");
  return (
    <div className="s1-stage">
      <div className="s1-controls s1-bar">
        <button type="button" aria-pressed={theme === "light"} onClick={() => setTheme("light")}>Light</button>
        <button type="button" aria-pressed={theme === "dark"} onClick={() => setTheme("dark")}>Dark</button>
        <span className="s1-note">Press the four-arrow key on either frame. By keyboard: Tab to it, Enter, then arrows to move, Shift + arrows to resize, Escape to leave. Wrap the cloud to try the move-only pad.</span>
      </div>
      <Region label="Frames" style={{ flex: 1, minHeight: 0 } as CSSProperties}>
        {(view, host) => <Frames view={view} host={host} theme={theme} />}
      </Region>
    </div>
  );
}
