// Story v2/010 Sandbox (mock): what happens around the composer, whatever opens it: it flies out from its origin, is cancelled or sent, and a
// sent command arrives in the mock terminal cloud. One code path for every entry point; a case only says where each command comes from.

import { useEffect, useRef, useState } from "react";
import { approved, browserScheduler, paletteOf, terminalStyleOf, useAnimator, type Pt, type Theme } from "../../../world.js";
import { applyTheme, browserThemeHost } from "../../03-world-layout/terminal/studioTerminal.js";
import { SlimTerminalCloud } from "../../04-two-cities/slimCloud/SlimTerminalCloud.js";
import { DispatchedTerminal } from "../../06-command-composer/DispatchedTerminal.js";
import { Composer, type ComposerVariant, type Composing } from "./commandComposer.js";
import { DURATION, type Flight } from "./kite.js";
import { PAPER_TIMING, paperDuration, vanishingPoint, type PaperTiming } from "./paperTiming.js";
import { CONVERSATIONS, type CommandId, type Conversation } from "./mock.js";

interface Options {
  view: { width: number; height: number };
  theme: Theme;
  variant: ComposerVariant;
  /** Where in the world this command comes from; nothing when it comes from a control, whose own place is then used. */
  locate: (c: Composing) => Pt | undefined;
}

