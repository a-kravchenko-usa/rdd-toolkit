// Story v3.1.1/003 Sandbox (mock only, NOT production): a terminal shows by a soft colour and in words whether something runs in it, waits for the user or has finished.
// The clouds are the presentation package's REAL terminal frame; only the colour, the words and the timing are this case's sketch, laid over it from outside. Nothing runs:
// "commands" are timers, and no state is read from any process.
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { TerminalCloudFrame, type Heading } from "@rdd-toolkit/presentation/windows";
import type { ExperimentMeta } from "../../../shell/types.js";
import { ReducedMotionContext, approved, cloudStyleOf, pastelIsometric, terminalStyleOf, useViewportSize, type Rect } from "../../../world.js";
import "./case.css";

export const meta: ExperimentMeta = { title: "v3.1.1/003 Terminal activity colors", description: "working, waiting and finished in a terminal cloud: element, shades, pulse, words, timing and colour mapping (mock)", topTaken: true };

type Scheme = "light" | "dark";
type Look = "ring" | "edge" | "band";
type Mapping = "red" | "yellow";
type Shade = "softer" | "soft" | "stronger";
type WordSet = "spec" | "short";
type Act = "none" | "working" | "waiting" | "finished";
type Status = "none" | "reconnecting" | "ending" | "exit0" | "exit1";
type Tone = "red" | "yellow" | "green";

interface Terminal {
  id: number;
  act: Act;
  failed: boolean;
  status: Status;
  /** When the working state began (ms), for the end of the pulse. */
  since: number;
  /** How long a finished terminal has been in front of the user. */
  watched: number;
  wrapped: boolean;
  script: { at: number; act: Act; line: string; failed?: boolean }[];
  lines: string[];
}

const WORDS: Record<WordSet, { working: string; waiting: string; finished: string; failed: string }> = {
  spec: { working: "Working", waiting: "Waiting for you", finished: "Finished", failed: "Finished with an error" },
  short: { working: "Working", waiting: "Your turn", finished: "Done", failed: "Done, with error" },
};
const STATUS_WORDS: Record<Exclude<Status, "none">, string> = { reconnecting: "Reconnecting…", ending: "Ending…", exit0: "Exited · 0", exit1: "Exited · 1" };

const TONES: Record<Scheme, Record<Tone, string>> = {
  light: { red: "#dd6b5c", yellow: "#dfa62a", green: "#48a46b" },
  dark: { red: "#e07b7f", yellow: "#d9ab4f", green: "#63bd8a" },
};
/** How much of the colour the ring and the pill take. */
const SHADES: Record<Shade, { line: number; pill: number }> = { softer: { line: 55, pill: 20 }, soft: { line: 75, pill: 30 }, stronger: { line: 100, pill: 44 } };

const NAMES = [
  { label: "Terminal 1", title: "Terminal 1", where: "shell", command: false },
  { label: "Terminal 2", title: "/rdd-implement", where: "003 · Terminal 2", command: true },
  { label: "Terminal 3", title: "Terminal 3", where: "shell", command: false },
];

const PROMPT = "~/rdd-toolkit % ";
const fresh = (id: number, act: Act, lines: string[]): Terminal => ({ id, act, failed: false, status: "none", since: Date.now(), watched: 0, wrapped: false, script: [], lines });
const demo = (): Terminal[] => [
  fresh(1, "working", [`${PROMPT}git push`, "> typecheck", "> lint", "> test  412 passed, running…"]),
  fresh(2, "waiting", ["● Bash(npm publish --dry-run)", "  Do you want to proceed?", "  ❯ 1. Yes   2. No"]),
  fresh(3, "finished", [`${PROMPT}npm run build`, "✓ built in 41.2s", PROMPT]),
];

