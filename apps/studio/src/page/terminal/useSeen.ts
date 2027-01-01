import { useEffect, useState } from "react";
import type { Activity } from "./protocol.js";
import { SeenTracker } from "./seen.js";

// Story v3.1.1/003: what tells `SeenTracker` what the user does, from the page's own focus, press and window events. A terminal's cloud is
// the element that carries `CLOUD`.

export const CLOUD = "data-terminal-cloud";

const cloudOf = (target: EventTarget | null): string | undefined => (target instanceof Element ? (target.closest(`[${CLOUD}]`)?.getAttribute(CLOUD) ?? undefined) : undefined);

export function useSeen(activities: Readonly<Record<string, Activity>> | undefined, seen: ((session: string, id: number) => void) | undefined): (session: string, wrapped: boolean, byUser?: boolean) => void {
  const [ports] = useState(() => ({ seen }));
  ports.seen = seen;
  const [tracker] = useState(
    () =>
      new SeenTracker({
        now: () => performance.now(),
        set: (task, ms) => window.setTimeout(task, ms),
        clear: (handle) => window.clearTimeout(handle as number),
        seen: (session, id) => ports.seen?.(session, id),
      }),
  );
  useEffect(() => {
    const active = (): void => tracker.active(document.visibilityState === "visible" && document.hasFocus());
    // Focus moves during the key's own event when the keyboard moves it (a press is taken as it is, below)
    let keyboard = false;
    const key = (): void => {
      keyboard = true;
      window.setTimeout(() => (keyboard = false), 0);
    };
    const focusIn = (event: FocusEvent): void => tracker.focus(cloudOf(event.target), keyboard);
    // Focus that goes to nothing while the page keeps the focus was given up; a window that is left keeps its place for the return
    const focusOut = (event: FocusEvent): void => {
      if (event.relatedTarget === null && document.hasFocus()) tracker.focus(undefined);
    };
    const pressed = (event: PointerEvent): void => {
      const session = cloudOf(event.target);
      if (session !== undefined) tracker.visit(session);
    };
    active();
    document.addEventListener("focusin", focusIn);
    document.addEventListener("focusout", focusOut);
    document.addEventListener("pointerdown", pressed, true);
    document.addEventListener("keydown", key, true);
    document.addEventListener("visibilitychange", active);
    window.addEventListener("focus", active);
    window.addEventListener("blur", active);
    return () => {
      document.removeEventListener("focusin", focusIn);
      document.removeEventListener("focusout", focusOut);
      document.removeEventListener("pointerdown", pressed, true);
      document.removeEventListener("keydown", key, true);
      document.removeEventListener("visibilitychange", active);
      window.removeEventListener("focus", active);
      window.removeEventListener("blur", active);
      tracker.dispose();
    };
  }, [tracker]);
  useEffect(() => {
    tracker.finished(new Map(Object.entries(activities ?? {}).flatMap(([session, activity]) => (activity.state === "finished" ? [[session, activity.id] as const] : []))));
  }, [tracker, activities]);
  return (session, wrapped, byUser) => tracker.wrapped(session, wrapped, byUser);
}
