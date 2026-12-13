import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { ExperimentMeta } from "../../shell/types.js";
import {
  Cloud, Scene, approved, blendOutlines, browserScheduler, clamp01, clampRect, easeInOut, mixValue, outlinePath, paletteOf, place, planetOf,
  skyAt, terminalStyleOf, useAnimator,
  type Box, type ItemRole, type Placed, type Theme, type WorldEntry, type WorldObject,
} from "../../world.js";
import { defaultSkin } from "../03-world-layout/skins/index.js";
import { applyTheme, browserThemeHost } from "../03-world-layout/terminal/studioTerminal.js";
import { SlimTerminalCloud } from "../04-two-cities/slimCloud/SlimTerminalCloud.js";
import { DEFAULT_BAND, slimOutline } from "../04-two-cities/slimCloud/slimCloudShape.js";
import { entriesOf } from "../v2/010-visual-command-integration/mock.js";
import "./composer.css";
import { DispatchedTerminal } from "./DispatchedTerminal.js";
import { COMMAND, SAMPLE, blocksOf, useComposerForm, type ComposerForm } from "./form.js";
import { POINTS } from "./shapes.js";
import { variants, type Variant } from "./variants.js";

export const meta: ExperimentMeta = {
  title: "Atmospheric Command Composer",
  description: "Exploration (not a Story stage): nine visual concepts for the composer of /rdd-specify, one shared mock form, and each one's transition into the slim terminal cloud. Mock only: nothing is run.",
};

// MOCK ONLY. The Story v2/010 composer (variant 0) and eight experimental concepts around ONE form (form.tsx). The world is the foundation's,
// through the one bridge; the destination is the slim terminal cloud of Two cities, used as it is. Nothing is approved here.

type Phase = "closed" | "composing" | "dispatching" | "arrived";

const PANEL = 252;
const TRANSITION_MS = 1100;
const font = "system-ui, -apple-system, 'Segoe UI', sans-serif";

/** What the terminal says would have been started. */
function launchLines(form: ComposerForm): string[] {
  const oneLine = form.text.replace(/\s+/g, " ").trim();
  const prompt = `'/${COMMAND} ${oneLine.length > 160 ? `${oneLine.slice(0, 160)}…` : oneLine}'`;
  const flags = form.destination.kind === "continue"
    ? `--resume <${form.destination.id}>`
    : [form.model === "" ? "" : `--model ${form.model}`, form.effort === "" ? "" : `--effort ${form.effort}`].filter(Boolean).join(" ");
  return [`\x1b[1;32m$\x1b[0m claude ${flags === "" ? "" : `${flags} `}${prompt}`, "\x1b[2m(mock dispatch: nothing was run and no agent was started)\x1b[0m"];
}