const toneOf = (t: Terminal, mapping: Mapping): Tone | undefined => {
  if (t.status === "reconnecting" || t.act === "none") return undefined;
  if (t.act === "finished") return "green";
  return (t.act === "working") === (mapping === "red") ? "red" : "yellow";
};
const wordOf = (t: Terminal, set: WordSet): string => {
  if (t.status !== "none") return STATUS_WORDS[t.status];
  if (t.act === "none") return "";
  return t.act === "finished" && t.failed ? WORDS[set].failed : WORDS[set][t.act];
};

export default function TerminalActivityCase() {
  const [scheme, setScheme] = useState<Scheme>("light");
  const [look, setLook] = useState<Look>("ring");
  const [mapping, setMapping] = useState<Mapping>("yellow");
  const [shade, setShade] = useState<Shade>("softer");
  const [set, setSet] = useState<WordSet>("short");
  const [pill, setPill] = useState(true);
  const [still, setStill] = useState(false);
  const [neutralFocus, setNeutralFocus] = useState(false);
  const [period, setPeriod] = useState(1.5);
  const [depth, setDepth] = useState(25);
  const [threshold, setThreshold] = useState(3);
  const [linger, setLinger] = useState(4);
  const [pulseFor, setPulseFor] = useState(120);
  const [smallest, setSmallest] = useState(false);
  const [roomy, setRoomy] = useState(true);
  const [terminals, setTerminals] = useState<Terminal[]>(demo);
  const [rects, setRects] = useState<Record<number, Rect>>({});
  const [front, setFront] = useState(1);
  const [said, setSaid] = useState("");
  const [now, setNow] = useState(Date.now());
  const view = useViewportSize();
  const stage = useRef<HTMLDivElement | null>(null);
  const panel = useRef<HTMLDivElement | null>(null);
  const [panelHeight, setPanelHeight] = useState(230);
  useEffect(() => {
    const node = panel.current;
    if (node === null) return;
    const observer = new ResizeObserver(() => setPanelHeight(node.offsetHeight));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const elementOf = (id: number): HTMLElement | null => stage.current?.querySelector<HTMLElement>(`[data-terminal="${String(id)}"]`) ?? null;
  const change = (id: number, next: (t: Terminal) => Terminal): void => setTerminals((all) => all.map((t) => (t.id === id ? next(t) : t)));
  const announce = (id: number, act: Act): void => {
    if (act === "waiting" || act === "finished") setSaid(`Terminal ${String(id)}: ${act === "waiting" ? "waiting for you" : "finished"}`);
  };

  // A window that becomes active again gives the focus back by itself: that is not a visit (FR-014).
  const returning = useRef(false);
  useEffect(() => {
    const back = (): void => {
      returning.current = true;
      setTimeout(() => (returning.current = false), 120);
    };
    globalThis.addEventListener("focus", back);
    return () => globalThis.removeEventListener("focus", back);
  }, []);
  const seen = (id: number): void => {
    if (returning.current) return;
    change(id, (t) => (t.act === "finished" && !t.wrapped ? { ...t, act: "none", failed: false } : t));
  };

  const thresholdMs = threshold * 1000;
  const lingerMs = linger * 1000;
  useEffect(() => {
    let last = Date.now();
    const timer = setInterval(() => {
      const at = Date.now();
      const passed = at - last;
      last = at;
      setNow(at);
      setTerminals((all) =>
        all.map((t) => {
          let next = t;
          const due = next.script.filter((step) => step.at <= at);
          if (due.length > 0) {
            for (const step of due) {
              const shown = step.act === "finished" && next.act === "none" ? "none" : step.act;
              if (shown !== next.act) announce(next.id, shown);
              next = { ...next, act: shown, failed: step.failed === true, since: shown === "working" && next.act !== "working" ? at : next.since, watched: 0, lines: step.line === "" ? next.lines : [...next.lines, step.line].slice(-7) };
            }
            next = { ...next, script: next.script.filter((step) => step.at > at) };
          }
          const node = elementOf(next.id);
          const inFront = node !== null && node.contains(document.activeElement) && !next.wrapped && document.visibilityState === "visible" && document.hasFocus();
          if (next.act === "finished" && inFront) {
            const watched = next.watched + passed;
            next = watched >= lingerMs ? { ...next, act: "none", failed: false, watched: 0 } : { ...next, watched };
          }
          return next;
        }),
      );
    }, 200);
    return () => clearInterval(timer);
  }, [lingerMs]);

  /** A mock command: "working" only once it has run for the threshold, and a shorter one shows nothing (FR-004, FR-005). */
  const run = (id: number, command: string, seconds: number): void => {
    const at = Date.now();
    change(id, (t) => ({
      ...t, act: "none", failed: false, status: "none", lines: [...t.lines, `${PROMPT}${command}`].slice(-7),
      script: [
        ...(seconds * 1000 > thresholdMs ? [{ at: at + thresholdMs, act: "working" as const, line: "> running…" }] : []),
        { at: at + seconds * 1000, act: "finished" as const, line: "✓ done" },
      ],
    }));
  };
  /** A mock program that reports its state: it applies at once (FR-008). */
  const agent = (id: number, failed: boolean): void => {
    const at = Date.now();
    change(id, (t) => ({
      ...t, status: "none", failed: false, script: [
        { at, act: "working", line: "● Working on Slice 3" },
        { at: at + 5000, act: "waiting", line: "  Do you want to proceed?" },
        { at: at + 9000, act: "working", line: "● Running the tests" },
        { at: at + 14000, act: "finished", line: failed ? "✗ Stopped with an error" : "● All done", failed },
      ],
    }));
  };
  const put = (id: number, value: string): void => {
    const [act, status, failed] = ({
      none: ["none", "none", false], working: ["working", "none", false], waiting: ["waiting", "none", false], finished: ["finished", "none", false], failed: ["finished", "none", true],
      exit1: ["finished", "exit1", true], exit0: ["none", "exit0", false], reconnecting: ["none", "reconnecting", false], ending: ["none", "ending", false],
    } as const)[value as "none"];
    announce(id, act);
    change(id, (t) => ({ ...t, act, status, failed, since: Date.now(), watched: 0, script: [] }));
  };
  const click = (selector: string): void => {
    for (const node of stage.current?.querySelectorAll<HTMLElement>(selector) ?? []) node.click();
  };

  const chrome = pastelIsometric.chrome[scheme];
  const limits = approved.windows.cloudLimits;
  const top = panelHeight + 8;
  const slot = Math.max(limits.minW, Math.floor((view.width - 40) / 3));
  const rectOf = (index: number): Rect => {
    if (smallest) return { x: 16 + index * slot, y: top, w: limits.minW, h: limits.minH };
    return rects[index] ?? { x: 16 + index * slot, y: top, w: Math.min(slot - 12, 520), h: Math.max(limits.minH, Math.min(360, view.height - top - 16)) };
  };
  const shadeOf = SHADES[shade];
  const vars = (t: Terminal): CSSProperties => {
    const tone = toneOf(t, mapping);
    return {
      "--ta-c": tone === undefined ? "transparent" : TONES[scheme][tone],
      "--ta-line": `${String(shadeOf.line)}%`, "--ta-pill": `${String(shadeOf.pill)}%`, "--ta-low": `${String(depth)}%`, "--ta-period": `${String(period)}s`,
      "--ta-word": JSON.stringify(wordOf(t, set)),
    } as CSSProperties;
  };

  return (
    <div className="ta-root" data-scheme={scheme}>
      <div className="ta-panel" ref={panel}>
        <Choice label="Theme" value={scheme} onChange={setScheme} options={[["light", "Light"], ["dark", "Dark"]]} />
        <Choice label="Element" value={look} onChange={setLook} options={[["ring", "A · ring round the screen"], ["edge", "B · the cloud's outline"], ["band", "C · soft band inside the cloud"]]} />
        <Choice label="Mapping" value={mapping} onChange={setMapping} options={[["red", "1 · red works, yellow waits (spec)"], ["yellow", "2 · yellow works, red waits"]]} />
        <Choice label="Shade" value={shade} onChange={setShade} options={[["softer", "Softer"], ["soft", "Soft"], ["stronger", "Stronger"]]} />
        <Choice label="Words" value={set} onChange={setSet} options={[["spec", "As specified"], ["short", "Shorter"]]} />
        <div className="ta-row">
          <label><input type="checkbox" checked={pill} onChange={(e) => setPill(e.target.checked)} /> Tint the word&apos;s pill</label>
          <label><input type="checkbox" checked={still} onChange={(e) => setStill(e.target.checked)} /> Reduced motion</label>
          <label><input type="checkbox" checked={neutralFocus} onChange={(e) => setNeutralFocus(e.target.checked)} /> Neutral focus ring (today&apos;s is reddish)</label>
          <label><input type="checkbox" checked={roomy} onChange={(e) => setRoomy(e.target.checked)} /> Roomier minimized header</label>
          <label><input type="checkbox" checked={smallest} onChange={(e) => setSmallest(e.target.checked)} /> Smallest size ({limits.minW} × {limits.minH})</label>
        </div>
        <div className="ta-row">
          <Range label="Pulse, one breath" unit="s" min={1.5} max={5} step={0.5} value={period} onChange={setPeriod} />
          <Range label="Pulse, faintest" unit="%" min={0} max={70} step={5} value={depth} onChange={setDepth} />
          <Range label="No color under" unit="s" min={1} max={6} step={1} value={threshold} onChange={setThreshold} />
          <Range label="Green stays when in front" unit="s" min={2} max={8} step={1} value={linger} onChange={setLinger} />
          <Range label="Pulse stops after" unit="s" min={10} max={300} step={10} value={pulseFor} onChange={setPulseFor} />
          <button type="button" onClick={() => setTerminals((all) => all.map((t) => ({ ...t, since: Date.now() - pulseFor * 1000 })))}>Skip to the end of the pulse</button>
        </div>
        <div className="ta-row">
          <button type="button" onClick={() => click(".ct-key-wrap")}>Minimize all</button>
          <button type="button" onClick={() => click(".ct-wrapped")}>Unwrap all</button>
          <button type="button" onClick={() => { setTerminals(demo()); setRects({}); }}>Reset: working, waiting, finished</button>
          {terminals.map((t) => (
            <label key={t.id}>T{t.id}
              <select value="" onChange={(e) => put(t.id, e.target.value)}>
                <option value="" disabled>set state…</option>
                <option value="none">nothing</option>
                <option value="working">working</option>
                <option value="waiting">waiting</option>
                <option value="finished">finished</option>
                <option value="failed">finished with an error</option>
                <option value="exit0">Exited · 0 (not shown before)</option>
                <option value="exit1">Exited · 1 while working</option>
                <option value="reconnecting">Reconnecting…</option>
                <option value="ending">Ending…</option>
              </select>
            </label>
          ))}
          <span className="ta-said">Announced once: <b>{said === "" ? "nothing yet" : said}</b></span>
        </div>
      </div>

      <ReducedMotionContext.Provider value={still}>
        <div ref={stage}>
          {terminals.map((t, index) => {
            const name = NAMES[index]!;
            const word = wordOf(t, set);
            const heading: Heading = { title: name.title, where: name.where, word, dot: "running" };
            const pulsing = t.act === "working" && t.status === "none" && now - t.since < pulseFor * 1000;
            return (
              <div
                key={t.id}
                className="ta-term"
                data-terminal={t.id}
                data-on={toneOf(t, mapping) !== undefined}
                data-worded={word !== ""}
                data-pulse={pulsing}
                data-still={still}
                data-look={look}
                data-pill={pill}
                data-command={name.command}
                data-neutral-focus={neutralFocus}
                data-roomy={roomy}
                style={vars(t)}
                onFocus={(event) => { if (!(event.target as HTMLElement).classList.contains("ct-wrapped")) seen(t.id); }}
                onPointerDown={() => seen(t.id)}
              >
                <TerminalCloudFrame
                  label={name.label}
                  heading={heading}
                  index={index}
                  initial="open"
                  rect={rectOf(index)}
                  onRectChange={(rect) => setRects((all) => ({ ...all, [index]: rect }))}
                  onWrappedChange={(wrapped) => change(t.id, (was) => ({ ...was, wrapped, ...(!wrapped && was.act === "finished" ? { act: "none" as const, failed: false } : {}) }))}
                  box={{ x: rectOf(index).x, y: top, w: 120, h: 80 }}
                  top={top}
                  view={view}
                  scheme={scheme}
                  cloud={cloudStyleOf(chrome)}
                  term={terminalStyleOf(chrome)}
                  z={front === t.id ? 30 : 10 + index}
                  onRaise={() => {
                    setFront(t.id);
                    seen(t.id);
                  }}
                  onClose={() => put(t.id, "none")}
                >
                  {(_closeRef, hooks) => (
                    <div className="ta-screen" tabIndex={0} aria-label={`${name.label}, mock screen`} aria-description={word} onPointerDown={(event) => { if (!(event.target instanceof HTMLButtonElement)) event.currentTarget.focus(); }}>
                      <Tail lines={t.lines} report={hooks.onTail} />
                      <div className="ta-lines">{t.lines.map((line, i) => <span key={i}>{line}</span>)}</div>
                      <div className="ta-cmds">
                        <button type="button" onClick={() => run(t.id, "git push", threshold + 7)}>git push · {threshold + 7} s</button>
                        <button type="button" onClick={() => run(t.id, "ls", 2)}>short · 2 s</button>
                        <button type="button" onClick={() => agent(t.id, false)}>agent turn</button>
                        <button type="button" onClick={() => agent(t.id, true)}>agent error</button>
                      </div>
                    </div>
                  )}
                </TerminalCloudFrame>
              </div>
            );
          })}
        </div>
      </ReducedMotionContext.Provider>
      <Contrast scheme={scheme} pill={shadeOf.pill} />
    </div>
  );
}

/** What the minimized cloud repeats: the last rows, as Studio's emulator reports them. */
function Tail({ lines, report }: { lines: string[]; report: ((rows: string[]) => void) | undefined }) {
  const wrapped = report !== undefined;
  const latest = useRef(report);
  latest.current = report;
  useEffect(() => latest.current?.(lines.slice(-3)), [lines, wrapped]);
  return null;
}

function Choice<T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (value: T) => void; options: [T, string][] }) {
  return (
    <fieldset className="ta-choice">
      <legend>{label}</legend>
      {options.map(([key, text]) => <button key={key} type="button" aria-pressed={value === key} onClick={() => onChange(key)}>{text}</button>)}
    </fieldset>
  );
}

