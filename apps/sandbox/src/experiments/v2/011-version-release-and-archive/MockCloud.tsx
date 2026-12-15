// Story v2/011 Sandbox (mock): one terminal in today's final PORTHOLE cloud (the foundation's `Cloud`, slim frame), with its header words, wrap
// and close keys and wrapped form, as Studio draws them. The terminal inside is the Sandbox's mock shell: nothing is run.

import { useRef, useState } from "react";
import { Cloud, approved, clampRect, terminalStyleOf, useCloud, type Animator, type Palette, type Rect, type Theme } from "../../../world.js";
import { DispatchedTerminal } from "../../06-command-composer/DispatchedTerminal.js";

export interface MockSession { id: number; version: string; lines: readonly string[]; effort: string }

const WRAP_MS = 260;

export function MockCloud({ session, index, theme, chrome, view, animator, onClose }: {
  session: MockSession; index: number; theme: Theme; chrome: Palette["chrome"]; view: { width: number; height: number }; animator: Animator; onClose: () => void;
}) {
  const motion = useCloud(approved.cloud.durationMs, undefined, "opening");
  const [moved, setMoved] = useState<Rect | null>(null);
  const [wrapped, setWrapped] = useState(false);
  const [openness, setOpenness] = useState(1);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const w = Math.min(660, view.width - 16);
  const h = Math.min(420, view.height - 24);
  const box = { x: view.width * 0.45 - 66, y: view.height * 0.1, w: 132, h: 66 };
  const start: Rect = { w, h, x: view.width * 0.5 - w / 2 + index * 30, y: view.height * 0.3 + index * 30 };
  const rect = wrapped ? (moved ?? start) : clampRect(moved ?? start, view, approved.windows.cloudLimits);
  const shape = (next: boolean) => {
    setMoved(next ? rect : clampRect(rect, view, approved.windows.cloudLimits));
    setWrapped(next);
    const from = openness;
    animator.tween(`wrap-${String(session.id)}`, WRAP_MS, (raw) => setOpenness(from + ((next ? 0 : 1) - from) * raw));
  };
  const label = `Terminal ${String(session.id)}`;
  return (
    <Cloud
      cloud={chrome.cloud!} term={terminalStyleOf(chrome)} box={box} slim rect={rect} onRect={setMoved} phase={motion.state.phase} p={motion.state.p} view={view}
      limits={approved.windows.cloudLimits} scheme={theme} z={1062 + index * 2} fadeTop={approved.cloud.fadeTop} fadeBottom={approved.cloud.fadeBottom} label={label} masked={false}
      openness={openness} onWrap={() => shape(true)} onUnwrap={() => shape(false)} closeRef={closeRef} buttonRef={buttonRef} onOpen={() => undefined} onRaise={() => undefined} onClose={onClose}
      peekLabel={`Unwrap ${label}, Running`}
      header={
        <>
          <span className="ct-pill"><i aria-hidden />Running</span>
          <span className="ct-name"><b className="ct-title">/rdd-release-version</b><span className="ct-where">{session.version} · {label}</span></span>
          <span className="ct-effort" onPointerDown={(e) => e.stopPropagation()}><span>Effort at start <b>{session.effort}</b></span><button type="button">Change</button></span>
        </>
      }
      peek={
        <>
          <span className="ct-wrapped-head"><i aria-hidden /><b>/rdd-release-version</b><small>{label}</small></span>
          <span className="ct-peek"><span>Which destination version?</span><span>&gt; _</span></span>
        </>
      }
    >
      {motion.state.phase === "open" ? <DispatchedTerminal lines={session.lines} onExit={onClose} onFocusEscape={() => closeRef.current?.focus()} /> : null}
    </Cloud>
  );
}