export default function CommandComposerExploration() {
  const [view, setView] = useState({ width: globalThis.innerWidth, height: globalThis.innerHeight });
  useEffect(() => {
    const on = () => setView({ width: globalThis.innerWidth, height: globalThis.innerHeight });
    globalThis.addEventListener("resize", on);
    return () => globalThis.removeEventListener("resize", on);
  }, []);

  const [theme, setTheme] = useState<Theme>("light");
  useEffect(() => applyTheme(browserThemeHost(), theme), [theme]);
  const [variantIndex, setVariantIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("composing");
  const [p, setP] = useState(0);
  const [slow, setSlow] = useState(false);
  const [calm, setCalm] = useState(false);
  const [panelOpen, setPanelOpen] = useState(true);
  const [autoSend, setAutoSend] = useState(false);
  const [run, setRun] = useState(0); // every opening and every arrival is a new one
  const [sentence, setSentence] = useState("");
  const [lines, setLines] = useState<readonly string[]>([]);
  const form = useComposerForm();
  const variant: Variant = variants[variantIndex]!;
  const baseline = variant.id === "neutral";

  const calmRef = useRef(calm);
  calmRef.current = calm;
  const animator = useAnimator({ ...browserScheduler, reducedMotion: () => calmRef.current || browserScheduler.reducedMotion() });
  const reduced = calm || browserScheduler.reducedMotion();

  const palette = paletteOf(theme);
  const doc = palette.chrome.document;
  const cloud = palette.chrome.cloud!;
  const term = terminalStyleOf(palette.chrome);

  // ---- the world: the mock Ongoing city's stories level, by day or by night --------------------------------------------------------
  const params = approved.layout;
  const entries = useMemo(() => entriesOf("v2/stories"), []);
  const worldEntries: WorldEntry[] = entries.map((e) => ({ kind: "folder", id: e.id, name: e.name, docs: e.docs ?? 10, children: [1], files: [] }));
  const planet = planetOf(params, view);
  const offset = ((entries.length - 1) / 2) * params.spacing;
  const placed = place(worldEntries, params, view, offset);
  const sky = skyAt(theme === "light" ? 13 : 22.5, view, planet);
  const byId = new Map(entries.map((e) => [e.id, e]));
  const [hovered, setHovered] = useState<string | null>(null);
  const ctx = { theme, sky, surface: 1, view, planet, params, offset, spin: 0, longitudeStep: 0, buildings: placed, gaps: [], selectedId: hovered, openFileId: null };
  const objectOf = (b: Placed): WorldObject | undefined => byId.get(b.id)?.object;
  const roleOf = (b: Placed): ItemRole => (byId.get(b.id)?.action !== undefined ? "action" : "folder");

  // ---- where the composer and the terminal stand ------------------------------------------------------------------------------------
  const avail = view.width - (panelOpen && view.width >= 1000 ? PANEL + 16 : 0);
  const cx = Math.round(avail / 2);
  const placeholder: Box = { x: cx - approved.cloud.width / 2, y: Math.round(view.height * 0.1), w: approved.cloud.width, h: approved.cloud.width / 2 };
  const terminalTop = placeholder.y + placeholder.h + 12;
  const target = clampRect({ x: cx - Math.min(660, view.width - 16) / 2, y: terminalTop, w: Math.min(660, view.width - 16), h: Math.min(420, view.height - 24) }, view, approved.windows.cloudLimits);

  const { bleed } = variant;
  const width = Math.max(320, Math.min(variant.width, avail - 2 * bleed.side - 16));
  // In a short window the concepts tighten their spacing, and the drawing under the form (a tail, a glow) may run off the bottom edge,
  // so that Send stays in reach without scrolling, as it does in the baseline.
  const short = view.height < 820;
  const below = short ? Math.min(bleed.bottom, 40) : bleed.bottom;
  const maxHeight = Math.max(260, view.height - bleed.top - below - 24);
  const [formElement, setFormElement] = useState<HTMLDivElement | null>(null);
  const [height, setHeight] = useState(0);
  useLayoutEffect(() => {
    if (formElement === null) return undefined;
    const measure = () => setHeight(formElement.offsetHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(formElement);
    return () => observer.disconnect();
  }, [formElement]);
  const box: Box = { x: Math.round(cx - width / 2), y: Math.round(bleed.top + 12 + Math.max(0, (view.height - 24 - bleed.top - below - height) / 2)), w: width, h: height };

  // ---- opening, sending, cancelling --------------------------------------------------------------------------------------------------
  const field = useRef<HTMLTextAreaElement | null>(null);
  const openButton = useRef<HTMLButtonElement | null>(null);
  const placeholderButton = useRef<HTMLButtonElement | null>(null);
  const placeholderClose = useRef<HTMLButtonElement | null>(null);

  const open = () => {
    animator.cancel("dispatch");
    setP(0);
    setAutoSend(false);
    setSentence("");
    form.setRefusal("");
    setRun((n) => n + 1);
    setPhase("composing");
  };
  const cancel = () => {
    setPhase("closed");
    setSentence("Cancelled. Nothing was launched.");
    openButton.current?.focus();
  };
  const send = () => {
    if (phase !== "composing") return;
    if (!form.canSend) { form.setRefusal(form.why); return; }
    setLines(launchLines(form));
    setSentence("");
    setPhase("dispatching");
    const duration = (baseline ? 200 : TRANSITION_MS) * (slow ? 4 : 1);
    animator.tween("dispatch", duration, (raw) => {
      setP(raw);
      if (raw < 1) return;
      setPhase("arrived");
      setSentence(`Started /${COMMAND} (mock: nothing was run)`);
    });
  };
  const simulate = () => {
    open();
    if (form.text.trim() === "") form.setText(SAMPLE);
    setAutoSend(true);
  };
  const reset = () => {
    form.reset();
    open();
  };
  const choose = (index: number) => {
    setVariantIndex(index);
    open();
  };

  useEffect(() => {
    if (phase === "composing" && height > 0) field.current?.focus({ preventScroll: true });
  }, [phase, run, height > 0]);

  const sendRef = useRef(send);
  sendRef.current = send;
  useEffect(() => {
    if (!autoSend || phase !== "composing" || !form.canSend) return undefined;
    const timer = setTimeout(() => { setAutoSend(false); sendRef.current(); }, 750);
    return () => clearTimeout(timer);
  }, [autoSend, phase, form.canSend]);

  // ---- the silhouette, at rest or on its way ------------------------------------------------------------------------------------------
  const composing = phase === "composing" || phase === "dispatching";
  const rest = composing ? variant.outline(box) : [];
  let shape = rest;
  let transform: string | undefined;
  let morph = 0;
  if (phase === "dispatching" && !baseline) {
    const end = slimOutline(target, DEFAULT_BAND, 23, POINTS);
    morph = clamp01((p - 0.14) / 0.82);
    const via = variant.via?.(box);
    shape = via === undefined ? blendOutlines(rest, end, easeInOut(morph))
      : morph < 0.5 ? blendOutlines(rest, via, easeInOut(morph * 2))
      : blendOutlines(via, end, easeInOut(morph * 2 - 1));
    const flight = variant.flight?.(Math.sin(Math.PI * morph));
    if (flight !== undefined) {
      const mx = box.x + box.w / 2 + (target.x + target.w / 2 - box.x - box.w / 2) * morph;
      const my = box.y + box.h / 2 + (target.y + target.h / 2 - box.y - box.h / 2) * morph;
      const s = flight.scale ?? 1;
      transform = `translate(${flight.dx ?? 0} ${flight.dy ?? 0}) rotate(${flight.rotate ?? 0} ${mx} ${my}) translate(${mx} ${my}) scale(${s}) translate(${-mx} ${-my})`;
    }
  }
  const surface = variant.surface(theme, doc);
  const tint = clamp01((p - 0.45) / 0.45);
  const fill = baseline || tint === 0 ? surface.fill : (mixValue(surface.fill, cloud.fill, tint) as string);
  const stroke = baseline || tint === 0 ? surface.stroke : (mixValue(surface.stroke, cloud.stroke, tint) as string);
  const d = composing ? outlinePath(shape) : "";
  const decor = { box, d, shape, p: baseline ? 0 : p, theme, doc };
  const decorOpacity = baseline ? 1 : 1 - clamp01((p - 0.08) / 0.34);
  const contentOpacity = height === 0 ? 0 : baseline ? 1 : 1 - clamp01(p / 0.22);
  const shadow = theme === "light"
    ? "drop-shadow(0 4px 0 rgba(217,184,173,0.75)) drop-shadow(0 14px 18px rgba(120,80,70,0.2))"
    : "drop-shadow(0 4px 0 #1f1c33) drop-shadow(0 14px 18px rgba(0,0,0,0.5))";

  const vars = {
    "--cc-text": doc.bodyText, "--cc-muted": doc.muted, "--cc-accent": doc.accent, "--cc-line": doc.frameBorder, "--cc-field": doc.bodyBackground,
    "--cc-title": doc.titleBackground, "--cc-primary": doc.activeControlBackground, "--cc-on-primary": doc.activeControlText,
    "--cc-warn": theme === "light" ? "#b5523b" : "#ff9f85", colorScheme: theme,
  } as CSSProperties;

  const blocks = blocksOf(form, { segmented: variant.segmented, field, busy: phase === "dispatching", onSend: send, onCancel: cancel });

  return (
    <div className={calm ? "cc-calm" : undefined} style={{ position: "fixed", inset: 0, overflow: "hidden", fontFamily: font }}>
      <svg width="100%" height="100%" style={{ display: "block" }}>
        <Scene
          skin={defaultSkin}
          ctx={ctx}
          interactive
          rocketUnit={approved.rocketUnit}
          objectOf={objectOf}
          roleOf={roleOf}
          onHover={(b) => setHovered(b.id)}
          onOpen={(b) => { if (byId.get(b.id)?.action === "new-story" && phase !== "composing") open(); }}
        />
      </svg>

      {phase === "closed" ? (
        <Cloud cloud={cloud} term={term} box={placeholder} rect={placeholder} onRect={() => undefined} phase="idle" p={0} view={view} limits={approved.windows.cloudLimits} scheme={theme} z={30}
          fadeTop={approved.cloud.fadeTop} fadeBottom={approved.cloud.fadeBottom} label="Terminals (mock)" closeRef={placeholderClose} buttonRef={placeholderButton}
          onOpen={open} onClose={() => undefined} onRaise={() => undefined}>{null}</Cloud>
      ) : null}

      {composing ? (
        <div key={`${variant.id}-${run}`} className="cc-stage" data-v={variant.id} style={{ transformOrigin: `${cx}px ${box.y + box.h / 2}px`, ...(baseline ? { opacity: 1 - p } : {}), ...(phase === "dispatching" ? { pointerEvents: "none" } : {}) }}>
          <svg width={view.width} height={view.height} aria-hidden style={{ position: "fixed", left: 0, top: 0, opacity: height === 0 ? 0 : 1 }}>
            <g transform={transform}>
              <g opacity={decorOpacity}>{variant.behind?.(decor)}</g>
              <path d={d} fill={fill} fillOpacity={(surface.opacity ?? 1) + (1 - (surface.opacity ?? 1)) * tint} stroke={stroke} strokeWidth={surface.strokeWidth + (1.2 - surface.strokeWidth) * tint} strokeLinejoin="round" style={{ filter: shadow }} />
              {/* the constellation's stars travel with the converging lines and fade by themselves */}
              <g opacity={variant.id === "constellation" ? 1 : decorOpacity}>{variant.over?.(decor)}</g>
              {variant.id === "airplane" && morph > 0 ? (
                <path d={`M${box.x + box.w / 2 + 190} ${box.y + box.h / 2 - 48}l-262 42`} stroke={doc.muted} strokeWidth="1.3" opacity={Math.max(0, 1 - Math.abs(morph - 0.5) * 5)} />
              ) : null}
            </g>
          </svg>
          <div
            ref={setFormElement}
            role="dialog"
            aria-label={`Send /${COMMAND} (${variant.name})`}
            className="cc-form"
            data-v={variant.id}
            data-narrow={width < 600}
            data-short={short}
            onKeyDown={(e) => { if (e.key === "Escape" && phase === "composing") cancel(); }}
            style={{ ...vars, left: box.x, top: box.y, width, maxHeight, opacity: contentOpacity }}
          >
            {variant.layout(blocks, { canSend: form.canSend, busy: phase === "dispatching", previewed: form.current && form.text !== "" })}
          </div>
        </div>
      ) : null}

      {phase === "arrived" ? (
        <SlimTerminalCloud
          key={run}
          label="Terminal (mock)"
          index={0}
          // the baseline grows out of the placeholder, as terminals do today; a concept has already become the cloud, so it opens in place
          box={baseline ? placeholder : { x: cx - 20, y: target.y, w: 40, h: 20 }}
          top={terminalTop}
          view={view}
          scheme={theme}
          cloud={cloud}
          term={term}
          z={50}
          durationMs={baseline && !reduced ? approved.cloud.durationMs * (slow ? 4 : 1) : 0}
          fadeTop={approved.cloud.fadeTop}
          fadeBottom={approved.cloud.fadeBottom}
          watermark="MOCK"
          onRaise={() => undefined}
          onClose={() => setPhase("closed")}
        >
          {(closeRef) => <DispatchedTerminal lines={lines} onExit={() => setPhase("closed")} onFocusEscape={() => closeRef.current?.focus()} />}
        </SlimTerminalCloud>
      ) : null}

      <div role="status" aria-live="polite" style={{ position: "fixed", bottom: 14, left: cx, transform: "translateX(-50%)", zIndex: 60, whiteSpace: "nowrap", font: `13px ${font}`, color: doc.bodyText, background: doc.frameBackground, border: `1px solid ${doc.frameBorder}`, borderRadius: 999, padding: "6px 14px", visibility: sentence === "" ? "hidden" : "visible" }}>{sentence}</div>

      {/* ---- the experiment's controls: not part of any design ---- */}
      <div style={{ position: "fixed", right: 12, top: 12, zIndex: 1100, width: panelOpen ? PANEL : "auto", maxHeight: "calc(100vh - 24px)", overflow: "auto", boxSizing: "border-box", background: theme === "light" ? "#fff" : "#1d1d22", color: theme === "light" ? "#2b2b2b" : "#e6e6ea", border: "1px solid #9a9a9a", padding: "8px 10px", font: `12px/1.35 ${font}`, colorScheme: theme }}>
        <button type="button" onClick={() => setPanelOpen((o) => !o)} aria-expanded={panelOpen} style={{ float: "right", font: `11px ${font}` }}>{panelOpen ? "hide" : `controls · ${variantIndex}. ${variant.name}`}</button>
        {panelOpen ? (
          <>
            <b>Command Composer (mock)</b>
            <div role="group" aria-label="Variants" style={{ display: "grid", gap: 2, margin: "8px 0" }}>
              {variants.map((v, i) => (
                <button key={v.id} type="button" aria-pressed={i === variantIndex} onClick={() => choose(i)} style={{ textAlign: "left", font: `${i === variantIndex ? 700 : 400} 12px ${font}`, padding: "3px 6px", cursor: "pointer" }}>{i}. {v.name}{i === variantIndex ? "  ◂" : ""}</button>
              ))}
            </div>
            <div style={{ marginBottom: 8 }}>
              <div>{variant.symbol}</div>
              <div style={{ marginTop: 4, opacity: 0.75 }}><b>Send:</b> {variant.motion}</div>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
              <button ref={openButton} type="button" onClick={open}>Open composer</button>
              <button type="button" onClick={simulate}>Simulate dispatch</button>
              <button type="button" onClick={simulate} disabled={phase !== "arrived"}>Replay transition</button>
              <button type="button" onClick={reset}>Reset form</button>
              <button type="button" onClick={() => setTheme((t) => (t === "light" ? "dark" : "light"))}>{theme === "light" ? "Dark theme" : "Light theme"}</button>
            </div>
            <label style={{ display: "block", marginTop: 8 }}><input type="checkbox" checked={slow} onChange={(e) => setSlow(e.target.checked)} /> slow transitions (4×, to study them)</label>
            <label style={{ display: "block", marginTop: 4 }}><input type="checkbox" checked={calm} onChange={(e) => setCalm(e.target.checked)} /> simulate reduced motion</label>
          </>
        ) : null}
      </div>
    </div>
  );
}