function Range({ label, unit, min, max, step, value, onChange }: { label: string; unit: string; min: number; max: number; step: number; value: number; onChange: (value: number) => void }) {
  return (
    <label>{label} <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} /> <output>{value} {unit}</output></label>
  );
}

const INK: Record<Scheme, { ink: string; surface: string }> = { light: { ink: "#2f3150", surface: "#ffffff" }, dark: { ink: "#ece4f0", surface: "#34304f" } };
const channels = (hex: string): number[] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const luminance = (rgb: number[]): number => {
  const c = rgb.map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
};
const ratio = (a: number[], b: number[]): number => (Math.max(luminance(a), luminance(b)) + 0.05) / (Math.min(luminance(a), luminance(b)) + 0.05);

/** The word on its tinted pill (the limit is 4.5 to 1). */
function Contrast({ scheme, pill }: { scheme: Scheme; pill: number }) {
  const { ink, surface } = INK[scheme];
  return (
    <p className="ta-contrast">
      Word on its pill:{" "}
      {(["red", "yellow", "green"] as const).map((tone) => {
        const mixed = channels(TONES[scheme][tone]).map((v, i) => (v * pill + channels(surface)[i]! * (100 - pill)) / 100);
        return <span key={tone}>{tone} {ratio(channels(ink), mixed).toFixed(1)} : 1</span>;
      })}
    </p>
  );
}