export function useCommandFlight({ view, theme, variant: composerVariant, locate }: Options) {
  const [conversations, setConversations] = useState<readonly Conversation[]>(CONVERSATIONS);
  const [composing, setComposing] = useState<Composing | null>(null);
  const [sentence, setSentence] = useState<string>("");
  const opener = useRef<HTMLElement | SVGElement | null>(null);
  // the composer's flight, and the mock terminal cloud a sent command arrives in
  const animator = useAnimator();
  const [flight, setFlight] = useState<Flight & { origin: Pt; run: number }>({ phase: "open", p: 1, origin: { x: 0, y: 0 }, run: 0 });
  const [slow, setSlow] = useState(false);
  const [terminal, setTerminal] = useState<{ lines: readonly string[]; run: number; from: ComposerVariant } | null>(null);
  const [timing, setTiming] = useState<PaperTiming>(PAPER_TIMING);
  useEffect(() => applyTheme(browserThemeHost(), theme), [theme]);
  const P = paletteOf(theme);
  const doc = P.chrome.document;

  // ---- the composer opening, leaving and sending ---------------------------------------------------------------------------------
  const kiteStyle = composerVariant === "kite";
  const paperStyle = composerVariant === "paper";
  const flies = kiteStyle || paperStyle; // both have an opening, a leaving and a sending of their own
  // the paper composer stays clear of the panel, whose sliders are used while it is open
  const cx = Math.round(Math.max(paperStyle ? 264 : 290, Math.min(view.width * 0.55, view.width - 552)));
  const terminalSize = { w: Math.min(660, view.width - 16), h: Math.min(420, view.height - 24) };
  const target = { x: Math.min(Math.max(8, cx - terminalSize.w / 2), view.width - terminalSize.w - 8), y: Math.max(8, (view.height - terminalSize.h) / 2), ...terminalSize };

  /** Where a command is launched from: its action's object in the world, or else the control that was pressed. */
  const originOf = (c: Composing, from: Element | null, at?: Pt): Pt => {
    const object = at ?? locate(c);
    if (object !== undefined) return object;
    const r = from?.getBoundingClientRect();
    return r === undefined || r.width === 0 ? { x: view.width * 0.18, y: view.height * 0.75 } : { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  };

  /** Plays one movement of the kite; under reduced motion it ends at once. */
  const fly = (phase: "opening" | "closing" | "sending", done: () => void, from = 0, to = 1) => {
    const length = paperStyle ? paperDuration(timing, phase) : DURATION[phase];
    animator.tween("kite", length * Math.abs(to - from) * (slow ? 4 : 1), (raw) => {
      setFlight((f) => ({ ...f, phase, p: from + (to - from) * raw }));
      if (raw >= 1) done();
    });
  };
  const rest = () => setFlight((f) => ({ ...f, phase: "open", p: 1 }));

  const openComposer = (c: Composing, from?: HTMLElement | SVGElement | null, at?: Pt) => {
    opener.current = from ?? (document.activeElement as HTMLElement | null);
    // the same composer, already there: activating its action again keeps what was typed
    if (flies && composing?.command === c.command && composing.target === c.target && (flight.phase === "open" || flight.phase === "opening")) return;
    setSentence("");
    setComposing(c);
    animator.cancel("kite");
    if (!flies) return;
    setFlight((f) => ({ phase: "opening", p: 0, origin: originOf(c, from ?? null, at), run: f.run + 1 }));
    fly("opening", rest);
  };

  const cancelComposer = () => {
    opener.current?.focus();
    if (!flies) { setComposing(null); return; }
    if (flight.phase === "closing" || flight.phase === "sending") return;
    const gone = () => setComposing(null);
    // cancelled while still arriving: the kite goes back the way it came (paper is crumpled whenever it is given up)
    if (flight.phase === "opening" && kiteStyle) fly("opening", gone, flight.p, 0);
    else fly("closing", gone);
  };

  const recordConversation = (command: CommandId, conv: string | undefined) => {
    setConversations((list) => {
      const next = conv === undefined ? list : list.map((c) => (c.id === conv ? { ...c, state: "ended-normally" as const } : c));
      return [...next, { id: `c${next.length + 6}`, label: `Terminal ${String(next.length + 4)}`, started: command, state: "running" }];
    });
  };

  const sent = (command: CommandId, words_: string, conv: string | undefined, lines: readonly string[]) => {
    const arrive = () => {
      setComposing(null);
      setSentence(words_);
      recordConversation(command, conv);
      if (flies) setTerminal((t) => ({ lines, run: (t?.run ?? 0) + 1, from: composerVariant }));
    };
    if (flies) fly("sending", arrive);
    else arrive();
  };

  /** Plays one paper movement again, for tuning: nothing is validated, sent or recorded. */
  const play = (phase: "opening" | "closing" | "sending", fallback: Composing) => {
    const command: Composing = composing ?? fallback;
    const wasOpen = composing !== null;
    animator.cancel("kite");
    animator.cancel("play");
    setTerminal(null);
    setSentence("");
    setComposing(command);
    const origin = originOf(command, null);
    if (phase === "opening") {
      setFlight((f) => ({ ...f, phase, p: 0, origin }));
      fly(phase, rest);
      return;
    }
    setFlight((f) => ({ ...f, phase: "open", p: 1, origin }));
    const run = () => {
      if (phase === "closing") fly(phase, rest); // the letter comes back, with what was typed
      else fly(phase, () => { setComposing(null); setTerminal((t) => ({ lines: ["(replay of the animation: nothing was sent)"], run: (t?.run ?? 0) + 1, from: "paper" })); });
    };
    // a sheet that was not there yet is laid out first
    animator.after("play", wasOpen ? 0 : 250, run);
  };

  const layer = (
    <>
    {composing === null ? null : (
      <Composer
        key={`${composing.command}-${composing.control}-${flies ? flight.run : ""}`}
        composing={composing}
        variant={composerVariant}
        doc={doc}
        conversations={conversations}
        timing={timing}
        stage={{ flight, origin: flight.origin, theme, view, cx, target, cloud: P.chrome.cloud! }}
        onCancel={cancelComposer}
        onSent={(sentence_, conv, lines) => sent(composing.command, sentence_, conv, lines)}
      />
    )}
    {terminal === null ? null : (
      <SlimTerminalCloud
        key={terminal.run}
        label="Terminal (mock)"
        index={0}
        box={{ x: cx - 20, y: target.y, w: 40, h: 20 }}
        {...(terminal.from === "paper" ? { from: { x: vanishingPoint(view, cx).x - 18, y: vanishingPoint(view, cx).y - 10, w: 36, h: 20 } } : {})}
        top={target.y}
        view={view}
        scheme={theme}
        cloud={P.chrome.cloud!}
        term={terminalStyleOf(P.chrome)}
        z={30}
        durationMs={terminal.from === "kite" || browserScheduler.reducedMotion() ? 0 : terminal.from === "paper" ? timing.cloud * (slow ? 4 : 1) : approved.cloud.durationMs}
        fadeTop={approved.cloud.fadeTop}
        fadeBottom={approved.cloud.fadeBottom}
        watermark="MOCK"
        onRaise={() => undefined}
        onClose={() => setTerminal(null)}
      >
        {(closeRef) => <DispatchedTerminal lines={terminal.lines} onExit={() => setTerminal(null)} onFocusEscape={() => closeRef.current?.focus()} />}
      </SlimTerminalCloud>
    )}
    </>
  );
  return { openComposer, play, layer, sentence, busy: composing !== null, paperStyle, slow, setSlow, timing, setTiming };
}
